/**
 * @file constants.js
 * @description Physical constants and unit conversions for Unit 20.2: Radioactivity (กัมมันตภาพรังสี).
 * Values are the learning values printed in the IPST (สสวท.) Physics Book 6, chapter 20, so that
 * results match the textbook's worked solutions. Pure constants module - zero
 * browser/DOM/rendering dependencies.
 *
 * A problem that states its own constants is solved with those values. That is why there are two
 * values of the Avogadro constant: example 20.7 states 6.0221 × 10^23 and the end-of-chapter
 * problems state 6.023 × 10^23.
 */

/** Natural logarithm of 2 as the textbook rounds it — textbook p.155, equation 20.10b */
export const LN2 = 0.693;

/** 1 curie in becquerels (Bq/Ci) — textbook p.148 */
export const CURIE_BQ = 3.7e10;

/** Seconds in one day (s/day) */
export const SECONDS_PER_DAY = 86400;

/** Seconds in one year (s/year) as the end-of-chapter problems state it — textbook p.212 */
export const SECONDS_PER_YEAR = 3.15e7;

/** Avogadro constant (atoms/mol) as stated by example 20.7 — textbook p.149 */
export const AVOGADRO_EXAMPLE = 6.0221e23;

/** Avogadro constant (atoms/mol) as stated by the end-of-chapter problems — textbook p.212 */
export const AVOGADRO_PROBLEMS = 6.023e23;
