/**
 * @file assessment-bank.js
 * @description Question bank and question generator of Unit 20.2: the 20 practice questions (PRA01)
 * and the questions the 5-question practice exam (EXAM01) is drawn from. Application layer: no DOM,
 * Canvas, storage or KaTeX code (Architecture-Enforcement.md). Every numeric answer, every worked
 * solution and every calculated number printed in a question comes from `src/physics/` and the shared
 * constants. There is no table of final answers (Dynamic-Quiz-System-Rules.md, "No Static Hardcoded
 * Answers"); the textbook answers appear only in tests/assessment.test.js as test fixtures.
 *
 * Bank (20 questions, 3 categories of 7 / 8 / 5, covering PART A–E)
 * ---------------------------------------------------------
 *   Category 1 "concept"      C1–C7  multiple choice              PART A, B, C, C, D, D, E
 *   Category 2 "calculation"  N1–N8  numeric                      PART C, D, D, E, E, E, E, E
 *   Category 3 "application"  A1–A5  choice ×2 + numeric ×3       PART B, C, E, D, C
 *   Provenance (IPST Physics Book 6, chapter 20): C1–C5 = "check your understanding 20.2" items 1–5,
 *   C6 = item 7, C7 = item 8 (pp.159–160); N1 = example 20.4, N2 = example 20.6, N3 = example 20.7,
 *   N4 = example 20.8, N5 = example 20.9 ข, N6–N8 = exercise 20.2 items 5, 6 ก and 7; A1 and A2 =
 *   end-of-chapter questions 6 and 10, A3 = end-of-chapter problem 9, A4 = the think-about-it box of
 *   p.147, A5 = end-of-chapter problem 7.
 *
 * Two modes
 * ---------
 *   standard  the fixed values of the textbook, options in the authored order.
 *   random    the numbers are drawn for one attempt from the student number R and an attempt
 *             seed B: for the k-th parameter with allowed values g[0..N-1],
 *                 index = (floor(u·N) + R·s_k) mod N,   u = seeded uniform(0,1) from B and the question id,
 *             s_k = 1, 2, 3, 5 for k = 0, 1, 2, 3. Multiple-choice options are shuffled with the same seed.
 *             A real isotope always keeps the half-life, the decay constant and the decay of the
 *             textbook: only the starting amount and the time change, or another isotope of the
 *             textbook is used. Where that would leave the answer unchanged (N3, N8), and in N7 and
 *             A3, the question is about an imaginary "element X" or "a radioactive element".
 *             The grids leave out the textbook's own answer, and the generator rejects any candidate
 *             that would accept it: the textbook answer is never accepted in random mode.
 *   Both are reproducible: the same (mode, R, B) always builds the same paper, so the displayed
 *   question, the answer check and the worked solution can never disagree.
 *
 * Safety constraints are checked per question. If a candidate fails, generation retries with a new
 * derived seed up to `maxGenerationRetries` times and then throws `QuestionGenerationError`; a question
 * is never shown half-generated and a generation failure is never scored as a wrong answer.
 *
 * Checking (Owner decision R2-D03)
 * --------------------------------
 *   Mass numbers and atomic numbers (N1, A5) have `tolerance: 0`: every digit must be right. The other
 *   numeric answers use ±3% (APP_CONFIG.numericAnswerTolerance). Multiple choice is exact. Every numeric
 *   question says how many figures to give; its unit is printed next to the answer box, so the learner
 *   types the number only. A question that needs e^x prints the value of e^x, as the textbook does.
 *   There is no question of the kind "how many throws until half the dice are left" (decision R2-D02).
 */

import { APP_CONFIG, ASSESSMENT_SETTINGS } from '../shared/config.js';
import { AVOGADRO_EXAMPLE, CURIE_BQ, LN2, SECONDS_PER_DAY } from '../shared/constants.js';
import {
  activity,
  curieToBq,
  decayConstantFromActivity,
  halfLifeFromLambda,
  lambdaFromHalfLife,
  nucleiFromMass,
  remainingExp,
  remainingHalvings,
  solveUnknownInDecay,
  timeForFraction
} from '../physics/decay.js';
import { elementOf } from '../physics/element-symbols.js';
import { getHalfLife } from '../physics/radiation-data.js';
import {
  DECAY_TH,
  TIME_UNIT_LATEX,
  decayEquationLatex,
  nuclearSymbolLatex,
  nucleusLatex,
  perTimeLatex,
  quantityLatex
} from './nuclide-format.js';
import { formatLatexSignificant, formatSignificant } from '../utils/format.js';
import { isWithinRelativeTolerance } from '../utils/numeric-answer.js';
import { createSeededRandom, hashSeed, randomIndex, seededShuffle } from '../utils/seeded-random.js';

/** The three categories of the practice bank, in display order. */
export const QUESTION_CATEGORIES = Object.freeze([
  Object.freeze({ id: 'concept', shortTh: 'แนวคิด', titleTh: 'หมวด 1 · แนวคิดเรื่องรังสี การสลาย และค่าคงตัวการสลาย' }),
  Object.freeze({ id: 'calculation', shortTh: 'การคำนวณ', titleTh: 'หมวด 2 · การคำนวณเลขอะตอม กัมมันตภาพ และครึ่งชีวิต' }),
  Object.freeze({ id: 'application', shortTh: 'การประยุกต์', titleTh: 'หมวด 3 · การประยุกต์และการวิเคราะห์' })
]);

/** Which lesson part a question belongs to. */
export const PART_LABELS = Object.freeze({
  A: 'PART A',
  B: 'PART B',
  C: 'PART C',
  D: 'PART D',
  E: 'PART E'
});

/** Thrown when no safe parameter set could be generated (never counted as a wrong answer). */
export class QuestionGenerationError extends Error {
  /**
   * @param {string} templateId
   * @param {number} retries - Regenerations that were tried after the first candidate.
   */
  constructor(templateId, retries) {
    super(`Question ${templateId} could not be generated safely after ${retries} retries`);
    this.name = 'QuestionGenerationError';
    this.templateId = templateId;
    this.retries = retries;
    this.code = 'GENERATION_FAILED';
    this.messageTh = 'ไม่สามารถสร้างโจทย์ข้อนี้ได้อย่างปลอดภัย โปรดแจ้งครูผู้สอนหรือเริ่มใหม่อีกครั้ง';
  }
}

// ---------------------------------------------------------------------------------------------
// Helpers shared by the templates (presentation and calls to the Physics Domain only)
// ---------------------------------------------------------------------------------------------

/** Inline-math wrapper used inside Thai sentences (rendered by KaTeX in the page). */
const math = (latex) => `\\(${latex}\\)`;

/** The half-life symbol of the textbook. */
const HALF_LIFE = 'T_{\\frac{1}{2}}';
const X_LATEX = '{}^{A}_{Z}\\text{X}';

/** Where the answer must be rounded; every numeric question ends with one of these. */
const ASK = Object.freeze({
  integer: 'ตอบเป็นจำนวนเต็ม',
  twoFigures: 'ตอบเป็นเลขนัยสำคัญ 2 ตัว',
  threeFigures: 'ตอบเป็นเลขนัยสำคัญ 3 ตัว',
  twoDecimals: 'ตอบเป็นทศนิยม 2 ตำแหน่ง',
  threeDecimals: 'ตอบเป็นทศนิยม 3 ตำแหน่ง'
});

/**
 * Isotopes whose half-life the textbook prints outside table 20.5 (value, unit and page).
 * The isotopes of table 20.5 come from `radiation-data.js`.
 */
const BOOK_HALF_LIVES = Object.freeze({
  'I-126': Object.freeze({ nameTh: 'ไอโอดีน-126', halfLife: 13.3, unit: 'day', unitTh: 'วัน' }), // example 20.9, p.157
  'P-32': Object.freeze({ nameTh: 'ฟอสฟอรัส-32', halfLife: 14, unit: 'day', unitTh: 'วัน' }), // exercise 20.2 item 5, p.160
  'Po-210': Object.freeze({ nameTh: 'พอโลเนียม-210', halfLife: 140, unit: 'day', unitTh: 'วัน' }), // exercise 20.2 item 8, p.160
  'I-125': Object.freeze({ nameTh: 'ไอโอดีน-125', halfLife: 60, unit: 'day', unitTh: 'วัน' }) // problem 18, p.215
});
const isotope = (id) => BOOK_HALF_LIVES[id] ?? getHalfLife(id);

/**
 * An activity with every digit it has (3 mCi is 1.11 × 10^8 Bq, not 1.1 × 10^8 Bq), so that a learner
 * who repeats the next step on a calculator gets the number that is printed there.
 */
function activityLatex(value, unitLatex) {
  const digits = [2, 3, 4].find((n) => Math.abs(Number(value.toPrecision(n)) / value - 1) < 1e-9) ?? 4;
  return quantityLatex(value, digits, unitLatex);
}

const timeLatex = (value, unit) => `${value}\\ ${TIME_UNIT_LATEX[unit]}`;

/** Decays printed in the textbook (pp.133–215) with the nucleus that N1 asks about. */
const DECAYS = Object.freeze({
  'Ra-226': Object.freeze({ kind: 'alpha', A: 226, Z: 88 }), // example 20.4
  'Po-218': Object.freeze({ kind: 'alpha', A: 218, Z: 84 }), // exercise 20.2 item 1 ก
  'Rn-220': Object.freeze({ kind: 'alpha', A: 220, Z: 86 }), // exercise 20.2 item 2 ข
  'Th-232': Object.freeze({ kind: 'alpha', A: 232, Z: 90 }), // figure 20.9, exercise 20.2 item 3
  'U-238': Object.freeze({ kind: 'alpha', A: 238, Z: 92 }), // figure 20.10
  'Pb-210': Object.freeze({ kind: 'betaMinus', A: 210, Z: 82 }), // figure 20.9, problem 4
  'C-14': Object.freeze({ kind: 'betaMinus', A: 14, Z: 6 }), // figure 20.11
  'Co-60': Object.freeze({ kind: 'betaMinus', A: 60, Z: 27 }), // end-of-chapter question 10
  'K-44': Object.freeze({ kind: 'betaMinus', A: 44, Z: 19 }), // problem 17
  'Au-198': Object.freeze({ kind: 'betaMinus', A: 198, Z: 79 }) // end-of-chapter question 9
});

/** The decays of end-of-chapter problem 7: from thorium-232 to the isotope of radon. */
const SERIES_DECAYS = Object.freeze(['alpha', 'betaMinus', 'betaMinus', 'alpha', 'alpha']);
const SERIES_SYMBOLS = Object.freeze(['Ra', 'Ac', 'X', 'Y', 'Rn']); // as the textbook prints them
const THORIUM = Object.freeze({ A: 232, Z: 90 });

/** Every nucleus of the series, calculated step by step from thorium-232. */
function thoriumSeries() {
  const members = [];
  let parent = THORIUM;
  for (const kind of SERIES_DECAYS) {
    parent = solveUnknownInDecay(kind, { parent });
    members.push({ kind, ...parent });
  }
  return members;
}

const SERIES_LATEX = [
  nucleusLatex(THORIUM),
  ...SERIES_DECAYS.map((kind, i) =>
    `\\xrightarrow{${kind === 'alpha' ? '\\alpha' : '\\beta'}} {}^{A_${i + 1}}_{Z_${i + 1}}\\text{${SERIES_SYMBOLS[i]}}`)
].join(' ');

/** Readings of a Geiger counter: `activities[i]` was measured at `times[i]`. */
const BOOK_READINGS = Object.freeze({
  times: Object.freeze([0, 2, 4, 6, 8, 10, 12]),
  activities: Object.freeze([116, 96, 80, 69, 58, 50, 44])
}); // problem 9, p.214

/** Readings of an imaginary element: A = A0·e^(−λt), rounded to whole counts, seven readings. */
function imaginedReadings(initial, halfLife) {
  const times = [0, 1, 2, 3, 4, 5, 6].map((i) => (i * halfLife) / 4);
  const lambda = lambdaFromHalfLife(halfLife);
  return { times, activities: times.map((t) => Math.round(remainingExp(initial, lambda, t))) };
}

/** The time at which the reading has fallen to half of the first reading. */
function timeOfHalfReading({ times, activities }) {
  const index = activities.indexOf(activities[0] / 2);
  return index < 0 ? Number.NaN : times[index];
}

// ---------------------------------------------------------------------------------------------
// Template definitions
// ---------------------------------------------------------------------------------------------

/**
 * Multiple-choice template. `options` are listed in the standard order; their ids stay with the
 * option content when random mode shuffles the display order.
 */
function choiceTemplate(def) {
  return Object.freeze({ type: 'choice', kind: 'concept', ...def });
}

/**
 * Numeric template. `grid` lists the allowed values of each random parameter. `tolerance: 0` marks a
 * whole number that must be exactly right; without it the default ±3% applies.
 */
function numericTemplate(def) {
  return Object.freeze({ type: 'numeric', kind: 'calculation', check: () => true, ...def });
}

const BOOK = 'หนังสือเรียน สสวท. ฟิสิกส์ เล่ม 6';

/** Provenance of a numeric question: its source, and what random mode changes. */
const provenance = (sourceTh, changeTh) => ({ mode }) => (mode === 'standard'
  ? `${BOOK} · ${sourceTh}`
  : `ดัดแปลงจาก${BOOK} · ${sourceTh} โดย${changeTh}`);

const TEMPLATES = Object.freeze([
  // ============================== Category 1 — concept ==============================
  choiceTemplate({
    id: 'C1', category: 'concept', part: 'A',
    provenanceTh: `PART A · ${BOOK} คำถามตรวจสอบความเข้าใจ 20.2 ข้อ 1 หน้า 159`,
    stemTh: 'ข้อใดคือความหมายของ "กัมมันตภาพรังสี"',
    options: [
      { id: 'a', textTh: 'วัตถุที่แผ่รังสีได้เองอย่างต่อเนื่อง' },
      { id: 'b', textTh: 'ปรากฏการณ์ที่ธาตุแผ่รังสีได้เอง' },
      { id: 'c', textTh: 'ไอโซโทปของธาตุที่สามารถแผ่รังสีได้เอง' },
      { id: 'd', textTh: 'อนุภาคความเร็วสูงหรือคลื่นแม่เหล็กไฟฟ้าความถี่สูงที่ออกจากแหล่งกำเนิด' }
    ],
    correctOptionId: 'b',
    explanationTh:
      'กัมมันตภาพรังสีเป็นคำนามที่หมายถึงปรากฏการณ์ที่ธาตุแผ่รังสีได้เอง ไม่ใช่ชื่อเรียกวัตถุ ส่วนไอโซโทปที่แผ่รังสีได้เองเรียกว่าไอโซโทปกัมมันตรังสี ' +
      'และอนุภาคความเร็วสูงหรือคลื่นแม่เหล็กไฟฟ้าความถี่สูงที่เคลื่อนที่ออกจากแหล่งกำเนิดคือรังสี'
  }),
  choiceTemplate({
    id: 'C2', category: 'concept', part: 'B',
    provenanceTh: `PART B · ${BOOK} คำถามตรวจสอบความเข้าใจ 20.2 ข้อ 2 หน้า 159 และตาราง 20.4 หน้า 136 · เชื่อมกับ SIM02`,
    stemTh: 'รังสีชนิดใดมีอำนาจทะลุผ่านน้อยที่สุด แต่ทำให้แก๊สแตกตัวเป็นไอออนได้ดีที่สุด',
    options: [
      { id: 'a', textTh: 'รังสีแกมมา' },
      { id: 'b', textTh: 'รังสีบีตา' },
      { id: 'c', textTh: 'รังสีแอลฟา' },
      { id: 'd', textTh: 'รังสีทั้งสามชนิดมีสมบัติทั้งสองข้อเท่ากัน' }
    ],
    correctOptionId: 'c',
    explanationTh:
      'จากตาราง 20.4 รังสีแอลฟาเคลื่อนที่ในอากาศได้เพียง 3–5 cm ซึ่งน้อยที่สุด แต่ทำให้อากาศแตกตัวเป็นไอออนได้ 2500 เท่าของรังสีแกมมา ซึ่งมากที่สุด ' +
      'ส่วนรังสีแกมมามีอำนาจทะลุผ่านมากที่สุด แต่ทำให้อากาศแตกตัวเป็นไอออนได้น้อยที่สุด'
  }),
  choiceTemplate({
    id: 'C3', category: 'concept', part: 'C',
    provenanceTh: `PART C · ${BOOK} คำถามตรวจสอบความเข้าใจ 20.2 ข้อ 3 หน้า 159`,
    stemTh: 'ธาตุกัมมันตรังสีชนิดหนึ่งสลายให้บีตาลบ เลขอะตอมและเลขมวลของธาตุใหม่เปลี่ยนไปจากธาตุเดิมอย่างไร',
    options: [
      { id: 'a', textTh: 'เลขอะตอมเพิ่มขึ้น 1 เลขมวลเท่าเดิม' },
      { id: 'b', textTh: 'เลขอะตอมลดลง 1 เลขมวลเท่าเดิม' },
      { id: 'c', textTh: 'เลขอะตอมลดลง 2 เลขมวลลดลง 4' },
      { id: 'd', textTh: 'เลขอะตอมเท่าเดิม เลขมวลลดลง 1' }
    ],
    correctOptionId: 'a',
    explanationTh:
      `ในการสลายให้บีตาลบ นิวตรอนในนิวเคลียสเปลี่ยนไปเป็นโปรตอน เลขอะตอมจึงเพิ่มขึ้น 1 แต่จำนวนนิวคลีออนเท่าเดิม ตามสมการ (20.5) ${math(decayEquationLatex('betaMinus', X_LATEX, '{}^{A}_{Z+1}\\text{Y}'))}`
  }),
  choiceTemplate({
    id: 'C4', category: 'concept', part: 'C',
    provenanceTh: `PART C · ${BOOK} คำถามตรวจสอบความเข้าใจ 20.2 ข้อ 4 หน้า 159`,
    stemTh: 'เมื่อนิวเคลียสของธาตุกัมมันตรังสีชนิดหนึ่งสลายให้แกมมาแล้ว นิวเคลียสนั้นเปลี่ยนแปลงอย่างไร',
    options: [
      { id: 'a', textTh: 'เลขมวลลดลง แต่เลขอะตอมคงเดิม' },
      { id: 'b', textTh: 'เลขอะตอมลดลง แต่เลขมวลคงเดิม' },
      { id: 'c', textTh: 'กลายเป็นนิวเคลียสของธาตุใหม่ที่เสถียรกว่าเดิม' },
      { id: 'd', textTh: 'มีระดับพลังงานลดลง โดยเลขมวลและเลขอะตอมคงเดิม' }
    ],
    correctOptionId: 'd',
    explanationTh:
      `รังสีแกมมาเป็นคลื่นแม่เหล็กไฟฟ้า การสลายให้แกมมาจึงไม่เปลี่ยนจำนวนโปรตอนและนิวตรอน นิวเคลียสเพียงเปลี่ยนจากสถานะกระตุ้นไปอยู่ในระดับพลังงานที่ต่ำกว่า ตามสมการ (20.7) ${math(decayEquationLatex('gamma', `${X_LATEX}^*`, X_LATEX))}`
  }),
  choiceTemplate({
    id: 'C5', category: 'concept', part: 'D',
    provenanceTh: `PART D · ${BOOK} คำถามตรวจสอบความเข้าใจ 20.2 ข้อ 5 หน้า 159`,
    stemTh: 'ข้อความใดเป็นธรรมชาติการสลายของธาตุและไอโซโทปกัมมันตรังสี',
    options: [
      { id: 'a', textTh: 'การเพิ่มอุณหภูมิทำให้อัตราการสลายเพิ่มขึ้น' },
      { id: 'b', textTh: 'เมื่อนิวเคลียสแม่สลายแล้ว นิวเคลียสลูกที่ได้ต้องเป็นนิวเคลียสที่เสถียรเสมอ' },
      { id: 'c', textTh: 'จำนวนนิวเคลียสที่สลายในหนึ่งหน่วยเวลาขึ้นอยู่กับจำนวนนิวเคลียสที่มีอยู่ในขณะนั้น' },
      { id: 'd', textTh: 'เราระบุได้ว่านิวเคลียสใดจะสลายในวินาทีถัดไป' }
    ],
    correctOptionId: 'c',
    explanationTh:
      `กัมมันตภาพเท่ากับ ${math('\\lambda N')} จึงขึ้นอยู่กับจำนวนนิวเคลียสที่มีอยู่ในขณะนั้น ส่วนข้ออื่นไม่ถูกต้อง เพราะการสลายไม่ขึ้นกับอุณหภูมิ ` +
      'นิวเคลียสลูกอาจเสถียรหรือสลายต่อไปได้อีก และการสลายเกิดขึ้นแบบสุ่ม'
  }),
  choiceTemplate({
    id: 'C6', category: 'concept', part: 'D',
    provenanceTh: `PART D · ${BOOK} คำถามตรวจสอบความเข้าใจ 20.2 ข้อ 7 หน้า 159 · เชื่อมกับ SIM01`,
    stemTh:
      'ถ้าเปรียบให้ลูกบาศก์ 6 หน้าเป็นนิวเคลียสกัมมันตรังสี และการหงายหน้าแต้มสีเปรียบได้กับการสลาย ค่าคงตัวการสลายเปรียบได้กับปริมาณใด',
    options: [
      { id: 'a', textTh: 'จำนวนลูกบาศก์ทั้งหมดที่ใช้ทอด' },
      { id: 'b', textTh: 'ความน่าจะเป็นที่ลูกบาศก์จะหงายหน้าแต้มสีในการทอดแต่ละครั้ง' },
      { id: 'c', textTh: 'จำนวนครั้งที่ทอดแล้วเหลือลูกบาศก์ครึ่งหนึ่ง' },
      { id: 'd', textTh: 'จำนวนลูกบาศก์ที่เหลือหลังการทอดแต่ละครั้ง' }
    ],
    correctOptionId: 'b',
    explanationTh:
      'ค่าคงตัวการสลายคือความน่าจะเป็นที่นิวเคลียสจะสลายในหนึ่งหน่วยเวลา จึงเปรียบได้กับความน่าจะเป็นที่ลูกบาศก์จะหงายหน้าแต้มสีในการทอดแต่ละครั้ง ' +
      'ส่วนจำนวนครั้งที่ทอดแล้วเหลือครึ่งหนึ่งเปรียบได้กับครึ่งชีวิต'
  }),
  choiceTemplate({
    id: 'C7', category: 'concept', part: 'E',
    provenanceTh: `PART E · ${BOOK} คำถามตรวจสอบความเข้าใจ 20.2 ข้อ 8 หน้า 160`,
    stemTh:
      'เริ่มต้นมีนิวเคลียสกัมมันตรังสี X และ Y อย่างละ 1 ล้านนิวเคลียส เมื่อเวลาผ่านไป 1 ชั่วโมง X เหลือ 550 000 นิวเคลียส ' +
      'ส่วน Y เหลือ 500 000 นิวเคลียส ข้อใดถูกต้อง',
    options: [
      { id: 'a', textTh: 'X มีค่าคงตัวการสลายมากกว่า เพราะเหลือนิวเคลียสมากกว่า' },
      { id: 'b', textTh: 'ค่าคงตัวการสลายเท่ากัน เพราะเริ่มต้นมีจำนวนนิวเคลียสเท่ากัน' },
      { id: 'c', textTh: 'เปรียบเทียบไม่ได้ เพราะการสลายเกิดขึ้นแบบสุ่ม' },
      { id: 'd', textTh: 'Y มีค่าคงตัวการสลายมากกว่า เพราะในเวลาเท่ากันสลายไปมากกว่า' }
    ],
    correctOptionId: 'd',
    explanationTh:
      'เริ่มต้นมีจำนวนเท่ากันและเวลาผ่านไปเท่ากัน Y สลายไป 500 000 นิวเคลียส ส่วน X สลายไป 450 000 นิวเคลียส ' +
      'ความน่าจะเป็นที่ Y จะสลายในหนึ่งหน่วยเวลาจึงมากกว่า แม้การสลายจะเป็นแบบสุ่ม แต่เมื่อมีนิวเคลียสจำนวนมากก็เปรียบเทียบได้'
  }),

  // ============================== Category 2 — calculation ==============================
  numericTemplate({
    id: 'N1', category: 'calculation', part: 'C', tolerance: 0,
    standard: Object.freeze({ decay: 'Ra-226' }),
    grid: Object.freeze({ decay: ['Po-218', 'Rn-220', 'Th-232', 'U-238', 'Pb-210', 'C-14', 'Co-60', 'K-44', 'Au-198'] }),
    provenanceTh: provenance('ตัวอย่าง 20.4 หน้า 142', 'ใช้การสลายอื่นที่มีในหนังสือเรียน'),
    unitLabel: '(เลขอะตอม Z)',
    build: ({ decay }) => {
      const { kind, A, Z } = DECAYS[decay];
      const daughter = solveUnknownInDecay(kind, { parent: { A, Z } });
      const emitted = kind === 'alpha' ? { A: 4, Z: 2 } : { A: 0, Z: -1 };
      const found = elementOf(daughter.Z);
      const parent = nucleusLatex({ A, Z });
      const signed = emitted.Z < 0 ? `(${emitted.Z})` : String(emitted.Z);
      return {
        stemTh: `จากสมการ${DECAY_TH[kind]} ${math(decayEquationLatex(kind, parent, X_LATEX))} จงหาเลขอะตอม (Z) ของนิวเคลียส X (${ASK.integer})`,
        expected: daughter.Z,
        expectedText: `Z = ${daughter.Z}`,
        solution: {
          given: [decayEquationLatex(kind, parent, X_LATEX)],
          steps: [
            { labelTh: 'ผลรวมของเลขอะตอมก่อนและหลังการสลายเท่ากัน', latex: `${Z} = Z + ${signed} \\quad\\Rightarrow\\quad Z = ${daughter.Z}` },
            { labelTh: 'ผลรวมของเลขมวลก่อนและหลังการสลายเท่ากัน', latex: `${A} = A + ${emitted.A} \\quad\\Rightarrow\\quad A = ${daughter.A}` },
            {
              labelTh: found.nameTh ? `ธาตุที่มีเลขอะตอม ${daughter.Z} คือ${found.nameTh}` : `ธาตุที่มีเลขอะตอม ${daughter.Z}`,
              latex: decayEquationLatex(kind, parent, nucleusLatex(daughter))
            }
          ],
          answerLatex: `Z = ${daughter.Z}`,
          notes: []
        }
      };
    }
  }),
  numericTemplate({
    id: 'N2', category: 'calculation', part: 'D',
    standard: Object.freeze({ nuclei: 2.5e12 }),
    grid: Object.freeze({ nuclei: [1.5e12, 2.0e12, 3.0e12, 3.5e12, 4.0e12, 4.5e12, 5.0e12, 5.5e12, 6.0e12] }),
    provenanceTh: provenance('ตัวอย่าง 20.6 หน้า 148', 'เปลี่ยนจำนวนนิวเคลียส'),
    unitLabel: 'kBq',
    build: ({ nuclei }) => {
      const lambda = 1.6e-6; // decay constant of Bi-210 printed in example 20.6
      const becquerels = activity(lambda, nuclei);
      const kilo = becquerels / 1000;
      const symbol = nucleusLatex({ A: 210, Z: 83 });
      // Printed as the textbook prints it, 4.0 × 10³ kBq: "4000" would hide the two significant figures.
      const thousands = (kilo / 1000).toFixed(1);
      const kiloLatex = `${thousands} \\times 10^{3}\\ \\text{kBq}`;
      return {
        stemTh:
          `${math(symbol)} มีค่าคงตัวการสลาย ${math(quantityLatex(lambda, 2))} ต่อวินาที ถ้าในขณะหนึ่งมี ${math(symbol)} ` +
          `จำนวน ${math(quantityLatex(nuclei, 2))} นิวเคลียส จงหากัมมันตภาพ ณ เวลานั้นในหน่วยกิโลเบ็กเคอเรล (${ASK.twoFigures})`,
        expected: kilo,
        expectedText: `${thousands} × 10³ kBq`,
        solution: {
          given: [`\\lambda = ${quantityLatex(lambda, 2, '\\text{s}^{-1}')}`, `N = ${quantityLatex(nuclei, 2)}`],
          steps: [
            {
              labelTh: 'กัมมันตภาพ ตามสมการ (20.8)',
              latex: `A = \\lambda N = (${quantityLatex(lambda, 2, '\\text{s}^{-1}')})(${quantityLatex(nuclei, 2)}) = ${activityLatex(becquerels, '\\text{Bq}')}`
            },
            { labelTh: 'เปลี่ยนหน่วยเป็นกิโลเบ็กเคอเรล', latex: `${activityLatex(becquerels, '\\text{Bq}')} = ${kiloLatex}` }
          ],
          answerLatex: `A = ${kiloLatex}`,
          notes: []
        }
      };
    }
  }),
  numericTemplate({
    id: 'N3', category: 'calculation', part: 'D',
    standard: Object.freeze({ molarMass: 214, mass: 3e-14, millicuries: 1, element: 'Pb-214' }),
    grid: Object.freeze({ molarMass: [100, 120, 150, 180, 200, 240], mass: [2e-14, 4e-14, 5e-14, 6e-14, 8e-14], millicuries: [1, 2, 3] }),
    provenanceTh: provenance('ตัวอย่าง 20.7 หน้า 149', 'เปลี่ยนเป็นธาตุสมมติ X และเปลี่ยนตัวเลข'),
    unitLabel: 'ต่อวินาที (s⁻¹)',
    build: ({ molarMass, mass, millicuries, element }) => {
      const nuclei = nucleiFromMass(mass, molarMass / 1000, AVOGADRO_EXAMPLE);
      const becquerels = curieToBq(millicuries / 1000);
      const lambda = decayConstantFromActivity(becquerels, nuclei);
      const nucleiLatex = quantityLatex(nuclei, element ? 3 : 4); // 8.44 × 10^10 as in the textbook; one more digit for element X
      const name = element ? math(nucleusLatex({ A: 214, Z: 82 })) : 'ธาตุกัมมันตรังสี X';
      return {
        stemTh:
          `${name} ปริมาณ ${math(quantityLatex(mass, 1))} กิโลกรัม มีกัมมันตภาพ ${millicuries} มิลลิคูรี จงหาค่าคงตัวการสลาย ` +
          `กำหนดให้ ${name} 1 โมล มีมวล ${molarMass} กรัม จำนวนอะตอม 1 โมลเท่ากับ ${math(quantityLatex(AVOGADRO_EXAMPLE, 5))} อะตอม ` +
          `และ ${math(`1\\ \\text{Ci} = ${quantityLatex(CURIE_BQ, 2, '\\text{Bq}')}`)} (${ASK.threeFigures})`,
        expected: lambda,
        decimals: 3,
        solution: {
          given: [
            `m = ${quantityLatex(mass, 1, '\\text{kg}')}`,
            `M = ${molarMass}\\ \\text{g/mol} = ${molarMass} \\times 10^{-3}\\ \\text{kg/mol}`,
            `A = ${millicuries}\\ \\text{mCi}`
          ],
          steps: [
            {
              labelTh: 'จำนวนนิวเคลียส',
              latex: `N = \\dfrac{(${quantityLatex(AVOGADRO_EXAMPLE, 5)})(${quantityLatex(mass, 1, '\\text{kg}')})}{${molarMass} \\times 10^{-3}\\ \\text{kg}} = ${nucleiLatex}`
            },
            { labelTh: 'เปลี่ยนหน่วยของกัมมันตภาพ', latex: `A = ${millicuries}\\ \\text{mCi} = ${activityLatex(becquerels, '\\text{Bq}')}` },
            {
              labelTh: 'ค่าคงตัวการสลาย ตามสมการ (20.8)',
              latex: `\\lambda = \\dfrac{A}{N} = \\dfrac{${activityLatex(becquerels, '\\text{s}^{-1}')}}{${nucleiLatex}} = ${quantityLatex(lambda, 3, '\\text{s}^{-1}')}`
            }
          ],
          answerLatex: `\\lambda = ${quantityLatex(lambda, 3, '\\text{s}^{-1}')}`,
          notes: element ? [] : [{ kind: 'info', textTh: 'ธาตุ X เป็นธาตุสมมติ ใช้ฝึกคำนวณเท่านั้น' }]
        }
      };
    }
  }),
  numericTemplate({
    id: 'N4', category: 'calculation', part: 'E',
    standard: Object.freeze({ id: 'Na-24', halvings: 5 }),
    grid: Object.freeze({ id: ['Na-24', 'I-131', 'S-35', 'Co-60', 'Cs-137', 'C-14'], halvings: [2, 3, 4, 6] }),
    provenanceTh: provenance('ตัวอย่าง 20.8 ข หน้า 156–157 และตาราง 20.5', 'เปลี่ยนไอโซโทปในตาราง 20.5 และเวลา'),
    unitLabel: 'เท่าของค่าเริ่มต้น',
    build: ({ id, halvings }) => {
      const item = isotope(id);
      const time = halvings * item.halfLife;
      const timeText = String(Number(time.toFixed(6)));
      const ratio = remainingHalvings(1, halvings);
      return {
        stemTh:
          `${item.nameTh} มีครึ่งชีวิต ${item.halfLife} ${item.unitTh} เมื่อเวลาผ่านไป ${timeText} ${item.unitTh} ` +
          `จะเหลือ${item.nameTh} เป็นกี่เท่าของค่าเริ่มต้น (${ASK.threeFigures})`,
        expected: ratio,
        decimals: 3,
        solution: {
          given: [`${HALF_LIFE} = ${timeLatex(item.halfLife, item.unit)}`, `t = ${timeLatex(timeText, item.unit)}`],
          steps: [
            {
              labelTh: 'เวลาเป็นกี่เท่าของครึ่งชีวิต',
              latex: `n = \\dfrac{t}{${HALF_LIFE}} = \\dfrac{${timeLatex(timeText, item.unit)}}{${timeLatex(item.halfLife, item.unit)}} = ${halvings}`
            },
            { labelTh: 'ปริมาณที่เหลือ', latex: `N = \\dfrac{N_0}{2^n} = \\dfrac{N_0}{2^{${halvings}}} = \\dfrac{N_0}{${2 ** halvings}} = (${quantityLatex(ratio, 3)})N_0` }
          ],
          answerLatex: `\\dfrac{N}{N_0} = ${quantityLatex(ratio, 3)}`,
          notes: []
        }
      };
    }
  }),
  numericTemplate({
    id: 'N5', category: 'calculation', part: 'E',
    standard: Object.freeze({ initial: 10, time: 20 }),
    grid: Object.freeze({ initial: [5, 8, 12, 15, 20], time: [5, 10, 15, 25, 30] }),
    provenanceTh: provenance('ตัวอย่าง 20.9 ข หน้า 157–158', 'เปลี่ยนมวลเริ่มต้นและเวลา'),
    unitLabel: 'กรัม (g)',
    build: ({ initial, time }) => {
      const item = isotope('I-126');
      // The textbook rounds λ to three figures before it multiplies by t, so e^x is given for that product.
      const lambda = Number(lambdaFromHalfLife(item.halfLife).toPrecision(3));
      const exponent = Number((lambda * time).toFixed(4));
      // The learner multiplies by the printed value of e^x, so the answer uses that same value.
      const factor = Number(remainingExp(1, lambda, time).toFixed(3));
      const mass = initial * factor;
      const massText = (Math.round((initial * Math.round(factor * 1000)) / 10) / 100).toFixed(2); // 3.855 → 3.86, as by hand
      const givenFactor = `e^{-${exponent}} = ${factor.toFixed(3)}`;
      return {
        stemTh:
          `${item.nameTh} มีครึ่งชีวิต ${item.halfLife} วัน ถ้าในขณะหนึ่งมีมวล ${initial} กรัม เมื่อเวลาผ่านไป ${time} วัน ` +
          `จะมี${item.nameTh} เหลืออยู่กี่กรัม กำหนด ${math('\\ln 2 = 0.693')} และ ${math(givenFactor)} (${ASK.twoDecimals})`,
        expected: mass,
        expectedText: `${massText} กรัม`,
        solution: {
          given: [`${HALF_LIFE} = ${timeLatex(item.halfLife, 'day')}`, `m_0 = ${initial}\\ \\text{g}`, `t = ${timeLatex(time, 'day')}`, givenFactor],
          steps: [
            {
              labelTh: 'ค่าคงตัวการสลาย ตามสมการ (20.10b)',
              latex: `\\lambda = \\dfrac{${LN2}}{${HALF_LIFE}} = \\dfrac{${LN2}}{${timeLatex(item.halfLife, 'day')}} = ${lambda}\\ ${perTimeLatex('day')}`
            },
            { labelTh: 'เลขชี้กำลัง', latex: `\\lambda t = (${lambda}\\ ${perTimeLatex('day')})(${timeLatex(time, 'day')}) = ${exponent}` },
            {
              labelTh: 'มวลที่เหลือ ตามสมการ (20.9c)',
              latex: `m = m_0 e^{-\\lambda t} = (${initial}\\ \\text{g})e^{-${exponent}} = (${initial}\\ \\text{g})(${factor.toFixed(3)}) = ${massText}\\ \\text{g}`
            }
          ],
          answerLatex: `m = ${massText}\\ \\text{g}`,
          notes: []
        }
      };
    }
  }),
  numericTemplate({
    id: 'N6', category: 'calculation', part: 'E',
    standard: Object.freeze({ id: 'P-32', halvings: 2 }),
    grid: Object.freeze({ id: ['P-32', 'I-125', 'Po-210', 'I-131', 'S-35'], halvings: [1, 2, 3, 4] }),
    check: ({ id, halvings }) => !(id === 'P-32' && halvings === 2),
    provenanceTh: provenance('แบบฝึกหัด 20.2 ข้อ 5 หน้า 160', 'เปลี่ยนไอโซโทป (ครึ่งชีวิตตามหนังสือเรียน) และปริมาณที่เหลือ'),
    unitLabel: 'วัน',
    build: ({ id, halvings }) => {
      const item = isotope(id);
      const fraction = remainingHalvings(1, halvings);
      const { time } = timeForFraction(item.halfLife, fraction);
      const percent = fraction * 100;
      return {
        stemTh:
          `${item.nameTh} มีครึ่งชีวิต ${item.halfLife} วัน จะใช้เวลานานเท่าใด จึงจะเหลือ${item.nameTh} ร้อยละ ${percent} ของปริมาณเดิม (${ASK.integer})`,
        expected: time,
        expectedText: `${time} วัน`,
        solution: {
          given: [`${HALF_LIFE} = ${timeLatex(item.halfLife, 'day')}`, `\\dfrac{N}{N_0} = \\dfrac{${percent}}{100}`],
          steps: [
            { labelTh: 'เขียนปริมาณที่เหลือในรูปของ 2 ยกกำลัง', latex: `\\dfrac{N}{N_0} = \\dfrac{${percent}}{100} = \\dfrac{1}{${2 ** halvings}} = \\dfrac{1}{2^{${halvings}}} \\quad\\Rightarrow\\quad n = ${halvings}` },
            { labelTh: 'เวลาที่ใช้', latex: `t = n${HALF_LIFE} = ${halvings}(${timeLatex(item.halfLife, 'day')}) = ${timeLatex(time, 'day')}` }
          ],
          answerLatex: `t = ${timeLatex(time, 'day')}`,
          notes: []
        }
      };
    }
  }),
  numericTemplate({
    id: 'N7', category: 'calculation', part: 'E',
    standard: Object.freeze({ initial: 8.0e20, halfLife: 10, halvings: 1 }),
    grid: Object.freeze({ initial: [3.2e20, 4.8e20, 6.4e20, 9.6e20], halfLife: [5, 12, 15, 20], halvings: [1, 2, 3] }),
    provenanceTh: provenance('แบบฝึกหัด 20.2 ข้อ 6 ก หน้า 160', 'เปลี่ยนครึ่งชีวิตของธาตุสมมติ จำนวนเริ่มต้น และเวลา'),
    unitLabel: 'นิวเคลียส',
    build: ({ initial, halfLife, halvings }) => {
      const time = halvings * halfLife;
      const left = remainingHalvings(initial, halvings);
      const decayed = initial - left;
      return {
        stemTh:
          `ธาตุกัมมันตรังสีชนิดหนึ่งมีครึ่งชีวิต ${halfLife} นาที มีจำนวนนิวเคลียสเริ่มต้น ${math(quantityLatex(initial, 2))} นิวเคลียส ` +
          `เมื่อเวลาผ่านไป ${time} นาที มีนิวเคลียสสลายไปกี่นิวเคลียส (${ASK.twoFigures})`,
        expected: decayed,
        decimals: 2,
        solution: {
          given: [`N_0 = ${quantityLatex(initial, 2)}`, `${HALF_LIFE} = ${timeLatex(halfLife, 'min')}`, `t = ${timeLatex(time, 'min')}`],
          steps: [
            { labelTh: 'เวลาเป็นกี่เท่าของครึ่งชีวิต', latex: `n = \\dfrac{${timeLatex(time, 'min')}}{${timeLatex(halfLife, 'min')}} = ${halvings}` },
            { labelTh: 'จำนวนนิวเคลียสที่เหลือ', latex: `N = \\dfrac{N_0}{2^{${halvings}}} = \\dfrac{${quantityLatex(initial, 2)}}{${2 ** halvings}} = ${quantityLatex(left, 2)}` },
            { labelTh: 'จำนวนนิวเคลียสที่สลายไป', latex: `N_0 - N = ${quantityLatex(initial, 2)} - ${quantityLatex(left, 2)} = ${quantityLatex(decayed, 2)}` }
          ],
          answerLatex: `N_0 - N = ${quantityLatex(decayed, 2)}\\ \\text{nuclei}`,
          notes: []
        }
      };
    }
  }),
  numericTemplate({
    id: 'N8', category: 'calculation', part: 'E',
    standard: Object.freeze({ nuclei: 3.69e10, microcuries: 1, element: 'I-131' }),
    grid: Object.freeze({ nuclei: [2.4e10, 4.8e10, 6.2e10, 7.5e10, 9.0e10], microcuries: [1, 2, 4] }),
    provenanceTh: provenance('แบบฝึกหัด 20.2 ข้อ 7 หน้า 160', 'เปลี่ยนเป็นธาตุสมมติ X และเปลี่ยนตัวเลข'),
    unitLabel: 'วัน',
    build: ({ nuclei, microcuries, element }) => {
      const becquerels = curieToBq(microcuries / 1e6);
      const lambda = decayConstantFromActivity(becquerels, nuclei);
      const seconds = halfLifeFromLambda(lambda);
      const days = seconds / SECONDS_PER_DAY;
      const name = element ? `ไอโอดีน-131 (${math(nuclearSymbolLatex({ symbol: 'I', Z: 53, A: 131 }))}) ` : 'ธาตุกัมมันตรังสี X ';
      return {
        stemTh:
          `${name}มีจำนวนนิวเคลียสเริ่มต้น ${math(quantityLatex(nuclei, 3))} นิวเคลียส และมีกัมมันตภาพ ${microcuries} ไมโครคูรี จงหาครึ่งชีวิตในหน่วยวัน ` +
          `กำหนด ${math(`1\\ \\text{Ci} = ${quantityLatex(CURIE_BQ, 2, '\\text{Bq}')}`)}, ${math(`\\ln 2 = ${LN2}`)} และ 1 วัน เท่ากับ ${SECONDS_PER_DAY} วินาที (${ASK.threeFigures})`,
        expected: days,
        decimals: 3,
        solution: {
          given: [`N = ${quantityLatex(nuclei, 3)}`, `A = ${microcuries}\\ \\mu\\text{Ci} = ${activityLatex(becquerels, '\\text{Bq}')}`],
          steps: [
            { labelTh: 'ค่าคงตัวการสลาย ตามสมการ (20.8)', latex: '\\lambda = \\dfrac{A}{N}' },
            {
              labelTh: 'ครึ่งชีวิต ตามสมการ (20.10b)',
              latex: `${HALF_LIFE} = \\dfrac{${LN2}}{\\lambda} = \\dfrac{${LN2}N}{A} = \\dfrac{(${LN2})(${quantityLatex(nuclei, 3)})}{${activityLatex(becquerels, '\\text{s}^{-1}')}} = ${quantityLatex(seconds, 4, '\\text{s}')}`
            },
            { labelTh: 'เปลี่ยนหน่วยเป็นวัน', latex: `${HALF_LIFE} = \\dfrac{${quantityLatex(seconds, 4, '\\text{s}')}}{${SECONDS_PER_DAY}\\ \\text{s/day}} = ${quantityLatex(days, 3, '\\text{day}')}` }
          ],
          answerLatex: `${HALF_LIFE} = ${quantityLatex(days, 3, '\\text{day}')}`,
          notes: element ? [] : [{ kind: 'info', textTh: 'ธาตุ X เป็นธาตุสมมติ ใช้ฝึกคำนวณเท่านั้น' }]
        }
      };
    }
  }),

  // ============================== Category 3 — application ==============================
  choiceTemplate({
    id: 'A1', category: 'application', part: 'B',
    provenanceTh: `PART B · ${BOOK} คำถามท้ายบทที่ 20 ข้อ 6 หน้า 209 · เชื่อมกับ SIM02`,
    stemTh:
      'ธาตุกัมมันตรังสี 3 ชนิดอยู่ในกล่องตะกั่ว 3 กล่อง แต่ละกล่องแผ่รังสีเพียงชนิดเดียว รังสีจากกล่อง 1 ผ่านกระดาษได้และไม่เบนในสนามแม่เหล็ก ' +
      'รังสีจากกล่อง 2 ผ่านกระดาษไม่ได้และเบนในสนามแม่เหล็ก รังสีจากกล่อง 3 ผ่านกระดาษได้และเบนในสนามแม่เหล็ก กล่อง 1, 2 และ 3 แผ่รังสีชนิดใดตามลำดับ',
    options: [
      { id: 'a', textTh: 'แกมมา แอลฟา บีตา' },
      { id: 'b', textTh: 'แกมมา บีตา แอลฟา' },
      { id: 'c', textTh: 'แอลฟา บีตา แกมมา' },
      { id: 'd', textTh: 'บีตา แอลฟา แกมมา' }
    ],
    correctOptionId: 'a',
    explanationTh:
      'รังสีแกมมาเป็นกลางทางไฟฟ้าจึงไม่เบนในสนามแม่เหล็ก (กล่อง 1) รังสีแอลฟาเบนในสนามแม่เหล็กแต่ไม่ทะลุผ่านกระดาษ (กล่อง 2) ' +
      'ส่วนรังสีบีตาเบนในสนามแม่เหล็กและทะลุผ่านกระดาษได้ (กล่อง 3)'
  }),
  choiceTemplate({
    id: 'A2', category: 'application', part: 'C',
    provenanceTh: `PART C · ${BOOK} คำถามท้ายบทที่ 20 ข้อ 10 หน้า 210`,
    stemTh:
      `โรงพยาบาลใช้โคบอลต์-60 (${math(nucleusLatex({ A: 60, Z: 27 }))}) ในการฉายรังสียับยั้งเซลล์มะเร็ง เมื่อโคบอลต์-60 แผ่รังสีแล้วจะกลายเป็นนิกเกิล-60 ` +
      `(${math(nucleusLatex({ A: 60, Z: 28 }))}) ซึ่งแผ่รังสีแกมมาต่อไปอีก โคบอลต์-60 สลายไปเป็นนิกเกิล-60 โดยการสลายแบบใด`,
    options: [
      { id: 'a', textTh: 'การสลายให้แอลฟา เพราะได้ธาตุใหม่' },
      { id: 'b', textTh: 'การสลายให้บีตาบวก เพราะเลขอะตอมเปลี่ยนไป 1' },
      { id: 'c', textTh: 'การสลายให้บีตาลบ เพราะเลขมวลเท่าเดิมและเลขอะตอมเพิ่มขึ้น 1' },
      { id: 'd', textTh: 'การสลายให้แกมมา เพราะเลขมวลเท่าเดิม' }
    ],
    correctOptionId: 'c',
    explanationTh:
      `เลขมวลเท่าเดิม (60) และเลขอะตอมเพิ่มขึ้นจาก 27 เป็น 28 จึงเป็นการสลายให้บีตาลบ ${math(decayEquationLatex('betaMinus', nucleusLatex({ A: 60, Z: 27 }), nucleusLatex({ A: 60, Z: 28 }, { excited: true })))} ` +
      'จากนั้นนิกเกิล-60 ที่อยู่ในสถานะกระตุ้นจึงสลายให้แกมมา'
  }),
  numericTemplate({
    id: 'A3', category: 'application', part: 'E',
    standard: Object.freeze({ source: 'book' }),
    grid: Object.freeze({ initial: [80, 96, 120, 144, 160, 200], halfLife: [4, 12, 16, 20] }),
    provenanceTh: provenance('ปัญหาท้ายบทที่ 20 ข้อ 9 หน้า 214', 'เปลี่ยนเป็นข้อมูลของธาตุสมมติ'),
    unitLabel: 'นาที',
    build: ({ source, initial, halfLife }) => {
      const readings = source === 'book' ? BOOK_READINGS : imaginedReadings(initial, halfLife);
      const found = timeOfHalfReading(readings);
      const first = readings.activities[0];
      return {
        stemTh:
          `ในการทดลองหาครึ่งชีวิตของธาตุกัมมันตรังสีชนิดหนึ่งด้วยเครื่องนับไกเกอร์ ที่เวลา ${readings.times.join(', ')} นาที ` +
          `วัดกัมมันตภาพได้ ${readings.activities.join(', ')} ต่อวินาที ตามลำดับ ครึ่งชีวิตของธาตุนี้มีค่าประมาณกี่นาที (${ASK.integer})`,
        expected: found,
        expectedText: `${found} นาที`,
        solution: {
          given: [`A_0 = ${first}\\ \\text{s}^{-1}`],
          steps: [
            { labelTh: 'ครึ่งหนึ่งของกัมมันตภาพเริ่มต้น', latex: `\\dfrac{A_0}{2} = \\dfrac{${first}\\ \\text{s}^{-1}}{2} = ${first / 2}\\ \\text{s}^{-1}` },
            { labelTh: `อ่านเวลาที่วัดกัมมันตภาพได้ ${first / 2} ต่อวินาที`, latex: `t = ${timeLatex(found, 'min')} = ${HALF_LIFE}` }
          ],
          answerLatex: `${HALF_LIFE} \\approx ${timeLatex(found, 'min')}`,
          notes: [{ kind: 'info', textTh: 'กัมมันตภาพและจำนวนนิวเคลียสลดลงด้วยสัดส่วนเดียวกัน จึงใช้กัมมันตภาพหาครึ่งชีวิตได้' }]
        }
      };
    }
  }),
  numericTemplate({
    id: 'A4', category: 'application', part: 'D',
    standard: Object.freeze({ faces: 20, painted: 1 }),
    grid: Object.freeze({ faces: [6, 8, 10, 12], painted: [1, 2, 3] }),
    provenanceTh: provenance('ชวนคิด หน้า 147', 'เปลี่ยนจำนวนหน้าและจำนวนหน้าที่แต้มสี'),
    unitLabel: '(ไม่มีหน่วย)',
    build: ({ faces, painted }) => {
      const probability = painted / faces;
      const latex = `\\dfrac{${painted}}{${faces}}`;
      const value = formatLatexSignificant(probability, 3);
      return {
        stemTh:
          `ลูกเหลี่ยม ${faces} หน้า แต่ละหน้ามีโอกาสหงายได้เท่า ๆ กัน และมีหน้าที่แต้มสีไว้ ${painted} หน้า ` +
          `ความน่าจะเป็นที่ลูกเหลี่ยมนี้จะหงายหน้าที่แต้มสีในการทอดหนึ่งครั้งเป็นเท่าใด (${ASK.threeDecimals} หรือพิมพ์เป็นเศษส่วน)`,
        expected: probability,
        expectedText: `${painted}/${faces} หรือ ${probability.toFixed(3)}`,
        solution: {
          given: [`\\text{faces} = ${faces}`, `\\text{painted faces} = ${painted}`],
          steps: [
            { labelTh: 'ความน่าจะเป็น = จำนวนหน้าที่แต้มสี ÷ จำนวนหน้าทั้งหมด', latex: `${latex} = ${value}` },
            { labelTh: 'ค่านี้เปรียบได้กับค่าคงตัวการสลาย คือความน่าจะเป็นที่นิวเคลียสจะสลายในหนึ่งหน่วยเวลา', latex: `\\lambda \\leftrightarrow ${latex}` }
          ],
          answerLatex: `${latex} = ${value}`,
          notes: []
        }
      };
    }
  }),
  numericTemplate({
    id: 'A5', category: 'application', part: 'C', tolerance: 0,
    standard: Object.freeze({ target: 'A5' }),
    grid: Object.freeze({ target: ['A1', 'Z2', 'A3', 'Z3', 'A4', 'Z4', 'Z5'] }),
    provenanceTh: provenance('ปัญหาท้ายบทที่ 20 ข้อ 7 หน้า 213', 'ถามค่าอื่นในอนุกรมเดียวกัน'),
    unitLabel: '(จำนวนเต็ม)',
    build: ({ target }) => {
      const members = thoriumSeries();
      const isMass = target.startsWith('A');
      const position = Number(target.slice(1));
      const expected = members[position - 1][isMass ? 'A' : 'Z'];
      const label = `${isMass ? 'A' : 'Z'}_${position}`;
      const steps = members.slice(0, position).map(({ kind, A, Z }, i) => {
        const before = i === 0 ? THORIUM : members[i - 1];
        const change = kind === 'alpha' ? { A: '- 4', Z: '- 2' } : { A: '+ 0', Z: '+ 1' };
        return {
          labelTh: `ขั้นที่ ${i + 1} ${DECAY_TH[kind]}`,
          latex: `A_${i + 1} = ${before.A} ${change.A} = ${A},\\quad Z_${i + 1} = ${before.Z} ${change.Z} = ${Z}`
        };
      });
      return {
        stemTh:
          `บางส่วนของอนุกรมการสลายของทอเรียม-232 เป็นดังนี้ ${math(SERIES_LATEX)} (${math('\\beta')} คือบีตาลบ) ` +
          `จงหา${isMass ? 'เลขมวล' : 'เลขอะตอม'} ${math(label)} (${ASK.integer})`,
        expected,
        expectedText: `${isMass ? 'เลขมวล' : 'เลขอะตอม'} = ${expected}`,
        solution: {
          given: ['\\alpha:\\ A - 4,\\ Z - 2', '\\beta^-:\\ A,\\ Z + 1'],
          steps: [...steps, { labelTh: 'อนุกรมส่วนนี้เมื่อเติมครบทุกค่า', latex: [nucleusLatex(THORIUM), ...members.map((m) => nucleusLatex(m))].join(' \\rightarrow ') }],
          answerLatex: `${label} = ${expected}`,
          notes: [
            { kind: 'info', textTh: `X เป็นไอโซโทปของ${elementOf(members[2].Z).nameTh} และ Y เป็นไอโซโทปของ${elementOf(members[3].Z).nameTh}` }
          ]
        }
      };
    }
  })
]);

// ---------------------------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------------------------

const TEMPLATE_BY_ID = new Map(TEMPLATES.map((template) => [template.id, template]));

/** Strides that make the student number R modify the k-th generated parameter. */
const STUDENT_STRIDES = Object.freeze([1, 2, 3, 5]);

/** The ids of all templates in practice order (C1…C7, N1…N8, A1…A5). */
export const PRACTICE_TEMPLATE_IDS = Object.freeze(TEMPLATES.map((template) => template.id));

/**
 * @param {string} id
 * @returns {{ id: string, category: string, kind: 'concept'|'calculation', type: 'choice'|'numeric', part: string }}
 * @throws {RangeError} For an unknown id.
 */
export function describeTemplate(id) {
  const template = TEMPLATE_BY_ID.get(id);
  if (!template) throw new RangeError(`Unknown question template: "${id}"`);
  return Object.freeze({
    id: template.id,
    category: template.category,
    kind: template.kind,
    type: template.type,
    part: template.part
  });
}

/** @returns {ReturnType<typeof describeTemplate>[]} All 20 templates, in practice order. */
export function listTemplates() {
  return TEMPLATES.map((template) => describeTemplate(template.id));
}

/** The textbook answers, calculated once per template (never stored as a table in the source). */
const STANDARD_ANSWERS = new Map();
function standardAnswerOf(template) {
  if (!STANDARD_ANSWERS.has(template.id)) {
    STANDARD_ANSWERS.set(template.id, template.build({ ...template.standard }).expected);
  }
  return STANDARD_ANSWERS.get(template.id);
}

/** Relative tolerance of one question: its own value, or the ±3% default (decision R2-D03). */
const toleranceOf = (template) => template.tolerance ?? APP_CONFIG.numericAnswerTolerance;

/** True when the textbook answer would be accepted for these random parameters (it could be passed by memory). */
function acceptsStandardAnswer(template, params) {
  return isWithinRelativeTolerance(standardAnswerOf(template), template.build(params).expected, toleranceOf(template));
}

/**
 * Generate the random-mode parameters of one template for one attempt.
 * @param {typeof TEMPLATES[number]} template
 * @param {number} studentNumber - R, already validated.
 * @param {number} seed - Attempt seed B.
 * @returns {Record<string, number|string>}
 * @throws {QuestionGenerationError} When no candidate passes the safety check.
 */
function generateRandomParams(template, studentNumber, seed) {
  const keys = Object.keys(template.grid);
  const retries = ASSESSMENT_SETTINGS.maxGenerationRetries;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const random = createSeededRandom(hashSeed(seed, template.id, attempt));
    const params = {};
    keys.forEach((key, k) => {
      const values = template.grid[key];
      const base = randomIndex(random, values.length);
      params[key] = values[(base + studentNumber * STUDENT_STRIDES[k]) % values.length];
    });
    if (template.check(params) && !acceptsStandardAnswer(template, params)) return params;
  }
  throw new QuestionGenerationError(template.id, retries);
}

/**
 * A limit of the accepted range with three significant figures (or every digit before the decimal
 * point of a number below 10 000), rounded INWARDS: a limit shown to the learner is always accepted.
 * @param {number} value
 * @param {1|-1} inwards - +1 for the lower limit, -1 for the upper limit.
 */
function formatRangeLimit(value, inwards) {
  const exponent = Math.floor(Math.log10(value));
  const figures = exponent >= 3 && exponent < 4 ? 4 : 3;
  let shown = Number(value.toPrecision(figures));
  if (inwards * (shown - value) < -1e-9 * value) shown += inwards * 10 ** (exponent - figures + 1);
  return formatSignificant(shown, figures);
}

/** @returns {string} Accepted answer range, such as "3.43 – 3.64 กรัม (g)", or the exact value when every digit counts. */
function acceptedRangeText(expected, tolerance, unitLabel) {
  if (tolerance === 0) return String(expected);
  const low = formatRangeLimit(expected * (1 - tolerance), 1);
  const high = formatRangeLimit(expected * (1 + tolerance), -1);
  return `${low} – ${high} ${unitLabel}`;
}

/**
 * Build one question.
 * @param {string} templateId - One of PRACTICE_TEMPLATE_IDS.
 * @param {{ mode: 'standard'|'random', studentNumber?: number, seed?: number }} context
 *   `studentNumber` (1–40) and `seed` are required in random mode and ignored in standard mode.
 * @returns {Readonly<object>} A question, see the file header; numeric ones carry `expected`,
 *   `tolerance`, `unitLabel`, `expectedText`, `acceptedRangeText` and `solution`; choice ones carry
 *   `options` (display order), `correctOptionId` and `explanationTh`.
 * @throws {RangeError|TypeError|QuestionGenerationError}
 */
export function buildQuestion(templateId, { mode, studentNumber, seed } = {}) {
  const template = TEMPLATE_BY_ID.get(templateId);
  if (!template) throw new RangeError(`Unknown question template: "${templateId}"`);
  if (mode !== 'standard' && mode !== 'random') {
    throw new RangeError(`mode must be "standard" or "random" (received: ${String(mode)})`);
  }
  if (mode === 'random') {
    const { min, max } = ASSESSMENT_SETTINGS.studentNumberRange;
    if (!Number.isInteger(studentNumber) || studentNumber < min || studentNumber > max) {
      throw new RangeError(`studentNumber must be an integer from ${min} to ${max} (received: ${String(studentNumber)})`);
    }
    if (!Number.isInteger(seed)) throw new TypeError(`seed must be an integer (received: ${String(seed)})`);
  }

  const base = {
    id: template.id,
    category: template.category,
    kind: template.kind,
    type: template.type,
    part: template.part,
    mode
  };

  if (template.type === 'choice') {
    const options = mode === 'random'
      ? seededShuffle(template.options, createSeededRandom(hashSeed(seed, template.id, 'options')))
      : [...template.options];
    return Object.freeze({
      ...base,
      provenanceTh: template.provenanceTh,
      stemTh: template.stemTh,
      options: Object.freeze(options.map((option) => Object.freeze({ ...option }))),
      correctOptionId: template.correctOptionId,
      explanationTh: template.explanationTh,
      params: Object.freeze({})
    });
  }

  const params = mode === 'standard' ? { ...template.standard } : generateRandomParams(template, studentNumber, seed);
  const built = template.build(params);
  const tolerance = toleranceOf(template);
  const decimals = built.decimals;
  return Object.freeze({
    ...base,
    provenanceTh: template.provenanceTh({ mode }),
    stemTh: built.stemTh,
    unitLabel: template.unitLabel,
    expected: built.expected,
    tolerance,
    expectedText: built.expectedText ?? `${formatSignificant(built.expected, decimals)} ${template.unitLabel}`,
    acceptedRangeText: acceptedRangeText(built.expected, tolerance, template.unitLabel),
    solution: Object.freeze(built.solution),
    params: Object.freeze({ ...params })
  });
}

/**
 * The 20 practice questions in order (category 1, then 2, then 3).
 * @param {{ mode: 'standard'|'random', studentNumber?: number, seed?: number }} context
 * @returns {Readonly<object>[]}
 */
export function buildPracticePaper(context) {
  return PRACTICE_TEMPLATE_IDS.map((id) => buildQuestion(id, context));
}

/**
 * The questions of one practice exam: 3 concept + 2 calculation questions drawn from the bank with a
 * seeded shuffle, concept questions first. The numbers are generated in random mode.
 * @param {{ studentNumber: number, seed: number }} context
 * @returns {Readonly<object>[]} Exactly `examConceptQuestions + examCalculationQuestions` questions.
 */
export function buildExamPaper({ studentNumber, seed }) {
  const concept = TEMPLATES.filter((template) => template.kind === 'concept').map((template) => template.id);
  const calculation = TEMPLATES.filter((template) => template.kind === 'calculation').map((template) => template.id);
  const pick = (pool, label, count) =>
    seededShuffle(pool, createSeededRandom(hashSeed(seed, 'exam', label))).slice(0, count);

  const ids = [
    ...pick(concept, 'concept', ASSESSMENT_SETTINGS.examConceptQuestions),
    ...pick(calculation, 'calculation', ASSESSMENT_SETTINGS.examCalculationQuestions)
  ];
  return ids.map((id) => buildQuestion(id, { mode: 'random', studentNumber, seed }));
}
