/**
 * @file assessment-rules.js
 * @description Input validation, answer checking and scoring for the P03 practice and exam.
 * Application layer: no DOM, Canvas or storage code (Architecture-Enforcement.md). Scoring is
 * independent from rendering, so the UI only displays what this module returns
 * (Timed-Exam-System-Rules.md, "Scoring Rules").
 *
 * Rules (also shown to the learner before the exam)
 * -------------------------------------------------
 *  - Multiple choice: exact match with the correct option; 2 points or 0.
 *  - Numeric: the typed number must be within the tolerance of the question (relative to the value
 *    calculated from the formulas): ±3% (`APP_CONFIG.numericAnswerTolerance`) in general, and 0 for
 *    mass numbers and atomic numbers, where every digit counts (decision R2-D03). 2 points or 0;
 *    there is no partial credit.
 *  - Units are fixed by each question and printed beside the answer box; only the number is typed.
 *  - A blank or unreadable answer scores 0. In the practice it is not counted as an attempt.
 *  - Bad identity input (student number, name, class) is REJECTED with a message, never clamped
 *    or silently corrected.
 */

import { APP_CONFIG, ASSESSMENT_SETTINGS } from '../shared/config.js';
import { parseNumericAnswer, isWithinRelativeTolerance } from '../utils/numeric-answer.js';

const THAI_DIGIT_ZERO = 0x0e50;

/**
 * Short code of one attempt that a learner can quote to a teacher: the attempt seed in hex.
 * With the student number it rebuilds the same questions (reproducible review).
 * @param {number} seed - Unsigned 32-bit integer.
 * @returns {string} Eight upper-case hex digits.
 */
export function formatAttemptCode(seed) {
  return seed.toString(16).toUpperCase().padStart(8, '0');
}

/** Convert Thai digits to ASCII so "๕๔" and "54" are the same input. */
function toAsciiDigits(text) {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0);
    out += code >= THAI_DIGIT_ZERO && code <= THAI_DIGIT_ZERO + 9 ? String(code - THAI_DIGIT_ZERO) : ch;
  }
  return out;
}

/**
 * Validate a student number R (an integer from 1 to 40).
 * @param {unknown} raw - A number or a string typed by the learner.
 * @returns {{ ok: true, value: number } | { ok: false, messageTh: string }}
 */
export function validateStudentNumber(raw) {
  const { min, max } = ASSESSMENT_SETTINGS.studentNumberRange;
  const rangeMessage = `เลขที่ต้องเป็นจำนวนเต็มตั้งแต่ ${min} ถึง ${max}`;

  let value;
  if (typeof raw === 'number') {
    value = raw;
  } else if (typeof raw === 'string') {
    const text = toAsciiDigits(raw.trim());
    if (text === '') return { ok: false, messageTh: `กรุณาระบุเลขที่ (${min}–${max})` };
    if (!/^\d{1,3}$/.test(text)) return { ok: false, messageTh: rangeMessage };
    value = Number(text);
  } else {
    return { ok: false, messageTh: `กรุณาระบุเลขที่ (${min}–${max})` };
  }

  if (!Number.isInteger(value) || value < min || value > max) {
    return { ok: false, messageTh: rangeMessage };
  }
  return { ok: true, value };
}

/**
 * Validate the learner's full name: 2–60 letters, spaces, dots, hyphens or apostrophes.
 * @param {unknown} raw
 * @returns {{ ok: true, value: string } | { ok: false, messageTh: string }}
 */
export function validateFullName(raw) {
  const { min, max } = ASSESSMENT_SETTINGS.fullNameLength;
  if (typeof raw !== 'string' || raw.trim() === '') {
    return { ok: false, messageTh: 'กรุณาระบุชื่อ-นามสกุล' };
  }
  const value = raw.trim().replace(/\s+/gu, ' ');
  if (value.length < min || value.length > max) {
    return { ok: false, messageTh: `ชื่อ-นามสกุลต้องยาว ${min}–${max} ตัวอักษร` };
  }
  if (!/^[\p{L}\p{M} .'-]+$/u.test(value)) {
    return { ok: false, messageTh: 'ชื่อ-นามสกุลใช้ได้เฉพาะตัวอักษร ช่องว่าง จุด ขีดกลาง และเครื่องหมายอัญประกาศเดี่ยว' };
  }
  return { ok: true, value };
}

/**
 * Validate the class / room label, for example "ม.6/1": 1–20 letters, digits, spaces, dots, slashes or hyphens.
 * @param {unknown} raw
 * @returns {{ ok: true, value: string } | { ok: false, messageTh: string }}
 */
export function validateClassroom(raw) {
  const { min, max } = ASSESSMENT_SETTINGS.classroomLength;
  if (typeof raw !== 'string' || raw.trim() === '') {
    return { ok: false, messageTh: 'กรุณาระบุชั้น/ห้อง เช่น ม.6/1' };
  }
  const value = raw.trim().replace(/\s+/gu, ' ');
  if (value.length < min || value.length > max) {
    return { ok: false, messageTh: `ชั้น/ห้องต้องยาว ${min}–${max} ตัวอักษร` };
  }
  if (!/^[\p{L}\p{M}\p{N} ./-]+$/u.test(value)) {
    return { ok: false, messageTh: 'ชั้น/ห้องใช้ได้เฉพาะตัวอักษร ตัวเลข ช่องว่าง จุด ขีดเฉียง และขีดกลาง' };
  }
  return { ok: true, value };
}

/**
 * Validate the three identity fields together.
 * @param {{ fullName?: unknown, classroom?: unknown, studentNumber?: unknown }} input
 * @returns {{ ok: true, value: { fullName: string, classroom: string, studentNumber: number } }
 *          | { ok: false, errors: Record<'fullName'|'classroom'|'studentNumber', string> }}
 */
export function validateLearner(input = {}) {
  const name = validateFullName(input.fullName);
  const classroom = validateClassroom(input.classroom);
  const number = validateStudentNumber(input.studentNumber);

  if (name.ok && classroom.ok && number.ok) {
    return { ok: true, value: { fullName: name.value, classroom: classroom.value, studentNumber: number.value } };
  }
  const errors = {};
  if (!name.ok) errors.fullName = name.messageTh;
  if (!classroom.ok) errors.classroom = classroom.messageTh;
  if (!number.ok) errors.studentNumber = number.messageTh;
  return { ok: false, errors };
}

const NUMERIC_FORMAT_HELP =
  'ป้อนเป็นตัวเลข เช่น 12.5 หรือ 2.5e-6 หรือ 2.5×10^-6 (ใช้จุดเป็นจุดทศนิยม ไม่ต้องใส่หน่วย)';

/**
 * Check one answer against one question.
 * @param {{ type: 'choice'|'numeric', options?: {id: string}[], correctOptionId?: string,
 *           expected?: number, tolerance?: number }} question
 * @param {unknown} rawAnswer - An option id (choice) or the typed text (numeric).
 * @returns {{ status: 'correct'|'incorrect'|'blank'|'invalid', isCorrect: boolean,
 *             value?: number, messageTh?: string }}
 *   `invalid` means the answer could not be read (it is not an answer yet); `blank` means empty.
 */
export function gradeAnswer(question, rawAnswer) {
  if (typeof rawAnswer !== 'string' || rawAnswer.trim() === '') {
    return { status: 'blank', isCorrect: false, messageTh: 'ยังไม่ได้ตอบ' };
  }
  if (rawAnswer.length > ASSESSMENT_SETTINGS.maxAnswerLength) {
    return { status: 'invalid', isCorrect: false, messageTh: 'คำตอบยาวเกินไป' };
  }

  if (question.type === 'choice') {
    const known = question.options.some((option) => option.id === rawAnswer);
    if (!known) return { status: 'invalid', isCorrect: false, messageTh: 'ตัวเลือกที่เลือกไม่ถูกต้อง' };
    const isCorrect = rawAnswer === question.correctOptionId;
    return { status: isCorrect ? 'correct' : 'incorrect', isCorrect };
  }

  const parsed = parseNumericAnswer(rawAnswer);
  if (!parsed.ok) {
    return {
      status: 'invalid',
      isCorrect: false,
      messageTh: parsed.reason === 'range' ? 'ค่านี้ใหญ่หรือเล็กเกินไป หรือหารด้วยศูนย์' : NUMERIC_FORMAT_HELP
    };
  }
  const isCorrect = isWithinRelativeTolerance(parsed.value, question.expected, question.tolerance);
  return { status: isCorrect ? 'correct' : 'incorrect', isCorrect, value: parsed.value };
}

/**
 * Score a whole paper. Blank and unreadable answers count as wrong (0 points).
 * @param {readonly object[]} questions
 * @param {Readonly<Record<string, string>>} answers - Raw answers keyed by question id.
 * @returns {{ items: { questionId: string, status: string, isCorrect: boolean, score: number, maxScore: number }[],
 *             score: number, maxScore: number, correctCount: number, percent: number, passed: boolean }}
 */
export function scorePaper(questions, answers) {
  const perQuestion = APP_CONFIG.exam.scorePerQuestion;
  const items = questions.map((question) => {
    const graded = gradeAnswer(question, answers[question.id]);
    return {
      questionId: question.id,
      status: graded.status,
      isCorrect: graded.isCorrect,
      score: graded.isCorrect ? perQuestion : 0,
      maxScore: perQuestion
    };
  });
  const score = items.reduce((sum, item) => sum + item.score, 0);
  const maxScore = items.length * perQuestion;
  return {
    items,
    score,
    maxScore,
    correctCount: items.filter((item) => item.isCorrect).length,
    percent: maxScore === 0 ? 0 : (score / maxScore) * 100,
    passed: score >= APP_CONFIG.exam.passingScore
  };
}
