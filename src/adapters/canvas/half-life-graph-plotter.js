/**
 * @file half-life-graph-plotter.js
 * @description Canvas 2D plotter for SIM01B: the mean number of dice left against the number of throws,
 * on the same graph paper and scale as the worksheet of activity 20.2 (2 throws and 5 dice per large
 * square). It only DRAWS the snapshot and calculates no physics (Canvas-Guidelines.md).
 * Coordinate system: origin at the top-left of the canvas, x to the right, y downwards, in CSS pixels.
 * Every point is a thrown result; nothing theoretical is drawn (R2-D02). The two parts differ in the
 * shape of their points and in the dashes of their lines as well as in colour.
 */

const COLORS = Object.freeze({
  background: '#ffffff', small: '#dcf5e0', large: '#86d796', axis: '#0f172a', text: '#334155', reading: '#be185d',
  plate: 'rgba(255, 255, 255, 0.92)'
});
const SERIES_STYLES = Object.freeze({
  1: Object.freeze({ color: '#1d4ed8', dash: [], square: false }),
  2: Object.freeze({ color: '#c2410c', dash: [6, 3], square: true })
});
const FONT_UI = 'Prompt, Sarabun, sans-serif';
const FONT_MONO = 'Fira Code, monospace';

/** Scale of one large square, also used for the worksheet. */
export const THROWS_PER_SQUARE = 2;
export const DICE_PER_SQUARE = 5;
export const SQUARES_ACROSS = 12;
export const SQUARES_UP = 9;

/**
 * Plot area and axis limits.
 * @param {number} width @param {number} height
 * @param {number} lastThrow - The axis is extended by whole squares when a graph needs more than 24 throws.
 */
export function graphFrame(width, height, lastThrow) {
  const squares = Math.max(SQUARES_ACROSS, Math.ceil(lastThrow / THROWS_PER_SQUARE));
  const compact = width < 420;
  const area = { left: compact ? 40 : 54, right: width - (compact ? 10 : 18), top: compact ? 44 : 30, bottom: height - 44 };
  const maxThrow = squares * THROWS_PER_SQUARE;
  const maxDice = SQUARES_UP * DICE_PER_SQUARE;
  return {
    area, squares, maxThrow, maxDice, compact,
    toX: (k) => area.left + (k / maxThrow) * (area.right - area.left),
    toY: (n) => area.bottom - (n / maxDice) * (area.bottom - area.top)
  };
}

export class HalfLifeGraphPlotter {
  /** @param {import('./canvas-renderer.js').CanvasRenderer} renderer */
  constructor(renderer) {
    this.r = renderer;
    this.ctx = renderer.ctx;
  }

  /** @param {{ series: { id: string, labelTh: string, means: number[], readings: { level: number, throws: number }[] }[] }} graph */
  render({ series }) {
    const frame = graphFrame(this.r.width, this.r.height, Math.max(...series.map((part) => part.means.length - 1)));
    this.r.clear(COLORS.background);
    this.#drawPaper(frame);
    this.#drawAxes(frame);
    for (const part of series) this.#drawReadingLines(part, frame);
    for (const part of series) this.#drawSeries(part, frame);
    series.forEach((part, i) => this.#drawReadingLabels(part, frame, i));
    this.#drawLegend(series, frame);
  }

  #drawPaper({ area, squares, compact }) {
    const draw = (across, up, color, lineWidth) => {
      for (let i = 0; i <= across; i += 1) {
        const x = area.left + (i / across) * (area.right - area.left);
        this.r.drawLine(x, area.top, x, area.bottom, color, lineWidth);
      }
      for (let i = 0; i <= up; i += 1) {
        const y = area.bottom - (i / up) * (area.bottom - area.top);
        this.r.drawLine(area.left, y, area.right, y, color, lineWidth);
      }
    };
    if (!compact) draw(squares * 10, SQUARES_UP * 10, COLORS.small, 0.6);
    draw(squares, SQUARES_UP, COLORS.large, 1);
  }

  #drawAxes({ area, maxThrow, maxDice, toX, toY, compact }) {
    this.r.drawLine(area.left, area.bottom, area.right, area.bottom, COLORS.axis, 1.6);
    this.r.drawLine(area.left, area.bottom, area.left, area.top, COLORS.axis, 1.6);
    const font = `${compact ? 9.5 : 11}px ${FONT_MONO}`;
    for (let k = 0; k <= maxThrow; k += compact ? 4 : THROWS_PER_SQUARE) this.r.drawLabel(String(k), toX(k), area.bottom + 12, { font, color: COLORS.text });
    for (let n = 0; n <= maxDice; n += DICE_PER_SQUARE) this.r.drawLabel(String(n), area.left - 6, toY(n), { font, color: COLORS.text, align: 'right' });
    const titleFont = `bold ${compact ? 10 : 12}px ${FONT_UI}`;
    this.r.drawLabel('จำนวนครั้งที่ทอด', (area.left + area.right) / 2, area.bottom + 31, { font: titleFont, color: COLORS.text });
    this.ctx.save();
    this.ctx.translate(compact ? 10 : 14, (area.top + area.bottom) / 2);
    this.ctx.rotate(-Math.PI / 2);
    this.r.drawLabel('ค่าเฉลี่ยของจำนวนลูกที่เหลือ', 0, 0, { font: titleFont, color: COLORS.text });
    this.ctx.restore();
  }

  #drawReadingLines({ readings }, { area, toX, toY }) {
    for (const { level, throws } of readings) {
      this.r.drawLine(area.left, toY(level), toX(throws), toY(level), COLORS.reading, 1.3, [4, 4]);
      this.r.drawLine(toX(throws), toY(level), toX(throws), area.bottom, COLORS.reading, 1.3, [4, 4]);
    }
  }

  #drawSeries({ id, means }, { toX, toY }) {
    const { color, dash, square } = SERIES_STYLES[id];
    for (let k = 1; k < means.length; k += 1) this.r.drawLine(toX(k - 1), toY(means[k - 1]), toX(k), toY(means[k]), color, 1.8, dash);
    means.forEach((value, k) => this.#drawPoint(toX(k), toY(value), color, square));
  }

  #drawPoint(x, y, color, square) {
    this.ctx.fillStyle = color;
    if (square) {
      this.ctx.fillRect(x - 3.5, y - 3.5, 7, 7);
      return;
    }
    this.ctx.beginPath();
    this.ctx.arc(x, y, 4, 0, Math.PI * 2);
    this.ctx.fill();
  }

  /** The labels of the two parts stand at different heights above the axis, so they never overlap. */
  #drawReadingLabels({ id, readings }, { area, toX, compact }, row) {
    for (const { throws } of readings) {
      this.r.drawLabel(throws.toFixed(1), toX(throws), area.bottom - 12 - row * 18, {
        font: `bold ${compact ? 9.5 : 11}px ${FONT_MONO}`, color: SERIES_STYLES[id].color, bgColor: COLORS.plate, padding: 1
      });
    }
  }

  #drawLegend(series, { area, compact }) {
    series.forEach(({ id, labelTh }, i) => {
      const { color, square } = SERIES_STYLES[id];
      const x = compact ? area.left + 8 : area.left + 10 + i * 210;
      const y = compact ? 13 + i * 17 : 15;
      this.#drawPoint(x, y, color, square);
      this.r.drawLabel(labelTh, x + 10, y, { font: `bold ${compact ? 10.5 : 12}px ${FONT_UI}`, color, align: 'left' });
    });
  }
}
