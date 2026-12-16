/**
 * @file worksheet.test.js
 * @description Tests for the two Word worksheets of SIM01A and SIM01B: the files on disk are up to date
 * with their script, hold the texts of the activities, and their tables have room for every learner.
 * The number of printed pages (2 and 3) depends on Word and its fonts, so it is checked by hand.
 * Run with: node tests/worksheet.test.js
 */

import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { Packer } from 'docx';

import { run, assert } from './helpers/harness.js';
import { TABLE_THROWS, WORKSHEETS, graphPaperPng } from '../scripts/build-worksheets.mjs';
import { SQUARES_ACROSS, SQUARES_UP } from '../src/adapters/canvas/half-life-graph-plotter.js';
import { ACTIVITY_20_1, ACTIVITY_20_2 } from '../src/application/activity-content.js';
import { runHalfLifeActivity } from '../src/application/dice-lab.js';
import { STUDENT_SETS } from '../src/application/lab-access.js';

/** Files of a zip archive, read through its central directory. */
function unzip(buffer) {
  const files = new Map();
  const end = buffer.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  let at = buffer.readUInt32LE(end + 16);
  for (let i = buffer.readUInt16LE(end + 10); i > 0; i -= 1) {
    const [method, size] = [buffer.readUInt16LE(at + 10), buffer.readUInt32LE(at + 20)];
    const [nameLength, extraLength, commentLength] = [28, 30, 32].map((offset) => buffer.readUInt16LE(at + offset));
    const local = buffer.readUInt32LE(at + 42);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const data = buffer.subarray(start, start + size);
    files.set(buffer.toString('utf8', at + 46, at + 46 + nameLength), method === 8 ? inflateRawSync(data) : data);
    at += 46 + nameLength + extraLength + commentLength;
  }
  return files;
}

const folder = new URL('../assets/worksheets/', import.meta.url);
const shipped = WORKSHEETS.map(({ file }) => unzip(readFileSync(new URL(file, folder))));
const xmlOf = (files) => files.get('word/document.xml').toString('utf8');
const textOf = (xml) => [...xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('\n');
const [first, second] = shipped.map(xmlOf);

await run('Worksheets of activities 20.1 and 20.2', {
  async 'the files on disk are those of the script (run npm run build:worksheets after a change)'() {
    const stable = (xml) => xml.replace(/(<(?:wp:docPr|pic:cNvPr)[^>]*?) id="\d+"/g, '$1');
    for (const [i, { file, build }] of WORKSHEETS.entries()) {
      const fresh = unzip(await Packer.toBuffer(build()));
      assert.ok(stable(xmlOf(fresh)) === stable(xmlOf(shipped[i])), `${file} is out of date`);
    }
  },
  'both hold the procedure and the questions of the page, and no model answer'() {
    for (const [xml, content] of [[first, ACTIVITY_20_1], [second, ACTIVITY_20_2]]) {
      const text = textOf(xml);
      for (const part of [content.titleTh, ...content.objectivesTh, ...content.materialsTh, ...content.procedureTh, ...content.questions.map((q) => q.questionTh)]) {
        assert.ok(text.includes(part), part);
      }
      for (const { modelTh } of content.questions) assert.ok(!text.includes(modelTh), modelTh);
      for (const field of ['ชื่อ', 'ห้อง', 'เลขที่', 'ผลชุดที่', 'ลงชื่อผู้ตรวจ', 'คะแนน']) assert.ok(text.includes(field), field);
    }
    assert.ok(textOf(second).includes(ACTIVITY_20_2.procedurePart2Th));
  },
  'both are A4 portrait in a Thai font; 20.1 has no graph paper and 20.2 has one sheet'() {
    for (const xml of [first, second]) {
      assert.match(xml, /<w:pgSz w:w="11906" w:h="16838"/);
      assert.match(xml, /w:cs="TH SarabunPSK"/);
    }
    assert.deepEqual([first, second].map((xml) => (xml.match(/<pic:pic\b/g) ?? []).length), [0, 1]);
    assert.doesNotMatch(textOf(first), /กราฟ/);
  },
  'one page break in 20.1 (two pages) and two in 20.2 (three pages)'() {
    assert.deepEqual([first, second].map((xml) => (xml.match(/<w:br w:type="page"/g) ?? []).length), [1, 2]);
  },
  'the record tables of 20.2 have a row for every throw of every learner'() {
    [1, 2].forEach((painted, i) => {
      let most = 0;
      for (let setNumber = 1; setNumber <= STUDENT_SETS; setNumber += 1) {
        most = Math.max(most, runHalfLifeActivity({ faces: 6, painted, setNumber }).means.length - 1);
      }
      assert.ok(most <= TABLE_THROWS[i], `part ${painted}: ${most} throws, ${TABLE_THROWS[i]} rows`);
    });
  },
  'the graph paper has 12 × 9 large squares at print resolution'() {
    const { png, width, height } = graphPaperPng(SQUARES_ACROSS, SQUARES_UP);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height]);
    assert.ok(width / SQUARES_ACROSS >= 165, 'at least 300 dots per inch for squares of 1.4 cm');
    const image = [...shipped[1].keys()].find((name) => /^word\/media\/./.test(name));
    assert.ok(shipped[1].get(image).equals(png));
  }
});
