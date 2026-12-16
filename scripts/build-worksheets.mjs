/**
 * @file build-worksheets.mjs
 * @description Builds the blank Word worksheets of activities 20.1 and 20.2 (A4 portrait) into
 * assets/worksheets/. Run `npm run build:worksheets` after changing src/application/activity-content.js
 * or this file, and commit the two .docx files. The page only links to them, so the `docx` package is a
 * development dependency and adds nothing to dist/bundle.js.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deflateSync } from 'node:zlib';
import {
  AlignmentType, BorderStyle, Document, HeightRule, ImageRun, LineRuleType, Packer, PageBreak, Paragraph, ShadingType, Table,
  TableCell, TableLayoutType, TableRow, TabStopType, TextDirection, TextRun, VerticalAlign, WidthType
} from 'docx';

import { ACTIVITY_20_1, ACTIVITY_20_2 } from '../src/application/activity-content.js';
import { DICE_COUNTS, HALF_LIFE_DICE, READING_LEVELS, ROUNDS, THROWS_PER_COUNT } from '../src/application/dice-lab.js';
import { DICE_PER_SQUARE, SQUARES_ACROSS, SQUARES_UP, THROWS_PER_SQUARE } from '../src/adapters/canvas/half-life-graph-plotter.js';
import { APP_CONFIG } from '../src/shared/config.js';

const FONT = 'TH SarabunPSK';
const TEACHER = 'นายนพพร สมบูรณ์ชัย';
const COLOR = { title: '0F766E', text: '0F172A', soft: '334155', headFill: 'CCFBF1', boxFill: 'F0FDFA', line: '334155' };

// A4 with 0.5-inch margins, in twips (1/1440 inch).
const PAGE = { width: 11906, height: 16838, margin: 720 };
const WIDTH = PAGE.width - 2 * PAGE.margin;

/** Rows of the record tables: enough for every learner's set (see tests/worksheet.test.js). */
export const TABLE_THROWS = Object.freeze([25, 12]);

// ---------------------------------------------------------------- paragraphs and cells
const run = (text, options = {}) => new TextRun({ text, font: FONT, size: 28, color: COLOR.text, ...options });

/** @param {(string | TextRun)[] | string} content */
function para(content, { before = 0, after = 0, line, ...options } = {}) {
  const items = Array.isArray(content) ? content : [content];
  return new Paragraph({
    spacing: { before, after, ...(line ? { line, lineRule: LineRuleType.EXACT } : {}) },
    ...options,
    children: items.map((item) => (typeof item === 'string' ? run(item) : item))
  });
}

const heading = (text, before = 90) => para([run(text, { bold: true, size: 30, color: COLOR.title })], { before, after: 10, keepNext: true });
const numbered = (number, text) => para([run(`${number}. ${text}`, { size: 32 })], { indent: { left: 360, hanging: 300 }, line: 380 });

/** Full-width dotted lines to write on (a tab with a dotted leader, so the width is always exact). */
function writingLines(count, { label = '', before = 0, width = WIDTH, line = 420 } = {}) {
  return Array.from({ length: count }, (_, i) => new Paragraph({
    spacing: { before: i === 0 ? before : 0, after: 0, line, lineRule: LineRuleType.EXACT },
    tabStops: [{ type: TabStopType.RIGHT, position: width, leader: 'dot' }],
    children: [run(i === 0 ? label : '', { bold: true }), run('\t', { color: COLOR.soft })]
  }));
}

const border = (color, size = 4) => ({ style: BorderStyle.SINGLE, size, color });
const borders = (color, size) => Object.fromEntries(['top', 'bottom', 'left', 'right'].map((side) => [side, border(color, size)]));

function cell(children, { width, fill, color = COLOR.line, size = 4, margin = 60, ...options } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: borders(color, size),
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 20, bottom: 20, left: margin, right: margin },
    ...(fill ? { shading: { type: ShadingType.CLEAR, color: 'auto', fill } } : {}),
    ...options,
    children: Array.isArray(children) ? children : [children]
  });
}

const centred = (text, options = {}) => para([run(text, options)], { alignment: AlignmentType.CENTER });

/** A table with fixed column widths. @param {{ text: string, bold?: boolean }[][]} rows */
function grid(widths, headers, rows, { rowHeight, headHeight = 0, size = 26 }) {
  const makeRow = (cells, isHead) => new TableRow({
    tableHeader: isHead,
    cantSplit: true,
    height: { value: isHead ? headHeight : rowHeight, rule: HeightRule.ATLEAST },
    children: cells.map((text, i) => cell(
      String(text).split('\n').map((line) => centred(line, { size, bold: isHead || i === 0 })),
      { width: widths[i], fill: isHead ? COLOR.headFill : undefined, margin: 30 }
    ))
  });
  return new Table({
    alignment: AlignmentType.CENTER,
    layout: TableLayoutType.FIXED,
    columnWidths: widths,
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    rows: [makeRow(headers, true), ...rows.map((row) => makeRow(row, false))]
  });
}

// ---------------------------------------------------------------- shared parts
function banner({ number, titleTh }) {
  const dots = (count) => '.'.repeat(count);
  return new Table({
    layout: TableLayoutType.FIXED,
    columnWidths: [WIDTH],
    width: { size: WIDTH, type: WidthType.DXA },
    rows: [new TableRow({
      children: [cell([
        para([run(`ใบงานกิจกรรม ${number} ${titleTh}`, { bold: true, size: 36, color: COLOR.title })], { alignment: AlignmentType.CENTER }),
        para([run(`รายวิชา ${APP_CONFIG.courseCode} ${APP_CONFIG.courseName}  |  ${APP_CONFIG.schoolName}  |  ผู้สอน : ${TEACHER}`, { bold: true, size: 26 })], { alignment: AlignmentType.CENTER }),
        para([run(`ชื่อ ${dots(72)} ม.6 ห้อง ${dots(10)} เลขที่ ${dots(10)} ผลชุดที่ ${dots(12)}`, { bold: true })], { alignment: AlignmentType.CENTER, before: 60 })
      ], { width: WIDTH, fill: COLOR.boxFill, color: COLOR.title, size: 8, margin: 100 })]
    })]
  });
}

function introduction({ objectivesTh, materialsTh }) {
  return [
    heading('จุดประสงค์'),
    ...objectivesTh.map((text, i) => numbered(i + 1, text)),
    heading('วัสดุและอุปกรณ์'),
    ...materialsTh.map((text, i) => numbered(i + 1, text))
  ];
}

function questions({ questions: items }, linesPerAnswer, before, line) {
  return [
    heading('คำถามท้ายกิจกรรม', before),
    ...items.flatMap(({ questionTh }, i) => [
      para([run(`${i + 1}. ${questionTh}`, { bold: true })], { before: 50, indent: { left: 300, hanging: 300 }, line: 330, keepNext: true }),
      ...writingLines(linesPerAnswer, { label: 'ตอบ ', line })
    ])
  ];
}

const signature = (before) => para(
  [run('ลงชื่อผู้ตรวจ ...............................................     คะแนน ............ / ............')],
  { alignment: AlignmentType.RIGHT, before }
);
const pageBreak = () => new Paragraph({ spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT }, children: [new PageBreak()] });

function worksheet(content, children) {
  return new Document({
    creator: TEACHER,
    title: `ใบงานกิจกรรม ${content.number} ${content.titleTh}`,
    description: `ใบงานเปล่า กิจกรรม ${content.number} ${APP_CONFIG.courseName} บทที่ ${APP_CONFIG.chapterNumber}`,
    sections: [{
      properties: {
        page: {
          size: { width: PAGE.width, height: PAGE.height },
          margin: { top: PAGE.margin, bottom: PAGE.margin, left: PAGE.margin, right: PAGE.margin, header: 360, footer: 360 }
        }
      },
      children
    }]
  });
}

// ---------------------------------------------------------------- activity 20.1: two pages
export function buildWorksheet201() {
  const content = ACTIVITY_20_1;
  const widths = [1250, ...Array(THROWS_PER_COUNT).fill(940), 1150, 1500];
  widths.push(WIDTH - widths.reduce((a, b) => a + b, 0));
  const table = grid(
    widths,
    ['จำนวนลูก\nที่ทอด', ...Array.from({ length: THROWS_PER_COUNT }, (_, i) => `ครั้งที่\n${i + 1}`), 'ผลรวม', 'ค่าเฉลี่ย', 'ความน่าจะเป็น\n(ค่าเฉลี่ย ÷ จำนวนลูก)'],
    DICE_COUNTS.map((dice) => [dice, ...Array(THROWS_PER_COUNT + 3).fill('')]),
    { rowHeight: 1000, headHeight: 800 }
  );
  const working = DICE_COUNTS.flatMap((dice) => [
    para([run(`ทอด ${dice} ลูก`, { bold: true })], { before: 50 }),
    para(`ค่าเฉลี่ย = (........ + ........ + ........ + ........ + ........) ÷ ${THROWS_PER_COUNT} = ........................ ลูก`, { indent: { left: 360 }, line: 510 }),
    para(`ความน่าจะเป็น = ค่าเฉลี่ย ÷ จำนวนลูกที่ทอด = ........................ ÷ ${dice} = ........................`, { indent: { left: 360 }, line: 510 })
  ]);
  return worksheet(content, [
    banner(content),
    ...introduction(content),
    heading('วิธีทำกิจกรรม'),
    ...content.procedureTh.map((text, i) => numbered(i + 1, text)),
    heading('ตารางบันทึกผล จำนวนลูกบาศก์ที่หงายหน้าแต้มสี', 140),
    table,
    pageBreak(),
    heading('แสดงวิธีคำนวณ', 0),
    ...working,
    ...questions(content, 5, 160, 450),
    signature(260)
  ]);
}

// ---------------------------------------------------------------- activity 20.2
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function pngChunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  const crc = body.reduce((c, byte) => CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8), 0xffffffff);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}

/**
 * Green graph paper as a PNG: every large square has 10 × 10 small ones. Drawn at print resolution
 * (about 300 dots per inch), because a small picture of graph paper prints blurred.
 */
export function graphPaperPng(across, up, small = 18) {
  const square = small * 10;
  const width = across * square + 3;
  const height = up * square + 3;
  const PALETTE = [[255, 255, 255], [176, 230, 186], [74, 190, 100]];
  /** 2 = line of a large square (3 px), 1 = line of a small square (1 px), 0 = paper. */
  const kind = (position) => (position % square < 3 ? 2 : (position - 1) % small === 0 ? 1 : 0);
  const rows = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) rows[y * (width + 1) + 1 + x] = Math.max(kind(x), kind(y));
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 3, 0, 0, 0], 8); // 8 bits per pixel, palette
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header), pngChunk('PLTE', Buffer.from(PALETTE.flat())), pngChunk('IDAT', deflateSync(rows, { level: 9 })), pngChunk('IEND', Buffer.alloc(0))
  ]);
  return { png, width, height };
}

function recordTables() {
  const half = Math.floor(WIDTH / 2) - 90;
  const widths = [850, 930, 930, 930];
  widths.push(half - widths.reduce((a, b) => a + b, 0));
  const headers = ['ครั้งที่\nทอด', ...Array.from({ length: ROUNDS }, (_, i) => `รอบที่\n${i + 1}`), 'ค่าเฉลี่ย\nที่เหลือ'];
  const parts = TABLE_THROWS.map((last, i) => [
    centred(`ตอนที่ ${i + 1} ลูกบาศก์แต้มสี ${i + 1} หน้า`, { bold: true }),
    grid(
      widths, headers,
      Array.from({ length: last + 1 }, (_, k) => [k, ...Array(ROUNDS + 1).fill(k === 0 ? HALF_LIFE_DICE : '')]),
      { rowHeight: 440, size: 26 }
    ),
    para('', { line: 20 })
  ]);
  const note = [
    para([run('หมายเหตุ', { bold: true })], { before: 160 }),
    para('• จำนวนครั้งของแต่ละคนไม่เท่ากัน ใช้เฉพาะแถวที่ต้องใช้', { line: 330 }),
    para(`• ให้ทั้ง ${ROUNDS} รอบมีจำนวนครั้งเท่ากัน โดยทอดต่อจนทุกรอบเหลือไม่เกิน 3 ลูก ถ้าไม่มีลูกเหลือให้บันทึก 0`, { line: 330 }),
    para(`• ค่าเฉลี่ย = (รอบที่ 1 + รอบที่ 2 + รอบที่ 3) ÷ ${ROUNDS}`, { line: 330 })
  ];
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const open = { top: none, bottom: none, left: none, right: none };
  return new Table({
    layout: TableLayoutType.FIXED,
    columnWidths: [half + 90, half + 90],
    width: { size: 2 * (half + 90), type: WidthType.DXA },
    borders: { ...open, insideHorizontal: none, insideVertical: none },
    rows: [new TableRow({
      children: [parts[0], [...parts[1], ...note]].map((children) => cell(children, { width: half + 90, margin: 30, borders: open, verticalAlign: VerticalAlign.TOP }))
    })]
  });
}

function graphSheet() {
  const { png, width, height } = graphPaperPng(SQUARES_ACROSS, SQUARES_UP);
  const squareCm = 1.4;
  const px = (pixels) => Math.round((pixels / 180) * squareCm * (96 / 2.54));
  const labelWidth = 560;
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const open = { top: none, bottom: none, left: none, right: none };
  return new Table({
    layout: TableLayoutType.FIXED,
    columnWidths: [labelWidth, WIDTH - labelWidth],
    width: { size: WIDTH, type: WidthType.DXA },
    borders: { ...open, insideHorizontal: none, insideVertical: none },
    rows: [
      new TableRow({
        children: [
          cell(centred('ค่าเฉลี่ยของจำนวนลูกบาศก์ที่เหลือ (ลูก)', { bold: true, size: 26 }), { width: labelWidth, borders: open, margin: 0, textDirection: TextDirection.BOTTOM_TO_TOP_LEFT_TO_RIGHT }),
          cell(new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new ImageRun({
              type: 'png', data: png, transformation: { width: px(width), height: px(height) },
              altText: { name: 'graph-paper', title: 'กระดาษกราฟ', description: `กระดาษกราฟ ${SQUARES_ACROSS} × ${SQUARES_UP} ช่องใหญ่ ช่องใหญ่ละ 10 × 10 ช่องเล็ก` }
            })]
          }), { width: WIDTH - labelWidth, borders: open, margin: 0 })
        ]
      }),
      new TableRow({
        children: [
          cell(para(''), { width: labelWidth, borders: open, margin: 0 }),
          cell(centred('จำนวนครั้งที่ทอด (ครั้ง)', { bold: true, size: 26 }), { width: WIDTH - labelWidth, borders: open, margin: 0 })
        ]
      })
    ]
  });
}

export function buildWorksheet202() {
  const content = ACTIVITY_20_2;
  const readingWidths = [2500, 1450, 1450, 1450];
  readingWidths.push(WIDTH - readingWidths.reduce((a, b) => a + b, 0));
  const readings = grid(
    readingWidths,
    ['ครั้งที่อ่านได้จากกราฟ', ...READING_LEVELS.map((level) => `เหลือ ${level} ลูก`), 'จำนวนครั้งที่ทำให้เหลือครึ่งหนึ่ง (เฉลี่ย)'],
    [1, 2].map((part) => [`ตอนที่ ${part} (แต้มสี ${part} หน้า)`, '', '', '', '']),
    { rowHeight: 480 }
  );
  return worksheet(content, [
    banner(content),
    ...introduction(content),
    heading('วิธีทำกิจกรรม'),
    para([run('ตอนที่ 1 ลูกบาศก์แต้มสี 1 หน้า', { bold: true })]),
    ...content.procedureTh.map((text, i) => numbered(i + 1, text)),
    para([run('ตอนที่ 2 ลูกบาศก์แต้มสี 2 หน้า', { bold: true })], { before: 40 }),
    numbered(1, content.procedurePart2Th),
    heading('แสดงวิธีคำนวณค่าเฉลี่ยของครั้งที่ 1–3', 160),
    ...[1, 2].flatMap((part) => [
      para([run(`ตอนที่ ${part}`, { bold: true })], { before: 40 }),
      ...[1, 2, 3].map((k) => para(`ครั้งที่ ${k}:  (............ + ............ + ............) ÷ ${ROUNDS} = ........................ ลูก`, { indent: { left: 360 }, line: 430 }))
    ]),
    pageBreak(),
    heading('ตารางบันทึกผล จำนวนลูกบาศก์ที่เหลือ', 0),
    recordTables(),
    pageBreak(),
    heading('กราฟระหว่างค่าเฉลี่ยของจำนวนลูกบาศก์ที่เหลือกับจำนวนครั้งที่ทอด (เขียนทั้ง 2 ตอนบนแกนเดียวกัน)', 0),
    para(`สเกลแนะนำ: แกนนอน 1 ช่องใหญ่ = ${THROWS_PER_SQUARE} ครั้ง แกนตั้ง 1 ช่องใหญ่ = ${DICE_PER_SQUARE} ลูก`, { after: 40 }),
    graphSheet(),
    para('', { line: 100 }),
    readings,
    ...questions(content, 2, 60),
    signature(80)
  ]);
}

export const WORKSHEETS = Object.freeze([
  Object.freeze({ file: 'worksheet-20-1.docx', build: buildWorksheet201 }),
  Object.freeze({ file: 'worksheet-20-2.docx', build: buildWorksheet202 })
]);

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const folder = resolve(dirname(fileURLToPath(import.meta.url)), '../assets/worksheets');
  await mkdir(folder, { recursive: true });
  for (const { file, build } of WORKSHEETS) {
    const data = await Packer.toBuffer(build());
    await writeFile(join(folder, file), data);
    console.log(`${file}  ${(data.length / 1024).toFixed(1)} kB`);
  }
}
