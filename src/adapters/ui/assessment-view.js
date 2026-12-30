/**
 * @file assessment-view.js
 * @description Shared DOM building blocks for the practice (PRA01) and the practice exam (EXAM01):
 * the question form (multiple choice or numeric answer), the worked solution and small helpers.
 * Presentation only: every question, answer, check and solution comes from the application layer
 * (`assessment-bank.js`, `assessment-rules.js`). DOM is written with DOM APIs and `textContent`
 * only, never `innerHTML`, so learner input can never become markup. Formulas are written as
 * `\( … \)` text and rendered afterwards by the KaTeX adapter.
 */

import { KaTeXAdapter } from '../formula/katex-adapter.js';
import { QUESTION_CATEGORIES, PART_LABELS } from '../../application/assessment-bank.js';
import { ASSESSMENT_SETTINGS } from '../../shared/config.js';

/** Thai option letters in display order. */
export const OPTION_LETTERS = Object.freeze(['ก', 'ข', 'ค', 'ง', 'จ']);

const NOTE_STYLES = Object.freeze({
  info: { box: 'bg-sky-50 border-sky-200 text-sky-900', icon: 'fa-solid fa-circle-info text-sky-600' },
  warning: { box: 'bg-amber-50 border-amber-300 text-amber-900', icon: 'fa-solid fa-triangle-exclamation text-amber-600' }
});

/** Create an element with optional classes and text. */
export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** An icon that screen readers skip. */
export function icon(classes) {
  const node = el('i', classes);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

/**
 * A new attempt seed. Randomness lives in the adapter on purpose: the application layer only ever
 * receives the seed, so an attempt can be replayed from it.
 * @returns {number} Unsigned 32-bit integer.
 */
export function createAttemptSeed() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    return cryptoApi.getRandomValues(new Uint32Array(1))[0];
  }
  return Math.floor(Math.random() * 0x100000000) >>> 0;
}

/** Render the formulas inside `container` (no-op until KaTeX has loaded). */
export function renderMath(container) {
  KaTeXAdapter.renderAllMath(container);
}

/** @returns {string} Short Thai label of the category of a question. */
export function categoryLabel(question) {
  const category = QUESTION_CATEGORIES.find((item) => item.id === question.category);
  return category ? category.shortTh : question.category;
}

/**
 * The question form.
 * @param {Readonly<object>} question
 * @param {{ idPrefix: string, number: number, value?: string, disabled?: boolean,
 *           onChange?: (value: string) => void, onEnter?: () => void }} options
 * @returns {{ root: HTMLElement, heading: HTMLElement, getValue: () => string, setValue: (v: string) => void,
 *             setDisabled: (disabled: boolean) => void, showError: (message: string) => void,
 *             clearError: () => void, focus: () => void }}
 */
export function createQuestionForm(question, { idPrefix, number, value = '', disabled = false, onChange, onEnter }) {
  const root = el('div', 'space-y-3');

  const heading = el('h4', 'text-base md:text-lg font-bold text-slate-900 focus:outline-none', `ข้อ ${number}`);
  heading.id = `${idPrefix}-heading`;
  heading.tabIndex = -1;
  const chips = el('div', 'flex flex-wrap items-center gap-1.5');
  chips.append(
    el('span', 'text-[11px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-300 rounded-full px-2 py-0.5', categoryLabel(question)),
    el('span', 'text-[11px] font-bold bg-cyan-100 text-cyan-900 border border-cyan-300 rounded-full px-2 py-0.5', PART_LABELS[question.part]),
    el(
      'span',
      'text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-300 rounded-full px-2 py-0.5',
      question.type === 'choice' ? 'เลือกคำตอบ' : 'คำนวณ'
    )
  );
  const headRow = el('div', 'flex flex-wrap items-center justify-between gap-2');
  headRow.append(heading, chips);

  const provenance = el('p', 'text-[11px] text-slate-600 leading-relaxed', `ที่มา: ${question.provenanceTh}`);
  const stem = el('p', 'text-sm md:text-base text-slate-900 leading-relaxed', question.stemTh);
  stem.id = `${idPrefix}-stem`;

  root.append(headRow, provenance, stem);

  const error = el('p', 'hidden text-xs font-bold text-red-700 flex items-start gap-1');
  error.id = `${idPrefix}-error`;
  error.setAttribute('role', 'alert');

  let getValue;
  let setValue;
  let setDisabled;
  let focus;

  if (question.type === 'choice') {
    const fieldset = el('fieldset', 'space-y-2');
    fieldset.setAttribute('aria-describedby', stem.id);
    fieldset.append(el('legend', 'sr-only', `ข้อ ${number} เลือกคำตอบเพียงข้อเดียว`));
    const radios = [];
    question.options.forEach((option, index) => {
      const label = el(
        'label',
        'flex items-start gap-3 rounded-xl border border-slate-300 bg-white px-3 py-2.5 min-h-[44px] cursor-pointer hover:bg-slate-50 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 has-[:disabled]:cursor-default'
      );
      const radio = el('input', 'mt-1 h-5 w-5 shrink-0 accent-blue-600');
      radio.type = 'radio';
      radio.name = `${idPrefix}-choice`;
      radio.value = option.id;
      radio.id = `${idPrefix}-option-${option.id}`;
      radio.addEventListener('change', () => {
        error.classList.add('hidden');
        if (onChange) onChange(option.id);
      });
      radios.push(radio);
      label.append(
        radio,
        el('span', 'font-bold text-slate-700 shrink-0', `${OPTION_LETTERS[index]}.`),
        el('span', 'text-sm md:text-base text-slate-900 leading-relaxed min-w-0', option.textTh)
      );
      fieldset.append(label);
    });
    root.append(fieldset);
    getValue = () => radios.find((radio) => radio.checked)?.value ?? '';
    setValue = (next) => radios.forEach((radio) => { radio.checked = radio.value === next; });
    setDisabled = (state) => radios.forEach((radio) => { radio.disabled = state; });
    focus = () => (radios.find((radio) => radio.checked) ?? radios[0]).focus();
  } else {
    const field = el('div', 'space-y-1.5');
    const label = el('label', 'text-sm font-bold text-slate-800', 'คำตอบของคุณ');
    label.htmlFor = `${idPrefix}-answer`;
    const row = el('div', 'flex items-center gap-2 flex-wrap');
    const input = el(
      'input',
      'w-full max-w-xs rounded-lg border-2 border-slate-300 bg-white px-3 py-2 min-h-[44px] font-mono text-base text-slate-900 focus:border-blue-600 disabled:bg-slate-100'
    );
    input.type = 'text';
    input.id = `${idPrefix}-answer`;
    // The decimal keypad of a phone has no "e", "×" or "^", so an answer such as 4.38e-4 needs the full keyboard.
    input.inputMode = question.tolerance === 0 ? 'numeric' : 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('autocapitalize', 'off');
    input.maxLength = ASSESSMENT_SETTINGS.maxAnswerLength;
    input.setAttribute('aria-describedby', `${idPrefix}-hint ${error.id}`);
    input.addEventListener('input', () => {
      error.classList.add('hidden');
      if (onChange) onChange(input.value);
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && onEnter) {
        event.preventDefault();
        onEnter();
      }
    });
    const unit = el('span', 'font-mono font-bold text-slate-800', question.unitLabel);
    unit.id = `${idPrefix}-unit`;
    row.append(input, unit);
    const hint = el(
      'p',
      'text-xs text-slate-600 leading-relaxed',
      numericHint(question)
    );
    hint.id = `${idPrefix}-hint`;
    field.append(label, row, hint);
    root.append(field);
    getValue = () => input.value;
    setValue = (next) => { input.value = next; };
    setDisabled = (state) => { input.disabled = state; };
    focus = () => input.focus();
  }

  root.append(error);
  setValue(value);
  setDisabled(disabled);

  const showError = (message) => {
    error.replaceChildren(icon('fa-solid fa-circle-exclamation mt-0.5'), el('span', '', message));
    error.classList.remove('hidden');
  };
  const clearError = () => error.classList.add('hidden');

  return { root, heading, getValue, setValue, setDisabled, showError, clearError, focus };
}

/** How close a numeric answer must be, in short form: "±3%", or every digit for tolerance 0. */
function toleranceLabel({ tolerance }) {
  return tolerance === 0 ? 'ต้องตรงทุกหลัก' : `±${Math.round(tolerance * 100)}%`;
}

/** How to type the answer and how it is checked (the sample numbers are not answers of any question). */
function numericHint(question) {
  if (question.tolerance === 0) return 'ตอบเป็นจำนวนเต็ม (คำตอบต้องตรงทุกหลัก)';
  const unit = question.unitLabel.startsWith('(') ? '' : `ในหน่วย ${question.unitLabel} `;
  return `ตอบเป็นตัวเลข${unit === '' ? ' ' : unit}ใช้จุดเป็นจุดทศนิยม เช่น 12.5 หรือ 2.5e-6 หรือ 2.5×10^-6 ` +
    `(ยอมรับความคลาดเคลื่อนไม่เกิน ${toleranceLabel(question)} จากค่าที่คำนวณได้)`;
}

/** @returns {HTMLElement} A note box ("info" or "warning"). */
function noteBox(note) {
  const style = NOTE_STYLES[note.kind] ?? NOTE_STYLES.info;
  const box = el('div', `flex items-start gap-2 rounded-xl border px-3 py-2 text-xs leading-relaxed ${style.box}`);
  box.append(icon(`${style.icon} mt-0.5`), el('span', '', note.textTh));
  return box;
}

/**
 * The correct answer and the way to think, for one question. For a numeric question this is the
 * worked solution (formulas from the physics domain); for a multiple-choice question it is the
 * correct option and the explanation.
 * @param {Readonly<object>} question
 * @param {{ displayOrderLetters?: boolean }} [options]
 * @returns {HTMLElement}
 */
export function createSolution(question) {
  const box = el('div', 'space-y-3');

  if (question.type === 'choice') {
    const position = question.options.findIndex((option) => option.id === question.correctOptionId);
    const correct = question.options[position];
    const answer = el('div', 'rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-2');
    answer.append(
      el('div', 'text-xs font-bold text-emerald-800', 'คำตอบที่ถูกต้อง'),
      el('div', 'text-sm text-emerald-950', `${OPTION_LETTERS[position]}. ${correct.textTh}`)
    );
    const why = el('div', 'rounded-xl bg-slate-50 border border-slate-200 px-4 py-2');
    why.append(el('div', 'text-xs font-bold text-slate-600', 'เหตุผล'), el('p', 'text-sm text-slate-900 leading-relaxed', question.explanationTh));
    box.append(answer, why);
    return box;
  }

  const { solution } = question;
  const given = el('ul', 'flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-800');
  solution.given.forEach((latex) => given.append(el('li', '', `\\(${latex}\\)`)));
  const givenBlock = el('div', 'space-y-1');
  givenBlock.append(el('div', 'text-xs font-bold text-slate-500 uppercase tracking-wide', 'กำหนดให้'), given);

  const steps = el('ol', 'space-y-2');
  solution.steps.forEach((step, index) => {
    const item = el('li', 'rounded-xl bg-slate-50 border border-slate-200 px-3 py-2');
    item.append(
      el('div', 'text-xs font-bold text-slate-600', `${index + 1}. ${step.labelTh}`),
      el('div', 'text-sm text-slate-900 overflow-x-auto', `\\[${step.latex}\\]`)
    );
    steps.append(item);
  });

  const answer = el('div', 'rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-2');
  answer.append(
    el('div', 'text-xs font-bold text-emerald-800', 'คำตอบ'),
    el('div', 'text-sm text-emerald-950 overflow-x-auto', `\\[${solution.answerLatex}\\]`),
    el('div', 'text-xs text-emerald-900', `ค่าที่ยอมรับ (${toleranceLabel(question)}): ${question.acceptedRangeText}`)
  );

  box.append(givenBlock, steps, answer, ...solution.notes.map(noteBox));
  return box;
}

/**
 * Plain-text description of the correct answer (used in feedback lines and screen-reader text).
 * @param {Readonly<object>} question
 */
export function correctAnswerText(question) {
  if (question.type === 'choice') {
    const position = question.options.findIndex((option) => option.id === question.correctOptionId);
    return `${OPTION_LETTERS[position]}.`;
  }
  return question.expectedText;
}
