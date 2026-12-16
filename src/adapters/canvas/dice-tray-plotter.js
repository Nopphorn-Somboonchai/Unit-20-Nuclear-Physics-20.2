/**
 * @file dice-tray-plotter.js
 * @description Canvas 2D plotter for SIM01A and SIM01B: the tray with the dice that were just thrown.
 * It only DRAWS the faces given by the snapshot; it never throws dice itself (Canvas-Guidelines.md).
 * Coordinate system: origin at the top-left of the canvas, x to the right, y downwards, in CSS pixels.
 *
 * A painted face is dark orange with white pips, an unpainted one is white with dark pips, so the two
 * differ in brightness as well as in colour. Painted faces are 1 and, opposite it, 6.
 */

const COLORS = Object.freeze({
  background: '#090D16', tray: '#1e3a34', trayBorder: '#3f6b5f', caption: '#e2e8f0',
  plain: '#f8fafc', plainEdge: '#94a3b8', plainPip: '#1e293b',
  painted: '#c2410c', paintedEdge: '#fdba74', paintedPip: '#ffffff', mark: '#fde047'
});

/** Pips of the face with each index: the painted faces (index 0 and 1) lie opposite each other. */
const PIPS_OF_FACE = Object.freeze([1, 6, 2, 3, 4, 5]);
/** Positions of the pips in units of a quarter of the die, from its centre. */
const PIP_LAYOUT = Object.freeze({
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]
});

const FONT_UI = 'Prompt, Sarabun, sans-serif';
const MAX_DIE = 40;

/** The area of the dice inside the canvas. */
export function trayArea(width, height) {
  const pad = width < 420 ? 8 : 14;
  return { left: pad, top: pad + 30, right: width - pad, bottom: height - pad };
}

/**
 * Centres of the dice in rows, with the largest dice that fit.
 * @param {number} count
 * @param {{ left: number, top: number, right: number, bottom: number }} area
 * @returns {{ size: number, centres: { x: number, y: number }[] }} `size` is the edge of a die.
 */
export function trayLayout(count, area) {
  const width = area.right - area.left;
  const height = area.bottom - area.top;
  let best = { cell: 0, columns: 1 };
  for (let columns = 1; columns <= count; columns += 1) {
    const cell = Math.min(width / columns, height / Math.ceil(count / columns));
    if (cell > best.cell) best = { cell, columns };
  }
  const cell = Math.min(best.cell, MAX_DIE / 0.68);
  const rows = Math.ceil(count / best.columns);
  const left = (area.left + area.right) / 2 - (best.columns * cell) / 2;
  const top = (area.top + area.bottom) / 2 - (rows * cell) / 2;
  return {
    size: cell * 0.68,
    centres: Array.from({ length: count }, (_, i) => ({
      x: left + ((i % best.columns) + 0.5) * cell,
      y: top + (Math.floor(i / best.columns) + 0.5) * cell
    }))
  };
}

export class DiceTrayPlotter {
  /** @param {import('./canvas-renderer.js').CanvasRenderer} renderer */
  constructor(renderer) {
    this.r = renderer;
    this.ctx = renderer.ctx;
  }

  /** @param {{ diceUp: readonly number[] | null, painted: number, highlight: boolean, captionTh: string }} tray */
  render(tray) {
    const { width, height } = this.r;
    const compact = width < 420;
    const area = trayArea(width, height);
    this.r.clear(COLORS.background);
    this.r.drawRoundedRect(area.left, area.top, area.right - area.left, area.bottom - area.top, 12, { fill: COLORS.tray, stroke: COLORS.trayBorder, lineWidth: 2 });
    this.r.drawLabel(tray.captionTh, area.left + 4, area.top - 15, { font: `bold ${compact ? 11 : 13}px ${FONT_UI}`, color: COLORS.caption, align: 'left' });
    if (!tray.diceUp) return;
    const inner = { left: area.left + 6, top: area.top + 6, right: area.right - 6, bottom: area.bottom - 6 };
    const { size, centres } = trayLayout(tray.diceUp.length, inner);
    tray.diceUp.forEach((face, i) => this.#drawDie(centres[i], size, face, face < tray.painted, tray.highlight, i));
  }

  #drawDie({ x, y }, size, face, isPainted, highlight, index) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    // A small turn that depends on the die only, so the same throw always looks the same.
    ctx.rotate((((index * 37 + face * 53) % 17) - 8) * 0.026);
    this.r.drawRoundedRect(-size / 2, -size / 2, size, size, size * 0.2, {
      fill: isPainted ? COLORS.painted : COLORS.plain, stroke: isPainted ? COLORS.paintedEdge : COLORS.plainEdge, lineWidth: 1.5
    });
    ctx.fillStyle = isPainted ? COLORS.paintedPip : COLORS.plainPip;
    for (const [px, py] of PIP_LAYOUT[PIPS_OF_FACE[face]]) {
      ctx.beginPath();
      ctx.arc((px * size) / 4, (py * size) / 4, Math.max(1.4, size * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (highlight && isPainted) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, size * 0.7, 0, Math.PI * 2);
      ctx.strokeStyle = COLORS.mark;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  }
}
