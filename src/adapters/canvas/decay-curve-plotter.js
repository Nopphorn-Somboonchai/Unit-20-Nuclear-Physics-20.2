/**
 * @file decay-curve-plotter.js
 * @description Canvas 2D plotter for INFO01 — the decay curve with the half-lives marked (figures
 * 20.19 and 20.20). It only DRAWS the snapshot built by `src/application/decay-curve-explorer.js`; it
 * never calculates physics (Canvas-Guidelines.md).
 *
 * Coordinate system: origin at the top-left of the canvas, x to the right, y downwards, in CSS
 * pixels. Data axes: the time in half-lives to the right (0 to 5), the remaining ratio upwards
 * (0 to 1), both linear.
 * Shape, size and a label mark the chosen time as well as colour.
 */

const COLORS = Object.freeze({
  background: '#090D16',
  panel: '#0f172a',
  panelBorder: '#1e293b',
  axis: '#cbd5e1',
  tick: '#94a3b8',
  grid: 'rgba(148, 163, 184, 0.14)',
  title: '#67e8f9',
  curve: '#22d3ee',
  mark: '#f472b6',
  selected: '#fbbf24',
  labelBackground: 'rgba(15, 23, 42, 0.92)'
});

const FONT_UI = 'Prompt, Sarabun, sans-serif';
const FONT_MONO = 'Fira Code, monospace';
/** Marks whose dashed lines and fractions are drawn, as in figure 20.20. */
const LABELLED_MARKS = 3;

/**
 * The plotting area inside the canvas.
 * @param {number} width - Canvas width in CSS px.
 * @param {number} height - Canvas height in CSS px.
 * @returns {{ left: number, right: number, top: number, bottom: number }}
 */
export function plotArea(width, height) {
  const pad = width < 420 ? 8 : 14;
  return { left: pad + 46, right: width - pad - 16, top: pad + 44, bottom: height - pad - 62 };
}

/**
 * Map a point of the curve to canvas coordinates.
 * @param {{ halfLives: number, ratio: number }} point
 * @param {number} maxHalfLives
 * @param {{ left: number, right: number, top: number, bottom: number }} area
 * @returns {{ x: number, y: number }}
 */
export function pointToCanvas({ halfLives, ratio }, maxHalfLives, { left, right, top, bottom }) {
  return { x: left + (halfLives / maxHalfLives) * (right - left), y: bottom - ratio * (bottom - top) };
}

/**
 * The time, in half-lives, under a position on the canvas (limited to the axis).
 * @param {{ width: number, height: number }} size - Canvas size in CSS px.
 * @param {number} maxHalfLives
 * @param {number} x - Position in CSS px.
 * @returns {number}
 */
export function halfLivesAt({ width, height }, maxHalfLives, x) {
  const { left, right } = plotArea(width, height);
  return Math.max(0, Math.min(maxHalfLives, ((x - left) / (right - left)) * maxHalfLives));
}

export class DecayCurvePlotter {
  /**
   * @param {import('./canvas-renderer.js').CanvasRenderer} renderer
   */
  constructor(renderer) {
    this.r = renderer;
    this.ctx = renderer.ctx;
  }

  resize() {
    this.r.resize();
  }

  destroy() {
    this.r.destroy();
  }

  /** @returns {{ width: number, height: number }} Canvas size in CSS px, for `halfLivesAt`. */
  get size() {
    return { width: this.r.width, height: this.r.height };
  }

  /**
   * @param {object} snapshot - From `DecayCurveExplorer.getSnapshot()`.
   */
  render(snapshot) {
    const { width, height } = this.r;
    const compact = width < 420;
    const pad = compact ? 8 : 14;
    const area = plotArea(width, height);

    this.r.clear(COLORS.background);
    this.r.drawRoundedRect(pad, pad, width - 2 * pad, height - 2 * pad, 10, { fill: COLORS.panel, stroke: COLORS.panelBorder });
    this.r.drawLabel(`กราฟการสลายของ${snapshot.isCustom ? 'ธาตุ X' : snapshot.text.name}`, pad + 10, pad + 15, {
      font: `bold ${compact ? 11 : 12}px ${FONT_UI}`, color: COLORS.title, align: 'left'
    });

    this.#drawAxes(snapshot, area, compact);
    this.#drawMarks(snapshot, area, compact);
    this.#drawCurve(snapshot, area);
    this.#drawSelected(snapshot, area, compact);
  }

  #drawAxes(snapshot, area, compact) {
    const { left, right, top, bottom } = area;
    const max = snapshot.maxHalfLives;
    const tickFont = `${compact ? 9.5 : 10.5}px ${FONT_MONO}`;
    for (const ratio of [0, 0.25, 0.5, 0.75, 1]) {
      const { y } = pointToCanvas({ halfLives: 0, ratio }, max, area);
      this.r.drawLine(left, y, right, y, COLORS.grid, 1);
      this.r.drawLine(left - 4, y, left, y, COLORS.tick, 1);
      this.r.drawLabel(String(ratio), left - 8, y, { font: tickFont, color: COLORS.tick, align: 'right' });
    }
    for (let n = 0; n <= max; n += 1) {
      const { x } = pointToCanvas({ halfLives: n, ratio: 0 }, max, area);
      this.r.drawLine(x, bottom, x, bottom + 4, COLORS.tick, 1);
      this.r.drawLabel(n === 0 ? '0' : `${n === 1 ? '' : n}T½`, x, bottom + 14, { font: `bold ${compact ? 10 : 11}px ${FONT_MONO}`, color: COLORS.axis });
      // On a narrow canvas a long time such as "1.42 × 10⁹" fits only under every second mark.
      const isLong = snapshot.tickTexts.some((text) => text.length > 6);
      if (n > 0 && (!compact || !isLong || n % 2 === 0)) {
        this.r.drawLabel(snapshot.tickTexts[n], x, bottom + 30, { font: `${compact ? 9 : 10}px ${FONT_MONO}`, color: COLORS.tick, align: n === max && isLong ? 'right' : 'center' });
      }
    }
    this.r.drawLine(left, bottom, right, bottom, COLORS.axis, 1.2);
    this.r.drawLine(left, bottom, left, top, COLORS.axis, 1.2);
    this.r.drawLabel(`เวลา t (${snapshot.unitTh})`, (left + right) / 2, bottom + 48, { font: `${compact ? 10.5 : 11.5}px ${FONT_UI}`, color: COLORS.tick });
    this.r.drawLabel(snapshot.quantity.ratio, left, top - 14, { font: `bold ${compact ? 11 : 12}px ${FONT_MONO}`, color: COLORS.axis });
  }

  #drawMarks({ marks, maxHalfLives }, area, compact) {
    for (const mark of marks.slice(0, LABELLED_MARKS)) {
      const { x, y } = pointToCanvas({ halfLives: mark.n, ratio: mark.ratio }, maxHalfLives, area);
      this.r.drawLine(area.left, y, x, y, COLORS.mark, 1.2, [4, 4]);
      this.r.drawLine(x, y, x, area.bottom, COLORS.mark, 1.2, [4, 4]);
      this.r.drawLabel(`1/${2 ** mark.n}`, x + 8, y - 10, {
        font: `bold ${compact ? 10.5 : 12}px ${FONT_MONO}`, color: COLORS.mark, align: 'left'
      });
    }
  }

  #drawCurve({ curve, maxHalfLives }, area) {
    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    curve.forEach((point, i) => {
      const { x, y } = pointToCanvas(point, maxHalfLives, area);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = COLORS.curve;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  #drawSelected(snapshot, area, compact) {
    const ctx = this.ctx;
    const { x, y } = pointToCanvas(snapshot, snapshot.maxHalfLives, area);
    this.r.drawLine(x, y, x, area.bottom, COLORS.selected, 1, [2, 3]);
    this.r.drawLine(area.left, y, x, y, COLORS.selected, 1, [2, 3]);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.selected;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.strokeStyle = COLORS.selected;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Above the curve the plot is empty towards the right; near the right edge the label turns left.
    // On a narrow canvas the label is almost as wide as the plot, so it stays on the top line, clear of the marks.
    const label = `t = ${snapshot.text.time}  เหลือ ${snapshot.text.ratio}`;
    const font = `bold ${compact ? 10.5 : 12}px ${FONT_UI}`;
    ctx.save();
    ctx.font = font;
    const labelWidth = ctx.measureText(label).width + 8;
    ctx.restore();
    const left = Math.max(area.left + 6, Math.min(x + 14, area.right - labelWidth));
    this.r.drawLabel(label, left, compact ? area.top + 10 : Math.max(area.top + 8, y - 30), {
      font, align: 'left', color: COLORS.selected, bgColor: COLORS.labelBackground, padding: 4
    });
  }
}
