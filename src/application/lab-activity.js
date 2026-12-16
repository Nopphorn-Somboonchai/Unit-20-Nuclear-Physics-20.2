/**
 * @file lab-activity.js
 * @description What SIM01A (constant-activity.js) and SIM01B (half-life-activity.js) share: who is
 * working on which set of throws, the six steps with their progress, the written answers and the
 * demonstration mode of the teacher. No DOM, Canvas, storage or rendering code here.
 *
 * A demonstration is a separate object, so it can never change the learner's own work. Methods named
 * demo… exist for it only and throw for a learner.
 */

import { MIN_ANSWER_LENGTH } from './activity-content.js';
import { DEMO_SETS, setNumberFor } from './lab-access.js';

/** After this many wrong counts the painted dice are marked. */
export const COUNTS_BEFORE_HINT = 2;
const ROUNDING_SLACK = 1e-9;

export const isClose = (actual, expected, tolerance) => Math.abs(actual - expected) <= tolerance + ROUNDING_SLACK;

export class LabActivity {
  /**
   * @param {object} content - ACTIVITY_20_1 or ACTIVITY_20_2.
   * @param {{ demo?: boolean, onUpdate?: ((snapshot: object) => void) | null }} [options]
   */
  constructor(content, { demo = false, onUpdate = null } = {}) {
    this.content = content;
    this.demo = demo;
    this.onUpdate = onUpdate;
    this._clear();
    if (demo) this._open(DEMO_SETS.min, 'ชุดสาธิต');
    this._emit();
  }

  /** Begin with the learner's own set of throws. @param {{ room: number, roll: number }} identity @throws {RangeError} */
  start({ room, roll }) {
    const setNumber = setNumberFor({ room, roll });
    this._clear();
    this._open(setNumber, `ห้อง ${room} เลขที่ ${roll}`);
    this._emit({ kind: 'info', textTh: this.startMessageTh });
  }

  /** Demonstration with any set: a demonstration set, or the set of a learner to check. */
  demoOpen(setNumber, ownerTh) {
    this._requireDemo();
    this._clear();
    this._open(setNumber, ownerTh);
    this._emit();
  }

  /** Forget everything, including who is working. */
  reset() {
    this._clear();
    this._emit();
  }

  /** @param {number} index @param {string} text */
  setAnswer(index, text) {
    this._requireAnswer(index);
    this.answers[index].text = String(text);
    if (!this._answerReady(index)) this.answers[index].open = false;
    this._emit(this.feedback);
  }

  /** Open or close the model answer, once the learner has written an answer of their own. */
  toggleModelAnswer(index) {
    this._requireAnswer(index);
    if (!this._answerReady(index)) return;
    this.answers[index].open = !this.answers[index].open;
    this._emit(this.feedback);
  }

  /** Demonstration: make everything before `step` done. @param {number} step - 1 to 6. */
  demoGoTo(step) {
    this._requireDemo();
    if (!Number.isInteger(step) || step < 1 || step > this.content.steps.length) throw new RangeError(`Unknown step: ${String(step)}`);
    this._open(this.setNumber, this.ownerTh);
    this._fillBefore(step);
    this._emit();
  }

  getSnapshot() {
    return this.snapshot;
  }

  /** @private */
  _clear() {
    this.answers = this.content.questions.map(() => ({ text: '', open: false }));
    this._open(null, '');
  }

  /** @private */
  _open(setNumber, ownerTh) {
    this.setNumber = setNumber;
    this.ownerTh = ownerTh;
    this._begin(setNumber);
  }

  /** @private */
  _requireDemo() {
    if (!this.demo) throw new Error('Only a demonstration can do this');
  }

  /** @private */
  _requireAnswer(index) {
    if (!this.answers[index]) throw new RangeError(`Unknown question: ${String(index)}`);
  }

  /** @private */
  _answerLength(index) {
    return this.answers[index].text.trim().length;
  }

  /** @private Model answers open after the throws are finished and the learner has written something. */
  _answerReady(index) {
    return this.demo || (this._answerLength(index) >= MIN_ANSWER_LENGTH && this._practicalDone().every(Boolean));
  }

  /** @private */
  _steps() {
    const answered = !this.demo && this.answers.every((_, i) => this._answerLength(i) >= MIN_ANSWER_LENGTH);
    const done = [...this._practicalDone(), answered];
    const current = done.indexOf(false);
    return this.content.steps.map((step, i) => Object.freeze({ ...step, number: i + 1, done: done[i], current: i === current }));
  }

  /** @private */
  _emit(feedback = null) {
    this.feedback = feedback;
    const steps = this._steps();
    const completed = steps.filter((step) => step.done).length;
    this.snapshot = Object.freeze({
      number: this.content.number,
      isDemo: this.demo,
      started: this.setNumber !== null,
      setNumber: this.setNumber,
      ownerTh: this.ownerTh,
      steps,
      progress: Object.freeze({ completed, total: steps.length, percent: Math.round((completed / steps.length) * 100) }),
      feedback,
      answers: this.content.questions.map((question, i) => Object.freeze({
        questionTh: question.questionTh,
        text: this.answers[i].text,
        length: this._answerLength(i),
        ready: this._answerReady(i),
        modelTh: this.answers[i].open ? question.modelTh : null
      })),
      ...this._detail()
    });
    this.onUpdate?.(this.snapshot);
  }
}
