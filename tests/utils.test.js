/**
 * @file utils.test.js
 * @description Tests for src/utils/format.js — number and LaTeX formatting helpers.
 */

import { run, assert, assertThrows } from './helpers/harness.js';
import {
  formatScientific,
  formatLatexScientific,
  formatSignificant,
  formatLatexSignificant
} from '../src/utils/format.js';

await run('Formatting — formatScientific', {
  'fixed notation inside 0.01 ≤ |x| < 10000'() {
    assert.equal(formatScientific(3.14159), '3.14');
    assert.equal(formatScientific(0.5, 1), '0.5');
    assert.equal(formatScientific(-12.345, 1), '-12.3');
  },
  'scientific notation with Unicode superscripts outside that range'() {
    assert.equal(formatScientific(5.8e14), '5.80 × 10¹⁴');
    assert.equal(formatScientific(6.626e-34, 3), '6.626 × 10⁻³⁴');
  },
  'mantissa rounding never prints 10.00 × 10^k'() {
    assert.equal(formatScientific(9.9996e-7), '1.00 × 10⁻⁶');
    assert.equal(formatScientific(9.996e14), '1.00 × 10¹⁵');
  },
  'zero and non-finite values are explicit'() {
    assert.equal(formatScientific(0), '0');
    assert.equal(formatScientific(Infinity), '∞');
    assert.equal(formatScientific(-Infinity), '−∞');
  },
  'NaN and non-numeric values throw instead of printing 0'() {
    assertThrows(() => formatScientific(NaN), TypeError);
    assertThrows(() => formatScientific('abc'), TypeError);
    assertThrows(() => formatScientific(null), TypeError);
    assertThrows(() => formatScientific(undefined), TypeError);
    assertThrows(() => formatScientific(true), TypeError);
  }
});

await run('Formatting — formatLatexScientific', {
  'LaTeX scientific notation'() {
    assert.equal(formatLatexScientific(5.8e14), '5.80 \\times 10^{14}');
    assert.equal(formatLatexScientific(6.626e-34, 3), '6.626 \\times 10^{-34}');
  },
  'fixed notation, rounding carry, zero and infinity'() {
    assert.equal(formatLatexScientific(3.14159), '3.14');
    assert.equal(formatLatexScientific(9.9996e-7), '1.00 \\times 10^{-6}');
    assert.equal(formatLatexScientific(0), '0');
    assert.equal(formatLatexScientific(Infinity), '\\infty');
    assert.equal(formatLatexScientific(-Infinity), '-\\infty');
  },
  'NaN throws'() {
    assertThrows(() => formatLatexScientific(NaN), TypeError);
  }
});

await run('Formatting — significant figures', {
  'plain text with Unicode superscripts'() {
    assert.equal(formatSignificant(7.94e-15, 3), '7.94 × 10⁻¹⁵');
    assert.equal(formatSignificant(1.2265e-11), '1.23 × 10⁻¹¹');
  },
  'LaTeX significant figures'() {
    assert.equal(formatLatexSignificant(7.94e-15, 3), '7.94 \\times 10^{-15}');
    assert.equal(formatLatexSignificant(5.0e7, 3), '5.00 \\times 10^{7}');
  },
  'trailing zeros that carry meaning are kept'() {
    assert.equal(formatLatexSignificant(0.4, 2), '0.40');
    assert.equal(formatLatexSignificant(10, 2), '10');
    assert.equal(formatSignificant(0.4, 2), '0.40');
  },
  'integers with fewer significant figures than digits stay plain integers'() {
    assert.equal(formatLatexSignificant(650, 3), '650');
    assert.equal(formatLatexSignificant(650, 2), '650');
    assert.equal(formatLatexSignificant(4500, 2), '4500');
  },
  'rounding carry across a power of ten'() {
    assert.equal(formatLatexSignificant(999600, 3), '1.00 \\times 10^{6}');
    assert.equal(formatSignificant(9.996e-7, 3), '1.00 × 10⁻⁶');
  },
  'zero and non-finite values'() {
    assert.equal(formatSignificant(0), '0');
    assert.equal(formatSignificant(Infinity), '∞');
    assert.equal(formatSignificant(-Infinity), '-∞');
    assert.equal(formatLatexSignificant(Infinity), '\\infty');
  },
  'negative numbers keep their sign'() {
    assert.equal(formatLatexSignificant(-7.94e-15, 3), '-7.94 \\times 10^{-15}');
  },
  'invalid significant-figure counts throw RangeError'() {
    for (const bad of [0, -1, 1.5, 16, NaN, '3']) {
      assertThrows(() => formatSignificant(1.23, bad), RangeError, `sigFigs ${String(bad)}`);
      assertThrows(() => formatLatexSignificant(1.23, bad), RangeError, `sigFigs ${String(bad)}`);
    }
  },
  'NaN and non-numeric values throw TypeError'() {
    for (const bad of [NaN, 'abc', null, undefined, true]) {
      assertThrows(() => formatSignificant(bad), TypeError, `value ${String(bad)}`);
      assertThrows(() => formatLatexSignificant(bad), TypeError, `value ${String(bad)}`);
    }
  }
});
