/**
 * @file format.js
 * @description Number formatting and LaTeX scientific-notation helpers for Unit 20.2.
 * Generic presentation helpers only - no physics formulas (Architecture-Enforcement.md).
 *
 * Mantissa rounding uses Number.prototype.toExponential, so 9.996 × 10^k never prints as
 * "10.00 × 10^k".
 */

/**
 * Convert exponent integer to Unicode superscript (e.g. 14 -> ¹⁴, -19 -> ⁻¹⁹)
 * @param {number} exp
 * @returns {string}
 */
function toSuperscriptExponent(exp) {
  const map = {
    '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³',
    '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹'
  };
  return String(exp).split('').map((ch) => map[ch] || ch).join('');
}

/**
 * Split a finite non-zero number into correctly rounded mantissa text and integer exponent.
 * @param {number} val
 * @param {number} decimals - digits after the decimal point in the mantissa.
 * @returns {{ mantissa: string, exponent: number }}
 */
function splitScientific(val, decimals) {
  const [mantissa, exponent] = val.toExponential(decimals).split('e');
  return { mantissa, exponent: Number(exponent) };
}

/**
 * @param {unknown} num
 * @returns {number}
 * @throws {TypeError} When the value is not a number (NaN is rejected, not shown as "0").
 */
function requireNumber(num) {
  const val = Number(num);
  if (typeof num === 'boolean' || num === null || num === undefined || Number.isNaN(val)) {
    throw new TypeError(`Cannot format a non-numeric value: ${String(num)}`);
  }
  return val;
}

/**
 * Format a number into clean scientific notation (e.g. 5.80 × 10¹⁴).
 * Numbers with 0.01 ≤ |x| < 10000 are printed in fixed notation.
 * @param {number} num
 * @param {number} [decimals=2]
 * @returns {string}
 */
export function formatScientific(num, decimals = 2) {
  const val = requireNumber(num);
  if (val === 0) return '0';
  if (!Number.isFinite(val)) return val > 0 ? '∞' : '−∞';

  const absVal = Math.abs(val);
  if (absVal >= 0.01 && absVal < 10000) {
    return val.toFixed(decimals);
  }

  const { mantissa, exponent } = splitScientific(val, decimals);
  return `${mantissa} × 10${toSuperscriptExponent(exponent)}`;
}

/**
 * Format a number into standard LaTeX scientific notation (e.g. 5.80 \times 10^{14}).
 * Suitable for KaTeX math environments without Unicode superscripts.
 * @param {number} num
 * @param {number} [decimals=2]
 * @returns {string}
 */
export function formatLatexScientific(num, decimals = 2) {
  const val = requireNumber(num);
  if (val === 0) return '0';
  if (!Number.isFinite(val)) return val > 0 ? '\\infty' : '-\\infty';

  const absVal = Math.abs(val);
  if (absVal >= 0.01 && absVal < 10000) {
    return val.toFixed(decimals);
  }

  const { mantissa, exponent } = splitScientific(val, decimals);
  return `${mantissa} \\times 10^{${exponent}}`;
}

/**
 * Shared implementation for the significant-figure formatters.
 * @param {number} num
 * @param {number} sigFigs
 * @param {(mantissa: string, exponent: number) => string} scientific - builds the exponent form.
 * @param {string} infinityText
 * @returns {string}
 */
function formatSignificantWith(num, sigFigs, scientific, infinityText) {
  const val = requireNumber(num);
  if (!Number.isInteger(sigFigs) || sigFigs < 1 || sigFigs > 15) {
    throw new RangeError(`sigFigs must be an integer from 1 to 15 (received: ${sigFigs})`);
  }
  if (val === 0) return '0';
  if (!Number.isFinite(val)) return val > 0 ? infinityText : `-${infinityText}`;

  const absVal = Math.abs(val);
  if (absVal >= 0.01 && absVal < 10000) {
    const fixed = val.toPrecision(sigFigs);
    // toPrecision switches to exponent form when sigFigs is smaller than the integer digits
    // (e.g. 650 with 2 s.f. -> "6.5e+2"); print such values as plain integers instead.
    return fixed.includes('e') ? String(Math.round(Number(fixed))) : fixed;
  }

  const { mantissa, exponent } = splitScientific(val, sigFigs - 1);
  return scientific(mantissa, exponent);
}

/**
 * Format a number to a given count of significant figures as LaTeX, keeping trailing zeros
 * that carry meaning (e.g. 0.40 with 2 s.f., 5.00 \times 10^{7} with 3 s.f.).
 * Numbers with 0.01 ≤ |x| < 10000 are printed in fixed notation, others in scientific notation.
 * @param {number} num
 * @param {number} [sigFigs=3] - Integer from 1 to 15.
 * @returns {string}
 * @throws {TypeError|RangeError}
 */
export function formatLatexSignificant(num, sigFigs = 3) {
  return formatSignificantWith(
    num, sigFigs, (m, e) => `${m} \\times 10^{${e}}`, '\\infty'
  );
}

/**
 * Same as `formatLatexSignificant` but as plain text with Unicode superscripts
 * (e.g. "7.94 × 10⁻¹⁵"), for ordinary Thai sentences outside KaTeX.
 * @param {number} num
 * @param {number} [sigFigs=3] - Integer from 1 to 15.
 * @returns {string}
 * @throws {TypeError|RangeError}
 */
export function formatSignificant(num, sigFigs = 3) {
  return formatSignificantWith(
    num, sigFigs, (m, e) => `${m} × 10${toSuperscriptExponent(e)}`, '∞'
  );
}
