/**
 * @file harness.js
 * @description Minimal zero-dependency test harness shared by the Node test files
 * (`node tests/<name>.test.js`). Uses only node:assert; no new dependency is introduced.
 * Each test file calls `run(title, tests)` which prints one line per test and exits with
 * a non-zero exit code (process.exitCode) if any test failed.
 */

import assert from 'node:assert/strict';

export { assert };

/**
 * Assert that `actual` is within `relativeTolerance` of `expected`.
 * @param {number} actual
 * @param {number} expected
 * @param {number} [relativeTolerance=1e-9]
 * @param {string} [message]
 */
export function assertClose(actual, expected, relativeTolerance = 1e-9, message = '') {
  const scale = Math.max(Math.abs(expected), Number.MIN_VALUE);
  const relative = Math.abs(actual - expected) / scale;
  assert.ok(
    relative <= relativeTolerance,
    `${message} expected ${expected} ± ${relativeTolerance * 100}% but received ${actual} (relative error ${relative})`
  );
}

/**
 * Assert that `fn` throws an error of class `ErrorClass`.
 * @param {() => unknown} fn
 * @param {ErrorConstructor} ErrorClass
 * @param {string} [message]
 */
export function assertThrows(fn, ErrorClass, message = '') {
  assert.throws(fn, (err) => err instanceof ErrorClass, `${message} should throw ${ErrorClass.name}`);
}

/**
 * Run named tests sequentially and report. Exits the process with code 1 on any failure.
 * @param {string} title
 * @param {Record<string, () => void | Promise<void>>} tests
 */
export async function run(title, tests) {
  let passed = 0;
  const failures = [];

  console.log(`\n${title}`);
  for (const [name, fn] of Object.entries(tests)) {
    try {
      await fn();
      passed += 1;
      console.log(`  PASS  ${name}`);
    } catch (err) {
      failures.push({ name, err });
      console.log(`  FAIL  ${name}`);
      console.log(`        ${String(err.message).split('\n').join('\n        ')}`);
    }
  }

  console.log(`\n${title}: ${passed} passed, ${failures.length} failed`);
  // Keep running later groups so one failure never hides another; the exit code still fails.
  if (failures.length > 0) process.exitCode = 1;
}
