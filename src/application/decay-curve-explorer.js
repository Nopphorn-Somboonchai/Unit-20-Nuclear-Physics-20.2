/**
 * @file decay-curve-explorer.js
 * @description Application Service for INFO01 — the decay curve and the half-life (figures 20.19 and
 * 20.20, pp.153–154). The learner picks an isotope of table 20.5, or "element X" with a half-life of
 * their own choice, and moves along the time axis. No DOM, Canvas or storage code lives here.
 *
 * Model: N/N₀ = e^(−λt) with λ = 0.693/T½ (equations 20.9a and 20.10b). The same curve gives A/A₀ and
 * m/m₀ (20.9b, 20.9c), so the switch changes the name of the vertical axis, not the numbers.
 * Limits: the half-lives are the rounded values of table 20.5; the curve describes a large number of
 * nuclei, a small sample scatters around it (see SIM01).
 */

import { lambdaFromHalfLife, remainingExp, remainingHalvings } from '../physics/decay.js';
import { HALF_LIVES, getHalfLife } from '../physics/radiation-data.js';
import { formatSignificant } from '../utils/format.js';

/** The time axis runs from 0 to this many half-lives; the slider moves in tenths of a half-life. */
export const MAX_HALF_LIVES = 5;
export const STEPS_PER_HALF_LIFE = 10;

/** Element X: an invented element whose half-life the learner sets, 1–20 hours. */
export const ELEMENT_X_ID = 'X';
export const ELEMENT_X_HALF_LIFE = Object.freeze({ min: 1, max: 20, step: 1, initial: 10, unitTh: 'ชั่วโมง' });

/** Choices for the isotope chips: table 20.5 in order, then element X. */
export const DECAY_CHOICES = Object.freeze([
  ...HALF_LIVES.map((item) => Object.freeze({ id: item.id, element: item.symbol, A: item.A, nameTh: item.nameTh, captionTh: '' })),
  Object.freeze({ id: ELEMENT_X_ID, element: 'ธาตุ X', A: null, nameTh: 'ธาตุ X (กำหนดครึ่งชีวิตเอง)', captionTh: '' })
]);

/** What the vertical axis shows. */
export const QUANTITIES = Object.freeze({
  N: Object.freeze({ id: 'N', ratio: 'N/N₀', nameTh: 'จำนวนนิวเคลียส' }),
  A: Object.freeze({ id: 'A', ratio: 'A/A₀', nameTh: 'กัมมันตภาพ' }),
  m: Object.freeze({ id: 'm', ratio: 'm/m₀', nameTh: 'มวล' })
});

export const DEFAULT_ISOTOPE_ID = 'I-131';
const DEFAULT_STATE = Object.freeze({ isotopeId: DEFAULT_ISOTOPE_ID, customHalfLife: ELEMENT_X_HALF_LIFE.initial, quantityId: 'N', step: STEPS_PER_HALF_LIFE });

/** The curve itself, in half-lives: the same for every isotope, so it is calculated once. */
const CURVE = Object.freeze(
  Array.from({ length: MAX_HALF_LIVES * 20 + 1 }, (_, i) => {
    const halfLives = i / 20;
    return Object.freeze({ halfLives, ratio: remainingExp(1, lambdaFromHalfLife(1), halfLives) });
  })
);

/** The points of figure 20.20: t = T½, 2T½, 3T½ … with N₀/2ⁿ left. */
const MARKS = Object.freeze(
  Array.from({ length: MAX_HALF_LIVES }, (_, i) => Object.freeze({ n: i + 1, ratio: remainingHalvings(1, i + 1) }))
);

/** Round away floating-point dust such as 16.799999999999997 before a time is printed. */
const tidy = (value) => Number(value.toPrecision(12));

/** A half-life or a time as plain text: plain digits where they are readable, else × 10ⁿ (7.1 × 10⁸, as in table 20.5). */
function timeText(value) {
  const tidied = tidy(value);
  if (tidied === 0) return '0';
  return tidied >= 1e5 ? formatSignificant(tidied, 3).replace(/\.?0+ ×/, ' ×') : String(Number(tidied.toPrecision(5)));
}

function buildSnapshot({ isotopeId, customHalfLife, quantityId, step }) {
  const isCustom = isotopeId === ELEMENT_X_ID;
  const item = isCustom
    ? { id: ELEMENT_X_ID, nameTh: 'ธาตุ X', halfLife: customHalfLife, unitTh: ELEMENT_X_HALF_LIFE.unitTh }
    : getHalfLife(isotopeId);
  const quantity = QUANTITIES[quantityId];
  if (!quantity) throw new RangeError(`Unknown quantity: "${String(quantityId)}"`);
  const halfLives = step / STEPS_PER_HALF_LIFE;
  const time = halfLives * item.halfLife;
  const lambda = lambdaFromHalfLife(item.halfLife);
  const ratio = Number.isInteger(halfLives) ? remainingHalvings(1, halfLives) : remainingExp(1, lambda, time);
  const percent = ratio * 100;
  const ratioText = ratio === 1 ? '1' : formatSignificant(ratio, 3);

  return Object.freeze({
    isotopeId,
    isCustom,
    customHalfLife,
    quantity,
    step,
    halfLives,
    ratio,
    curve: CURVE,
    marks: MARKS,
    maxHalfLives: MAX_HALF_LIVES,
    unitTh: item.unitTh,
    halfLifeText: timeText(item.halfLife),
    tickTexts: Object.freeze(Array.from({ length: MAX_HALF_LIVES + 1 }, (_, n) => timeText(n * item.halfLife))),
    text: Object.freeze({
      name: item.nameTh,
      halfLife: `${timeText(item.halfLife)} ${item.unitTh}`,
      lambda: `${formatSignificant(lambda, 3)} ต่อ${item.unitTh}`,
      time: `${timeText(time)} ${item.unitTh}`,
      halfLives: `${halfLives} เท่า`,
      ratio: ratioText
    }),
    summaryTh:
      `${item.nameTh} มีครึ่งชีวิต ${timeText(item.halfLife)} ${item.unitTh} เมื่อเวลาผ่านไป ${timeText(time)} ${item.unitTh} ` +
      `(${halfLives} เท่าของครึ่งชีวิต) ${quantity.nameTh}ที่เหลือเป็น ${ratioText} เท่าของค่าเริ่มต้น หรือประมาณร้อยละ ${formatSignificant(percent, 3)}`
  });
}

/** INFO01 orchestrator: state + snapshot, with the plotter and an update callback injected. */
export class DecayCurveExplorer {
  /**
   * @param {{ plotter?: { render?: Function } | null, onUpdate?: ((snapshot: object) => void) | null }} [options]
   */
  constructor({ plotter = null, onUpdate = null } = {}) {
    this.plotter = plotter;
    this.onUpdate = onUpdate;
    this._apply(DEFAULT_STATE);
  }

  /** @param {string} isotopeId - An id of `DECAY_CHOICES`. */
  selectIsotope(isotopeId) {
    this._apply({ ...this.state, isotopeId });
  }

  /** Half-life of element X in hours; also selects element X. @throws {RangeError} Outside 1–20. */
  setCustomHalfLife(hours) {
    const { min, max } = ELEMENT_X_HALF_LIFE;
    if (!Number.isInteger(hours) || hours < min || hours > max) {
      throw new RangeError(`The half-life of element X must be a whole number from ${min} to ${max} hours (received: ${String(hours)})`);
    }
    this._apply({ ...this.state, isotopeId: ELEMENT_X_ID, customHalfLife: hours });
  }

  /** @param {'N'|'A'|'m'} quantityId */
  setQuantity(quantityId) {
    this._apply({ ...this.state, quantityId });
  }

  /** @param {number} step - Time in tenths of a half-life, 0 to 10 × MAX_HALF_LIVES. */
  setStep(step) {
    if (!Number.isInteger(step) || step < 0 || step > MAX_HALF_LIVES * STEPS_PER_HALF_LIFE) {
      throw new RangeError(`step must be an integer from 0 to ${MAX_HALF_LIVES * STEPS_PER_HALF_LIFE} (received: ${String(step)})`);
    }
    this._apply({ ...this.state, step });
  }

  reset() {
    this._apply(DEFAULT_STATE);
  }

  getSnapshot() {
    return this.snapshot;
  }

  render() {
    this.plotter?.render?.(this.snapshot);
  }

  /** @private */
  _apply(state) {
    this.snapshot = buildSnapshot(state);
    this.state = state;
    this.render();
    this.onUpdate?.(this.snapshot);
  }
}
