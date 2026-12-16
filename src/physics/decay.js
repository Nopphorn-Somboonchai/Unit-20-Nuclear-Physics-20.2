/**
 * @file decay.js
 * @description Pure physics of radioactive decay for Unit 20.2 (IPST Physics Book 6, pp.138–158).
 * Zero DOM/Canvas/Storage/Network/KaTeX dependencies (Architecture-Enforcement.md).
 *
 * Equations (numbers as in the textbook)
 *   20.4   alpha       (A, Z) → (A − 4, Z − 2) + ⁴₂He
 *   20.5   beta minus  (A, Z) → (A, Z + 1) + ⁰₋₁e + electron-antineutrino
 *   20.6   beta plus   (A, Z) → (A, Z − 1) + ⁰₊₁e + electron-neutrino
 *   20.7   gamma       (A, Z)* → (A, Z) + γ
 *   20.8   activity    A = λN
 *   20.9   remaining   N = N₀e^(−λt), and the same form for the activity and the mass
 *          after n half-lives N = N₀/2ⁿ
 *   20.10  half-life   T½ = 0.693/λ
 *
 * Principle used for every decay equation: the sum of the mass numbers and the sum of the atomic
 * numbers are the same before and after the decay.
 *
 * Units: λ and t must use the same time unit; the activity is in Bq when λ is per second.
 */

import { CURIE_BQ, LN2 } from '../shared/constants.js';
import { requireFiniteNumber, requireInteger, requireNonNegative, requirePositive } from './units.js';

/**
 * Mass number and atomic number carried away by each kind of decay. The neutrinos of beta decay and
 * the gamma photon carry neither, so they do not appear in the sums.
 */
export const DECAY_PARTICLES = Object.freeze({
  alpha: Object.freeze({ A: 4, Z: 2 }),
  betaMinus: Object.freeze({ A: 0, Z: -1 }),
  betaPlus: Object.freeze({ A: 0, Z: 1 }),
  gamma: Object.freeze({ A: 0, Z: 0 })
});

/**
 * Check that (A, Z) can describe a nucleus.
 * @throws {TypeError|RangeError}
 */
function requireNucleus(A, Z) {
  requireInteger(A, 'A');
  requireInteger(Z, 'Z');
  if (Z < 0) throw new RangeError(`Z must not be negative (received: ${Z})`);
  if (A < 1) throw new RangeError(`A must be at least 1 (received: ${A})`);
  if (A < Z) throw new RangeError(`A must not be smaller than Z (received: A = ${A}, Z = ${Z})`);
}

function particleOf(kind) {
  if (!Object.hasOwn(DECAY_PARTICLES, kind)) throw new RangeError(`Unknown decay: "${String(kind)}"`);
  return DECAY_PARTICLES[kind];
}

/**
 * Find the unknown nucleus of a decay equation from the conservation of A and Z.
 * @param {'alpha'|'betaMinus'|'betaPlus'|'gamma'} kind
 * @param {{ parent?: { A: number, Z: number }, daughter?: { A: number, Z: number } }} known
 *   Exactly one of the two nuclei.
 * @returns {Readonly<{ A: number, Z: number }>} The other nucleus.
 * @throws {TypeError|RangeError}
 */
export function solveUnknownInDecay(kind, { parent, daughter } = {}) {
  const particle = particleOf(kind);
  if ((parent === undefined) === (daughter === undefined)) {
    throw new TypeError('Give either the parent or the daughter nucleus, not both');
  }
  const known = parent ?? daughter;
  requireNucleus(known.A, known.Z);
  const sign = parent ? -1 : 1;
  const A = known.A + sign * particle.A;
  const Z = known.Z + sign * particle.Z;
  requireNucleus(A, Z);
  return Object.freeze({ A, Z });
}

/** Alpha decay, equation 20.4. @returns {Readonly<{ A: number, Z: number }>} The daughter nucleus. */
export const alphaDecay = (A, Z) => solveUnknownInDecay('alpha', { parent: { A, Z } });

/** Beta-minus decay, equation 20.5. @returns {Readonly<{ A: number, Z: number }>} The daughter nucleus. */
export const betaMinusDecay = (A, Z) => solveUnknownInDecay('betaMinus', { parent: { A, Z } });

/** Beta-plus decay, equation 20.6. @returns {Readonly<{ A: number, Z: number }>} The daughter nucleus. */
export const betaPlusDecay = (A, Z) => solveUnknownInDecay('betaPlus', { parent: { A, Z } });

/** Gamma decay, equation 20.7: A and Z do not change. @returns {Readonly<{ A: number, Z: number }>} */
export const gammaDecay = (A, Z) => solveUnknownInDecay('gamma', { parent: { A, Z } });

/**
 * Activity A = λN (equation 20.8).
 * @param {number} decayConstant - λ, for example in s⁻¹.
 * @param {number} nuclei - N, the number of radioactive nuclei present.
 * @returns {number} Decays per unit of time; in Bq when λ is in s⁻¹.
 */
export function activity(decayConstant, nuclei) {
  return requirePositive(decayConstant, 'decayConstant') * requireNonNegative(nuclei, 'nuclei');
}

/**
 * Decay constant λ = A/N (equation 20.8 rearranged, as in example 20.7).
 * @param {number} activityBq
 * @param {number} nuclei
 * @returns {number} λ in s⁻¹.
 */
export function decayConstantFromActivity(activityBq, nuclei) {
  return requirePositive(activityBq, 'activityBq') / requirePositive(nuclei, 'nuclei');
}

/** @param {number} curies @returns {number} Activity in Bq. */
export const curieToBq = (curies) => requireNonNegative(curies, 'curies') * CURIE_BQ;

/** @param {number} becquerels @returns {number} Activity in Ci. */
export const bqToCurie = (becquerels) => requireNonNegative(becquerels, 'becquerels') / CURIE_BQ;

/**
 * Number of nuclei in a sample: N = N_A·m/M, as in example 20.7.
 * @param {number} mass - m, in the same unit as `molarMass` (for example grams).
 * @param {number} molarMass - M, the mass of one mole.
 * @param {number} avogadro - N_A as the problem states it.
 * @returns {number}
 */
export function nucleiFromMass(mass, molarMass, avogadro) {
  return (requirePositive(avogadro, 'avogadro') * requireNonNegative(mass, 'mass')) / requirePositive(molarMass, 'molarMass');
}

/**
 * What is left after the time t: N = N₀e^(−λt) (equation 20.9a). The same form gives the activity
 * (20.9b) and the mass (20.9c).
 * @param {number} initial - N₀, A₀ or m₀.
 * @param {number} decayConstant - λ.
 * @param {number} time - t, in the time unit of λ.
 * @returns {number}
 */
export function remainingExp(initial, decayConstant, time) {
  requireNonNegative(initial, 'initial');
  requirePositive(decayConstant, 'decayConstant');
  requireNonNegative(time, 'time');
  return initial * Math.exp(-decayConstant * time);
}

/**
 * What is left after a whole number of half-lives: N₀/2ⁿ (textbook pp.154–155).
 * @param {number} initial - N₀, A₀ or m₀.
 * @param {number} halvings - n, a whole number of half-lives.
 * @returns {number}
 */
export function remainingHalvings(initial, halvings) {
  requireNonNegative(initial, 'initial');
  requireInteger(halvings, 'halvings');
  requireNonNegative(halvings, 'halvings');
  return initial / 2 ** halvings;
}

/** Half-life T½ = 0.693/λ (equation 20.10b). @returns {number} In the time unit of λ. */
export const halfLifeFromLambda = (decayConstant) => LN2 / requirePositive(decayConstant, 'decayConstant');

/** Decay constant λ = 0.693/T½ (equation 20.10b rearranged). @returns {number} Per time unit of T½. */
export const lambdaFromHalfLife = (halfLife) => LN2 / requirePositive(halfLife, 'halfLife');

/**
 * The time after which a fraction of the initial amount is left, when that fraction is 1/2ⁿ with a
 * whole n, the only case the textbook solves without a logarithm (example 20.9 ก).
 * @param {number} halfLife - T½.
 * @param {number} fraction - N/N₀, for example 0.25.
 * @returns {{ halvings: number, time: number }}
 * @throws {RangeError} When the fraction is not 1/2ⁿ.
 */
export function timeForFraction(halfLife, fraction) {
  requirePositive(halfLife, 'halfLife');
  requireFiniteNumber(fraction, 'fraction');
  if (fraction <= 0 || fraction > 1) throw new RangeError(`fraction must be in (0, 1] (received: ${fraction})`);
  const halvings = Math.round(-Math.log2(fraction));
  if (Math.abs(fraction * 2 ** halvings - 1) > 1e-9) {
    throw new RangeError(`fraction must be 1/2ⁿ with a whole n (received: ${fraction})`);
  }
  return { halvings, time: halvings * halfLife };
}
