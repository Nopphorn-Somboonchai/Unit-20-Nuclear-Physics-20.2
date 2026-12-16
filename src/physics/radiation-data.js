/**
 * @file radiation-data.js
 * @description Properties of alpha, beta and gamma rays (table 20.4) and half-lives (table 20.5) of
 * the IPST Physics Book 6. Every value is copied from the textbook and carries its `source`; nothing
 * comes from outside the sources. Frozen data plus one pure rule for the side of the deflection.
 */

const TABLE_20_4 = 'หนังสือเรียน สสวท. ฟิสิกส์ เล่ม 6 ตาราง 20.4 หน้า 136';
const TABLE_20_5 = 'หนังสือเรียน สสวท. ฟิสิกส์ เล่ม 6 ตาราง 20.5 หน้า 156';

/**
 * Table 20.4. `chargeNumber` is the charge in units of e; `ionisation` is relative to gamma rays;
 * `stoppedBy` is the first barrier of figure 20.8 that stops the ray.
 */
export const RADIATIONS = Object.freeze([
  Object.freeze({
    id: 'alpha', symbol: 'α', nameTh: 'รังสีแอลฟา', compositionTh: 'นิวเคลียสฮีเลียมความเร็วสูง',
    chargeNumber: 2, chargeTh: '+2e', massU: 4.001506, massKg: 6.644657e-27,
    rangeInAirTh: '3–5 cm', deflectionTh: 'เบี่ยงเบน', ionisation: 2500, stoppedBy: 'paper', source: TABLE_20_4
  }),
  Object.freeze({
    id: 'beta', symbol: 'β', nameTh: 'รังสีบีตา', compositionTh: 'อิเล็กตรอนความเร็วสูง',
    chargeNumber: -1, chargeTh: '−1e', massU: 0.000549, massKg: 9.109390e-31,
    rangeInAirTh: '1–30 m', deflectionTh: 'เบี่ยงเบนไปในทิศทางตรงข้ามกับแอลฟา และเบี่ยงเบนมากกว่าแอลฟา',
    ionisation: 100, stoppedBy: 'metal', source: TABLE_20_4
  }),
  Object.freeze({
    id: 'gamma', symbol: 'γ', nameTh: 'รังสีแกมมา', compositionTh: 'คลื่นแม่เหล็กไฟฟ้าความถี่สูง',
    chargeNumber: 0, chargeTh: 'ไม่มีประจุ (เป็นกลาง)', massU: 0, massKg: 0,
    rangeInAirTh: 'มากกว่าแอลฟาและบีตามาก', deflectionTh: 'ไม่เบี่ยงเบน', ionisation: 1, stoppedBy: 'lead', source: TABLE_20_4
  })
]);

/** The barriers of figure 20.8, from the one that stops least to the one that stops most. */
export const BARRIERS = Object.freeze(['paper', 'metal', 'lead']);

/**
 * Does the ray go through a barrier? (Textbook p.135 and figure 20.8.)
 * @param {'alpha'|'beta'|'gamma'} radiationId
 * @param {'paper'|'metal'|'lead'} barrier
 * @returns {boolean}
 * @throws {RangeError}
 */
export function passesBarrier(radiationId, barrier) {
  if (!BARRIERS.includes(barrier)) throw new RangeError(`Unknown barrier: "${String(barrier)}"`);
  return BARRIERS.indexOf(barrier) < BARRIERS.indexOf(getRadiation(radiationId).stoppedBy);
}

/**
 * Side towards which a ray moving UP the page is deflected by a magnetic field perpendicular to the
 * page. The force is F = qv × B: with B into the page a positive charge is pushed to the left.
 * Qualitative only: no radius of curvature is calculated.
 * @param {number} chargeNumber - Charge in units of e.
 * @param {'into'|'out'} field - Direction of B relative to the page.
 * @returns {-1|0|1} −1 = left, 0 = straight on, 1 = right.
 * @throws {RangeError}
 */
export function deflectionSide(chargeNumber, field) {
  if (field !== 'into' && field !== 'out') throw new RangeError(`Unknown field direction: "${String(field)}"`);
  if (!Number.isFinite(chargeNumber)) throw new RangeError('chargeNumber must be a finite number');
  if (chargeNumber === 0) return 0;
  return (chargeNumber > 0) === (field === 'into') ? -1 : 1;
}

/** @throws {RangeError} For an unknown id. */
export function getRadiation(id) {
  const found = RADIATIONS.find((item) => item.id === id);
  if (!found) throw new RangeError(`Unknown radiation: "${String(id)}"`);
  return found;
}

const halfLife = (id, symbol, A, nameTh, value, unit, unitTh) =>
  Object.freeze({ id, symbol, A, nameTh, halfLife: value, unit, unitTh, source: TABLE_20_5 });

/** Table 20.5, in the order of the textbook. The half-life keeps the unit printed there. */
export const HALF_LIVES = Object.freeze([
  halfLife('Po-194', 'Po', 194, 'พอโลเนียม-194', 0.392, 's', 'วินาที'),
  halfLife('Rn-220', 'Rn', 220, 'เรดอน-220', 55.6, 's', 'วินาที'),
  halfLife('Na-24', 'Na', 24, 'โซเดียม-24', 15, 'h', 'ชั่วโมง'),
  halfLife('I-131', 'I', 131, 'ไอโอดีน-131', 8, 'day', 'วัน'),
  halfLife('S-35', 'S', 35, 'กำมะถัน-35', 87, 'day', 'วัน'),
  halfLife('Co-60', 'Co', 60, 'โคบอลต์-60', 5.3, 'year', 'ปี'),
  halfLife('Cs-137', 'Cs', 137, 'ซีเซียม-137', 30, 'year', 'ปี'),
  halfLife('C-14', 'C', 14, 'คาร์บอน-14', 5730, 'year', 'ปี'),
  halfLife('U-235', 'U', 235, 'ยูเรเนียม-235', 7.1e8, 'year', 'ปี'),
  halfLife('K-40', 'K', 40, 'โพแทสเซียม-40', 1.3e9, 'year', 'ปี')
]);

/** @throws {RangeError} For an isotope that is not in table 20.5. */
export function getHalfLife(id) {
  const found = HALF_LIVES.find((item) => item.id === id);
  if (!found) throw new RangeError(`"${String(id)}" is not in table 20.5`);
  return found;
}
