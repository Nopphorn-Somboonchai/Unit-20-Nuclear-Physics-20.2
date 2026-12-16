/**
 * @file physics.test.js
 * @description Physics Domain tests for Unit 20.2. Every test oracle of the implementation plan
 * (§7) is asserted here against `src/physics/decay.js`. The textbook and teacher-manual answers
 * below are TEST FIXTURES: production code never contains them.
 *
 * Tolerances: A and Z exact; other answers to half a unit of the last digit the textbook prints,
 * unless the test says otherwise.
 * Run with: node tests/physics.test.js
 */

import { run, assert, assertClose, assertThrows } from './helpers/harness.js';
import * as constants from '../src/shared/constants.js';
import {
  DECAY_PARTICLES,
  activity,
  alphaDecay,
  betaMinusDecay,
  betaPlusDecay,
  bqToCurie,
  curieToBq,
  decayConstantFromActivity,
  gammaDecay,
  halfLifeFromLambda,
  lambdaFromHalfLife,
  nucleiFromMass,
  remainingExp,
  remainingHalvings,
  solveUnknownInDecay,
  timeForFraction
} from '../src/physics/decay.js';
import { requireFiniteNumber, requireInteger, requireNonNegative, requirePositive } from '../src/physics/units.js';

const { AVOGADRO_EXAMPLE, AVOGADRO_PROBLEMS, SECONDS_PER_DAY, SECONDS_PER_YEAR } = constants;
const near = (actual, expected, absolute, message) =>
  assert.ok(Math.abs(actual - expected) <= absolute, `${message}: expected ${expected} ± ${absolute}, received ${actual}`);
const same = (nucleus, A, Z, message) => assert.deepEqual({ ...nucleus }, { A, Z }, message);

await run('Constants — values printed in the textbook', {
  'ln 2, the curie, the day, the year and both values of the Avogadro constant'() {
    assert.deepEqual({ ...constants }, {
      AVOGADRO_EXAMPLE: 6.0221e23, AVOGADRO_PROBLEMS: 6.023e23, CURIE_BQ: 3.7e10, LN2: 0.693, SECONDS_PER_DAY: 86400, SECONDS_PER_YEAR: 3.15e7
    });
  }
});

await run('Decay equations 20.4–20.7 — examples and exercises', {
  'the cases worked in the text: U-238, C-14, N-12 and C-12*'() {
    same(alphaDecay(238, 92), 234, 90, 'U-238 → Th-234');
    same(betaMinusDecay(14, 6), 14, 7, 'C-14 → N-14');
    same(betaPlusDecay(12, 7), 12, 6, 'N-12 → C-12');
    same(betaMinusDecay(12, 5), 12, 6, 'B-12 → C-12*');
    same(gammaDecay(12, 6), 12, 6, 'C-12* → C-12');
    same(alphaDecay(232, 90), 228, 88, 'Th-232 → Ra-228 (figure 20.9)');
    same(betaMinusDecay(210, 82), 210, 83, 'Pb-210 → Bi-210 (figure 20.9)');
  },
  'example 20.4: Ra-226 gives A = 222 and Z = 86'() {
    same(alphaDecay(226, 88), 222, 86, 'Rn-222');
  },
  'example 20.5: Z = 82, then Z = 27 with A = 55, then Z = 28 with A = 65'() {
    same(alphaDecay(215, 84), 211, 82, 'ก');
    same(solveUnknownInDecay('betaPlus', { daughter: { A: 55, Z: 26 } }), 55, 27, 'ข');
    same(solveUnknownInDecay('gamma', { daughter: { A: 65, Z: 28 } }), 65, 28, 'ค');
  },
  'exercise 20.2 items 1–3'() {
    same(alphaDecay(218, 84), 214, 82, '1 ก');
    same(betaMinusDecay(239, 92), 239, 93, '1 ข');
    same(gammaDecay(234, 91), 234, 91, '1 ค');
    same(solveUnknownInDecay('betaMinus', { daughter: { A: 210, Z: 83 } }), 210, 82, '2 ก');
    same(alphaDecay(220, 86), 216, 84, '2 ข');
    const x = alphaDecay(232, 90);
    same(x, 228, 88, '3 X');
    same(betaMinusDecay(x.A, x.Z), 228, 89, '3 Y');
  },
  'extra box p.144: Th-231 gives Pa-231, not Pa-234 (R2-M02)'() {
    const thorium = alphaDecay(235, 92);
    same(thorium, 231, 90, 'U-235 → Th-231');
    same(betaMinusDecay(thorium.A, thorium.Z), 231, 91, 'Th-231 → Pa-231');
  },
  'problem 7: the thorium-232 series keeps A and Z in step'() {
    const series = [];
    let nucleus = { A: 232, Z: 90 };
    for (const step of [alphaDecay, betaMinusDecay, betaMinusDecay, alphaDecay, alphaDecay]) {
      nucleus = step(nucleus.A, nucleus.Z);
      series.push([nucleus.A, nucleus.Z]);
    }
    assert.deepEqual(series, [[228, 88], [228, 89], [228, 90], [224, 88], [220, 86]]);
  },
  'problems 5 and 6: U-238 after 8 alpha and 6 beta decays is Pb-206'() {
    let nucleus = { A: 238, Z: 92 };
    for (let i = 0; i < 8; i += 1) nucleus = alphaDecay(nucleus.A, nucleus.Z);
    for (let i = 0; i < 6; i += 1) nucleus = betaMinusDecay(nucleus.A, nucleus.Z);
    same(nucleus, 206, 82, 'Pb-206');
  },
  'A and Z are conserved for every kind of decay, and solving backwards gives the parent again'() {
    for (const [kind, particle] of Object.entries(DECAY_PARTICLES)) {
      for (const parent of [{ A: 238, Z: 92 }, { A: 60, Z: 27 }, { A: 14, Z: 6 }]) {
        const daughter = solveUnknownInDecay(kind, { parent });
        assert.equal(daughter.A + particle.A, parent.A, `${kind} A`);
        assert.equal(daughter.Z + particle.Z, parent.Z, `${kind} Z`);
        assert.deepEqual({ ...solveUnknownInDecay(kind, { daughter }) }, parent, `${kind} backwards`);
      }
    }
  },
  'impossible or malformed nuclei are rejected'() {
    assertThrows(() => alphaDecay(4, 2), RangeError, 'nothing left');
    assertThrows(() => alphaDecay(3, 1), RangeError, 'too light');
    assertThrows(() => betaPlusDecay(1, 0), RangeError, 'Z below zero');
    assertThrows(() => alphaDecay(90, 232), RangeError, 'A and Z swapped');
    assertThrows(() => alphaDecay(226.5, 88), TypeError, 'fraction');
    assertThrows(() => alphaDecay('226', 88), TypeError, 'string');
    assertThrows(() => solveUnknownInDecay('fission', { parent: { A: 235, Z: 92 } }), RangeError, 'unknown kind');
    assertThrows(() => solveUnknownInDecay('toString', { parent: { A: 235, Z: 92 } }), RangeError, 'inherited name');
    assertThrows(() => solveUnknownInDecay('alpha', {}), TypeError, 'nothing known');
    assertThrows(() => solveUnknownInDecay('alpha', { parent: { A: 8, Z: 4 }, daughter: { A: 4, Z: 2 } }), TypeError, 'both known');
  }
});

await run('Activity — equation 20.8', {
  'example 20.6: 4.0 × 10⁶ Bq = 4.0 × 10³ kBq = 1.08 × 10⁻⁴ Ci ≈ 0.11 mCi'() {
    const value = activity(1.6e-6, 2.5e12);
    assertClose(value, 4.0e6, 1e-12, 'Bq');
    near(bqToCurie(value), 1.08e-4, 0.005e-4, 'Ci');
    near(bqToCurie(value) * 1000, 0.11, 0.005, 'mCi');
  },
  'example 20.7 and exercise 4: N = 8.44 × 10¹⁰ and λ = 4.38 × 10⁻⁴ s⁻¹'() {
    const nuclei = nucleiFromMass(3e-14, 214e-3, AVOGADRO_EXAMPLE);
    near(nuclei, 8.44e10, 0.005e10, 'N');
    near(decayConstantFromActivity(curieToBq(1e-3), nuclei), 4.38e-4, 0.005e-4, 'λ from the mass');
    near(decayConstantFromActivity(curieToBq(1e-3), 8.44e10), 4.38e-4, 0.005e-4, 'λ from N');
  },
  'curie and becquerel convert both ways'() {
    assert.equal(curieToBq(1), 3.7e10);
    assertClose(bqToCurie(curieToBq(0.11e-3)), 0.11e-3, 1e-12);
    assert.equal(activity(1, 0), 0, 'no nuclei, no activity');
  },
  'problems 12, 19, 20 and 24: activity or half-life from the mass'() {
    const radon = activity(lambdaFromHalfLife(3.82 * SECONDS_PER_DAY), nucleiFromMass(1e-3, 222, AVOGADRO_PROBLEMS));
    near(radon, 5.70e12, 0.005e12, 'problem 12 (Rn-222)');
    const uranium = activity(lambdaFromHalfLife(4.5e9 * SECONDS_PER_YEAR), nucleiFromMass(1000, 238, AVOGADRO_PROBLEMS));
    near(uranium, 1.24e7, 0.005e7, 'problem 19 (U-238)');
    const carbon = activity(lambdaFromHalfLife(5730 * SECONDS_PER_YEAR), nucleiFromMass(2e-6, 14, AVOGADRO_PROBLEMS));
    near(carbon, 3.30e5, 0.005e5, 'problem 24 (C-14)');
    const thorium = nucleiFromMass(0.1e-3, 230, AVOGADRO_PROBLEMS);
    near(halfLifeFromLambda(decayConstantFromActivity(7.2e4, thorium)) / SECONDS_PER_YEAR, 8.0e4, 0.05e4, 'problem 20 (Th-230)');
  },
  'invalid input is rejected'() {
    assertThrows(() => activity(0, 1), RangeError, 'λ = 0');
    assertThrows(() => activity(1, -1), RangeError, 'N < 0');
    assertThrows(() => activity(NaN, 1), TypeError, 'NaN');
    assertThrows(() => decayConstantFromActivity(1, 0), RangeError, 'no nuclei');
    assertThrows(() => nucleiFromMass(-1, 214, AVOGADRO_EXAMPLE), RangeError, 'negative mass');
    assertThrows(() => nucleiFromMass(1, 0, AVOGADRO_EXAMPLE), RangeError, 'molar mass 0');
    assertThrows(() => curieToBq(-1), RangeError, 'negative Ci');
    assertThrows(() => bqToCurie('1'), TypeError, 'string');
  }
});

await run('Half-life — equations 20.9 and 20.10', {
  'example 20.8: λ = 0.0462 h⁻¹, N/N₀ = 0.0313 (exponential) and 0.03125 (n = 5)'() {
    const lambda = lambdaFromHalfLife(15);
    near(lambda, 0.0462, 1e-12, 'λ');
    near(remainingExp(1, lambda, 75), 0.0313, 0.00005, 'exponential');
    near(1 / 31.98, 0.0313, 0.00005, 'with the value of e^3.465 given by the textbook');
    assert.equal(remainingHalvings(1, 5), 0.03125);
  },
  'example 20.9: 26.6 days, λ = 0.0521 day⁻¹, λt = 1.042 and 3.53 g (R2-M04)'() {
    const { halvings, time } = timeForFraction(13.3, 2.5 / 10);
    assert.equal(halvings, 2);
    near(time, 26.6, 1e-9, 't');
    const lambda = lambdaFromHalfLife(13.3);
    near(lambda, 0.0521, 0.00005, 'λ');
    near(0.0521 * 20, 1.042, 1e-12, 'λt');
    near(remainingExp(10, lambda, 20), 3.53, 0.005, 'm');
    assert.ok(Math.abs(10 / Math.E - 3.53) > 0.1, 'the intermediate line 10/e of the textbook does not give 3.53 g');
  },
  'exercise 20.2 items 5–8: 28 days; 4.0 × 10²⁰ decayed and 1.0 × 10²⁰ left; 6.91 × 10⁵ s ≈ 8.0 days; 11.0 g'() {
    assert.equal(timeForFraction(14, 0.25).time, 28, 'item 5');
    assert.equal(8.0e20 - remainingHalvings(8.0e20, 1), 4.0e20, 'item 6 ก');
    assert.equal(remainingHalvings(8.0e20, 3), 1.0e20, 'item 6 ข');
    const iodine = halfLifeFromLambda(decayConstantFromActivity(curieToBq(1e-6), 3.69e10));
    near(iodine, 6.91e5, 0.005e5, 'item 7 in seconds');
    near(iodine / SECONDS_PER_DAY, 8.0, 0.05, 'item 7 in days');
    near(remainingExp(20.0, lambdaFromHalfLife(140), 120), 11.0, 0.05, 'item 8');
    near(Math.exp(-0.594), 0.552, 0.0005, 'the value of e^-0.594 given by item 8');
  },
  'problems 13, 14, 15, 18, 21, 23 and 25'() {
    assert.equal(6 / timeForFraction(1, 1 / 32).halvings, 1.2, 'problem 13: 1.2 h');
    assert.equal(remainingHalvings(8e13, 3), 1e13, 'problem 14: X');
    near(remainingExp(1, lambdaFromHalfLife(9), 10), 0.463, 0.0005, 'problem 15');
    assert.equal(timeForFraction(60, 0.25).time, 120, 'problem 18');
    near(halfLifeFromLambda(0.42 / 100), 165, 0.5, 'problem 21');
    near(bqToCurie(remainingHalvings(2.4e2, 6)) * 1e6, 1.01e-4, 0.005e-4, 'problem 23');
    assert.equal(timeForFraction(80, 0.25).time, 160, 'problem 25');
  },
  'both ways of calculating agree at a whole number of half-lives (ln 2 rounded to 0.693)'() {
    for (let n = 0; n <= 6; n += 1) assertClose(remainingExp(1, lambdaFromHalfLife(7), 7 * n), remainingHalvings(1, n), 0.001, `n = ${n}`);
    assertClose(halfLifeFromLambda(lambdaFromHalfLife(5730)), 5730, 1e-12, 'there and back');
  },
  'nothing has decayed at t = 0 and the amount only goes down'() {
    assert.equal(remainingExp(500, 0.1, 0), 500);
    let last = Infinity;
    for (let t = 0; t <= 50; t += 1) {
      const value = remainingExp(500, 0.1, t);
      assert.ok(value < last && value > 0);
      last = value;
    }
  },
  'invalid input is rejected'() {
    assertThrows(() => remainingExp(-1, 1, 1), RangeError, 'negative amount');
    assertThrows(() => remainingExp(1, 0, 1), RangeError, 'λ = 0');
    assertThrows(() => remainingExp(1, 1, -1), RangeError, 'negative time');
    assertThrows(() => remainingHalvings(1, 1.5), TypeError, 'fraction of a half-life');
    assertThrows(() => remainingHalvings(1, -1), RangeError, 'n < 0');
    assertThrows(() => halfLifeFromLambda(0), RangeError, 'λ = 0');
    assertThrows(() => lambdaFromHalfLife(Infinity), TypeError, 'infinite half-life');
    assertThrows(() => timeForFraction(14, 0.3), RangeError, 'not a power of one half');
    assertThrows(() => timeForFraction(14, 0), RangeError, 'zero');
    assertThrows(() => timeForFraction(14, 1.5), RangeError, 'more than the start');
  }
});

await run('Input guards', {
  'each guard accepts valid numbers and rejects the rest'() {
    assert.equal(requireFiniteNumber(-2.5, 'x'), -2.5);
    assert.equal(requirePositive(0.1, 'x'), 0.1);
    assert.equal(requireNonNegative(0, 'x'), 0);
    assert.equal(requireInteger(7, 'x'), 7);
    for (const bad of [NaN, Infinity, '1', null, undefined]) {
      for (const guard of [requireFiniteNumber, requirePositive, requireNonNegative, requireInteger]) {
        assertThrows(() => guard(bad, 'x'), TypeError, `${guard.name}(${String(bad)})`);
      }
    }
    assertThrows(() => requirePositive(0, 'x'), RangeError, 'zero');
    assertThrows(() => requireNonNegative(-1, 'x'), RangeError, 'negative');
    assertThrows(() => requireInteger(1.5, 'x'), TypeError, 'fraction');
  }
});
