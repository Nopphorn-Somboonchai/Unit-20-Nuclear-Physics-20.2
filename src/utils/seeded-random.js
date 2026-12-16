/**
 * @file seeded-random.js
 * @description Small deterministic pseudo-random helpers for generated practice questions.
 * Pure functions, no browser APIs and no non-deterministic source: the caller (an adapter) supplies
 * the seed, so one attempt always reproduces the same question set (Dynamic-Quiz-System-Rules.md,
 * "Attempt-Scoped Determinism"). Not for security: the seed is not secret and the generator is not
 * cryptographic.
 */

/**
 * Turn any list of strings / numbers into one unsigned 32-bit integer (FNV-1a).
 * @param {...(string|number)} parts
 * @returns {number} Integer in [0, 2^32).
 */
export function hashSeed(...parts) {
  let hash = 0x811c9dc5;
  const text = parts.map((part) => String(part)).join('\u001f');
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Create a seeded pseudo-random generator (mulberry32).
 * @param {number} seed - Any finite integer; it is reduced to an unsigned 32-bit value.
 * @returns {() => number} Function returning a number in [0, 1).
 * @throws {TypeError} When the seed is not a finite integer.
 */
export function createSeededRandom(seed) {
  if (typeof seed !== 'number' || !Number.isInteger(seed)) {
    throw new TypeError(`seed must be an integer (received: ${String(seed)})`);
  }
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Integer in [0, size) from a generator.
 * @param {() => number} random
 * @param {number} size - Positive integer.
 * @returns {number}
 * @throws {RangeError} For a non-positive or non-integer size.
 */
export function randomIndex(random, size) {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError(`size must be a positive integer (received: ${String(size)})`);
  }
  return Math.min(size - 1, Math.floor(random() * size));
}

/**
 * Fisher–Yates shuffle that returns a new array and leaves the input untouched.
 * @template T
 * @param {readonly T[]} items
 * @param {() => number} random
 * @returns {T[]}
 */
export function seededShuffle(items, random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomIndex(random, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
