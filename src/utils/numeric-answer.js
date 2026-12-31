/**
 * @file numeric-answer.js
 * @description Reads a learner's typed numeric answer and compares it with an expected value.
 * Generic parsing only, no physics. Scoring compares NORMALISED numbers, never display strings
 * (Timed-Exam-System-Rules.md, "Numerical Answers"), so harmless formatting differences such as
 * "7.94e-15", "7.94 × 10^-15" or "7.94×10⁻¹⁵" are all the same answer.
 *
 * Accepted forms (spaces are ignored):
 *   decimal            0.167    -3.5    .5
 *   exponent           7.94e-15    7.94E-15
 *   times ten          7.94×10^-15   7.94x10^-15   7.94*10^-15   7.94×10⁻¹⁵   7.94×10-15
 *   power of ten       10^3    10³
 *   simple fraction    1/2    1/3
 * A superscript is always read as an exponent: "10³" is 1000 and never 103.
 * Thai digits (๐–๙) and the Unicode minus sign are converted. A comma is NOT accepted (it is
 * ambiguous between a decimal point and a thousands separator), and neither are units.
 */

const THAI_DIGIT_ZERO = 0x0e50;
const SUPERSCRIPT_MAP = Object.freeze({
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+'
});

const DECIMAL = '(?:\\d+\\.?\\d*|\\.\\d+)';
const PLAIN = new RegExp(`^[+-]?${DECIMAL}(?:[eE][+-]?\\d+)?$`);
const TIMES_TEN = new RegExp(`^([+-]?${DECIMAL})[×xX*·⋅]10\\^?\\(?([+-]?\\d+)\\)?$`);
const POWER_OF_TEN = /^([+-]?)10\^\(?([+-]?\d+)\)?$/;
const FRACTION = new RegExp(`^([+-]?${DECIMAL})/(${DECIMAL})$`);

/** Largest exponent we are willing to evaluate; keeps "1e999" from becoming Infinity silently. */
const MAX_EXPONENT = 400;

/**
 * @param {string} text
 * @returns {string} Text with Thai digits, superscripts, minus signs and spaces normalised.
 */
function normalise(text) {
  let out = '';
  let inSuperscript = false;
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if (code >= THAI_DIGIT_ZERO && code <= THAI_DIGIT_ZERO + 9) {
      out += String(code - THAI_DIGIT_ZERO);
    } else if (Object.hasOwn(SUPERSCRIPT_MAP, ch)) {
      if (!inSuperscript && !/\^\(?$/.test(out)) out += '^';
      out += SUPERSCRIPT_MAP[ch];
    } else if (ch === '−' || ch === '–' || ch === '—') {
      out += '-';
    } else if (/\s/u.test(ch)) {
      // whitespace (including the no-break space, which \s matches) carries no meaning in a number
    } else {
      out += ch;
    }
    inSuperscript = Object.hasOwn(SUPERSCRIPT_MAP, ch);
  }
  return out;
}

/**
 * Parse a typed numeric answer.
 * @param {unknown} input
 * @returns {{ ok: true, value: number } | { ok: false, reason: 'empty' | 'format' | 'range' }}
 */
export function parseNumericAnswer(input) {
  if (typeof input !== 'string') return { ok: false, reason: 'empty' };
  const text = normalise(input);
  if (text === '') return { ok: false, reason: 'empty' };

  let value;
  let match;
  if (PLAIN.test(text)) {
    value = Number(text);
  } else if ((match = TIMES_TEN.exec(text)) !== null) {
    const exponent = Number(match[2]);
    if (Math.abs(exponent) > MAX_EXPONENT) return { ok: false, reason: 'range' };
    value = Number(match[1]) * 10 ** exponent;
  } else if ((match = POWER_OF_TEN.exec(text)) !== null) {
    const exponent = Number(match[2]);
    if (Math.abs(exponent) > MAX_EXPONENT) return { ok: false, reason: 'range' };
    value = (match[1] === '-' ? -1 : 1) * 10 ** exponent;
  } else if ((match = FRACTION.exec(text)) !== null) {
    const denominator = Number(match[2]);
    if (denominator === 0) return { ok: false, reason: 'range' };
    value = Number(match[1]) / denominator;
  } else {
    return { ok: false, reason: 'format' };
  }

  if (!Number.isFinite(value)) return { ok: false, reason: 'range' };
  return { ok: true, value };
}

/** Relative slack that absorbs floating-point error when an answer sits exactly on the limit. */
const BOUNDARY_SLACK = 1e-9;

/**
 * Is `actual` within a relative tolerance of `expected`? The limit itself is accepted.
 * @param {number} actual
 * @param {number} expected - Non-zero finite number.
 * @param {number} tolerance - Relative tolerance, for example 0.03 for ±3%.
 * @returns {boolean}
 * @throws {RangeError} When `expected` is zero / not finite or `tolerance` is negative / not finite.
 */
export function isWithinRelativeTolerance(actual, expected, tolerance) {
  if (!Number.isFinite(expected) || expected === 0) {
    throw new RangeError(`expected must be a non-zero finite number (received: ${String(expected)})`);
  }
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new RangeError(`tolerance must be a non-negative number (received: ${String(tolerance)})`);
  }
  if (!Number.isFinite(actual)) return false;
  return Math.abs(actual - expected) <= Math.abs(expected) * tolerance * (1 + BOUNDARY_SLACK);
}
