/**
 * @file dice-lab.js
 * @description The dice throws of textbook activities 20.1 and 20.2 (pp.146–147 and 150–152), used by
 * SIM01A (constant-activity.js) and SIM01B (half-life-activity.js), and the Application Service of the
 * free exploration with 10- and 20-faced dice (`DiceLab`). One die stands for one radioactive nucleus;
 * a die that lands with a painted face up stands for a nucleus that decays. No DOM, Canvas, storage or
 * rendering code here.
 *
 * The exploration offers no six-faced dice: the learners throw those themselves in SIM01A and SIM01B,
 * and the exploration would show their results at once.
 *
 * Two modes
 *   constant   (activity 20.1) throw 30, 40 and 50 dice five times each; the dice are all put back
 *              every time. Report the painted dice per throw, their mean and mean ÷ number of dice.
 *   half-life  (activity 20.2) start with 40 dice, take out every painted one, throw the rest again.
 *              Three rounds; report the mean number left after each throw and read from that graph
 *              the number of throws that leave 20, 10 and 5 dice.
 *
 * Owner decision R2-D02: the simulation shows ONLY what was thrown. There is no theoretical curve and
 * no expected value, because a discrete throw model and T½ = 0.693/p do not agree (see PROJECT_STATE).
 *
 * Every throw comes from a seeded generator: the same set number gives the same dice, so a class can
 * compare results. "Throw again" moves on to the next set number.
 *
 * Rounds of unequal length: a round of the activity ends with 1–3 dice or none. So that every mean
 * is the mean of three rounds, all rounds are thrown until the last of them has at most 3 dice.
 */

import { createSeededRandom, hashSeed } from '../utils/seeded-random.js';
import { formatSignificant } from '../utils/format.js';

export const MODES = Object.freeze(['constant', 'half-life']);
/** Kinds of dice: 6 faces (both activities), 10 faces (problem 10) and 20 faces (p.147, problem 8). */
export const FACE_CHOICES = Object.freeze([6, 10, 20]);
/** The dice of the free exploration. */
export const EXPLORE_FACES = Object.freeze([10, 20]);
/** Painted faces: 1 (activities 20.1 and 20.2 part 1) or 2 (activity 20.2 part 2). */
export const PAINTED_CHOICES = Object.freeze([1, 2]);
/** Numbers of dice of activity 20.1. */
export const DICE_COUNTS = Object.freeze([30, 40, 50]);
export const THROWS_PER_COUNT = 5;
/** Activity 20.2: 40 dice, three rounds, stop at 1–3 dice; read the graph at 20, 10 and 5 dice. */
export const HALF_LIFE_DICE = 40;
export const ROUNDS = 3;
export const STOP_AT = 3;
export const READING_LEVELS = Object.freeze([20, 10, 5]);
/** Safety limit; with the dice offered here a round needs far fewer throws. */
const MAX_THROWS = 1000;
/** Set numbers run from 1 to this limit and then start again at 1. */
export const MAX_SET = 999;

const DEFAULT_STATE = Object.freeze({ mode: 'constant', faces: 10, painted: 1, setNumber: 1, throwIndex: 1 });

const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Throw `count` dice once. @returns {readonly number[]} The face of every die, from 0 to faces − 1. */
function throwDice(random, count, faces) {
  return Object.freeze(Array.from({ length: count }, () => Math.floor(random() * faces)));
}

/** Number of dice with a painted face up. Faces 0…painted − 1 are the painted ones. */
export function countPainted(diceUp, painted) {
  return diceUp.filter((face) => face < painted).length;
}

function requireDice(faces, painted, setNumber) {
  if (!FACE_CHOICES.includes(faces)) throw new RangeError(`faces must be one of ${FACE_CHOICES.join(', ')} (received: ${String(faces)})`);
  if (!PAINTED_CHOICES.includes(painted)) throw new RangeError(`painted must be 1 or 2 (received: ${String(painted)})`);
  if (!Number.isInteger(setNumber) || setNumber < 1 || setNumber > MAX_SET) {
    throw new RangeError(`setNumber must be an integer from 1 to ${MAX_SET} (received: ${String(setNumber)})`);
  }
}

/**
 * Activity 20.1: five throws of 30, 40 and 50 dice.
 * @param {{ faces: number, painted: number, setNumber: number }} options
 * @returns {readonly { dice: number, diceUp: readonly (readonly number[])[], throws: readonly number[],
 *   mean: number, ratio: number }[]} `diceUp` holds the face of every die of every throw.
 */
export function runConstantActivity({ faces, painted, setNumber }) {
  requireDice(faces, painted, setNumber);
  return Object.freeze(DICE_COUNTS.map((dice) => {
    const random = createSeededRandom(hashSeed('dice-constant', setNumber, faces, painted, dice));
    const diceUp = Object.freeze(Array.from({ length: THROWS_PER_COUNT }, () => throwDice(random, dice, faces)));
    const throws = Object.freeze(diceUp.map((thrown) => countPainted(thrown, painted)));
    const average = mean(throws);
    return Object.freeze({ dice, diceUp, throws, mean: average, ratio: average / dice });
  }));
}

/**
 * Read a falling graph: the number of throws at which the straight line between two neighbouring
 * points reaches `level`.
 * @param {readonly number[]} values - Mean number of dice left after 0, 1, 2, … throws.
 * @param {number} level
 * @returns {number | null} null when the graph never falls to the level.
 */
export function readThrowsAt(values, level) {
  if (values[0] <= level) return 0;
  for (let k = 1; k < values.length; k += 1) {
    if (values[k] <= level) return k - 1 + (values[k - 1] - level) / (values[k - 1] - values[k]);
  }
  return null;
}

/**
 * Activity 20.2: three rounds of 40 dice, taking the painted ones out after every throw.
 * @param {{ faces: number, painted: number, setNumber: number }} options
 * @returns {Readonly<{ rounds: readonly (readonly number[])[], diceUp: readonly (readonly (readonly number[])[])[],
 *   means: readonly number[], readings: readonly { level: number, throws: number | null }[] }>}
 *   `diceUp[round][k]` holds the dice of throw k + 1.
 */
export function runHalfLifeActivity({ faces, painted, setNumber }) {
  requireDice(faces, painted, setNumber);
  const generators = Array.from({ length: ROUNDS }, (_, round) =>
    createSeededRandom(hashSeed('dice-half-life', setNumber, faces, painted, round + 1)));
  const rounds = generators.map(() => [HALF_LIFE_DICE]);
  const diceUp = generators.map(() => []);
  for (let k = 0; k < MAX_THROWS && rounds.some((round) => round.at(-1) > STOP_AT); k += 1) {
    rounds.forEach((round, i) => {
      const thrown = throwDice(generators[i], round.at(-1), faces);
      diceUp[i].push(thrown);
      round.push(round.at(-1) - countPainted(thrown, painted));
    });
  }
  const means = rounds[0].map((_, k) => mean(rounds.map((round) => round[k])));
  return Object.freeze({
    rounds: Object.freeze(rounds.map((round) => Object.freeze(round))),
    diceUp: Object.freeze(diceUp.map((round) => Object.freeze(round))),
    means: Object.freeze(means),
    readings: Object.freeze(READING_LEVELS.map((level) => Object.freeze({ level, throws: readThrowsAt(means, level) })))
  });
}

const diceNameTh = ({ faces, painted }) => `ลูกเหลี่ยม ${faces} หน้า แต้มสี ${painted} หน้า`;

function constantSnapshot(state) {
  const series = runConstantActivity(state);
  const throwIndex = Math.min(state.throwIndex, THROWS_PER_COUNT);
  const ratios = series.map((row) => formatSignificant(row.ratio, 2));
  return {
    series,
    halfLife: null,
    throwIndex,
    minThrow: 1,
    maxThrow: THROWS_PER_COUNT,
    table: {
      headers: ['จำนวนลูก', ...Array.from({ length: THROWS_PER_COUNT }, (_, i) => `ครั้งที่ ${i + 1}`), 'ค่าเฉลี่ย', 'อัตราส่วน'],
      rows: series.map((row) => [String(row.dice), ...row.throws.map(String), row.mean.toFixed(1), formatSignificant(row.ratio, 2)])
    },
    readouts: series.map((row) => ({
      id: `n${row.dice}`,
      labelTh: `ทอด ${row.dice} ลูก`,
      valueTh: `หงายหน้าแต้มสีครั้งที่ ${throwIndex}: ${row.throws[throwIndex - 1]} ลูก`
    })),
    summaryTh:
      `ชุดที่ ${state.setNumber}: ทอด${diceNameTh(state)} จำนวน ${DICE_COUNTS.join(', ')} ลูก อย่างละ ${THROWS_PER_COUNT} ครั้ง ` +
      `ได้ค่าเฉลี่ยของลูกที่หงายหน้าแต้มสี ${series.map((row) => row.mean.toFixed(1)).join(', ')} ลูก ` +
      `คิดเป็นอัตราส่วนต่อจำนวนลูกที่ทอด ${ratios.join(', ')} ตามลำดับ`
  };
}

const throwsText = (throws) => (throws === null ? 'อ่านไม่ได้' : throws.toFixed(1));

function halfLifeSnapshot(state) {
  const result = runHalfLifeActivity(state);
  const maxThrow = result.means.length - 1;
  const throwIndex = Math.min(state.throwIndex, maxThrow);
  const [at20, at10, at5] = result.readings.map((reading) => reading.throws);
  return {
    series: null,
    halfLife: result,
    throwIndex,
    minThrow: 0,
    maxThrow,
    table: {
      headers: ['ครั้งที่ทอด', ...result.rounds.map((_, i) => `รอบที่ ${i + 1}`), 'ค่าเฉลี่ยที่เหลือ'],
      rows: result.means.map((value, k) => [String(k), ...result.rounds.map((round) => String(round[k])), value.toFixed(1)])
    },
    readouts: result.readings.map((reading) => ({
      id: `r${reading.level}`,
      labelTh: `เหลือ ${reading.level} ลูก`,
      valueTh: `ครั้งที่ ${throwsText(reading.throws)}`
    })),
    summaryTh:
      `ชุดที่ ${state.setNumber}: เริ่มจาก${diceNameTh(state)} ${HALF_LIFE_DICE} ลูก หลังทอดครั้งที่ ${throwIndex} เหลือเฉลี่ย ` +
      `${result.means[throwIndex].toFixed(1)} ลูก · อ่านจากกราฟ จาก 40 เหลือ 20 ลูกใช้ประมาณ ${throwsText(at20)} ครั้ง ` +
      `จาก 20 เหลือ 10 ลูกใช้อีกประมาณ ${throwsText(at10 - at20)} ครั้ง และจาก 10 เหลือ 5 ลูกใช้อีกประมาณ ${throwsText(at5 - at10)} ครั้ง`
  };
}

function buildSnapshot(state) {
  const detail = state.mode === 'constant' ? constantSnapshot(state) : halfLifeSnapshot(state);
  return Object.freeze({
    mode: state.mode,
    faces: state.faces,
    painted: state.painted,
    setNumber: state.setNumber,
    diceTh: diceNameTh(state),
    ...detail
  });
}

/** Free exploration orchestrator: state + snapshot, with the plotter and an update callback injected. */
export class DiceLab {
  /**
   * @param {{ plotter?: { render?: Function } | null, onUpdate?: ((snapshot: object) => void) | null }} [options]
   */
  constructor({ plotter = null, onUpdate = null } = {}) {
    this.plotter = plotter;
    this.onUpdate = onUpdate;
    this._apply(DEFAULT_STATE);
  }

  /** @param {'constant'|'half-life'} mode @throws {RangeError} */
  setMode(mode) {
    if (!MODES.includes(mode)) throw new RangeError(`Unknown mode: "${String(mode)}"`);
    this._apply({ ...this.state, mode, throwIndex: 1 });
  }

  /** @param {number} faces - 10 or 20. @throws {RangeError} */
  setFaces(faces) {
    if (!EXPLORE_FACES.includes(faces)) throw new RangeError(`faces must be one of ${EXPLORE_FACES.join(', ')} (received: ${String(faces)})`);
    this._apply({ ...this.state, faces, throwIndex: 1 });
  }

  /** @param {number} painted - 1 or 2. */
  setPainted(painted) {
    this._apply({ ...this.state, painted, throwIndex: 1 });
  }

  /** Show the result of one throw. @param {number} throwIndex - Clamped to the throws that exist. */
  selectThrow(throwIndex) {
    if (!Number.isInteger(throwIndex)) throw new TypeError(`throwIndex must be an integer (received: ${String(throwIndex)})`);
    const { minThrow, maxThrow } = this.snapshot;
    this._apply({ ...this.state, throwIndex: Math.max(minThrow, Math.min(maxThrow, throwIndex)) });
  }

  /** Throw a new set of dice. */
  throwAgain() {
    this._apply({ ...this.state, setNumber: (this.state.setNumber % MAX_SET) + 1, throwIndex: 1 });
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
