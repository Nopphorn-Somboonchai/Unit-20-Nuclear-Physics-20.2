/**
 * @file nuclide-format.js
 * @description Presentation helpers shared by the application services of Unit 20.2: nuclear symbols,
 * decay equations and quantities as LaTeX source. Pure string functions: no DOM, Canvas, storage or
 * rendering engine, and no physics formulas (Architecture-Enforcement.md).
 */

import { elementOf } from '../physics/element-symbols.js';
import { formatLatexSignificant } from '../utils/format.js';

/** @returns {string} Nuclear symbol as LaTeX, A above and Z below on the left. */
export const nuclearSymbolLatex = ({ symbol, Z, A, excited = false }) =>
  `{}^{${A}}_{${Z}}\\text{${symbol}}${excited ? '^{*}' : ''}`;

/** @returns {string} The symbol of the nucleus (A, Z), with the element symbol of the textbook. */
export const nucleusLatex = ({ A, Z }, { excited = false } = {}) =>
  nuclearSymbolLatex({ symbol: elementOf(Z).symbol, Z, A, excited });

/** @returns {string} "เรดอน-222": the Thai name of the element and the mass number. */
export const nucleusNameTh = ({ A, Z }) => `${elementOf(Z).nameTh}-${A}`;

/** What each decay gives out, as it is written in equations 20.4–20.7. */
export const EMITTED_LATEX = Object.freeze({
  alpha: '{}^{4}_{2}\\text{He}',
  betaMinus: '{}^{0}_{-1}\\text{e} + \\overline{\\nu}_e',
  betaPlus: '{}^{0}_{+1}\\text{e} + \\nu_e',
  gamma: '\\gamma'
});

/** The name of each decay in Thai. */
export const DECAY_TH = Object.freeze({
  alpha: 'การสลายให้แอลฟา',
  betaMinus: 'การสลายให้บีตาลบ',
  betaPlus: 'การสลายให้บีตาบวก',
  gamma: 'การสลายให้แกมมา'
});

/** @returns {string} A decay equation; `parent` and `daughter` are LaTeX symbols. */
export const decayEquationLatex = (kind, parent, daughter) => `${parent} \\rightarrow ${daughter} + ${EMITTED_LATEX[kind]}`;

/** @returns {string} A value with `figures` significant figures and a unit, as LaTeX. */
export const quantityLatex = (value, figures, unitLatex = '') =>
  `${formatLatexSignificant(value, figures)}${unitLatex ? `\\ ${unitLatex}` : ''}`;

/** LaTeX units of time, and of λ in the same unit. */
export const TIME_UNIT_LATEX = Object.freeze({ s: '\\text{s}', min: '\\text{min}', h: '\\text{h}', day: '\\text{day}', year: '\\text{year}' });
export const perTimeLatex = (unit) => `${TIME_UNIT_LATEX[unit]}^{-1}`;
