/**
 * @file decay-curve-ui.js
 * @description UI Adapter for INFO01 — the decay curve and the half-life. Binds the markup in
 * `index.html` (`#info01`) to `DecayCurveExplorer`:
 *   - the isotope chips (table 20.5 and element X) and the half-life slider of element X,
 *   - the time slider and clicking on the graph, the N / A / m switch and reset,
 *   - the live readouts and the text description.
 * It defines no physics: every value and message comes from the application snapshot. The slider
 * limits come from the model, so the markup cannot drift from it.
 * DOM is written with textContent / attributes only (never innerHTML). There is no animation, so
 * `prefers-reduced-motion` needs no special case.
 */

import { CanvasRenderer } from '../canvas/canvas-renderer.js';
import { DecayCurvePlotter, halfLivesAt } from '../canvas/decay-curve-plotter.js';
import {
  DECAY_CHOICES, DecayCurveExplorer, ELEMENT_X_HALF_LIFE, MAX_HALF_LIVES, STEPS_PER_HALF_LIFE
} from '../../application/decay-curve-explorer.js';
import { buildNuclidePicker } from './nuclide-picker.js';

const noBreak = (text) => text.replace(/ /g, '\u00A0');

export class DecayCurveUIAdapter {
  /**
   * Wire INFO01 if its markup is present.
   * @param {Document} [root=document]
   * @returns {DecayCurveExplorer | null} The explorer, or null when `#info01` is absent.
   */
  static init(root = document) {
    const host = root.getElementById('info01');
    if (!host) return null;

    const canvas = host.querySelector('#info01-canvas');
    const timeSlider = host.querySelector('#info01-time');
    const timeLabel = host.querySelector('#info01-time-label');
    const customField = host.querySelector('#info01-custom');
    const customSlider = host.querySelector('#info01-half-life');
    const customLabel = host.querySelector('#info01-half-life-label');
    const quantityButtons = [...host.querySelectorAll('[data-info01-quantity]')];
    const resetButton = host.querySelector('#info01-reset');
    const description = host.querySelector('#info01-description');

    timeSlider.min = '0';
    timeSlider.max = String(MAX_HALF_LIVES * STEPS_PER_HALF_LIFE);
    timeSlider.step = '1';
    customSlider.min = String(ELEMENT_X_HALF_LIFE.min);
    customSlider.max = String(ELEMENT_X_HALF_LIFE.max);
    customSlider.step = String(ELEMENT_X_HALF_LIFE.step);

    // Created before the explorer, whose constructor reports the first snapshot.
    const picker = buildNuclidePicker(host.querySelector('#info01-isotopes'), {
      name: 'info01-isotope',
      choices: DECAY_CHOICES,
      onSelect: (id) => explorer.selectIsotope(id)
    });

    const showSnapshot = (snapshot) => {
      picker.select(snapshot.isotopeId);
      timeSlider.value = String(snapshot.step);
      timeSlider.setAttribute('aria-valuetext', `${snapshot.text.time} หรือ ${snapshot.text.halfLives}ของครึ่งชีวิต`);
      timeLabel.textContent = noBreak(`${snapshot.text.time} (${snapshot.text.halfLives}ของ T½)`);
      customField.classList.toggle('hidden', !snapshot.isCustom);
      customSlider.value = String(snapshot.customHalfLife);
      customSlider.setAttribute('aria-valuetext', `${snapshot.customHalfLife} ${ELEMENT_X_HALF_LIFE.unitTh}`);
      customLabel.textContent = noBreak(`${snapshot.customHalfLife} ${ELEMENT_X_HALF_LIFE.unitTh}`);
      for (const button of quantityButtons) {
        button.setAttribute('aria-pressed', String(button.dataset.info01Quantity === snapshot.quantity.id));
      }
      host.querySelectorAll('[data-info01-value]').forEach((el) => {
        el.textContent = noBreak(snapshot.text[el.dataset.info01Value]);
      });
      host.querySelectorAll('[data-info01-ratio-label]').forEach((el) => {
        el.textContent = snapshot.quantity.ratio;
      });
      if (description.textContent !== snapshot.summaryTh) description.textContent = snapshot.summaryTh;
      canvas.setAttribute('aria-label', `กราฟ ${snapshot.quantity.ratio} กับเวลา: ${snapshot.summaryTh}`);
    };

    let renderer = null;
    let plotter = null;
    try {
      renderer = new CanvasRenderer(canvas);
      plotter = new DecayCurvePlotter(renderer);
    } catch (err) {
      // Without a 2D context the readouts and the description still work.
      console.warn('[DecayCurve] Canvas is not available; showing numbers only.', err);
    }

    const explorer = new DecayCurveExplorer({ plotter, onUpdate: showSnapshot });
    if (renderer) {
      renderer.onResize = () => explorer.render();
      canvas.addEventListener('click', (event) => {
        const box = canvas.getBoundingClientRect();
        const halfLives = halfLivesAt(plotter.size, MAX_HALF_LIVES, event.clientX - box.left);
        explorer.setStep(Math.round(halfLives * STEPS_PER_HALF_LIFE));
      });
    }

    timeSlider.addEventListener('input', () => explorer.setStep(Number(timeSlider.value)));
    customSlider.addEventListener('input', () => explorer.setCustomHalfLife(Number(customSlider.value)));
    for (const button of quantityButtons) button.addEventListener('click', () => explorer.setQuantity(button.dataset.info01Quantity));
    resetButton.addEventListener('click', () => explorer.reset());

    return explorer;
  }
}
