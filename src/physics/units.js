/**
 * @file units.js
 * @description Pure input-guard helpers for the Unit 20.2 Physics Domain.
 * Zero DOM/Canvas/Storage/Network/KaTeX dependencies (Architecture-Enforcement.md).
 */

/**
 * Require a finite number. NaN, ±Infinity, strings, null and undefined are rejected
 * rather than silently coerced.
 * @param {unknown} value
 * @param {string} name - Parameter name used in the error message.
 * @returns {number}
 * @throws {TypeError}
 */
export function requireFiniteNumber(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number (received: ${String(value)})`);
  }
  return value;
}

/**
 * Require a finite number strictly greater than zero.
 * @param {unknown} value
 * @param {string} name
 * @returns {number}
 * @throws {TypeError|RangeError}
 */
export function requirePositive(value, name) {
  requireFiniteNumber(value, name);
  if (value <= 0) {
    throw new RangeError(`${name} must be greater than zero (received: ${value})`);
  }
  return value;
}

/**
 * Require a finite number greater than or equal to zero.
 * @param {unknown} value
 * @param {string} name
 * @returns {number}
 * @throws {TypeError|RangeError}
 */
export function requireNonNegative(value, name) {
  requireFiniteNumber(value, name);
  if (value < 0) {
    throw new RangeError(`${name} must not be negative (received: ${value})`);
  }
  return value;
}

/**
 * Require an integer. Non-integers, NaN, ±Infinity and non-numbers are rejected.
 * @param {unknown} value
 * @param {string} name
 * @returns {number}
 * @throws {TypeError}
 */
export function requireInteger(value, name) {
  requireFiniteNumber(value, name);
  if (!Number.isInteger(value)) {
    throw new TypeError(`${name} must be an integer (received: ${value})`);
  }
  return value;
}
