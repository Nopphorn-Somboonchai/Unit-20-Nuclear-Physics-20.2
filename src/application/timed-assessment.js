/**
 * @file timed-assessment.js
 * @description Application Service for EXAM01 — the 5-question timed practice exam (15 minutes,
 * 10 points, pass at 6). It owns the attempt lifecycle, the timing rules, the scoring call and the
 * two records that the storage adapter keeps. No DOM, timer, storage or clock code lives here
 * (Architecture-Enforcement.md): every method that depends on time receives `now` (milliseconds
 * since the epoch) from the adapter, so the same attempt can be replayed in tests.
 *
 * Metadata (kept equal to what the start screen shows, which reads `EXAM_RULES`)
 * ------------------------------------------------------------------------------
 *  - 5 questions × 2 points = 10 points; 3 concept (multiple choice) + 2 calculation (numeric),
 *    i.e. 60% / 40%. Pass mark: 6 of 10 (60%). Time limit: 15 minutes.
 *  - Numeric answers: ±3% of the value calculated from the formulas, except mass numbers and atomic
 *    numbers, which must be exact (tolerance 0); the unit is printed beside the box and only the
 *    number is typed. Multiple choice is exact. No partial credit.
 *  - The questions are generated for one attempt from the student number R and an attempt seed B
 *    (see assessment-bank.js) and never change during that attempt.
 *
 * Timing and recovery (Timed-Exam-System-Rules.md)
 * ------------------------------------------------
 *  - The timer starts only when `start()` succeeds (after the learner pressed the start button and
 *    every question was generated). Remaining time is ALWAYS derived from the original start time:
 *    `remaining = limit − (now − startedAt)`, so refreshing, closing the tab or leaving the page
 *    never grants extra time and never pauses the clock.
 *  - Answers are kept in the session record (saved by the adapter after every change). `restore()`
 *    rebuilds the same paper from the record; if the time ran out while the learner was away the
 *    attempt is submitted as `auto-submitted` / `timeout` with recovery action `submit-expired`.
 *  - There is no refresh / tab-switch lock and no discard action (no teacher policy for either has
 *    been defined). Integrity is client-side only and is not tamper-proof: a learner who edits the
 *    browser storage can change the record. The result is for practice and stays on this device.
 *
 * Records
 * -------
 *  - Session record (while in progress): `{ version, attemptId, examId, seed, studentNumber, learner,
 *    questionIds, startedAt (ms), timeLimitSeconds, answers, savedAt }`.
 *  - Result record (after submission): follows schemas/assessment-session.schema.json of the Physics
 *    Learning Standard (schemaVersion 1.0.0, syncStatus `local-only`). The attempt seed is not part of
 *    that schema; the screen shows it as the "exam code" instead.
 */

import { APP_CONFIG, ASSESSMENT_SETTINGS } from '../shared/config.js';
import { buildExamPaper } from './assessment-bank.js';
import { formatAttemptCode, scorePaper, validateLearner } from './assessment-rules.js';

const EXAM = APP_CONFIG.exam;
const SECONDS = 1000;
const SESSION_VERSION = 1;
const MAX_DATE_MS = 8.64e15;

/** Everything the start screen and the result screen state about the exam, derived from the config. */
export const EXAM_RULES = Object.freeze({
  id: 'EXAM01',
  titleTh: 'ข้อสอบจับเวลา (Practice Exam)',
  subtitleTh: 'บทที่ 20.2 กัมมันตภาพรังสี',
  gradeTh: 'ม.6',
  unitTh: '20.2',
  topicTh: 'กัมมันตภาพรังสี',
  contentScopeTh: Object.freeze([
    'การค้นพบกัมมันตภาพรังสี และสมบัติของรังสีแอลฟา บีตา และแกมมา',
    'การสลายและสมการการสลาย (เลขมวลและเลขอะตอมรวมคงเดิม)',
    'กัมมันตภาพ A = λN และกฎการสลาย N = N₀e^(−λt)',
    'ครึ่งชีวิต T½ = ln 2 / λ'
  ]),
  questionCount: EXAM.totalQuestions,
  pointsPerQuestion: EXAM.scorePerQuestion,
  totalScore: EXAM.maxScore,
  passingScore: EXAM.passingScore,
  passingPercent: (EXAM.passingScore / EXAM.maxScore) * 100,
  durationMinutes: EXAM.durationMinutes,
  timeLimitSeconds: EXAM.durationMinutes * 60,
  conceptQuestions: ASSESSMENT_SETTINGS.examConceptQuestions,
  calculationQuestions: ASSESSMENT_SETTINGS.examCalculationQuestions,
  conceptPercent: (ASSESSMENT_SETTINGS.examConceptQuestions / EXAM.totalQuestions) * 100,
  calculationPercent: (ASSESSMENT_SETTINGS.examCalculationQuestions / EXAM.totalQuestions) * 100,
  tolerancePercent: EXAM.tolerancePercent
});

/** Assessment statuses of the Physics Learning Standard that this exam can reach. */
export const ASSESSMENT_STATUS = Object.freeze({
  IN_PROGRESS: 'in-progress',
  SUBMITTED: 'submitted',
  AUTO_SUBMITTED: 'auto-submitted'
});

/** Thrown by `TimedAssessment.start` when identity input is invalid. */
export class AssessmentInputError extends Error {
  /** @param {Record<string, string>} errors - Thai message per invalid field. */
  constructor(errors) {
    super('Invalid learner details');
    this.name = 'AssessmentInputError';
    this.errors = errors;
  }
}

function makeAttemptId(seed, startedAt) {
  return `exam01-${formatAttemptCode(seed)}-${startedAt.toString(36)}`;
}

/**
 * The numeric rule of one attempt. The schema holds a single tolerance for the whole exam, so the
 * field is written only when every numeric question of this attempt has the same tolerance (some
 * questions need an exact integer, tolerance 0); otherwise the optional field is left out.
 * @param {readonly { question: { type: string, tolerance?: number } }[]} items
 */
function numericalAnswerRule(items) {
  const tolerances = new Set(
    items.filter((item) => item.question.type === 'numeric').map((item) => item.question.tolerance)
  );
  return tolerances.size === 1 ? { tolerance: [...tolerances][0], unitRequired: false } : { unitRequired: false };
}

function isoFromMs(ms) {
  return new Date(ms).toISOString();
}

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isUint32 = (value) => Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
const isValidTime = (value) => Number.isFinite(value) && value > 0 && value < MAX_DATE_MS;

/**
 * Validate a stored session record and rebuild its paper.
 * @param {unknown} record
 * @returns {{ ok: true, state: object } | { ok: false, reasonTh: string }}
 */
function readSessionRecord(record) {
  const bad = (reasonTh = 'ข้อมูลข้อสอบที่บันทึกไว้ไม่สมบูรณ์หรือเป็นรุ่นเก่า') => ({ ok: false, reasonTh });
  if (!isPlainObject(record)) return bad();
  if (record.version !== SESSION_VERSION || record.examId !== EXAM_RULES.id) return bad();
  if (!isUint32(record.seed) || !isValidTime(record.startedAt)) return bad();
  if (record.timeLimitSeconds !== EXAM_RULES.timeLimitSeconds) return bad();
  if (record.attemptId !== makeAttemptId(record.seed, record.startedAt)) return bad();
  if (!Array.isArray(record.questionIds) || !isPlainObject(record.answers) || !isPlainObject(record.learner)) return bad();

  const learner = validateLearner({
    fullName: record.learner.fullName,
    classroom: record.learner.classroom,
    studentNumber: record.studentNumber
  });
  if (!learner.ok) return bad();

  let questions;
  try {
    questions = buildExamPaper({ studentNumber: learner.value.studentNumber, seed: record.seed });
  } catch {
    return bad();
  }
  const ids = questions.map((question) => question.id);
  if (ids.length !== record.questionIds.length || ids.some((id, i) => id !== record.questionIds[i])) return bad();

  const answers = {};
  for (const id of ids) {
    const value = record.answers[id];
    if (typeof value === 'string') answers[id] = value.slice(0, ASSESSMENT_SETTINGS.maxAnswerLength);
  }
  return {
    ok: true,
    state: { learner: learner.value, seed: record.seed, startedAt: record.startedAt, questions, answers }
  };
}

export class TimedAssessment {
  /** @private Use `TimedAssessment.start` or `TimedAssessment.restore`. */
  constructor({ learner, seed, startedAt, questions, answers = {} }) {
    this.learner = Object.freeze({ ...learner });
    this.seed = seed;
    this.startedAt = startedAt;
    this.questions = Object.freeze([...questions]);
    this.attemptId = makeAttemptId(seed, startedAt);
    this.timeLimitSeconds = EXAM_RULES.timeLimitSeconds;
    this.deadline = startedAt + this.timeLimitSeconds * SECONDS;
    this.status = ASSESSMENT_STATUS.IN_PROGRESS;
    this.lockReason = 'not-applicable';
    this.recoveryAction = 'not-applicable';
    this.recoveredAt = null;
    this.submittedAt = null;
    /** @type {Record<string, string>} */
    this.answers = { ...answers };
    this.result = null;
  }

  /**
   * Start a new attempt. Questions are generated BEFORE the clock starts, so a generation failure is
   * a setup error and costs the learner no time.
   * @param {{ learner: { fullName: unknown, classroom: unknown, studentNumber: unknown }, seed: number, now: number }} options
   * @returns {TimedAssessment}
   * @throws {AssessmentInputError} For invalid identity input.
   * @throws {TypeError} For a bad seed or clock value.
   * @throws {import('./assessment-bank.js').QuestionGenerationError} When a question cannot be generated safely.
   */
  static start({ learner, seed, now }) {
    const checked = validateLearner(learner);
    if (!checked.ok) throw new AssessmentInputError(checked.errors);
    if (!isUint32(seed)) throw new TypeError('seed must be an unsigned 32-bit integer');
    if (!isValidTime(now)) throw new TypeError('now must be a valid time in milliseconds');
    const questions = buildExamPaper({ studentNumber: checked.value.studentNumber, seed });
    return new TimedAssessment({ learner: checked.value, seed, startedAt: now, questions });
  }

  /**
   * Resume an attempt from its saved session record.
   * @param {unknown} record - Value read from storage (never trusted).
   * @param {number} now
   * @returns {{ ok: true, assessment: TimedAssessment, expired: boolean } | { ok: false, reasonTh: string }}
   *   When the time ran out while the learner was away, `assessment` is already submitted as a timeout.
   */
  static restore(record, now) {
    if (!isValidTime(now)) throw new TypeError('now must be a valid time in milliseconds');
    const read = readSessionRecord(record);
    if (!read.ok) return read;

    const assessment = new TimedAssessment(read.state);
    assessment.recoveredAt = now;
    assessment.recoveryAction = 'resume';
    if (now >= assessment.deadline) {
      assessment.finalize(assessment.deadline, 'timeout');
      assessment.recoveryAction = 'submit-expired';
    }
    return { ok: true, assessment, expired: assessment.status !== ASSESSMENT_STATUS.IN_PROGRESS };
  }

  get isInProgress() {
    return this.status === ASSESSMENT_STATUS.IN_PROGRESS;
  }

  /** @returns {string} The exam code shown to the learner. */
  get examCode() {
    return formatAttemptCode(this.seed);
  }

  /**
   * Whole seconds left, never negative and never above the limit (a clock that moved backwards cannot
   * give extra time). Zero once the attempt is submitted.
   */
  remainingSeconds(now) {
    if (!this.isInProgress) return 0;
    const left = Math.ceil((this.deadline - now) / SECONDS);
    return Math.max(0, Math.min(this.timeLimitSeconds, left));
  }

  /** True when the attempt is still open but its time is up. */
  isExpired(now) {
    return this.isInProgress && now >= this.deadline;
  }

  /**
   * Record (or change) an answer. Ignored once the attempt is over; an answer sent after the deadline
   * triggers the timeout submission instead of being accepted.
   * @param {string} questionId
   * @param {string} rawAnswer - Option id or typed text.
   * @param {number} now
   * @returns {boolean} true when the answer was stored.
   * @throws {RangeError} For a question that is not part of this exam.
   */
  setAnswer(questionId, rawAnswer, now) {
    if (!this.questions.some((question) => question.id === questionId)) {
      throw new RangeError(`Unknown question: "${questionId}"`);
    }
    if (!this.isInProgress) return false;
    if (this.isExpired(now)) {
      this.finalize(this.deadline, 'timeout');
      return false;
    }
    this.answers[questionId] = typeof rawAnswer === 'string'
      ? rawAnswer.slice(0, ASSESSMENT_SETTINGS.maxAnswerLength)
      : '';
    return true;
  }

  /**
   * Submit automatically if the time is up.
   * @returns {boolean} true when this call submitted the attempt.
   */
  autoSubmitIfExpired(now) {
    if (!this.isExpired(now)) return false;
    this.finalize(this.deadline, 'timeout');
    return true;
  }

  /**
   * Submit the attempt (the learner pressed the button). If the deadline has already passed the
   * attempt is recorded as a timeout instead.
   * @returns {ReturnType<TimedAssessment['getResult']>}
   */
  submit(now) {
    if (this.isInProgress) {
      this.finalize(Math.min(now, this.deadline), now >= this.deadline ? 'timeout' : 'manual');
    }
    return this.getResult();
  }

  /** @private */
  finalize(at, reason) {
    const submittedAt = Math.max(this.startedAt, at);
    this.submittedAt = submittedAt;
    this.status = reason === 'timeout' ? ASSESSMENT_STATUS.AUTO_SUBMITTED : ASSESSMENT_STATUS.SUBMITTED;
    this.lockReason = reason === 'timeout' ? 'timeout' : 'not-applicable';
    this.result = scorePaper(this.questions, this.answers);
  }

  /**
   * The score and a per-question review, or null while the attempt is in progress.
   * @returns {null | { status: string, lockReason: string, recoveryAction: string, startedAt: number, submittedAt: number,
   *   durationSeconds: number, score: number, maxScore: number, percent: number, passed: boolean, correctCount: number,
   *   items: { question: object, answer: string, status: string, isCorrect: boolean, score: number, maxScore: number }[] }}
   */
  getResult() {
    if (this.isInProgress || !this.result) return null;
    const { items, ...totals } = this.result;
    return {
      status: this.status,
      lockReason: this.lockReason,
      recoveryAction: this.recoveryAction,
      startedAt: this.startedAt,
      submittedAt: this.submittedAt,
      durationSeconds: this.durationSeconds(),
      ...totals,
      items: items.map((item, index) => ({
        ...item,
        question: this.questions[index],
        answer: this.answers[item.questionId] ?? ''
      }))
    };
  }

  /** @private */
  durationSeconds() {
    const seconds = Math.round((this.submittedAt - this.startedAt) / SECONDS);
    return Math.max(0, Math.min(this.timeLimitSeconds, seconds));
  }

  /**
   * The record the adapter saves while the attempt is open.
   * @param {number} now - Time of saving.
   */
  toSessionRecord(now) {
    return {
      version: SESSION_VERSION,
      attemptId: this.attemptId,
      examId: EXAM_RULES.id,
      seed: this.seed,
      studentNumber: this.learner.studentNumber,
      learner: { fullName: this.learner.fullName, classroom: this.learner.classroom },
      questionIds: this.questions.map((question) => question.id),
      startedAt: this.startedAt,
      timeLimitSeconds: this.timeLimitSeconds,
      answers: { ...this.answers },
      savedAt: now
    };
  }

  /**
   * The finished attempt as an `assessment-session` record (schema 1.0.0, local-only).
   * @returns {object}
   * @throws {Error} While the attempt is still in progress.
   */
  toResultRecord() {
    const result = this.getResult();
    if (!result) throw new Error('The attempt has not been submitted yet');
    const record = {
      schemaVersion: '1.0.0',
      exam: {
        id: EXAM_RULES.id,
        title: `${EXAM_RULES.titleTh} ${EXAM_RULES.subtitleTh}`,
        grade: EXAM_RULES.gradeTh,
        unit: EXAM_RULES.unitTh,
        topic: EXAM_RULES.topicTh,
        contentScope: [...EXAM_RULES.contentScopeTh],
        questionCount: EXAM_RULES.questionCount,
        pointsPerQuestion: EXAM_RULES.pointsPerQuestion,
        totalScore: EXAM_RULES.totalScore,
        timeLimitSeconds: EXAM_RULES.timeLimitSeconds,
        numericalAnswerRule: numericalAnswerRule(result.items)
      },
      learner: {
        fullName: this.learner.fullName,
        classroom: this.learner.classroom,
        studentNumber: this.learner.studentNumber
      },
      startedAt: isoFromMs(this.startedAt),
      submittedAt: isoFromMs(this.submittedAt),
      answers: result.items.map((item) => {
        const entry = {
          questionId: item.questionId,
          value: item.answer.trim() === '' ? null : item.answer,
          score: item.score,
          maxScore: item.maxScore,
          isCorrect: item.isCorrect
        };
        if (item.question.type === 'numeric') entry.unit = item.question.unitLabel;
        return entry;
      }),
      score: result.score,
      maxScore: result.maxScore,
      status: this.status,
      syncStatus: 'local-only',
      lockReason: this.lockReason,
      recoveryAction: this.recoveryAction,
      durationSeconds: result.durationSeconds
    };
    if (this.recoveredAt !== null) record.recoveredAt = isoFromMs(this.recoveredAt);
    return record;
  }
}
