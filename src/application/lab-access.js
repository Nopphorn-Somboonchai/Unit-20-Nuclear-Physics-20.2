/**
 * @file lab-access.js
 * @description Who is using SIM01A / SIM01B, and which numbered set of throws they get.
 *  - A learner gives the class room and the student number; every pair has its own set (1–800), so
 *    two learners never have the same results and a teacher can look a learner's set up again.
 *  - Demonstrations use sets 801–999, which belong to no learner.
 *  - The teacher passcode is compared as a hash. This only keeps learners from opening the teacher
 *    mode by chance: everything runs in the browser, so it protects nothing secret.
 * No browser API here.
 */

import { APP_CONFIG } from '../shared/config.js';
import { MAX_SET } from './dice-lab.js';
import { parseNumericAnswer } from '../utils/numeric-answer.js';
import { sha256Hex } from '../utils/sha256.js';

export const ROOMS = Object.freeze({ min: 1, max: 20 });
export const ROLLS = Object.freeze({ min: APP_CONFIG.minRollNumber, max: APP_CONFIG.maxRollNumber });
export const STUDENT_SETS = ROOMS.max * ROLLS.max;
export const DEMO_SETS = Object.freeze({ min: STUDENT_SETS + 1, max: MAX_SET });

const inRange = (value, { min, max }) => Number.isInteger(value) && value >= min && value <= max;

/**
 * @param {{ room: number, roll: number }} identity
 * @returns {number} Set number from 1 to STUDENT_SETS; different for every room and student number.
 * @throws {RangeError}
 */
export function setNumberFor({ room, roll }) {
  if (!inRange(room, ROOMS)) throw new RangeError(`room must be ${ROOMS.min}–${ROOMS.max} (received: ${String(room)})`);
  if (!inRange(roll, ROLLS)) throw new RangeError(`roll must be ${ROLLS.min}–${ROLLS.max} (received: ${String(roll)})`);
  return (room - ROOMS.min) * ROLLS.max + roll;
}

/**
 * Read the two fields of the start form.
 * @returns {{ ok: true, room: number, roll: number } | { ok: false, field: 'room'|'roll', messageTh: string }}
 */
export function parseIdentity(roomText, rollText) {
  const fields = [['room', roomText, ROOMS, 'ห้อง'], ['roll', rollText, ROLLS, 'เลขที่']];
  const values = {};
  for (const [field, text, range, nameTh] of fields) {
    const parsed = parseNumericAnswer(text);
    if (!parsed.ok || !inRange(parsed.value, range)) {
      return { ok: false, field, messageTh: `กรอก${nameTh}เป็นจำนวนเต็ม ${range.min}–${range.max}` };
    }
    values[field] = parsed.value;
  }
  return { ok: true, ...values };
}

/** The demonstration set after `setNumber`; starts again after the last one. */
export function nextDemoSet(setNumber) {
  return setNumber >= DEMO_SETS.min && setNumber < DEMO_SETS.max ? setNumber + 1 : DEMO_SETS.min;
}

/**
 * @param {unknown} passcode
 * @param {string} [expectedHash]
 * @returns {boolean}
 */
export function isTeacherPasscode(passcode, expectedHash = APP_CONFIG.diceLab.teacherPasscodeHash) {
  return typeof passcode === 'string' && sha256Hex(`${APP_CONFIG.projectName}:${passcode.trim()}`) === expectedHash;
}
