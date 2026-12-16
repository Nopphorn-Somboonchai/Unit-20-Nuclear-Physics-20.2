/**
 * @file nuclide-picker.js
 * @description Radio chips for choosing a nuclide (used by INFO01). Native radio inputs
 * give keyboard access (Tab into the group, arrow keys inside it) and the checked state without any
 * key handling here. DOM is written with DOM APIs only (never innerHTML).
 */

const CHIP_CLASS =
  'inline-flex items-center gap-1.5 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 ' +
  'text-sm text-slate-900 cursor-pointer hover:bg-slate-50 has-[:checked]:border-cyan-600 has-[:checked]:bg-cyan-50 ' +
  'has-[:checked]:font-bold';

/**
 * Fill `host` with one chip per choice.
 * @param {HTMLElement} host - Empty element with role="radiogroup" and an accessible name.
 * @param {{ name: string,
 *           choices: readonly { id: string, element: string, A: number | null, nameTh: string, captionTh: string }[],
 *           onSelect: (id: string) => void }} options
 *   A choice without a mass number (element X) shows its name only.
 * @returns {{ select: (id: string) => void }} `select` checks a chip without calling `onSelect`.
 */
export function buildNuclidePicker(host, { name, choices, onSelect }) {
  const radios = choices.map((choice) => {
    const label = document.createElement('label');
    label.className = CHIP_CLASS;
    label.title = choice.nameTh;

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = name;
    radio.value = choice.id;
    radio.className = 'h-4 w-4 shrink-0 accent-cyan-600';
    radio.setAttribute('aria-label', choice.nameTh);
    radio.addEventListener('change', () => {
      if (radio.checked) onSelect(choice.id);
    });

    const symbol = document.createElement('span');
    symbol.className = 'font-mono';
    if (choice.A !== null) {
      const massNumber = document.createElement('sup');
      massNumber.textContent = String(choice.A);
      symbol.append(massNumber);
    }
    symbol.append(choice.element);
    label.append(radio, symbol);
    if (choice.captionTh) {
      const caption = document.createElement('span');
      caption.className = 'text-[11px] font-mono text-slate-600';
      caption.textContent = choice.captionTh;
      label.append(caption);
    }
    host.append(label);
    return radio;
  });

  return {
    select(id) {
      for (const radio of radios) radio.checked = radio.value === id;
    }
  };
}
