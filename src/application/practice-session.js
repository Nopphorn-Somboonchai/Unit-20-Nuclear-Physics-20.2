/**
 * @file practice-session.js
 * @description Application Service for PRA01 — the 20-question practice. One session is one attempt:
 * it builds the paper once (standard or random mode), keeps the latest checked result of each
 * question, and reports progress. Nothing is stored anywhere (the practice is not scored and is not
 * saved); a page reload starts a new attempt. No DOM, storage or random source lives here: the
 * attempt seed is supplied by the adapter, so the same session always rebuilds the same paper
 * (Dynamic-Quiz-System-Rules.md, "Attempt-Scoped Determinism").
 *
 * Retrying a question keeps the same numbers (same attempt); asking for a new random set means
 * creating a new session with a new seed.
 */

import { QUESTION_CATEGORIES, buildPracticePaper } from './assessment-bank.js';
import { gradeAnswer, validateStudentNumber } from './assessment-rules.js';

/** @typedef {'unanswered'|'correct'|'incorrect'} QuestionStatus */

export class PracticeSession {
  /**
   * @param {{ mode?: 'standard'|'random', studentNumber?: unknown, seed?: number }} [options]
   *   Random mode needs a valid student number (1–40) and an integer seed.
   * @throws {RangeError|TypeError} For an unknown mode, a bad student number or a missing seed.
   * @throws {import('./assessment-bank.js').QuestionGenerationError} When a question cannot be generated safely.
   */
  constructor({ mode = 'standard', studentNumber, seed } = {}) {
    if (mode !== 'standard' && mode !== 'random') {
      throw new RangeError(`mode must be "standard" or "random" (received: ${String(mode)})`);
    }
    this.mode = mode;
    this.studentNumber = null;
    this.seed = null;

    if (mode === 'random') {
      const checked = validateStudentNumber(studentNumber);
      if (!checked.ok) throw new RangeError(checked.messageTh);
      if (!Number.isInteger(seed)) throw new TypeError('seed must be an integer in random mode');
      this.studentNumber = checked.value;
      this.seed = seed;
    }

    this.questions = Object.freeze(
      buildPracticePaper(mode === 'random' ? { mode, studentNumber: this.studentNumber, seed } : { mode })
    );
    /** @type {Map<string, { status: 'correct'|'incorrect', answer: string }>} */
    this.results = new Map();
  }

  /**
   * @param {string} questionId
   * @returns {Readonly<object>}
   * @throws {RangeError} For an unknown id.
   */
  getQuestion(questionId) {
    const question = this.questions.find((item) => item.id === questionId);
    if (!question) throw new RangeError(`Unknown question: "${questionId}"`);
    return question;
  }

  /**
   * Check an answer. A blank or unreadable answer is returned as such and is NOT recorded, so a typo
   * never counts as a wrong attempt.
   * @param {string} questionId
   * @param {string} rawAnswer
   * @returns {ReturnType<typeof gradeAnswer>}
   */
  check(questionId, rawAnswer) {
    const question = this.getQuestion(questionId);
    const graded = gradeAnswer(question, rawAnswer);
    if (graded.status === 'correct' || graded.status === 'incorrect') {
      this.results.set(questionId, { status: graded.status, answer: rawAnswer });
    }
    return graded;
  }

  /** Forget the result of one question so it can be answered again (the numbers stay the same). */
  retry(questionId) {
    this.getQuestion(questionId);
    this.results.delete(questionId);
  }

  /**
   * @param {string} questionId
   * @returns {{ status: QuestionStatus, answer: string }}
   */
  getState(questionId) {
    this.getQuestion(questionId);
    const result = this.results.get(questionId);
    return result ? { status: result.status, answer: result.answer } : { status: 'unanswered', answer: '' };
  }

  /**
   * @returns {{ total: number, answered: number, correct: number,
   *             categories: { id: string, shortTh: string, titleTh: string, total: number, answered: number, correct: number }[] }}
   */
  getProgress() {
    const categories = QUESTION_CATEGORIES.map((category) => {
      const members = this.questions.filter((question) => question.category === category.id);
      const answered = members.filter((question) => this.results.has(question.id)).length;
      const correct = members.filter((question) => this.results.get(question.id)?.status === 'correct').length;
      return { ...category, total: members.length, answered, correct };
    });
    return {
      total: this.questions.length,
      answered: categories.reduce((sum, item) => sum + item.answered, 0),
      correct: categories.reduce((sum, item) => sum + item.correct, 0),
      categories
    };
  }
}
