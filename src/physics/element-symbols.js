/**
 * @file element-symbols.js
 * @description Atomic number → symbol and Thai name. It lists ONLY elements that the textbook prints
 * on pp.131–216 (IPST Physics Book 6, chapter 20); nothing is added from outside the sources. The
 * names follow the textbook's spelling. Frozen data, no functions with side effects.
 *
 * Chlorine (p.211), strontium (p.175) and actinium (p.213) are printed as symbols only, so their names
 * are `null`.
 * Neptunium (Z = 93, the answer of exercise 20.2 item 1 ข) is not printed in the textbook; the
 * exercise asks for A and Z only, so it is left out.
 */

const element = (Z, symbol, nameTh) => Object.freeze({ Z, symbol, nameTh });

/** Elements of the textbook, in order of atomic number. */
export const ELEMENTS = Object.freeze([
  element(1, 'H', 'ไฮโดรเจน'),
  element(2, 'He', 'ฮีเลียม'),
  element(3, 'Li', 'ลิเทียม'),
  element(4, 'Be', 'เบริลเลียม'),
  element(5, 'B', 'โบรอน'),
  element(6, 'C', 'คาร์บอน'),
  element(7, 'N', 'ไนโตรเจน'),
  element(8, 'O', 'ออกซิเจน'),
  element(10, 'Ne', 'นีออน'),
  element(11, 'Na', 'โซเดียม'),
  element(12, 'Mg', 'แมกนีเซียม'),
  element(13, 'Al', 'อะลูมิเนียม'),
  element(15, 'P', 'ฟอสฟอรัส'),
  element(16, 'S', 'กำมะถัน'),
  element(17, 'Cl', null),
  element(19, 'K', 'โพแทสเซียม'),
  element(20, 'Ca', 'แคลเซียม'),
  element(21, 'Sc', 'สแกนเดียม'),
  element(26, 'Fe', 'เหล็ก'),
  element(27, 'Co', 'โคบอลต์'),
  element(28, 'Ni', 'นิกเกิล'),
  element(36, 'Kr', 'คริปตอน'),
  element(38, 'Sr', null),
  element(48, 'Cd', 'แคดเมียม'),
  element(53, 'I', 'ไอโอดีน'),
  element(54, 'Xe', 'ซีนอน'),
  element(55, 'Cs', 'ซีเซียม'),
  element(56, 'Ba', 'แบเรียม'),
  element(78, 'Pt', 'แพลทินัม'),
  element(79, 'Au', 'ทองคำ'),
  element(80, 'Hg', 'ปรอท'),
  element(82, 'Pb', 'ตะกั่ว'),
  element(83, 'Bi', 'บิสมัท'),
  element(84, 'Po', 'พอโลเนียม'),
  element(86, 'Rn', 'เรดอน'),
  element(88, 'Ra', 'เรเดียม'),
  element(89, 'Ac', null),
  element(90, 'Th', 'ทอเรียม'),
  element(91, 'Pa', 'โพรแทกทิเนียม'),
  element(92, 'U', 'ยูเรเนียม'),
  element(94, 'Pu', 'พลูโทเนียม'),
  element(95, 'Am', 'อเมริเซียม')
]);

const BY_NUMBER = new Map(ELEMENTS.map((item) => [item.Z, item]));

/**
 * @param {number} Z - Atomic number.
 * @returns {Readonly<{ Z: number, symbol: string, nameTh: string | null }>}
 * @throws {RangeError} When the textbook does not print this element on pp.131–216.
 */
export function elementOf(Z) {
  const found = BY_NUMBER.get(Z);
  if (!found) throw new RangeError(`Element with Z = ${String(Z)} is not in the textbook's section`);
  return found;
}
