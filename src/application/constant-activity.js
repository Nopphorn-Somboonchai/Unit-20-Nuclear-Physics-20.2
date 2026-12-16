/**
 * @file constant-activity.js
 * @description Application Service of SIM01A — textbook activity 20.1. The learner throws 30, 40 and 50
 * dice five times each, counts the painted ones, and works out the mean and mean ÷ number of dice.
 * All dice go back into the box after every throw. Shows thrown results only (R2-D02).
 */

import { ACTIVITY_20_1 } from './activity-content.js';
import { DICE_COUNTS, THROWS_PER_COUNT, runConstantActivity } from './dice-lab.js';
import { COUNTS_BEFORE_HINT, LabActivity, isClose } from './lab-activity.js';
import { parseNumericAnswer } from '../utils/numeric-answer.js';

/** The ratio may be rounded to two decimal places. The mean has at most one, so it must be exact. */
export const RATIO_TOLERANCE = 0.005;
const PAINTED = 1;
/** Lines of the worked calculation: sum, mean, ratio. */
const LINE_COUNT = 3;

const total = (values) => values.reduce((a, b) => a + b, 0);

export class ConstantActivity extends LabActivity {
  constructor(options) {
    super(ACTIVITY_20_1, options);
  }

  get startMessageTh() {
    return `กด "ใส่ ${DICE_COUNTS[0]} ลูก" เพื่อเริ่มขั้นที่ 1`;
  }

  /** @param {string} id - '30', '40' or '50'; each opens when the one before is finished. @throws {RangeError} */
  loadBox(id) {
    const index = DICE_COUNTS.indexOf(Number(id));
    if (index < 0) throw new RangeError(`Unknown box: ${String(id)}`);
    if (!this._canLoad(index)) return;
    this.rows[index].loaded = true;
    this.active = index;
    this.tray = null;
    this._emit({ kind: 'info', textTh: `ใส่ลูกบาศก์ ${id} ลูกลงกล่องแล้ว กด "ทอดลูกบาศก์"` });
  }

  throwDice() {
    if (!this._canThrow()) return;
    this.tray = { row: this.active, index: this.rows[this.active].recorded, pending: true, wrong: 0, highlight: false };
    this._emit({ kind: 'info', textTh: 'นับลูกที่หงายหน้าแต้มสี พิมพ์จำนวน แล้วกด "บันทึกผล"' });
  }

  /** @param {string} text - The learner's count of painted dice. */
  record(text) {
    if (!this.tray?.pending) return;
    const expected = this._expectedCount();
    const parsed = parseNumericAnswer(text);
    if (!parsed.ok || !Number.isInteger(parsed.value) || parsed.value < 0) {
      this._emit({ kind: 'error', textTh: 'พิมพ์จำนวนลูกเป็นจำนวนเต็ม' });
      return;
    }
    if (parsed.value !== expected) {
      this.tray.wrong += 1;
      if (this.tray.wrong >= COUNTS_BEFORE_HINT) this.tray.highlight = true;
      this._emit({ kind: 'error', textTh: this.tray.highlight ? 'ยังไม่ตรง ทำเครื่องหมายลูกที่แต้มสีให้แล้ว ลองนับใหม่' : 'ยังไม่ตรงกับในถาด ลองนับใหม่อีกครั้ง' });
      return;
    }
    this._recordNow();
    const { recorded } = this.rows[this.active];
    this._emit({
      kind: 'ok',
      textTh: recorded < THROWS_PER_COUNT
        ? `บันทึกครั้งที่ ${recorded} แล้ว: ${expected} ลูก ใส่กลับทั้งหมดแล้วทอดต่อ`
        : `บันทึกแล้ว: ${expected} ลูก ครบ ${THROWS_PER_COUNT} ครั้ง หาค่าเฉลี่ยและอัตราส่วนของแถวนี้`
    });
  }

  /** @param {string} id - 'row'. @param {string[]} texts - Mean and ratio. */
  submitForm(id, texts) {
    if (id !== 'row' || !this._rowThrown()) return;
    const row = this.rows[this.active];
    const { mean, ratio } = this.series[this.active];
    const [meanValue, ratioValue] = texts.map((text) => parseNumericAnswer(text));
    row.meanOk ||= meanValue.ok && isClose(meanValue.value, mean, 0);
    row.ratioOk ||= ratioValue.ok && isClose(ratioValue.value, ratio, RATIO_TOLERANCE);
    const wrong = [!row.meanOk && 'ค่าเฉลี่ย', !row.ratioOk && 'อัตราส่วน'].filter(Boolean);
    this._emit(wrong.length > 0
      ? { kind: 'error', textTh: `${wrong.join('และ')}ยังไม่ถูก ตรวจการคำนวณอีกครั้ง` }
      : { kind: 'ok', textTh: this._rowDoneTh() });
  }

  /** Demonstration: mark the painted dice in the tray and tell their number. */
  demoShowCount() {
    this._requireDemo();
    if (!this.tray?.pending) return;
    this.tray.highlight = true;
    this._emit({ kind: 'info', textTh: `หงายหน้าแต้มสี ${this._expectedCount()} ลูก` });
  }

  /** Demonstration: record the throw in the tray without typing. */
  demoRecord() {
    this._requireDemo();
    if (this.tray?.pending) this.record(String(this._expectedCount()));
  }

  /** Demonstration: finish the throws of this number of dice. */
  demoFinishThrows() {
    this._requireDemo();
    if (this.active === null || this._rowThrown()) return;
    this._finishRow(this.active);
    this._emit({ kind: 'ok', textTh: `ทอด ${DICE_COUNTS[this.active]} ลูกครบ ${THROWS_PER_COUNT} ครั้งแล้ว` });
  }

  /** Demonstration: show the next line of the calculation. */
  demoNextLine() {
    this._requireDemo();
    if (!this._demoNextTh()) return;
    this._showLines(this.active, this.rows[this.active].lines + 1);
    this._emit();
  }

  /** Demonstration: show the whole calculation. */
  demoAllLines() {
    while (this._demoNextTh()) this.demoNextLine();
  }

  /** @private */
  _begin(setNumber) {
    this.series = setNumber === null ? null : runConstantActivity({ faces: 6, painted: PAINTED, setNumber });
    this.rows = DICE_COUNTS.map(() => ({ loaded: false, recorded: 0, meanOk: false, ratioOk: false, lines: 0 }));
    this.active = null;
    this.tray = null;
  }

  /** @private */
  _rowDone(index) {
    return this.rows[index].meanOk && this.rows[index].ratioOk;
  }

  /** @private */
  _rowThrown() {
    return this.active !== null && this.rows[this.active].recorded === THROWS_PER_COUNT;
  }

  /** @private */
  _rowDoneTh() {
    const next = DICE_COUNTS[this.active + 1];
    return next ? `ถูกต้อง ต่อไปกด "ใส่ ${next} ลูก"` : 'ถูกต้อง ครบทั้ง 3 แถวแล้ว ตอบคำถามท้ายกิจกรรมได้เลย';
  }

  /** @private */
  _canLoad(index) {
    return this.series !== null && !this.rows[index].loaded && (index === 0 || this._rowDone(index - 1));
  }

  /** @private */
  _canThrow() {
    return this.active !== null && !this._rowThrown() && !this.tray?.pending;
  }

  /** @private */
  _expectedCount() {
    return this.series[this.tray.row].throws[this.tray.index];
  }

  /** @private */
  _recordNow() {
    this.rows[this.active].recorded += 1;
    this.tray.pending = false;
    this.tray.highlight = true;
  }

  /** @private */
  _finishRow(index) {
    Object.assign(this.rows[index], { loaded: true, recorded: THROWS_PER_COUNT });
    this.active = index;
    this.tray = { row: index, index: THROWS_PER_COUNT - 1, pending: false, wrong: 0, highlight: true };
  }

  /** @private */
  _showLines(index, lines) {
    Object.assign(this.rows[index], { lines, meanOk: lines >= 2, ratioOk: lines >= 3 });
  }

  /** @private */
  _practicalDone() {
    const [first] = this.rows;
    return [
      first.loaded,
      first.recorded >= 1,
      first.recorded === THROWS_PER_COUNT && first.meanOk,
      first.ratioOk,
      this._rowDone(1) && this._rowDone(2)
    ];
  }

  /** @private */
  _fillBefore(step) {
    if (step >= 2) {
      this.rows[0].loaded = true;
      this.active = 0;
    }
    if (step >= 3) {
      this.tray = { row: 0, index: 0, pending: true, wrong: 0, highlight: true };
      this._recordNow();
    }
    if (step >= 4) {
      this._finishRow(0);
      this._showLines(0, step === 4 ? 2 : LINE_COUNT);
    }
    if (step >= 6) {
      for (const index of [1, 2]) {
        this._finishRow(index);
        this._showLines(index, LINE_COUNT);
      }
    }
  }

  /** @private The calculation of the active row, line by line. */
  _lines() {
    const { dice, throws, mean, ratio } = this.series[this.active];
    const sum = total(throws);
    return [
      `ผลรวม = ${throws.join(' + ')} = ${sum} ลูก`,
      `ค่าเฉลี่ย = ผลรวม ÷ จำนวนครั้ง = ${sum} ÷ ${THROWS_PER_COUNT} = ${mean.toFixed(1)} ลูก`,
      `อัตราส่วน = ค่าเฉลี่ย ÷ จำนวนลูกที่ทอด = ${mean.toFixed(1)} ÷ ${dice} = ${ratio.toFixed(3)}`
    ];
  }

  /** @private */
  _demoNextTh() {
    return this._rowThrown() && this.rows[this.active].lines < LINE_COUNT ? 'แสดงวิธีคำนวณบรรทัดถัดไป' : null;
  }

  /** @private */
  _tableRows() {
    return DICE_COUNTS.map((dice, i) => {
      const { recorded, meanOk, ratioOk } = this.rows[i];
      const result = this.series?.[i];
      const counts = Array.from({ length: THROWS_PER_COUNT }, (_, k) => (k < recorded ? String(result.throws[k]) : '–'));
      const sum = recorded === THROWS_PER_COUNT ? String(total(result.throws)) : '–';
      return [String(dice), ...counts, sum, meanOk ? result.mean.toFixed(1) : '–', ratioOk ? result.ratio.toFixed(3) : '–'];
    });
  }

  /** @private */
  _tray() {
    if (!this.tray) {
      const captionTh = this.active === null ? 'ยังไม่ได้ใส่ลูกบาศก์ลงกล่อง' : `ในกล่องมี ${DICE_COUNTS[this.active]} ลูก กดทอดลูกบาศก์`;
      return { diceUp: null, painted: PAINTED, highlight: false, captionTh };
    }
    const { row, index, highlight } = this.tray;
    return {
      diceUp: this.series[row].diceUp[index], painted: PAINTED, highlight,
      captionTh: `ทอด ${DICE_COUNTS[row]} ลูก · ครั้งที่ ${index + 1} จาก ${THROWS_PER_COUNT}`
    };
  }

  /** @private */
  _forms() {
    if (this.demo || !this._rowThrown()) return [];
    const dice = DICE_COUNTS[this.active];
    const { meanOk, ratioOk } = this.rows[this.active];
    const { mean, ratio } = this.series[this.active];
    return [{
      id: 'row',
      titleTh: `คำนวณผลของการทอด ${dice} ลูก`,
      hintTh: 'ค่าเฉลี่ย = ผลรวม ÷ 5 และอัตราส่วน = ค่าเฉลี่ย ÷ จำนวนลูกที่ทอด ตอบอัตราส่วนเป็นทศนิยมอย่างน้อย 2 ตำแหน่ง',
      done: meanOk && ratioOk,
      fields: [
        { id: `mean-${dice}`, labelTh: 'ค่าเฉลี่ย (ลูก)', value: meanOk ? mean.toFixed(1) : null },
        { id: `ratio-${dice}`, labelTh: 'อัตราส่วน', value: ratioOk ? ratio.toFixed(3) : null }
      ]
    }];
  }

  /** @private */
  _detail() {
    return {
      parts: [],
      boxes: DICE_COUNTS.map((count, i) => ({ id: String(count), labelTh: `ใส่ ${count} ลูก`, enabled: this._canLoad(i), selected: i === this.active })),
      canThrow: this._canThrow(),
      entryTh: this.tray?.pending ? 'จำนวนลูกที่หงายหน้าแต้มสี' : null,
      tray: this._tray(),
      forms: this._forms(),
      table: {
        captionTh: 'จำนวนลูกที่หงายหน้าแต้มสีแต่ละครั้ง ค่าเฉลี่ย และอัตราส่วน',
        headers: ['จำนวนลูก', ...Array.from({ length: THROWS_PER_COUNT }, (_, i) => `ครั้งที่ ${i + 1}`), 'ผลรวม', 'ค่าเฉลี่ย', 'อัตราส่วน'],
        rows: this._tableRows()
      },
      graph: null,
      graphTh: '',
      demoLines: this.demo && this._rowThrown() ? this._lines().slice(0, this.rows[this.active].lines) : [],
      demoNextTh: this.demo ? this._demoNextTh() : null,
      demoCanFinish: this.demo && this.active !== null && !this._rowThrown()
    };
  }
}
