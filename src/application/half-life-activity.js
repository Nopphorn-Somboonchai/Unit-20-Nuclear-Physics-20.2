/**
 * @file half-life-activity.js
 * @description Application Service of SIM01B — textbook activity 20.2. Two parts (one and two painted
 * faces). In each part 40 dice are thrown, the painted ones are taken out and the rest is thrown again,
 * for three rounds. The learner counts in the first round, works out the first means, draws the graph
 * on the worksheet and reads from it the throws that leave 20, 10 and 5 dice.
 *
 * Every round of a part has the same number of throws (see dice-lab.js), so each mean is the mean of
 * three rounds. The graph shows thrown results only (R2-D02), and only after the learner has read
 * their own graph.
 */

import { ACTIVITY_20_2 } from './activity-content.js';
import { HALF_LIFE_DICE, READING_LEVELS, ROUNDS, countPainted, runHalfLifeActivity } from './dice-lab.js';
import { COUNTS_BEFORE_HINT, LabActivity, isClose } from './lab-activity.js';
import { parseNumericAnswer } from '../utils/numeric-answer.js';

/** Means that the learner works out in each part; the page fills in the others. */
export const MEANS_TO_CALCULATE = 3;
/** Means may be rounded to one decimal place. */
export const MEAN_TOLERANCE = 0.05;
/** Readings come from a graph drawn by hand. */
export const READING_TOLERANCE = 1;

const PARTS = Object.freeze([
  Object.freeze({ id: '1', painted: 1, nameTh: 'ตอนที่ 1', labelTh: 'ตอนที่ 1 (แต้มสี 1 หน้า)' }),
  Object.freeze({ id: '2', painted: 2, nameTh: 'ตอนที่ 2', labelTh: 'ตอนที่ 2 (แต้มสี 2 หน้า)' })
]);

function partIndex(id) {
  const index = PARTS.findIndex((part) => part.id === String(id));
  if (index < 0) throw new RangeError(`Unknown part: ${String(id)}`);
  return index;
}

export class HalfLifeActivity extends LabActivity {
  constructor(options) {
    super(ACTIVITY_20_2, options);
  }

  get startMessageTh() {
    return `กด "${PARTS[0].nameTh}: ใส่ ${HALF_LIFE_DICE} ลูก" เพื่อเริ่มขั้นที่ 1`;
  }

  /** @param {string} id - '1' or '2'; part 2 opens when part 1 is finished. @throws {RangeError} */
  loadBox(id) {
    const index = partIndex(id);
    if (!this._canLoad(index)) return;
    this.parts[index].loaded = true;
    this._show(index);
    this._emit({ kind: 'info', textTh: `ใส่ลูกบาศก์ที่แต้มสี ${PARTS[index].painted} หน้า ${HALF_LIFE_DICE} ลูกแล้ว กด "ทอดลูกบาศก์"` });
  }

  /** Look at the table of one part. @param {string} id @throws {RangeError} */
  selectPart(id) {
    const index = partIndex(id);
    if (!this.parts[index].loaded || this.tray?.pending) return;
    this._show(index);
    this._emit();
  }

  throwDice() {
    if (!this._canThrow()) return;
    const round = this._round();
    this.tray = { round, index: this._part().recorded[round], pending: true, wrong: 0, highlight: false };
    if (round === 0) {
      this._emit({ kind: 'info', textTh: 'คัดลูกที่หงายหน้าแต้มสีออก นับลูกที่เหลือ พิมพ์จำนวน แล้วกด "บันทึกผล"' });
      return;
    }
    const { out, left } = this._trayCounts();
    this._recordNow();
    this._emit({ kind: 'ok', textTh: `คัดออก ${out} ลูก เหลือ ${left} ลูก ${this._afterRecordTh()}` });
  }

  /** @param {string} text - The learner's count of the dice that are left. */
  record(text) {
    if (!this.tray?.pending) return;
    const { out, left } = this._trayCounts();
    const parsed = parseNumericAnswer(text);
    if (!parsed.ok || !Number.isInteger(parsed.value) || parsed.value < 0) {
      this._emit({ kind: 'error', textTh: 'พิมพ์จำนวนลูกเป็นจำนวนเต็ม' });
      return;
    }
    if (parsed.value !== left) {
      this.tray.wrong += 1;
      if (this.tray.wrong >= COUNTS_BEFORE_HINT) this.tray.highlight = true;
      const hintTh = this.tray.highlight ? 'ยังไม่ตรง ทำเครื่องหมายลูกที่ต้องคัดออกให้แล้ว ลองนับใหม่' : 'ยังไม่ตรงกับในถาด ลองนับใหม่อีกครั้ง';
      this._emit({ kind: 'error', textTh: parsed.value === out ? 'นี่คือจำนวนลูกที่คัดออก ให้บันทึกจำนวนลูกที่เหลือ' : hintTh });
      return;
    }
    this._recordNow();
    this._emit({ kind: 'ok', textTh: `บันทึกแล้ว: เหลือ ${left} ลูก ${this._afterRecordTh()}` });
  }

  /** @param {string} id - 'means' or 'readings'. @param {string[]} texts */
  submitForm(id, texts) {
    if (this.active === null) return;
    const part = this._part();
    const { means, readings } = this._result();
    if (id === 'means' && this._thrown(this.active)) {
      this._check(part.meanOk, texts, (i) => means[i + 1], MEAN_TOLERANCE);
      this._emit(this._formFeedback(part.meanOk, (i) => `ค่าเฉลี่ยของครั้งที่ ${i + 1}`, 'ถูกต้อง เว็บเติมค่าเฉลี่ยที่เหลือให้แล้ว เขียนกราฟลงในใบงาน'));
    } else if (id === 'readings' && this._averaged(this.active)) {
      this._check(part.readingOk, texts, (i) => readings[i].throws, READING_TOLERANCE);
      const doneTh = this.active === 0
        ? `ถูกต้อง ดูกราฟเทียบกับของตนเอง แล้วกด "${PARTS[1].nameTh}: ใส่ ${HALF_LIFE_DICE} ลูก"`
        : 'ถูกต้อง ครบทั้ง 2 ตอนแล้ว ตอบคำถามท้ายกิจกรรมได้เลย';
      this._emit(this._formFeedback(part.readingOk, (i) => `ค่าที่อ่านเมื่อเหลือ ${READING_LEVELS[i]} ลูก`, doneTh));
    }
  }

  /** Demonstration: mark the dice to take out and tell the numbers. */
  demoShowCount() {
    this._requireDemo();
    if (!this.tray?.pending) return;
    const { out, left } = this._trayCounts();
    this.tray.highlight = true;
    this._emit({ kind: 'info', textTh: `คัดออก ${out} ลูก เหลือ ${left} ลูก` });
  }

  /** Demonstration: record the throw in the tray without typing. */
  demoRecord() {
    this._requireDemo();
    if (this.tray?.pending) this.record(String(this._trayCounts().left));
  }

  /** Demonstration: finish this round. */
  demoFinishThrows() {
    this._requireDemo();
    if (this.active === null || this._thrown(this.active)) return;
    const round = this._round();
    this._part().recorded[round] = this._throwCount();
    this.tray = null;
    this._emit({ kind: 'ok', textTh: `จบรอบที่ ${round + 1} แล้ว` });
  }

  /** Demonstration: next line of the means, then the next point, then the next reading of the graph. */
  demoNextLine() {
    this._requireDemo();
    if (!this._demoNextTh()) return;
    const part = this._part();
    if (!this._averaged(this.active)) {
      part.meanOk[part.meanOk.indexOf(false)] = true;
    } else if (part.points <= this._throwCount()) {
      part.points += 1;
    } else {
      part.readingOk[part.readingOk.indexOf(false)] = true;
    }
    this._emit();
  }

  /** Demonstration: the rest of the means, or the rest of the points, or the rest of the readings. */
  demoAllLines() {
    const kind = this._demoNextTh();
    while (kind && this._demoNextTh() === kind) this.demoNextLine();
  }

  /** @private */
  _begin(setNumber) {
    this.results = setNumber === null ? null : PARTS.map(({ painted }) => runHalfLifeActivity({ faces: 6, painted, setNumber }));
    this.parts = PARTS.map(() => ({
      loaded: false,
      recorded: Array(ROUNDS).fill(0), // throws recorded in each round
      meanOk: Array(MEANS_TO_CALCULATE).fill(false),
      readingOk: Array(READING_LEVELS.length).fill(false),
      points: 0 // points drawn in a demonstration
    }));
    this.active = null;
    this.tray = null;
  }

  /** @private */
  _show(index) {
    this.active = index;
    this.tray = null;
  }

  /** @private */
  _part() {
    return this.parts[this.active];
  }

  /** @private */
  _result() {
    return this.results[this.active];
  }

  /** @private Throws per round of a part. */
  _throwCount(index = this.active) {
    return this.results[index].means.length - 1;
  }

  /** @private Index of the round that is being thrown; −1 when all rounds are finished. */
  _round() {
    return this._part().recorded.findIndex((count) => count < this._throwCount());
  }

  /** @private */
  _thrown(index) {
    return this.results !== null && this.parts[index].recorded.every((count) => count === this._throwCount(index));
  }

  /** @private */
  _averaged(index) {
    return this._thrown(index) && this.parts[index].meanOk.every(Boolean);
  }

  /** @private */
  _partDone(index) {
    return this._averaged(index) && this.parts[index].readingOk.every(Boolean);
  }

  /** @private */
  _canLoad(index) {
    return this.results !== null && !this.parts[index].loaded && (index === 0 || this._partDone(index - 1));
  }

  /** @private */
  _canThrow() {
    return this.active !== null && !this._thrown(this.active) && !this.tray?.pending;
  }

  /** @private */
  _trayDice() {
    return this._result().diceUp[this.tray.round][this.tray.index];
  }

  /** @private */
  _trayCounts() {
    const dice = this._trayDice();
    const out = countPainted(dice, PARTS[this.active].painted);
    return { out, left: dice.length - out };
  }

  /** @private When no die is left, the rest of the round is zero. */
  _recordNow() {
    const { recorded } = this._part();
    recorded[this.tray.round] = this._trayCounts().left === 0 ? this._throwCount() : recorded[this.tray.round] + 1;
    this.tray.pending = false;
    this.tray.highlight = true;
  }

  /** @private */
  _afterRecordTh() {
    if (this._part().recorded[this.tray.round] < this._throwCount()) return 'ทอดลูกที่เหลือต่อ';
    if (this._thrown(this.active)) return `ครบ ${ROUNDS} รอบแล้ว หาค่าเฉลี่ย`;
    return `จบรอบที่ ${this.tray.round + 1} ใส่กลับครบ ${HALF_LIFE_DICE} ลูกแล้วเริ่มรอบที่ ${this.tray.round + 2}`;
  }

  /** @private */
  _check(flags, texts, expectedAt, tolerance) {
    flags.forEach((ok, i) => {
      const parsed = parseNumericAnswer(texts[i]);
      flags[i] = ok || (parsed.ok && isClose(parsed.value, expectedAt(i), tolerance));
    });
  }

  /** @private */
  _formFeedback(flags, nameTh, doneTh) {
    const wrong = flags.flatMap((ok, i) => (ok ? [] : [nameTh(i)]));
    return wrong.length > 0
      ? { kind: 'error', textTh: `${wrong.join(', ')} ยังไม่ถูก ตรวจอีกครั้ง` }
      : { kind: 'ok', textTh: doneTh };
  }

  /** @private */
  _practicalDone() {
    const [first] = this.parts;
    return [
      first.loaded,
      this.results !== null && first.recorded[0] === this._throwCount(0),
      this._averaged(0),
      this._partDone(0),
      this._partDone(1)
    ];
  }

  /** @private */
  _fillPart(index, { averaged, read }) {
    const part = this.parts[index];
    part.loaded = true;
    part.recorded.fill(this._throwCount(index));
    part.meanOk.fill(averaged);
    part.readingOk.fill(read);
    part.points = read ? this._throwCount(index) + 1 : 0;
    this.active = index;
  }

  /** @private */
  _fillBefore(step) {
    if (step >= 2) {
      this.parts[0].loaded = true;
      this.active = 0;
    }
    if (step >= 3) this.parts[0].recorded[0] = this._throwCount(0);
    if (step >= 4) this._fillPart(0, { averaged: true, read: step >= 5 });
    if (step >= 6) this._fillPart(1, { averaged: true, read: true });
  }

  /** @private */
  _demoNextTh() {
    if (this.active === null || !this._thrown(this.active)) return null;
    if (!this._averaged(this.active)) return 'แสดงวิธีคำนวณบรรทัดถัดไป';
    if (this._part().points <= this._throwCount()) return 'ลงจุดถัดไปบนกราฟ';
    return this._part().readingOk.includes(false) ? 'อ่านค่าถัดไปจากกราฟ' : null;
  }

  /** @private The graphs that may be seen. A learner sees a part after reading their own graph. */
  _graph() {
    const series = PARTS.flatMap((part, i) => {
      const { points, readingOk } = this.parts[i];
      const fullGraph = this._partDone(i) ? this._throwCount(i) + 1 : 0;
      const shown = this.demo ? points : fullGraph;
      if (shown === 0) return [];
      const { means, readings } = this.results[i];
      return [{ id: part.id, labelTh: part.labelTh, means: means.slice(0, shown), readings: readings.filter((_, k) => readingOk[k]) }];
    });
    return series.length > 0 ? { start: HALF_LIFE_DICE, series } : null;
  }

  /** @private Throws needed for each halving, for the parts whose graph has been read. */
  _halvingsTh() {
    return PARTS.flatMap((part, i) => {
      if (!this._partDone(i)) return [];
      const [at20, at10, at5] = this.results[i].readings.map((reading) => reading.throws);
      return [`${part.nameTh}: จาก 40 เหลือ 20 ลูกใช้ ${at20.toFixed(1)} ครั้ง จาก 20 เหลือ 10 ลูกใช้ ${(at10 - at20).toFixed(1)} ครั้ง และจาก 10 เหลือ 5 ลูกใช้ ${(at5 - at10).toFixed(1)} ครั้ง`];
    }).join(' · ');
  }

  /** @private */
  _demoLines() {
    const { meanOk, readingOk } = this._part();
    const { rounds, means, readings } = this._result();
    return [
      ...meanOk.flatMap((ok, i) => (ok ? [`ครั้งที่ ${i + 1}: (${rounds.map((round) => round[i + 1]).join(' + ')}) ÷ ${ROUNDS} = ${means[i + 1].toFixed(1)} ลูก`] : [])),
      ...readings.flatMap(({ level, throws }, i) => (readingOk[i] ? [`เหลือ ${level} ลูก: ลากเส้นแนวนอนจาก ${level} ไปพบกราฟ แล้วลากลงแกนนอน อ่านได้ประมาณ ${throws.toFixed(1)} ครั้ง`] : []))
    ];
  }

  /** @private */
  _tableRows() {
    if (this.active === null) return [['0', ...Array(ROUNDS).fill(String(HALF_LIFE_DICE)), HALF_LIFE_DICE.toFixed(1)]];
    const { recorded, meanOk } = this._part();
    const { rounds, means } = this._result();
    const averaged = this._averaged(this.active);
    return means.map((mean, k) => [
      String(k),
      ...rounds.map((round, r) => (k <= recorded[r] ? String(round[k]) : '–')),
      k === 0 || averaged || meanOk[k - 1] ? mean.toFixed(1) : '–'
    ]);
  }

  /** @private */
  _captionTh() {
    if (this.active === null) return 'ยังไม่ได้ใส่ลูกบาศก์ลงกล่อง';
    const { nameTh } = PARTS[this.active];
    if (this.tray) return `${nameTh} · รอบที่ ${this.tray.round + 1} · ครั้งที่ ${this.tray.index + 1} จาก ${this._throwCount()}`;
    const round = this._round();
    if (round < 0) return `${nameTh} · ทอดครบ ${ROUNDS} รอบแล้ว`;
    return `${nameTh} · รอบที่ ${round + 1} · ในกล่องมี ${this._result().rounds[round][this._part().recorded[round]]} ลูก กดทอดลูกบาศก์`;
  }

  /** @private */
  _forms() {
    if (this.demo || this.active === null || !this._thrown(this.active)) return [];
    const { meanOk, readingOk } = this._part();
    const { rounds, means, readings } = this._result();
    const { id, nameTh } = PARTS[this.active];
    const forms = [{
      id: 'means',
      titleTh: `${nameTh}: ค่าเฉลี่ยของจำนวนลูกที่เหลือ`,
      hintTh: 'รวมผลทั้ง 3 รอบแล้วหารด้วย 3 ตอบทศนิยมอย่างน้อย 1 ตำแหน่ง',
      done: this._averaged(this.active),
      fields: meanOk.map((ok, i) => ({
        id: `mean-${id}-${i + 1}`, labelTh: `ครั้งที่ ${i + 1} (${rounds.map((round) => round[i + 1]).join(', ')})`, value: ok ? means[i + 1].toFixed(1) : null
      }))
    }];
    if (this._averaged(this.active)) {
      forms.push({
        id: 'readings',
        titleTh: `${nameTh}: จำนวนครั้งที่อ่านจากกราฟในใบงาน`,
        hintTh: `เขียนกราฟจากตารางลงในใบงานก่อน แล้วอ่านจากเส้นกราฟ คลาดเคลื่อนได้ไม่เกิน ${READING_TOLERANCE} ครั้ง`,
        done: this._partDone(this.active),
        fields: readingOk.map((ok, i) => ({
          id: `reading-${id}-${READING_LEVELS[i]}`, labelTh: `เหลือ ${READING_LEVELS[i]} ลูก (ครั้งที่)`, value: ok ? readings[i].throws.toFixed(1) : null
        }))
      });
    }
    return forms;
  }

  /** @private */
  _detail() {
    const shown = PARTS[this.active ?? 0];
    return {
      parts: PARTS.map((part, i) => ({ id: part.id, labelTh: part.labelTh, enabled: this.parts[i].loaded && !this.tray?.pending, selected: part === shown })),
      boxes: PARTS.map((part, i) => ({ id: part.id, labelTh: `${part.nameTh}: ใส่ ${HALF_LIFE_DICE} ลูก`, enabled: this._canLoad(i), selected: i === this.active })),
      canThrow: this._canThrow(),
      entryTh: this.tray?.pending ? 'จำนวนลูกที่เหลือ' : null,
      tray: { diceUp: this.tray ? this._trayDice() : null, painted: shown.painted, highlight: this.tray?.highlight ?? false, captionTh: this._captionTh() },
      forms: this._forms(),
      table: {
        captionTh: `${shown.labelTh}: จำนวนลูกบาศก์ที่เหลือหลังทอดแต่ละครั้ง`,
        headers: ['ครั้งที่ทอด', ...Array.from({ length: ROUNDS }, (_, i) => `รอบที่ ${i + 1}`), 'ค่าเฉลี่ยที่เหลือ'],
        rows: this._tableRows()
      },
      graph: this._graph(),
      graphTh: this._halvingsTh(),
      demoLines: this.demo && this.active !== null ? this._demoLines() : [],
      demoNextTh: this.demo ? this._demoNextTh() : null,
      demoCanFinish: this.demo && this.active !== null && !this._thrown(this.active)
    };
  }
}
