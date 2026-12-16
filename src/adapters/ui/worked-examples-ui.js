/**
 * @file worked-examples-ui.js
 * @description UI Adapter that renders the Unit 20.2 worked examples into placeholder elements in
 * index.html:
 *   <div data-worked-example="radium-226" data-example-label="ตัวอย่าง 20.4"></div>
 * All numbers and formulas come from `src/application/worked-examples.js`; this adapter only
 * builds DOM (via DOM APIs, never innerHTML) and defines no physics.
 */

import { buildWorkedExample } from '../../application/worked-examples.js';

const NOTE_STYLES = Object.freeze({
  info: {
    box: 'bg-sky-50 border-sky-200 text-sky-900',
    icon: 'fa-solid fa-circle-info text-sky-600'
  },
  warning: {
    box: 'bg-amber-50 border-amber-300 text-amber-900',
    icon: 'fa-solid fa-triangle-exclamation text-amber-600'
  }
});

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export class WorkedExamplesUIAdapter {
  /** Render every worked example placeholder found under `root`. */
  static renderAll(root = document) {
    root.querySelectorAll('[data-worked-example]').forEach((host) => this.renderExample(host));
  }

  /** @param {HTMLElement} host */
  static renderExample(host) {
    const id = host.dataset.workedExample;
    const label = host.dataset.exampleLabel || 'ตัวอย่าง';

    let example;
    try {
      example = buildWorkedExample(id);
    } catch (err) {
      console.error('[WorkedExamplesUIAdapter]', err);
      host.replaceChildren(el('p', 'text-sm text-red-700', `ไม่สามารถแสดงตัวอย่าง "${id}" ได้`));
      return;
    }

    const title = el('h4', 'text-base font-bold text-slate-900', `${label}: ${example.titleTh}`);
    const problem = el('p', 'text-sm text-slate-700 leading-relaxed', example.problemTh);

    const givenList = el('ul', 'flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-800');
    example.given.forEach((latex) => givenList.append(el('li', '', `\\(${latex}\\)`)));
    const givenBlock = el('div', 'space-y-1');
    givenBlock.append(el('div', 'text-xs font-bold text-slate-500 uppercase tracking-wide', 'กำหนดให้'), givenList);

    const stepList = el('ol', 'space-y-2');
    example.steps.forEach((step, index) => {
      const item = el('li', 'rounded-xl bg-slate-50 border border-slate-200 px-3 py-2');
      item.append(
        el('div', 'text-xs font-bold text-slate-600', `${index + 1}. ${step.labelTh}`),
        el('div', 'text-sm text-slate-900 overflow-x-auto', `\\[${step.latex}\\]`)
      );
      stepList.append(item);
    });

    const answer = el('div', 'rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-2');
    answer.append(
      el('div', 'text-xs font-bold text-emerald-800', 'คำตอบ'),
      el('div', 'text-sm text-emerald-950 overflow-x-auto', `\\[${example.answer.latex}\\]`)
    );

    const noteNodes = example.notes.map((note) => {
      const style = NOTE_STYLES[note.kind] ?? NOTE_STYLES.info;
      const box = el('div', `flex items-start gap-2 rounded-xl border px-3 py-2 text-xs leading-relaxed ${style.box}`);
      const icon = el('i', `${style.icon} mt-0.5`);
      icon.setAttribute('aria-hidden', 'true');
      box.append(icon, el('span', '', note.textTh));
      return box;
    });

    host.replaceChildren(title, problem, givenBlock, stepList, answer, ...noteNodes);
  }
}
