/**
 * @file dice-lab-ui.js
 * @description UI Adapter for the free exploration with 10- and 20-faced dice. Binds the markup in `index.html`
 * (`#sim01`) to `DiceLab`:
 *   - the mode, number of faces and number of painted faces (native radio inputs),
 *   - the slider that steps through the throws, "throw again" and reset,
 *   - the readouts, the table of results and the text summary.
 * It defines no physics: every value and message comes from the application snapshot. "Throw again"
 * asks for the next numbered set, so this adapter needs no random source.
 * DOM is written with DOM APIs only (never innerHTML). There is no animation, so
 * `prefers-reduced-motion` needs no special case.
 */

import { CanvasRenderer } from '../canvas/canvas-renderer.js';
import { DiceLabPlotter } from '../canvas/dice-lab-plotter.js';
import { DiceLab } from '../../application/dice-lab.js';

const READOUT_STYLES = Object.freeze([
  Object.freeze({ box: 'rounded-xl bg-amber-50 border border-amber-300 p-3 min-w-0', label: 'text-[11px] font-bold text-amber-800', value: 'mt-0.5 text-sm md:text-base font-bold text-amber-950 break-words' }),
  Object.freeze({ box: 'rounded-xl bg-cyan-50 border border-cyan-300 p-3 min-w-0', label: 'text-[11px] font-bold text-cyan-800', value: 'mt-0.5 text-sm md:text-base font-bold text-cyan-950 break-words' }),
  Object.freeze({ box: 'rounded-xl bg-pink-50 border border-pink-300 p-3 min-w-0', label: 'text-[11px] font-bold text-pink-800', value: 'mt-0.5 text-sm md:text-base font-bold text-pink-950 break-words' })
]);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Fill the readouts (one box per item of the snapshot). */
function showReadouts(host, readouts) {
  host.replaceChildren(...readouts.map((item, i) => {
    const style = READOUT_STYLES[i % READOUT_STYLES.length];
    const box = el('div', style.box);
    const value = el('dd', style.value, item.valueTh);
    value.dataset.sim01Value = item.id;
    box.append(el('dt', style.label, item.labelTh), value);
    return box;
  }));
}

/** Fill the table of results; the first cell of each row is its header. */
function showTable(head, body, { headers, rows }) {
  const headerRow = el('tr', 'bg-slate-900 text-white');
  headerRow.append(...headers.map((text) => {
    const cell = el('th', 'p-3 font-bold', text);
    cell.scope = 'col';
    return cell;
  }));
  head.replaceChildren(headerRow);
  body.replaceChildren(...rows.map((row) => {
    const line = document.createElement('tr');
    line.append(...row.map((text, i) => {
      const cell = el(i === 0 ? 'th' : 'td', i === 0 ? 'p-3 font-semibold text-slate-900' : 'p-3 font-mono', text);
      if (i === 0) cell.scope = 'row';
      return cell;
    }));
    return line;
  }));
}

export class DiceLabUIAdapter {
  /**
   * Wire the exploration if its markup is present.
   * @param {Document} [root=document]
   * @returns {DiceLab | null} The laboratory, or null when `#sim01` is absent.
   */
  static init(root = document) {
    const host = root.getElementById('sim01');
    if (!host) return null;

    const canvas = host.querySelector('#sim01-canvas');
    const slider = host.querySelector('#sim01-throw');
    const sliderLabel = host.querySelector('#sim01-throw-label');
    const setLabel = host.querySelector('#sim01-set');
    const readouts = host.querySelector('#sim01-readouts');
    const summary = host.querySelector('#sim01-summary');
    const tableHead = host.querySelector('#sim01-table-head');
    const tableBody = host.querySelector('#sim01-table-body');
    const throwButton = host.querySelector('#sim01-throw-again');
    const resetButton = host.querySelector('#sim01-reset');
    const radios = (name) => [...host.querySelectorAll(`input[name="${name}"]`)];
    const groups = [
      { radios: radios('sim01-mode'), valueOf: (s) => s.mode, apply: (value) => lab.setMode(value) },
      { radios: radios('sim01-faces'), valueOf: (s) => String(s.faces), apply: (value) => lab.setFaces(Number(value)) },
      { radios: radios('sim01-painted'), valueOf: (s) => String(s.painted), apply: (value) => lab.setPainted(Number(value)) }
    ];

    const showSnapshot = (snapshot) => {
      for (const group of groups) {
        for (const radio of group.radios) radio.checked = radio.value === group.valueOf(snapshot);
      }
      slider.min = String(snapshot.minThrow);
      slider.max = String(snapshot.maxThrow);
      slider.value = String(snapshot.throwIndex);
      slider.setAttribute('aria-valuetext', `ครั้งที่ ${snapshot.throwIndex}`);
      sliderLabel.textContent = `ครั้งที่ ${snapshot.throwIndex}`;
      setLabel.textContent = String(snapshot.setNumber);
      showReadouts(readouts, snapshot.readouts);
      showTable(tableHead, tableBody, snapshot.table);
      if (summary.textContent !== snapshot.summaryTh) summary.textContent = snapshot.summaryTh;
      canvas.setAttribute('aria-label', `กราฟผลการทอด: ${snapshot.summaryTh}`);
    };

    let renderer = null;
    let plotter = null;
    try {
      renderer = new CanvasRenderer(canvas);
      plotter = new DiceLabPlotter(renderer);
    } catch (err) {
      // Without a 2D context the readouts, the table and the summary still work.
      console.warn('[DiceLab] Canvas is not available; showing numbers only.', err);
    }

    const lab = new DiceLab({ plotter, onUpdate: showSnapshot });
    if (renderer) renderer.onResize = () => lab.render();

    for (const group of groups) {
      for (const radio of group.radios) {
        radio.addEventListener('change', () => {
          if (radio.checked) group.apply(radio.value);
        });
      }
    }
    slider.addEventListener('input', () => lab.selectThrow(Number(slider.value)));
    throwButton.addEventListener('click', () => lab.throwAgain());
    resetButton.addEventListener('click', () => lab.reset());

    return lab;
  }
}
