/**
 * @file radiation-data.test.js
 * @description Tests for the textbook data of Unit 20.2: tables 20.4 and 20.5, the barriers of
 * figure 20.8, the side of the deflection of figure 20.7, and the element list.
 * The literals below are retyped from the textbook, independently of `src/physics/radiation-data.js`.
 * Run with: node tests/radiation-data.test.js
 */

import { run, assert, assertClose, assertThrows } from './helpers/harness.js';
import {
  BARRIERS, HALF_LIVES, RADIATIONS, deflectionSide, getHalfLife, getRadiation, passesBarrier
} from '../src/physics/radiation-data.js';
import { ELEMENTS, elementOf } from '../src/physics/element-symbols.js';

await run('Table 20.4 — alpha, beta and gamma rays (p.136)', {
  'charge, mass, range in air and ionising ability equal the table'() {
    assert.deepEqual(
      RADIATIONS.map((r) => [r.symbol, r.chargeNumber, r.massU, r.massKg, r.rangeInAirTh, r.ionisation]),
      [
        ['α', 2, 4.001506, 6.644657e-27, '3–5 cm', 2500],
        ['β', -1, 0.000549, 9.10939e-31, '1–30 m', 100],
        ['γ', 0, 0, 0, 'มากกว่าแอลฟาและบีตามาก', 1]
      ]
    );
  },
  'the mass in kilograms is the mass in u times 1.6605 × 10⁻²⁷ kg'() {
    for (const { id, massU, massKg } of RADIATIONS.slice(0, 2)) assertClose(massKg, massU * 1.66054e-27, 1e-3, id);
  },
  'every row names its source and nothing can be changed'() {
    assert.ok(Object.isFrozen(RADIATIONS) && Object.isFrozen(BARRIERS));
    for (const row of RADIATIONS) {
      assert.ok(Object.isFrozen(row));
      assert.match(row.source, /ตาราง 20\.4 หน้า 136/);
    }
    assertThrows(() => getRadiation('neutron'), RangeError, 'unknown ray');
  }
});

await run('Figures 20.7 and 20.8 — deflection and barriers (pp.134–135)', {
  'paper stops alpha only; thin metal stops alpha and beta; thick lead stops all three'() {
    const passing = (barrier) => RADIATIONS.filter((r) => passesBarrier(r.id, barrier)).map((r) => r.id);
    assert.deepEqual(passing('paper'), ['beta', 'gamma']);
    assert.deepEqual(passing('metal'), ['gamma']);
    assert.deepEqual(passing('lead'), []);
    assertThrows(() => passesBarrier('alpha', 'water'), RangeError, 'unknown barrier');
  },
  'field into the page: alpha to the left, beta to the right, gamma straight on (answer of the teacher manual)'() {
    const side = (id, field) => deflectionSide(getRadiation(id).chargeNumber, field);
    assert.deepEqual(['alpha', 'beta', 'gamma'].map((id) => side(id, 'into')), [-1, 1, 0]);
    assert.deepEqual(['alpha', 'beta', 'gamma'].map((id) => side(id, 'out')), [1, -1, 0]);
  },
  'the side agrees with F = qv × B worked out component by component'() {
    for (const [field, Bz] of [['into', -1], ['out', 1]]) {
      for (const q of [2, -1, 0]) {
        const [vx, vy] = [0, 1]; // moving up the page
        const Fx = q * (vy * Bz - 0); // x component of v × B with B along z
        assert.equal(vx, 0);
        assert.equal(deflectionSide(q, field), Math.sign(Fx) || 0, `q = ${q}, B ${field}`);
      }
    }
    assertThrows(() => deflectionSide(1, 'up'), RangeError, 'unknown direction');
    assertThrows(() => deflectionSide(NaN, 'into'), RangeError, 'NaN charge');
  }
});

await run('Table 20.5 — half-lives (p.156)', {
  'the ten isotopes, values and units equal the table'() {
    assert.deepEqual(HALF_LIVES.map((i) => [i.nameTh, i.halfLife, i.unitTh]), [
      ['พอโลเนียม-194', 0.392, 'วินาที'], ['เรดอน-220', 55.6, 'วินาที'], ['โซเดียม-24', 15, 'ชั่วโมง'], ['ไอโอดีน-131', 8, 'วัน'],
      ['กำมะถัน-35', 87, 'วัน'], ['โคบอลต์-60', 5.3, 'ปี'], ['ซีเซียม-137', 30, 'ปี'], ['คาร์บอน-14', 5730, 'ปี'],
      ['ยูเรเนียม-235', 7.1e8, 'ปี'], ['โพแทสเซียม-40', 1.3e9, 'ปี']
    ]);
  },
  'ids match symbol and mass number; unit and Thai unit agree; rows are frozen and sourced'() {
    const units = { s: 'วินาที', h: 'ชั่วโมง', day: 'วัน', year: 'ปี' };
    assert.ok(Object.isFrozen(HALF_LIVES));
    for (const item of HALF_LIVES) {
      assert.equal(item.id, `${item.symbol}-${item.A}`);
      assert.ok(item.nameTh.endsWith(`-${item.A}`));
      assert.equal(units[item.unit], item.unitTh);
      assert.ok(Object.isFrozen(item));
      assert.match(item.source, /ตาราง 20\.5 หน้า 156/);
      assert.equal(getHalfLife(item.id), item);
    }
    assertThrows(() => getHalfLife('Ra-226'), RangeError, 'not in the table');
  }
});

await run('Elements — only those printed in the textbook section', {
  'symbols and atomic numbers are unique, in order and frozen'() {
    assert.ok(Object.isFrozen(ELEMENTS) && ELEMENTS.every(Object.isFrozen));
    const numbers = ELEMENTS.map((e) => e.Z);
    assert.deepEqual(numbers, [...numbers].sort((a, b) => a - b));
    assert.equal(new Set(numbers).size, ELEMENTS.length);
    assert.equal(new Set(ELEMENTS.map((e) => e.symbol)).size, ELEMENTS.length);
  },
  'the elements used by the examples and exercises are right'() {
    const expected = { 2: 'He', 6: 'C', 7: 'N', 15: 'P', 27: 'Co', 28: 'Ni', 53: 'I', 80: 'Hg', 82: 'Pb', 83: 'Bi', 84: 'Po', 86: 'Rn', 88: 'Ra', 89: 'Ac', 90: 'Th', 91: 'Pa', 92: 'U' };
    for (const [Z, symbol] of Object.entries(expected)) assert.equal(elementOf(Number(Z)).symbol, symbol);
    for (const { symbol, nameTh } of HALF_LIVES) {
      const found = ELEMENTS.find((e) => e.symbol === symbol);
      assert.ok(nameTh.startsWith(`${found.nameTh}-`), nameTh);
    }
  },
  'an element that the section does not print is rejected instead of invented'() {
    for (const Z of [0, 9, 93, 200]) assertThrows(() => elementOf(Z), RangeError, `Z = ${Z}`);
  }
});
