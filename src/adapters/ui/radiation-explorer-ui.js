/**
 * @file radiation-explorer-ui.js
 * @description UI Adapter for SIM02 — alpha, beta and gamma rays. Binds the markup in `index.html`
 * (`#sim02`) to `RadiationExplorer`:
 *   - the two views (magnetic field, barrier), the direction of the field and the barrier,
 *   - the ray whose row of table 20.4 is shown on the information card, and reset.
 * It defines no physics: every value and message comes from the application snapshot.
 * DOM is written with textContent / attributes only (never innerHTML). There is no animation, so
 * `prefers-reduced-motion` needs no special case.
 */

import { CanvasRenderer } from '../canvas/canvas-renderer.js';
import { RadiationPlotter } from '../canvas/radiation-plotter.js';
import { RadiationExplorer } from '../../application/radiation-explorer.js';

export class RadiationExplorerUIAdapter {
  /**
   * Wire SIM02 if its markup is present.
   * @param {Document} [root=document]
   * @returns {RadiationExplorer | null} The explorer, or null when `#sim02` is absent.
   */
  static init(root = document) {
    const host = root.getElementById('sim02');
    if (!host) return null;

    const canvas = host.querySelector('#sim02-canvas');
    const viewButtons = [...host.querySelectorAll('[data-sim02-view]')];
    const fieldControls = host.querySelector('#sim02-field-controls');
    const fieldButton = host.querySelector('#sim02-field');
    const barrierControls = host.querySelector('#sim02-barrier-controls');
    const barrierRadios = [...host.querySelectorAll('input[name="sim02-barrier"]')];
    const rayRadios = [...host.querySelectorAll('input[name="sim02-ray"]')];
    const resetButton = host.querySelector('#sim02-reset');
    const description = host.querySelector('#sim02-description');

    const showSnapshot = (snapshot) => {
      for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.sim02View === snapshot.view));
      fieldControls.classList.toggle('hidden', snapshot.view !== 'deflection');
      barrierControls.classList.toggle('hidden', snapshot.view !== 'penetration');
      fieldButton.setAttribute('aria-pressed', String(snapshot.field === 'out'));
      for (const radio of barrierRadios) radio.checked = radio.value === snapshot.barrier;
      for (const radio of rayRadios) radio.checked = radio.value === snapshot.selectedId;
      host.querySelectorAll('[data-sim02-value]').forEach((el) => {
        el.textContent = snapshot.text[el.dataset.sim02Value];
      });
      if (description.textContent !== snapshot.summaryTh) description.textContent = snapshot.summaryTh;
      canvas.setAttribute('aria-label', `แผนภาพรังสีแอลฟา บีตา และแกมมา: ${snapshot.summaryTh}`);
    };

    let renderer = null;
    let plotter = null;
    try {
      renderer = new CanvasRenderer(canvas);
      plotter = new RadiationPlotter(renderer);
    } catch (err) {
      // Without a 2D context the information card and the description still work.
      console.warn('[RadiationExplorer] Canvas is not available; showing text only.', err);
    }

    const explorer = new RadiationExplorer({ plotter, onUpdate: showSnapshot });
    if (renderer) renderer.onResize = () => explorer.render();

    for (const button of viewButtons) button.addEventListener('click', () => explorer.setView(button.dataset.sim02View));
    fieldButton.addEventListener('click', () => explorer.toggleField());
    for (const radio of barrierRadios) {
      radio.addEventListener('change', () => {
        if (radio.checked) explorer.setBarrier(radio.value);
      });
    }
    for (const radio of rayRadios) {
      radio.addEventListener('change', () => {
        if (radio.checked) explorer.selectRadiation(radio.value);
      });
    }
    resetButton.addEventListener('click', () => explorer.reset());

    return explorer;
  }
}
