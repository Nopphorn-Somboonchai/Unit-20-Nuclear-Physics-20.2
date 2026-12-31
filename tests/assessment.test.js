/**
 * @file assessment.test.js
 * @description Tests for P03 — PRA01 (practice) and EXAM01 (timed practice exam) without a browser:
 *  - utils: seeded random numbers, numeric answer parsing, the ±3% tolerance and exact answers;
 *  - rules: identity validation (reject, never clamp), answer checking, scoring (2 points each, pass at 6);
 *  - bank: 20 questions in 3 categories, standard values match the textbook, random mode is
 *    deterministic per attempt and recomputed from the formulas (no answer tables);
 *  - practice session: checking, retrying, progress;
 *  - exam: 5 questions / 10 points / 15 minutes, timing derived from the start time, recovery,
 *    tampered records, and the saved result against the Physics Learning Standard schema.
 * Run with: node tests/assessment.test.js
 */

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { run, assert, assertClose, assertThrows } from './helpers/harness.js';
import { APP_CONFIG, ASSESSMENT_SETTINGS } from '../src/shared/config.js';
import { HALF_LIVES, getHalfLife } from '../src/physics/radiation-data.js';
import { createSeededRandom, hashSeed, randomIndex, seededShuffle } from '../src/utils/seeded-random.js';
import { parseNumericAnswer, isWithinRelativeTolerance } from '../src/utils/numeric-answer.js';
import {
  PRACTICE_TEMPLATE_IDS,
  QUESTION_CATEGORIES,
  QuestionGenerationError,
  buildExamPaper,
  buildPracticePaper,
  buildQuestion,
  describeTemplate,
  listTemplates
} from '../src/application/assessment-bank.js';
import {
  formatAttemptCode,
  gradeAnswer,
  scorePaper,
  validateClassroom,
  validateFullName,
  validateLearner,
  validateStudentNumber
} from '../src/application/assessment-rules.js';
import { PracticeSession } from '../src/application/practice-session.js';
import {
  ASSESSMENT_STATUS,
  AssessmentInputError,
  EXAM_RULES,
  TimedAssessment
} from '../src/application/timed-assessment.js';
import { LocalStorageAdapter } from '../src/adapters/storage/local-storage.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA = JSON.parse(
  readFileSync(
    join(ROOT, '.agents', 'skills', 'physics-learning-standard', 'references', 'schemas', 'assessment-session.schema.json'),
    'utf8'
  )
);

const STUDENT_NUMBERS = Array.from({ length: 40 }, (_, i) => i + 1);
const SEEDS = [1, 7, 12345, 987654321, 0xdeadbeef, 0xffffffff];
const T0 = 1_700_000_000_000;
const MINUTE = 60_000;
const LEARNER = Object.freeze({ fullName: 'สมชาย ใจดี', classroom: 'ม.6/1', studentNumber: '7' });

/** The right answer for a question, typed the way a learner would. */
const correctAnswer = (question) => (question.type === 'choice' ? question.correctOptionId : String(question.expected));
/** An answer that is certainly wrong (and readable). */
const wrongAnswer = (question) => {
  if (question.type === 'numeric') return String(question.expected * 2);
  return question.options.find((option) => option.id !== question.correctOptionId).id;
};

// The oracle below repeats the equations of the lesson with its own literal constants, so it does not
// depend on the physics module that the bank itself uses. Half-lives: table 20.5 and the problems
// that name the isotope (P-32: problem 13; Po-210: problem 14; I-125: problem 17).
const ALPHA_OR_BETA = {
  'Ra-226': [226, 88, 'a'], 'Po-218': [218, 84, 'a'], 'Rn-220': [220, 86, 'a'], 'Th-232': [232, 90, 'a'], 'U-238': [238, 92, 'a'],
  'Pb-210': [210, 82, 'b'], 'C-14': [14, 6, 'b'], 'Co-60': [60, 27, 'b'], 'K-44': [44, 19, 'b'], 'Au-198': [198, 79, 'b']
};
const THORIUM_SERIES = { A1: 228, Z1: 88, A2: 228, Z2: 89, A3: 228, Z3: 90, A4: 224, Z4: 88, A5: 220, Z5: 86 };
const oracle = {
  N1: ({ decay }) => { const [, Z, kind] = ALPHA_OR_BETA[decay]; return kind === 'a' ? Z - 2 : Z + 1; },
  N2: ({ nuclei }) => (1.6e-6 * nuclei) / 1000,
  N3: ({ molarMass, mass, millicuries }) => (millicuries * 3.7e7) / ((6.0221e23 * mass) / (molarMass / 1000)),
  N4: ({ halvings }) => 0.5 ** halvings,
  // λ rounded to 0.0521 per day as in the textbook, then the printed three decimals of e^(−λt)
  N5: ({ initial, time }) => initial * Number(Math.exp(-0.0521 * time).toFixed(3)),
  N7: ({ initial, halvings }) => initial * (1 - 0.5 ** halvings),
  N8: ({ nuclei, microcuries }) => (0.693 / ((microcuries * 3.7e4) / nuclei)) / 86400,
  A4: ({ faces, painted }) => painted / faces,
  A5: ({ target }) => THORIUM_SERIES[target]
};
/** Question ids whose answer is a mass number or an atomic number: every digit counts (R2-D03). */
const EXACT_IDS = ['N1', 'A5'];
/** Numbers in a Thai stem, without the LaTeX around them. */
const stemNumber = (question, pattern) => Number(question.stemTh.match(pattern)?.[1]);

/** A small JSON-Schema checker for the subset of keywords that assessment-session.schema.json uses. */
function schemaErrors(value, schema, path = '$') {
  const errors = [];
  const types = [].concat(schema.type ?? []);
  const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
  if (types.length > 0) {
    const actual = typeOf(value);
    const ok = types.some((t) => t === actual || (t === 'number' && actual === 'integer'));
    if (!ok) return [`${path}: expected ${types.join('|')} but got ${actual}`];
  }
  if ('const' in schema && value !== schema.const) errors.push(`${path}: must equal ${schema.const}`);
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${path}: "${value}" is not one of ${schema.enum.join(', ')}`);
  if (typeof value === 'string' && schema.minLength && value.length < schema.minLength) errors.push(`${path}: too short`);
  if (typeof value === 'string' && schema.format === 'date-time' && Number.isNaN(Date.parse(value))) errors.push(`${path}: not a date-time`);
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${path}: below minimum`);
    if (schema.exclusiveMinimum !== undefined && value <= schema.exclusiveMinimum) errors.push(`${path}: not above ${schema.exclusiveMinimum}`);
  }
  if (Array.isArray(value) && schema.items) {
    value.forEach((item, i) => errors.push(...schemaErrors(item, schema.items, `${path}[${i}]`)));
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of schema.required ?? []) if (!(key in value)) errors.push(`${path}: missing "${key}"`);
    for (const [key, child] of Object.entries(value)) {
      if (schema.properties?.[key]) errors.push(...schemaErrors(child, schema.properties[key], `${path}.${key}`));
      else if (schema.additionalProperties === false) errors.push(`${path}: unexpected property "${key}"`);
    }
  }
  return errors;
}

// ---------------------------------------------------------------------------------------------
await run('Seeded random numbers — attempt-scoped determinism', {
  'the same seed always gives the same sequence; different seeds differ'() {
    const a = createSeededRandom(42);
    const b = createSeededRandom(42);
    const c = createSeededRandom(43);
    const seqA = Array.from({ length: 8 }, () => a());
    assert.deepEqual(seqA, Array.from({ length: 8 }, () => b()));
    assert.notDeepEqual(seqA, Array.from({ length: 8 }, () => c()));
    assert.ok(seqA.every((x) => x >= 0 && x < 1));
  },
  'a non-integer seed is rejected (no silent fallback to a clock or Math.random)'() {
    for (const bad of [1.5, NaN, '5', null, undefined, Infinity]) assertThrows(() => createSeededRandom(bad), TypeError, String(bad));
  },
  'hashSeed mixes its parts and is stable'() {
    assert.equal(hashSeed(1, 'N1', 0), hashSeed(1, 'N1', 0));
    assert.notEqual(hashSeed(1, 'N1', 0), hashSeed(1, 'N1', 1));
    assert.notEqual(hashSeed(1, 'N1'), hashSeed(1, 'N2'));
    assert.ok(Number.isInteger(hashSeed(5, 'x')) && hashSeed(5, 'x') >= 0 && hashSeed(5, 'x') <= 0xffffffff);
  },
  'randomIndex stays inside the range and seededShuffle is a permutation that leaves the input alone'() {
    const random = createSeededRandom(9);
    for (let i = 0; i < 200; i += 1) {
      const index = randomIndex(random, 7);
      assert.ok(Number.isInteger(index) && index >= 0 && index < 7);
    }
    const input = Object.freeze(['a', 'b', 'c', 'd', 'e']);
    const shuffled = seededShuffle(input, createSeededRandom(3));
    assert.deepEqual([...shuffled].sort(), ['a', 'b', 'c', 'd', 'e']);
    assert.deepEqual(shuffled, seededShuffle(input, createSeededRandom(3)));
  }
});

await run('Numeric answers — parsing and the ±3% tolerance', {
  'plain decimals, scientific notation and fractions are read'() {
    const cases = [
      ['0.167', 0.167], ['7.94e-15', 7.94e-15], ['7.94E-15', 7.94e-15], ['7.94×10^-15', 7.94e-15],
      ['7.94 x 10^-15', 7.94e-15], ['7.94*10^-15', 7.94e-15], ['7.94×10⁻¹⁵', 7.94e-15],
      ['  50.9 ', 50.9], ['−3', -3], ['1/2', 0.5], ['4.08e4', 40800]
    ];
    for (const [text, expected] of cases) {
      const parsed = parseNumericAnswer(text);
      assert.ok(parsed.ok, `"${text}" should be readable`);
      assertClose(parsed.value, expected, 1e-12, text);
    }
  },
  'Thai digits are read as the same number'() {
    assert.deepEqual(parseNumericAnswer('๕๐.๙'), { ok: true, value: 50.9 });
  },
  'a power of ten alone is read, and a superscript is never read as ordinary digits'() {
    for (const text of ['10^3', '10³', '1×10³', '10^(3)', '1e3']) assert.deepEqual(parseNumericAnswer(text), { ok: true, value: 1000 }, text);
    assertClose(parseNumericAnswer('10⁻²').value, 0.01, 1e-12);
    assertClose(parseNumericAnswer('10³⁴').value, 1e34, 1e-12);
    for (const text of ['5²', '2^3']) assert.deepEqual(parseNumericAnswer(text), { ok: false, reason: 'format' }, text);
  },
  'empty, unreadable, unit-carrying or out-of-range text is rejected with a reason'() {
    assert.deepEqual(parseNumericAnswer(''), { ok: false, reason: 'empty' });
    assert.deepEqual(parseNumericAnswer('   '), { ok: false, reason: 'empty' });
    for (const text of ['abc', '7.94e-15 m', '1,000', '5 nm', '1.2.3', '--4', '7.94×10^']) {
      const parsed = parseNumericAnswer(text);
      assert.equal(parsed.ok, false, `"${text}" must be rejected`);
      assert.equal(parsed.reason, 'format', text);
    }
    for (const text of ['1e999', '1/0']) assert.equal(parseNumericAnswer(text).ok, false, text);
  },
  'tolerance is relative, inclusive at ±3% and symmetric'() {
    assert.ok(isWithinRelativeTolerance(100, 100, 0.03));
    assert.ok(isWithinRelativeTolerance(103, 100, 0.03), 'exactly +3% is accepted');
    assert.ok(isWithinRelativeTolerance(97, 100, 0.03), 'exactly −3% is accepted');
    assert.ok(!isWithinRelativeTolerance(103.01, 100, 0.03));
    assert.ok(!isWithinRelativeTolerance(96.99, 100, 0.03));
    assert.ok(isWithinRelativeTolerance(7.8e-15, 7.94e-15, 0.03), 'relative: works at 1e-15 scale');
    assert.ok(!isWithinRelativeTolerance(7.5e-15, 7.94e-15, 0.03));
    assert.ok(isWithinRelativeTolerance(-103, -100, 0.03), 'negative expected values use the magnitude');
  },
  'a zero or non-finite expected value, or a bad tolerance, throws instead of passing silently'() {
    assertThrows(() => isWithinRelativeTolerance(1, 0, 0.03), RangeError, 'zero expected');
    assertThrows(() => isWithinRelativeTolerance(1, Infinity, 0.03), RangeError, 'infinite expected');
    assertThrows(() => isWithinRelativeTolerance(1, NaN, 0.03), RangeError, 'NaN expected');
    assertThrows(() => isWithinRelativeTolerance(1, 1, -0.1), RangeError, 'negative tolerance');
  }
});

await run('Rules — identity input is rejected, never clamped or corrected', {
  'student number 1–40 is accepted, including Thai digits and surrounding spaces'() {
    for (const n of STUDENT_NUMBERS) assert.deepEqual(validateStudentNumber(n), { ok: true, value: n });
    assert.deepEqual(validateStudentNumber(' 7 '), { ok: true, value: 7 });
    assert.deepEqual(validateStudentNumber('๓๕'), { ok: true, value: 35 });
    assert.deepEqual(validateStudentNumber('40'), { ok: true, value: 40 });
  },
  'out-of-range, fractional, empty and non-numeric student numbers fail with a Thai message'() {
    for (const bad of [0, 41, -1, 1.5, '0', '41', '', '  ', 'abc', '3.5', '1e1', '+7', null, undefined, NaN, '1000', {}]) {
      const result = validateStudentNumber(bad);
      assert.equal(result.ok, false, `${JSON.stringify(bad)} must be rejected`);
      assert.match(result.messageTh, /เลขที่/);
      assert.ok(!('value' in result), 'no corrected value is offered');
    }
  },
  'full name and class: trimmed, spaces collapsed, bad characters and bad lengths rejected'() {
    assert.deepEqual(validateFullName('  สมชาย   ใจดี '), { ok: true, value: 'สมชาย ใจดี' });
    assert.deepEqual(validateClassroom(' ม.6/1 '), { ok: true, value: 'ม.6/1' });
    for (const bad of ['', ' ', 'ก', 'x'.repeat(61), 'สมชาย<script>', 'a@b.com', '12345', null, 5]) {
      assert.equal(validateFullName(bad).ok, false, `name ${JSON.stringify(bad)}`);
    }
    for (const bad of ['', ' ', 'ม.6/1'.repeat(8), 'ม.6<1>', null]) {
      assert.equal(validateClassroom(bad).ok, false, `class ${JSON.stringify(bad)}`);
    }
  },
  'validateLearner reports one message per invalid field and the clean value when all are valid'() {
    const ok = validateLearner(LEARNER);
    assert.deepEqual(ok, { ok: true, value: { fullName: 'สมชาย ใจดี', classroom: 'ม.6/1', studentNumber: 7 } });
    const bad = validateLearner({ fullName: '', classroom: 'ม.6/1', studentNumber: '99' });
    assert.equal(bad.ok, false);
    assert.deepEqual(Object.keys(bad.errors).sort(), ['fullName', 'studentNumber']);
    assert.equal(validateLearner().ok, false, 'no input at all is invalid');
  },
  'the attempt code is eight upper-case hex digits'() {
    assert.equal(formatAttemptCode(255), '000000FF');
    assert.equal(formatAttemptCode(0xdeadbeef), 'DEADBEEF');
    assert.equal(formatAttemptCode(0), '00000000');
  }
});

await run('Question bank — 20 questions, 3 categories, PART A–E (PRA01)', {
  'there are 20 templates: 7 concept, 8 calculation and 5 application, in order'() {
    assert.equal(PRACTICE_TEMPLATE_IDS.length, ASSESSMENT_SETTINGS.practiceQuestionCount);
    assert.equal(QUESTION_CATEGORIES.length, ASSESSMENT_SETTINGS.practiceCategories);
    assert.deepEqual(QUESTION_CATEGORIES.map((c) => c.id), ['concept', 'calculation', 'application']);
    const perCategory = { concept: 7, calculation: 8, application: 5 };
    for (const category of QUESTION_CATEGORIES) {
      assert.equal(listTemplates().filter((t) => t.category === category.id).length, perCategory[category.id], category.id);
      assert.ok(category.titleTh.startsWith('หมวด'));
    }
    assert.deepEqual([...PRACTICE_TEMPLATE_IDS], ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'A1', 'A2', 'A3', 'A4', 'A5']);
    assertThrows(() => describeTemplate('Z9'), RangeError, 'unknown template');
  },
  'the questions cover PART A, B, C, D and E'() {
    const parts = new Set(listTemplates().map((t) => t.part));
    assert.deepEqual([...parts].sort(), ['A', 'B', 'C', 'D', 'E']);
  },
  'concept questions are multiple choice; calculation questions are numeric; kinds match the exam split'() {
    for (const t of listTemplates()) {
      if (t.category === 'concept') assert.deepEqual([t.kind, t.type], ['concept', 'choice'], t.id);
      if (t.category === 'calculation') assert.deepEqual([t.kind, t.type], ['calculation', 'numeric'], t.id);
    }
    assert.ok(listTemplates().filter((t) => t.kind === 'concept').length >= ASSESSMENT_SETTINGS.examConceptQuestions);
    assert.ok(listTemplates().filter((t) => t.kind === 'calculation').length >= ASSESSMENT_SETTINGS.examCalculationQuestions);
  },
  'every standard-mode question is complete: stem, answer, explanation and method (วิธีคิด)'() {
    for (const question of buildPracticePaper({ mode: 'standard' })) {
      assert.ok(question.stemTh.length > 10, `${question.id} stem`);
      assert.ok(question.provenanceTh.length > 5, `${question.id} says where the question comes from`);
      if (question.type === 'choice') {
        const ids = question.options.map((o) => o.id).sort();
        assert.ok(['abcd', 'abcde'].includes(ids.join('')), `${question.id} has options a–d or a–e`);
        assert.equal(question.options.filter((o) => o.id === question.correctOptionId).length, 1, `${question.id} has one correct option`);
        assert.ok(question.explanationTh.length > 20, `${question.id} explains why`);
      } else {
        assert.ok(Number.isFinite(question.expected) && question.expected > 0, question.id);
        assert.equal(question.tolerance, EXACT_IDS.includes(question.id) ? 0 : APP_CONFIG.numericAnswerTolerance, `${question.id} tolerance`);
        assert.ok(question.unitLabel.length > 0, `${question.id} fixes its unit`);
        assert.ok(question.solution.steps.length >= 2, `${question.id} shows its method`);
        assert.ok(question.solution.given.length >= 1, `${question.id} lists the given values`);
        assert.ok(question.solution.answerLatex.length > 0);
        assert.equal(question.acceptedRangeText.includes('–'), question.tolerance > 0, `${question.id} range`);
      }
    }
  },
  'the accepted range shown to the learner is the range that is really accepted'() {
    const papers = [buildPracticePaper({ mode: 'standard' })];
    for (const studentNumber of STUDENT_NUMBERS) {
      for (const seed of SEEDS) papers.push(buildPracticePaper({ mode: 'random', studentNumber, seed }));
    }
    for (const question of papers.flat().filter((q) => q.type === 'numeric' && q.tolerance > 0)) {
      const superscript = (text) => [...text].map((c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).map((i) => (i === 0 ? '-' : i - 1)).join('');
      const limits = question.acceptedRangeText.split(' – ')
        .map((text) => text.match(/^([\d.]+)(?: × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?/))
        .map(([, mantissa, exponent]) => ({ typed: exponent ? `${mantissa}e${superscript(exponent)}` : mantissa }));
      for (const [i, factor] of [0.97, 1.03].entries()) {
        const { typed } = limits[i];
        assert.equal(gradeAnswer(question, typed).status, 'correct', `${question.id}: the limit ${typed} must be accepted`);
        // Not narrower than one unit in the third figure.
        assert.ok(Math.abs(Number(typed) / (question.expected * factor) - 1) < 0.011, `${question.id}: ${question.acceptedRangeText} for ${question.expected}`);
      }
    }
    assert.equal(papers[0].find((q) => q.id === 'N2').acceptedRangeText, '3880 – 4120 kBq');
    assert.equal(papers[0].find((q) => q.id === 'N5').acceptedRangeText, '3.43 – 3.63 กรัม (g)');
  },
  'mass numbers and atomic numbers must be exactly right, and ±3% is never promised for them'() {
    for (const mode of [{ mode: 'standard' }, ...STUDENT_NUMBERS.map((studentNumber) => ({ mode: 'random', studentNumber, seed: 77 }))]) {
      for (const id of EXACT_IDS) {
        const q = buildQuestion(id, mode);
        assert.ok(Number.isInteger(q.expected) && q.tolerance === 0, id);
        assert.equal(gradeAnswer(q, String(q.expected)).status, 'correct');
        assert.equal(gradeAnswer(q, `${q.expected}.0`).status, 'correct', 'the same number in another notation');
        for (const other of [q.expected - 1, q.expected + 1, q.expected + 0.1]) assert.equal(gradeAnswer(q, String(other)).status, 'incorrect', `${id}: ${other}`);
        assert.equal(q.acceptedRangeText, String(q.expected));
        assert.doesNotMatch(JSON.stringify(q), /±|3%/);
      }
    }
  },
  'standard answers match the textbook and the teacher manual'() {
    const standard = Object.fromEntries(buildPracticePaper({ mode: 'standard' }).map((q) => [q.id, q]));
    assert.equal(standard.N1.expected, 86, 'N1 radium-226 (example 20.4)');
    assertClose(standard.N2.expected, 4.0e3, 1e-9, 'N2 bismuth-210 (example 20.6)');
    assertClose(standard.N3.expected, 4.38e-4, 1e-3, 'N3 lead-214 (example 20.7)');
    assertClose(standard.N4.expected, 0.03125, 1e-12, 'N4 sodium-24 (example 20.8)');
    assertClose(standard.N5.expected, 3.53, 1e-3, 'N5 iodine-126 (example 20.9)');
    assertClose(standard.N6.expected, 28, 1e-12, 'N6 phosphorus-32 (exercise 20.2 item 5)');
    assertClose(standard.N7.expected, 4.0e20, 1e-12, 'N7 decayed nuclei (exercise 20.2 item 6 ก)');
    assertClose(standard.N8.expected, 8, 1e-3, 'N8 iodine-131 (exercise 20.2 item 7)');
    assert.equal(standard.A3.expected, 8, 'A3 Geiger counter data');
    assert.equal(standard.A4.expected, 0.05, 'A4 die with 20 faces (p.147)');
    assert.equal(standard.A5.expected, 220, 'A5 thorium series (problem 7)');
  },
  'the correct options of the multiple-choice questions are the intended ones'() {
    const standard = Object.fromEntries(buildPracticePaper({ mode: 'standard' }).map((q) => [q.id, q]));
    const ids = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'A1', 'A2'];
    assert.deepEqual(ids.map((id) => standard[id].correctOptionId), ['b', 'c', 'a', 'd', 'c', 'b', 'd', 'a', 'c']);
    for (const id of ids) assert.equal(standard[id].options.length, 4, `${id} has four options`);
  },
  'standard mode is the same on every call and ignores the student number and seed'() {
    const first = buildPracticePaper({ mode: 'standard' });
    assert.deepEqual(first, buildPracticePaper({ mode: 'standard' }));
    assert.deepEqual(first, buildPracticePaper({ mode: 'standard', studentNumber: 12, seed: 99 }));
  },
  'a question built for a bad mode, student number or seed is rejected'() {
    assertThrows(() => buildQuestion('N1', { mode: 'easy' }), RangeError, 'unknown mode');
    assertThrows(() => buildQuestion('N1', {}), RangeError, 'missing mode');
    assertThrows(() => buildQuestion('N1', { mode: 'random', studentNumber: 0, seed: 1 }), RangeError, 'R = 0');
    assertThrows(() => buildQuestion('N1', { mode: 'random', studentNumber: 41, seed: 1 }), RangeError, 'R = 41');
    assertThrows(() => buildQuestion('N1', { mode: 'random', studentNumber: 2.5, seed: 1 }), RangeError, 'R = 2.5');
    assertThrows(() => buildQuestion('N1', { mode: 'random', studentNumber: 5, seed: 1.5 }), TypeError, 'seed = 1.5');
    assertThrows(() => buildQuestion('X1', { mode: 'standard' }), RangeError, 'unknown template');
  }
});

await run('Question bank — Random Mode: P = f(R, B), recomputed from the formulas', {
  'the same student number and seed rebuild exactly the same questions (reproducible review)'() {
    for (const seed of SEEDS) {
      const a = buildPracticePaper({ mode: 'random', studentNumber: 7, seed });
      const b = buildPracticePaper({ mode: 'random', studentNumber: 7, seed });
      assert.deepEqual(a, b, `seed ${seed}`);
    }
  },
  'activities are printed with all their digits: 3 mCi = 1.11 × 10^8 Bq, never 1.1 × 10^8 Bq (M6 recheck)'() {
    const seen = new Set();
    for (const seed of SEEDS) {
      for (const studentNumber of STUDENT_NUMBERS) {
        for (const id of ['N3', 'N8']) {
          const { solution } = buildQuestion(id, { mode: 'random', studentNumber, seed });
          const lines = [...solution.given, ...solution.steps.map((step) => step.latex)].join('\n');
          const [, amount, unit, mantissa, exponent] = /A = (\d+)\\ (?:\\text\{(m)Ci\}|\\mu\\text\{Ci\}) = ([\d.]+) \\times 10\^\{(\d+)\}/.exec(lines);
          assertClose(Number(`${mantissa}e${exponent}`), Number(amount) * (unit === 'm' ? 3.7e7 : 3.7e4), 1e-9, `${id}: ${amount}`);
          seen.add(`${id}-${amount}`);
        }
      }
    }
    assert.ok(seen.has('N3-3') && seen.has('N8-4'), 'the values that need three digits were drawn');
  },
  'a different seed or student number changes the numbers (not one fixed paper per R)'() {
    const expectedOf = (paper) => paper.filter((q) => q.type === 'numeric').map((q) => q.expected);
    const base = expectedOf(buildPracticePaper({ mode: 'random', studentNumber: 7, seed: 1 }));
    assert.notDeepEqual(base, expectedOf(buildPracticePaper({ mode: 'random', studentNumber: 7, seed: 2 })), 'seed changes the paper');
    assert.notDeepEqual(base, expectedOf(buildPracticePaper({ mode: 'random', studentNumber: 8, seed: 1 })), 'R changes the paper');
    const distinct = new Set(STUDENT_NUMBERS.map((r) => JSON.stringify(expectedOf(buildPracticePaper({ mode: 'random', studentNumber: r, seed: 5 })))));
    assert.ok(distinct.size >= 20, `40 students should get many different papers (got ${distinct.size})`);
  },
  'the textbook answer is never an accepted answer in Random Mode'() {
    const standard = Object.fromEntries(buildPracticePaper({ mode: 'standard' }).filter((q) => q.type === 'numeric').map((q) => [q.id, q.expected]));
    for (const r of STUDENT_NUMBERS) {
      for (const seed of SEEDS) {
        for (const question of buildPracticePaper({ mode: 'random', studentNumber: r, seed })) {
          if (question.type === 'numeric') {
            assert.ok(
              !isWithinRelativeTolerance(standard[question.id], question.expected, question.tolerance),
              `${question.id} R=${r} seed=${seed}: the textbook answer would be accepted`
            );
          }
        }
      }
    }
  },
  'every student number and seed generates all 20 questions safely, with positive finite answers'() {
    for (const r of STUDENT_NUMBERS) {
      for (const seed of SEEDS) {
        const paper = buildPracticePaper({ mode: 'random', studentNumber: r, seed });
        assert.equal(paper.length, ASSESSMENT_SETTINGS.practiceQuestionCount);
        for (const question of paper.filter((q) => q.type === 'numeric')) {
          assert.ok(Number.isFinite(question.expected) && question.expected > 0, `${question.id} R=${r} seed=${seed}`);
        }
      }
    }
  },
  'a wide sweep (40 students × 150 attempts) never fails to generate and never throws QuestionGenerationError'() {
    for (const r of STUDENT_NUMBERS) {
      for (let i = 0; i < 150; i += 1) {
        const paper = buildPracticePaper({ mode: 'random', studentNumber: r, seed: hashSeed('sweep', i) });
        assert.equal(paper.length, ASSESSMENT_SETTINGS.practiceQuestionCount);
        buildExamPaper({ studentNumber: r, seed: hashSeed('exam-sweep', i) });
      }
    }
  },
  'the answers are recomputed from the generated numbers (no answer table)'() {
    for (const r of STUDENT_NUMBERS) {
      for (const seed of SEEDS) {
        for (const question of buildPracticePaper({ mode: 'random', studentNumber: r, seed })) {
          const recompute = oracle[question.id];
          if (recompute) assertClose(question.expected, recompute(question.params), 3e-3, `${question.id} ${JSON.stringify(question.params)}`);
        }
      }
    }
  },
  'real isotopes keep the half-life of the textbook; changed half-lives belong to an invented element'() {
    const printed = Object.fromEntries(HALF_LIVES.map((h) => [h.nameTh, h.halfLife]));
    const problems = { 'ฟอสฟอรัส-32': 14, 'พอโลเนียม-210': 140, 'ไอโอดีน-125': 60 };
    for (const r of STUDENT_NUMBERS) {
      for (const seed of SEEDS) {
        const q = Object.fromEntries(buildPracticePaper({ mode: 'random', studentNumber: r, seed }).map((x) => [x.id, x]));
        for (const id of ['N4', 'N6']) {
          const [, name, value] = q[id].stemTh.match(/^(\S+) มีครึ่งชีวิต ([\d.]+)/);
          assert.equal(Number(value), printed[name] ?? problems[name], `${id}: ${name}`);
        }
        assert.match(q.N5.stemTh, /^ไอโอดีน-126 มีครึ่งชีวิต 13\.3 วัน/);
        assert.match(q.N2.stemTh, /1\.6 \\times 10\^\{-6\}/, 'decay constant of Bi-210 printed in example 20.6');
        for (const id of ['N3', 'N8']) assert.match(q[id].stemTh, /^ธาตุกัมมันตรังสี X /, id);
        for (const id of ['N7', 'A3']) assert.doesNotMatch(q[id].stemTh, /-\d{2,3}\b/, `${id} names no real isotope`);
      }
    }
    assert.equal(getHalfLife('Co-60').halfLife, 5.3);
  },
  'a question that needs eˣ gives the value of eˣ, and an answer from the printed numbers is accepted'() {
    for (const mode of [{ mode: 'standard' }, ...STUDENT_NUMBERS.flatMap((studentNumber) => SEEDS.map((seed) => ({ mode: 'random', studentNumber, seed })))]) {
      const q = buildQuestion('N5', mode);
      const exponent = stemNumber(q, /e\^\{-([\d.]+)\}/);
      const value = stemNumber(q, /e\^\{-[\d.]+\} = ([\d.]+)/);
      assert.ok(Math.abs(Math.exp(-exponent) - value) < 6e-4, q.stemTh);
      const initial = stemNumber(q, /มีมวล ([\d.]+) กรัม/);
      assert.equal(gradeAnswer(q, (initial * value).toFixed(2)).status, 'correct');
      const printed = Number(/([\d.]+)\\ \\text\{g\}$/.exec(q.solution.answerLatex)[1]);
      assert.ok(Math.abs(printed - initial * value) <= 0.005 + 1e-9, `${initial} × ${value} is printed as ${printed} (M6 recheck)`);
      for (const other of buildPracticePaper(mode)) if (other.id !== 'N5') assert.doesNotMatch(other.stemTh, /e\^\{/, other.id);
    }
  },
  'the Geiger counter table contains exactly half of the first reading at the answer (A3)'() {
    for (const mode of [{ mode: 'standard' }, ...STUDENT_NUMBERS.flatMap((studentNumber) => SEEDS.map((seed) => ({ mode: 'random', studentNumber, seed })))]) {
      const q = buildQuestion('A3', mode);
      const [times, counts] = [/ที่เวลา ([\d, ]+) นาที/, /ได้ ([\d, ]+) ต่อวินาที/].map((p) => q.stemTh.match(p)[1].split(', ').map(Number));
      assert.equal(times.length, counts.length);
      assert.equal(counts[times.indexOf(q.expected)] * 2, counts[0], q.stemTh);
      for (let i = 1; i < counts.length; i += 1) assert.ok(counts[i] < counts[i - 1], q.stemTh);
    }
  },
  'no question asks for the number of throws that halves the dice (decision R2-D02)'() {
    for (const q of buildPracticePaper({ mode: 'standard' }).filter((x) => x.type === 'numeric')) assert.doesNotMatch(q.stemTh, /กี่ครั้ง/, q.id);
  },
  'choice questions keep the same correct statement but shuffle the order, per attempt'() {
    const standard = buildQuestion('C1', { mode: 'standard' });
    const correctText = standard.options.find((o) => o.id === standard.correctOptionId).textTh;
    const orders = new Set();
    for (const seed of SEEDS) {
      const random = buildQuestion('C1', { mode: 'random', studentNumber: 3, seed });
      assert.equal(random.options.find((o) => o.id === random.correctOptionId).textTh, correctText, 'the right statement stays right');
      assert.deepEqual(random.options.map((o) => o.id).sort(), ['a', 'b', 'c', 'd']);
      assert.deepEqual(random, buildQuestion('C1', { mode: 'random', studentNumber: 3, seed }), 'same attempt, same order');
      orders.add(random.options.map((o) => o.id).join(''));
    }
    assert.ok(orders.size >= 2, 'the option order varies between attempts');
  },
  'a question that cannot be generated safely raises QuestionGenerationError (a setup error, never a wrong answer)'() {
    const error = new QuestionGenerationError('N1', ASSESSMENT_SETTINGS.maxGenerationRetries);
    assert.equal(error.code, 'GENERATION_FAILED');
    assert.equal(error.retries, 3);
    assert.match(error.messageTh, /ไม่สามารถสร้างโจทย์/);
    assert.ok(error instanceof Error);
  }
});

await run('Rules — checking answers and scoring', {
  'multiple choice: exact option only; unknown ids are invalid, blank is blank'() {
    const q = buildQuestion('C1', { mode: 'standard' });
    assert.equal(gradeAnswer(q, q.correctOptionId).status, 'correct');
    assert.equal(gradeAnswer(q, wrongAnswer(q)).status, 'incorrect');
    assert.equal(gradeAnswer(q, 'z').status, 'invalid');
    assert.equal(gradeAnswer(q, '').status, 'blank');
    assert.equal(gradeAnswer(q, undefined).status, 'blank');
    assert.equal(gradeAnswer(q, 3).status, 'blank');
  },
  'numeric: correct inside ±3%, incorrect outside, at both edges, in several notations'() {
    const q = buildQuestion('N3', { mode: 'standard' });
    const e = q.expected;
    assert.equal(gradeAnswer(q, String(e)).status, 'correct');
    assert.equal(gradeAnswer(q, String(e * 1.0299)).status, 'correct');
    assert.equal(gradeAnswer(q, String(e * 0.9701)).status, 'correct');
    assert.equal(gradeAnswer(q, String(e * 1.0301)).status, 'incorrect');
    assert.equal(gradeAnswer(q, String(e * 0.9699)).status, 'incorrect');
    assert.equal(gradeAnswer(q, '4.38e-4').status, 'correct');
    assert.equal(gradeAnswer(q, '4.38×10^-4').status, 'correct');
    assert.equal(gradeAnswer(q, '4.38×10⁻⁴').status, 'correct');
    assert.equal(gradeAnswer(q, '0.000438').status, 'correct');
    assert.equal(gradeAnswer(q, '4.38e-3').status, 'incorrect', 'wrong power of ten');
    assert.equal(gradeAnswer(q, '-4.38e-4').status, 'incorrect', 'wrong sign');
    assert.equal(gradeAnswer(buildQuestion('A4', { mode: 'standard' }), '1/20').status, 'correct', 'a fraction');
  },
  'numeric: unreadable text is "invalid" with a help message and is not an answer yet'() {
    const q = buildQuestion('N5', { mode: 'standard' });
    for (const text of ['abc', '3.53 g', '1,5']) {
      const graded = gradeAnswer(q, text);
      assert.equal(graded.status, 'invalid', text);
      assert.equal(graded.isCorrect, false);
      assert.ok(graded.messageTh.length > 10);
    }
    assert.equal(gradeAnswer(q, 'x'.repeat(ASSESSMENT_SETTINGS.maxAnswerLength + 1)).status, 'invalid', 'over-long input');
  },
  'a scored paper gives 2 points per correct answer and passes at 6 of 10'() {
    const questions = buildPracticePaper({ mode: 'standard' }).slice(0, 5);
    const answerFor = (count) =>
      Object.fromEntries(questions.map((q, i) => [q.id, i < count ? correctAnswer(q) : wrongAnswer(q)]));
    const expected = [[0, 0, false], [1, 2, false], [2, 4, false], [3, 6, true], [4, 8, true], [5, 10, true]];
    for (const [correct, score, passed] of expected) {
      const result = scorePaper(questions, answerFor(correct));
      assert.equal(result.score, score, `${correct} correct`);
      assert.equal(result.maxScore, 10);
      assert.equal(result.passed, passed, `${correct} correct → passed`);
      assert.equal(result.correctCount, correct);
      assertClose(result.percent, score * 10, 1e-12);
    }
  },
  'blank and invalid answers score 0 and are listed per question'() {
    const questions = buildPracticePaper({ mode: 'standard' }).slice(5, 10);
    const result = scorePaper(questions, { [questions[0].id]: 'abc', [questions[1].id]: '' });
    assert.equal(result.score, 0);
    assert.deepEqual(result.items.map((i) => i.status), ['invalid', 'blank', 'blank', 'blank', 'blank']);
    assert.ok(result.items.every((i) => i.maxScore === 2 && i.score === 0));
  },
  'the pass mark and the points come from the shared config'() {
    assert.equal(APP_CONFIG.exam.scorePerQuestion, 2);
    assert.equal(APP_CONFIG.exam.passingScore, 6);
    assert.equal(APP_CONFIG.exam.maxScore, APP_CONFIG.exam.totalQuestions * APP_CONFIG.exam.scorePerQuestion);
  }
});

await run('Practice session — PRA01', {
  'Standard Mode builds the 20 questions with no student number or seed'() {
    const session = new PracticeSession({ mode: 'standard' });
    assert.equal(session.questions.length, 20);
    assert.equal(session.studentNumber, null);
    assert.equal(session.seed, null);
    assert.equal(new PracticeSession().mode, 'standard', 'standard is the default');
  },
  'Random Mode needs a valid student number and an integer seed'() {
    assertThrows(() => new PracticeSession({ mode: 'random', seed: 1 }), RangeError, 'missing R');
    assertThrows(() => new PracticeSession({ mode: 'random', studentNumber: 41, seed: 1 }), RangeError, 'R out of range');
    assertThrows(() => new PracticeSession({ mode: 'random', studentNumber: '7' }), TypeError, 'missing seed');
    assertThrows(() => new PracticeSession({ mode: 'hard' }), RangeError, 'unknown mode');
    const session = new PracticeSession({ mode: 'random', studentNumber: '07', seed: 5 });
    assert.equal(session.studentNumber, 7, 'a typed student number is normalised to an integer');
    assert.deepEqual(session.questions, new PracticeSession({ mode: 'random', studentNumber: 7, seed: 5 }).questions);
  },
  'checking records correct and incorrect answers and counts progress per category'() {
    const session = new PracticeSession({ mode: 'standard' });
    assert.equal(session.getProgress().correct, 0);
    assert.equal(session.check('C1', 'b').status, 'correct');
    assert.equal(session.check('C2', 'a').status, 'incorrect');
    assert.equal(session.check('N1', '86').status, 'correct');
    const progress = session.getProgress();
    assert.deepEqual([progress.total, progress.answered, progress.correct], [20, 3, 2]);
    assert.deepEqual(progress.categories.map((c) => [c.id, c.total, c.answered, c.correct]), [
      ['concept', 7, 2, 1], ['calculation', 8, 1, 1], ['application', 5, 0, 0]
    ]);
    assert.deepEqual(session.getState('C1'), { status: 'correct', answer: 'b' });
    assert.deepEqual(session.getState('A5'), { status: 'unanswered', answer: '' });
  },
  'a blank or unreadable answer is not counted as an attempt'() {
    const session = new PracticeSession({ mode: 'standard' });
    assert.equal(session.check('N2', '').status, 'blank');
    assert.equal(session.check('N2', '4000 kBq').status, 'invalid');
    assert.equal(session.getState('N2').status, 'unanswered');
    assert.equal(session.getProgress().answered, 0);
  },
  'retrying keeps the same numbers and clears only that question'() {
    const session = new PracticeSession({ mode: 'random', studentNumber: 9, seed: 31 });
    const before = session.getQuestion('N3');
    session.check('N3', '1');
    session.check('C1', 'a');
    session.retry('N3');
    assert.equal(session.getState('N3').status, 'unanswered');
    assert.notEqual(session.getState('C1').status, 'unanswered');
    assert.equal(session.getQuestion('N3'), before, 'the question object does not change');
  },
  'unknown question ids are rejected'() {
    const session = new PracticeSession();
    for (const call of [() => session.getQuestion('Q1'), () => session.check('Q1', 'a'), () => session.retry('Q1'), () => session.getState('Q1')]) {
      assertThrows(call, RangeError, 'unknown id');
    }
  },
  'answering every question correctly (standard and random) reaches 20 of 20'() {
    for (const options of [{ mode: 'standard' }, { mode: 'random', studentNumber: 12, seed: 2024 }]) {
      const session = new PracticeSession(options);
      for (const question of session.questions) assert.equal(session.check(question.id, correctAnswer(question)).status, 'correct', question.id);
      assert.equal(session.getProgress().correct, 20);
    }
  }
});

await run('Exam paper — 3 concept + 2 calculation questions', {
  'the exam has the 5 questions of the directive: 3 multiple choice then 2 numeric, all different'() {
    for (const r of [1, 7, 20, 40]) {
      for (const seed of SEEDS) {
        const paper = buildExamPaper({ studentNumber: r, seed });
        assert.equal(paper.length, APP_CONFIG.exam.totalQuestions);
        assert.deepEqual(paper.map((q) => q.kind), ['concept', 'concept', 'concept', 'calculation', 'calculation']);
        assert.deepEqual(paper.map((q) => q.type), ['choice', 'choice', 'choice', 'numeric', 'numeric']);
        assert.equal(new Set(paper.map((q) => q.id)).size, 5, 'no question is repeated');
        assert.ok(paper.every((q) => q.mode === 'random'), 'the exam always uses randomised numbers');
      }
    }
  },
  'concept 60% / calculation 40% as stated on the start screen'() {
    assert.equal(EXAM_RULES.conceptPercent, 60);
    assert.equal(EXAM_RULES.calculationPercent, 40);
    assert.equal(EXAM_RULES.conceptQuestions + EXAM_RULES.calculationQuestions, EXAM_RULES.questionCount);
  },
  'the paper is fixed by (student number, seed) and varies between seeds'() {
    assert.deepEqual(buildExamPaper({ studentNumber: 7, seed: 12345 }), buildExamPaper({ studentNumber: 7, seed: 12345 }));
    const selections = new Set(SEEDS.map((seed) => buildExamPaper({ studentNumber: 7, seed }).map((q) => q.id).join('-')));
    assert.ok(selections.size >= 3, `different seeds pick different questions (got ${selections.size})`);
  }
});

await run('Exam rules — EXAM01 metadata', {
  'the rules are exactly the ones in the directive'() {
    assert.equal(EXAM_RULES.id, 'EXAM01');
    assert.equal(EXAM_RULES.questionCount, 5);
    assert.equal(EXAM_RULES.pointsPerQuestion, 2);
    assert.equal(EXAM_RULES.totalScore, 10);
    assert.equal(EXAM_RULES.durationMinutes, 15);
    assert.equal(EXAM_RULES.timeLimitSeconds, 900);
    assert.equal(EXAM_RULES.passingScore, 6);
    assert.equal(EXAM_RULES.passingPercent, 60);
    assert.equal(EXAM_RULES.tolerancePercent, 3);
    assert.ok(Object.isFrozen(EXAM_RULES));
    assert.ok(EXAM_RULES.contentScopeTh.length >= 4);
    assert.equal(EXAM_RULES.unitTh, '20.2');
    assert.match(EXAM_RULES.subtitleTh, /20\.2 กัมมันตภาพรังสี/);
    assert.doesNotMatch(JSON.stringify(EXAM_RULES), /20\.1|ยึดเหนี่ยว/);
  }
});

await run('Exam — start, timing and scoring', {
  'start rejects bad identity (listing each field) and starts no clock'() {
    let thrown;
    try {
      TimedAssessment.start({ learner: { fullName: '', classroom: '', studentNumber: '0' }, seed: 1, now: T0 });
    } catch (err) {
      thrown = err;
    }
    assert.ok(thrown instanceof AssessmentInputError);
    assert.deepEqual(Object.keys(thrown.errors).sort(), ['classroom', 'fullName', 'studentNumber']);
    assertThrows(() => TimedAssessment.start({ learner: LEARNER, seed: 1.5, now: T0 }), TypeError, 'bad seed');
    assertThrows(() => TimedAssessment.start({ learner: LEARNER, seed: 1, now: NaN }), TypeError, 'bad clock');
  },
  'a started attempt has 5 questions, a 900 s limit and normalised identity'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 12345, now: T0 });
    assert.equal(exam.questions.length, 5);
    assert.equal(exam.timeLimitSeconds, 900);
    assert.equal(exam.isInProgress, true);
    assert.deepEqual({ ...exam.learner }, { fullName: 'สมชาย ใจดี', classroom: 'ม.6/1', studentNumber: 7 });
    assert.equal(exam.examCode, formatAttemptCode(12345));
    assert.equal(exam.getResult(), null, 'no result while in progress');
    assert.throws(() => exam.toResultRecord(), /not been submitted/);
  },
  'remaining time is derived from the start time: it counts down, never up, and is capped at 15 minutes'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 1, now: T0 });
    assert.equal(exam.remainingSeconds(T0), 900);
    assert.equal(exam.remainingSeconds(T0 + 5 * MINUTE), 600);
    assert.equal(exam.remainingSeconds(T0 + 5 * MINUTE + 500), 600, 'a part-second still counts as a second left');
    assert.equal(exam.remainingSeconds(T0 + 15 * MINUTE - 1), 1);
    assert.equal(exam.remainingSeconds(T0 + 15 * MINUTE), 0);
    assert.equal(exam.remainingSeconds(T0 + 99 * MINUTE), 0);
    assert.equal(exam.remainingSeconds(T0 - 10 * MINUTE), 900, 'a clock moved backwards gives no extra time');
  },
  'the exam is open until the deadline and expired from the deadline on'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 1, now: T0 });
    assert.equal(exam.isExpired(T0 + 15 * MINUTE - 1), false);
    assert.equal(exam.isExpired(T0 + 15 * MINUTE), true);
    assert.equal(exam.autoSubmitIfExpired(T0 + 14 * MINUTE), false);
    assert.equal(exam.isInProgress, true);
  },
  'answering everything correctly scores 10 of 10 and passes; the status is "submitted"'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 555, now: T0 });
    for (const q of exam.questions) assert.equal(exam.setAnswer(q.id, correctAnswer(q), T0 + MINUTE), true);
    const result = exam.submit(T0 + 6 * MINUTE);
    assert.deepEqual([result.score, result.maxScore, result.passed, result.correctCount], [10, 10, true, 5]);
    assert.equal(result.status, ASSESSMENT_STATUS.SUBMITTED);
    assert.equal(result.lockReason, 'not-applicable');
    assert.equal(result.durationSeconds, 6 * 60);
    assert.equal(exam.isInProgress, false);
    assert.equal(exam.remainingSeconds(T0 + 7 * MINUTE), 0);
  },
  'the pass line is 6 of 10: three right passes, two right does not'() {
    for (const [right, score, passed] of [[2, 4, false], [3, 6, true]]) {
      const exam = TimedAssessment.start({ learner: LEARNER, seed: 777, now: T0 });
      exam.questions.forEach((q, i) => exam.setAnswer(q.id, i < right ? correctAnswer(q) : wrongAnswer(q), T0 + MINUTE));
      const result = exam.submit(T0 + 2 * MINUTE);
      assert.deepEqual([result.score, result.passed], [score, passed], `${right} right`);
    }
  },
  'an answer can be changed until submission; the last one counts; unanswered questions score 0'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 2, now: T0 });
    const [first, second] = exam.questions;
    exam.setAnswer(first.id, wrongAnswer(first), T0 + MINUTE);
    exam.setAnswer(first.id, correctAnswer(first), T0 + 2 * MINUTE);
    const result = exam.submit(T0 + 3 * MINUTE);
    assert.equal(result.score, 2);
    assert.equal(result.items.find((i) => i.questionId === second.id).status, 'blank');
  },
  'nothing can change after submission; submitting twice returns the same result'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 3, now: T0 });
    const first = exam.submit(T0 + MINUTE);
    assert.equal(exam.setAnswer(exam.questions[0].id, correctAnswer(exam.questions[0]), T0 + 2 * MINUTE), false);
    assert.deepEqual(exam.submit(T0 + 3 * MINUTE), first);
    assert.equal(first.score, 0);
  },
  'answers are cut to the maximum length and unknown questions are rejected'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 4, now: T0 });
    const numeric = exam.questions.find((q) => q.type === 'numeric');
    exam.setAnswer(numeric.id, '1'.repeat(500), T0 + MINUTE);
    assert.equal(exam.answers[numeric.id].length, ASSESSMENT_SETTINGS.maxAnswerLength);
    assertThrows(() => exam.setAnswer('C99', 'a', T0 + MINUTE), RangeError, 'unknown question');
  },
  'time up: the attempt is auto-submitted with lockReason "timeout" and scores what was answered'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 888, now: T0 });
    const [a, b] = exam.questions;
    exam.setAnswer(a.id, correctAnswer(a), T0 + MINUTE);
    exam.setAnswer(b.id, correctAnswer(b), T0 + 2 * MINUTE);
    assert.equal(exam.autoSubmitIfExpired(T0 + 15 * MINUTE), true);
    const result = exam.getResult();
    assert.equal(result.status, ASSESSMENT_STATUS.AUTO_SUBMITTED);
    assert.equal(result.lockReason, 'timeout');
    assert.equal(result.score, 4);
    assert.equal(result.durationSeconds, 900);
    assert.equal(exam.autoSubmitIfExpired(T0 + 16 * MINUTE), false, 'only once');
  },
  'pressing submit or typing after the deadline is treated as a timeout, never accepted late'() {
    const late = TimedAssessment.start({ learner: LEARNER, seed: 5, now: T0 });
    const result = late.submit(T0 + 40 * MINUTE);
    assert.equal(result.status, ASSESSMENT_STATUS.AUTO_SUBMITTED);
    assert.equal(result.lockReason, 'timeout');
    assert.equal(result.durationSeconds, 900, 'the recorded time stops at the limit');

    const typing = TimedAssessment.start({ learner: LEARNER, seed: 6, now: T0 });
    assert.equal(typing.setAnswer(typing.questions[0].id, correctAnswer(typing.questions[0]), T0 + 16 * MINUTE), false);
    assert.equal(typing.isInProgress, false);
    assert.equal(typing.getResult().score, 0, 'the late answer was not stored');
  }
});

await run('Exam — recovery after refresh, close or time out', {
  'a saved session resumes with the same questions, answers and the original clock (no extra time)'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 31337, now: T0 });
    exam.setAnswer(exam.questions[0].id, correctAnswer(exam.questions[0]), T0 + MINUTE);
    const saved = JSON.parse(JSON.stringify(exam.toSessionRecord(T0 + MINUTE)));

    const restored = TimedAssessment.restore(saved, T0 + 14 * MINUTE);
    assert.equal(restored.ok, true);
    assert.equal(restored.expired, false);
    const resumed = restored.assessment;
    assert.deepEqual(resumed.questions, exam.questions, 'the same paper is rebuilt');
    assert.deepEqual(resumed.answers, exam.answers);
    assert.equal(resumed.remainingSeconds(T0 + 14 * MINUTE), 60, 'one minute left, not a fresh 15 minutes');
    assert.equal(resumed.recoveryAction, 'resume');
    assert.equal(resumed.attemptId, exam.attemptId);
    assert.ok(resumed.isInProgress);
  },
  'if the time ran out while the learner was away the attempt is submitted as a timeout'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 4242, now: T0 });
    for (const q of exam.questions.slice(0, 3)) exam.setAnswer(q.id, correctAnswer(q), T0 + MINUTE);
    const saved = JSON.parse(JSON.stringify(exam.toSessionRecord(T0 + 2 * MINUTE)));
    const restored = TimedAssessment.restore(saved, T0 + 2 * 60 * MINUTE);
    assert.equal(restored.ok, true);
    assert.equal(restored.expired, true);
    const result = restored.assessment.getResult();
    assert.equal(result.status, ASSESSMENT_STATUS.AUTO_SUBMITTED);
    assert.equal(result.lockReason, 'timeout');
    assert.equal(result.recoveryAction, 'submit-expired');
    assert.equal(result.score, 6, 'the three saved correct answers are scored');
    assert.equal(result.submittedAt, T0 + 15 * MINUTE, 'submission time is the deadline, not the time of the visit');
  },
  'records that are missing, damaged or from a different exam are rejected with a reason'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 99, now: T0 });
    const good = JSON.parse(JSON.stringify(exam.toSessionRecord(T0)));
    const mutations = {
      'null record': null,
      'array': [],
      'a string': 'x',
      'wrong version': { ...good, version: 2 },
      'wrong exam': { ...good, examId: 'EXAM02' },
      'edited seed': { ...good, seed: good.seed + 1 },
      'fractional seed': { ...good, seed: 1.5 },
      'edited start time (attempt id no longer matches)': { ...good, startedAt: good.startedAt + 1000 },
      'a longer time limit': { ...good, timeLimitSeconds: 9999 },
      'another question list': { ...good, questionIds: [...good.questionIds].reverse() },
      'a shorter question list': { ...good, questionIds: good.questionIds.slice(1) },
      'bad student number': { ...good, studentNumber: 99 },
      'bad name': { ...good, learner: { ...good.learner, fullName: '' } },
      'answers is not an object': { ...good, answers: [] },
      'learner is missing': { ...good, learner: null }
    };
    for (const [label, record] of Object.entries(mutations)) {
      const restored = TimedAssessment.restore(record, T0 + MINUTE);
      assert.equal(restored.ok, false, `${label} must be rejected`);
      assert.ok(restored.reasonTh.length > 5, label);
    }
    assertThrows(() => TimedAssessment.restore(good, NaN), TypeError, 'bad clock');
  },
  'answers for unknown questions are dropped and long answers are cut when a record is restored'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 1234, now: T0 });
    const saved = JSON.parse(JSON.stringify(exam.toSessionRecord(T0)));
    saved.answers = { [exam.questions[0].id]: 'a'.repeat(300), C99: 'b', [exam.questions[1].id]: 42 };
    const restored = TimedAssessment.restore(saved, T0 + MINUTE);
    assert.equal(restored.ok, true);
    assert.deepEqual(Object.keys(restored.assessment.answers), [exam.questions[0].id]);
    assert.equal(restored.assessment.answers[exam.questions[0].id].length, ASSESSMENT_SETTINGS.maxAnswerLength);
  },
  'the session record keeps the minimum: name, class, number and answers — nothing else personal'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 11, now: T0 });
    const record = exam.toSessionRecord(T0);
    assert.deepEqual(Object.keys(record.learner).sort(), ['classroom', 'fullName']);
    assert.deepEqual(Object.keys(record).sort(), [
      'answers', 'attemptId', 'examId', 'learner', 'questionIds', 'savedAt', 'seed', 'startedAt', 'studentNumber', 'timeLimitSeconds', 'version'
    ]);
  }
});

await run('Exam — saved result follows assessment-session.schema.json (local only)', {
  'a manual submission validates against the Physics Learning Standard schema'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 2468, now: T0 });
    exam.questions.forEach((q, i) => exam.setAnswer(q.id, i % 2 === 0 ? correctAnswer(q) : wrongAnswer(q), T0 + MINUTE));
    exam.submit(T0 + 9 * MINUTE);
    const record = exam.toResultRecord();
    assert.deepEqual(schemaErrors(record, SCHEMA), []);
    assert.equal(record.schemaVersion, '1.0.0');
    assert.equal(record.syncStatus, 'local-only', 'nothing is sent anywhere');
    assert.equal(record.status, 'submitted');
    assert.equal(record.lockReason, 'not-applicable');
    assert.equal(record.recoveryAction, 'not-applicable');
    assert.equal(record.score, 6);
    assert.equal(record.maxScore, 10);
    assert.equal(record.durationSeconds, 9 * 60);
    assert.equal(record.exam.id, 'EXAM01');
    assert.equal(record.exam.questionCount, 5);
    assert.equal(record.exam.timeLimitSeconds, 900);
    assert.equal(record.exam.unit, '20.2');
    assert.deepEqual(record.learner, { fullName: 'สมชาย ใจดี', classroom: 'ม.6/1', studentNumber: 7 });
    assert.equal(record.startedAt, new Date(T0).toISOString());
    assert.equal(record.submittedAt, new Date(T0 + 9 * MINUTE).toISOString());
    assert.ok(!('recoveredAt' in record));
  },
  'the recorded tolerance is the one that was really used; a mixed paper records none'() {
    const seen = new Set();
    for (let seed = 1; seed <= 300; seed += 1) {
      const exam = TimedAssessment.start({ learner: LEARNER, seed, now: T0 });
      exam.submit(T0 + MINUTE);
      const record = exam.toResultRecord();
      const used = [...new Set(exam.questions.filter((q) => q.type === 'numeric').map((q) => q.tolerance))];
      const expected = used.length === 1 ? { tolerance: used[0], unitRequired: false } : { unitRequired: false };
      assert.deepEqual(record.exam.numericalAnswerRule, expected);
      assert.deepEqual(schemaErrors(record, SCHEMA), []);
      seen.add(JSON.stringify(expected));
    }
    assert.ok(seen.size >= 2, 'both kinds of paper occur');
  },
  'every answer entry carries the question id, value, score, max score and correctness (and the unit for numeric answers)'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 13579, now: T0 });
    exam.submit(T0 + MINUTE);
    const record = exam.toResultRecord();
    assert.equal(record.answers.length, 5);
    for (const [i, entry] of record.answers.entries()) {
      assert.equal(entry.questionId, exam.questions[i].id);
      assert.equal(entry.value, null, 'a blank answer is stored as null');
      assert.deepEqual([entry.score, entry.maxScore, entry.isCorrect], [0, 2, false]);
      assert.equal('unit' in entry, exam.questions[i].type === 'numeric');
    }
  },
  'a timed-out attempt recovered later is recorded as auto-submitted / timeout / submit-expired with recoveredAt'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 97531, now: T0 });
    const saved = JSON.parse(JSON.stringify(exam.toSessionRecord(T0 + MINUTE)));
    const { assessment } = TimedAssessment.restore(saved, T0 + 60 * MINUTE);
    const record = assessment.toResultRecord();
    assert.deepEqual(schemaErrors(record, SCHEMA), []);
    assert.deepEqual(
      [record.status, record.lockReason, record.recoveryAction, record.durationSeconds],
      ['auto-submitted', 'timeout', 'submit-expired', 900]
    );
    assert.equal(record.recoveredAt, new Date(T0 + 60 * MINUTE).toISOString());
  },
  'the record survives JSON storage unchanged'() {
    const exam = TimedAssessment.start({ learner: LEARNER, seed: 8642, now: T0 });
    exam.submit(T0 + 2 * MINUTE);
    const record = exam.toResultRecord();
    assert.deepEqual(JSON.parse(JSON.stringify(record)), record);
  },
  'saving through LocalStorageAdapter and loading back gives the same schema-valid record (no added timestamp)'() {
    const store = new Map();
    const previous = globalThis.localStorage;
    globalThis.localStorage = {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => store.set(key, String(value)),
      removeItem: (key) => store.delete(key)
    };
    try {
      const submitted = TimedAssessment.start({ learner: LEARNER, seed: 1357, now: T0 });
      submitted.submit(T0 + 3 * MINUTE);
      const timedOut = TimedAssessment.restore(
        JSON.parse(JSON.stringify(TimedAssessment.start({ learner: LEARNER, seed: 2468, now: T0 }).toSessionRecord(T0))),
        T0 + 60 * MINUTE
      ).assessment;
      for (const record of [submitted.toResultRecord(), timedOut.toResultRecord()]) {
        assert.equal(LocalStorageAdapter.saveExamResult(record), true);
        assert.deepEqual([...store.keys()], [APP_CONFIG.storageKeys.examResult]);
        assert.deepEqual(schemaErrors(JSON.parse(store.get(APP_CONFIG.storageKeys.examResult)), SCHEMA), [], 'stored record');
        const loaded = LocalStorageAdapter.loadExamResult();
        assert.deepEqual(schemaErrors(loaded, SCHEMA), [], 'loaded record');
        assert.deepEqual(loaded, record);
        assert.ok(!('timestamp' in loaded));
      }
    } finally {
      if (previous === undefined) delete globalThis.localStorage;
      else globalThis.localStorage = previous;
    }
  }
});
