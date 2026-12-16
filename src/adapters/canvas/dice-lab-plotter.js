/**
 * @file dice-lab-plotter.js
 * @description Canvas 2D plotter for the free exploration with 10- and 20-faced dice. It only DRAWS the snapshot built by
 * `src/application/dice-lab.js`; it never calculates physics (Canvas-Guidelines.md).
 *
 * Coordinate system: origin at the top-left of the canvas, x to the right, y downwards, in CSS pixels.
 *   constant mode    three panels (30, 40, 50 dice): one bar per throw and a dashed line at the mean
 *                    of the five throws;
 *   half-life mode   the mean number of dice left (vertical) against the number of throws
 *                    (horizontal), joined by straight lines, with the readings at 20, 10 and 5 dice.
 * Every mark is a thrown result. Nothing theoretical is drawn (Owner decision R2-D02).
 * Size, ring and label mark the selected throw as well as colour.
 */

const COLORS = Object.freeze({
  background: '#090D16',
  panel: '#0f172a',
  panelBorder: '#1e293b',
  axis: '#cbd5e1',
  tick: '#94a3b8',
  grid: 'rgba(148, 163, 184, 0.14)',
  title: '#67e8f9',
  point: '#22d3ee',
  selected: '#fbbf24',
  mean: '#f472b6',
  labelBackground: 'rgba(15, 23, 42, 0.92)'
});

const FONT_UI = 'Prompt, Sarabun, sans-serif';
const FONT_MONO = 'Fira Code, monospace';

/**
 * The plotting area inside the canvas.
 * @param {number} width - Canvas width in CSS px.
 * @param {number} height - Canvas height in CSS px.
 * @returns {{ left: number, right: number, top: number, bottom: number }}
 */
export function plotArea(width, height) {
  const pad = width < 420 ? 8 : 14;
  return { left: pad + 44, right: width - pad - 14, top: pad + 40, bottom: height - pad - 44 };
}

/** Tick spacing that gives at most `count` intervals. */
export function tickStep(max, count) {
  return [1, 2, 5, 10, 20, 50, 100].find((step) => max / step <= count) ?? 200;
}

export class DiceLabPlotter {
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

  /**
   * @param {object} snapshot - From `DiceLab.getSnapshot()`.
   */
  render(snapshot) {
    const { width, height } = this.r;
    const compact = width < 420;
    const pad = compact ? 8 : 14;
    const area = plotArea(width, height);

    this.r.clear(COLORS.background);
    this.r.drawRoundedRect(pad, pad, width - 2 * pad, height - 2 * pad, 10, { fill: COLORS.panel, stroke: COLORS.panelBorder });
    const title = snapshot.mode === 'constant' ? 'จำนวนลูกที่หงายหน้าแต้มสี' : 'จำนวนลูกที่เหลือเฉลี่ย 3 รอบ';
    this.r.drawLabel(compact ? title : `${title} · ${snapshot.diceTh}`, pad + 10, pad + 15, {
      font: `bold ${compact ? 11 : 12}px ${FONT_UI}`, color: COLORS.title, align: 'left'
    });

    if (snapshot.mode === 'constant') this.#drawConstant(snapshot, area, compact);
    else this.#drawHalfLife(snapshot, area, compact);
  }

  /** Vertical axis from 0 to `max` with grid lines. @returns {(value: number) => number} value → y */
  #drawVerticalAxis(area, max, step, compact) {
    const { left, right, top, bottom } = area;
    const toY = (value) => bottom - (value / max) * (bottom - top);
    for (let value = 0; value <= max; value += step) {
      const y = toY(value);
      this.r.drawLine(left, y, right, y, COLORS.grid, 1);
      this.r.drawLine(left - 4, y, left, y, COLORS.tick, 1);
      this.r.drawLabel(String(value), left - 8, y, { font: `${compact ? 9.5 : 10.5}px ${FONT_MONO}`, color: COLORS.tick, align: 'right' });
    }
    this.r.drawLine(left, bottom, right, bottom, COLORS.axis, 1.2);
    this.r.drawLine(left, bottom, left, top, COLORS.axis, 1.2);
    this.ctx.save();
    this.ctx.translate(left - 32, (top + bottom) / 2);
    this.ctx.rotate(-Math.PI / 2);
    this.r.drawLabel('จำนวนลูก', 0, 0, { font: `${compact ? 10.5 : 11.5}px ${FONT_UI}`, color: COLORS.tick });
    this.ctx.restore();
    return toY;
  }

  #drawConstant({ series, throwIndex }, area, compact) {
    const { left, right, bottom } = area;
    const highest = Math.max(...series.flatMap((row) => row.throws));
    const step = tickStep(Math.max(highest, 1), 6);
    const max = (Math.floor(highest / step) + 1) * step;
    const toY = this.#drawVerticalAxis(area, max, step, compact);
    const groupWidth = (right - left) / series.length;

    series.forEach((row, g) => {
      const start = left + g * groupWidth;
      const slot = (groupWidth - 16) / row.throws.length;
      row.throws.forEach((value, i) => {
        const isSelected = i + 1 === throwIndex;
        const x = start + 8 + i * slot;
        const barWidth = Math.max(3, slot - (compact ? 3 : 8));
        this.ctx.fillStyle = isSelected ? COLORS.selected : COLORS.point;
        this.ctx.fillRect(x, toY(value), barWidth, bottom - toY(value));
      });
      const y = toY(row.mean);
      this.r.drawLine(start + 4, y, start + groupWidth - 6, y, COLORS.mean, 2, [5, 4]);
      // Numbers last, on a plate, so the mean line never runs through a number.
      row.throws.forEach((value, i) => {
        const isSelected = i + 1 === throwIndex;
        if (compact && !isSelected) return;
        const barWidth = Math.max(3, slot - (compact ? 3 : 8));
        this.r.drawLabel(String(value), start + 8 + i * slot + barWidth / 2, toY(value) - 11, {
          font: `bold ${compact ? 10 : 11}px ${FONT_MONO}`, color: isSelected ? COLORS.selected : COLORS.axis,
          bgColor: COLORS.labelBackground, padding: 2
        });
      });
      this.r.drawLabel(`ทอด ${row.dice} ลูก`, start + groupWidth / 2, bottom + 14, { font: `${compact ? 10 : 11.5}px ${FONT_UI}`, color: COLORS.axis });
      this.r.drawLabel(`เฉลี่ย ${row.mean.toFixed(1)}`, start + groupWidth / 2, bottom + 31, { font: `bold ${compact ? 10 : 11.5}px ${FONT_UI}`, color: COLORS.mean });
      if (g > 0) this.r.drawLine(start, bottom, start, area.top, COLORS.grid, 1);
    });
  }

  #drawHalfLife({ halfLife, throwIndex }, area, compact) {
    const { left, right, bottom } = area;
    const { means, readings } = halfLife;
    const last = means.length - 1;
    const toY = this.#drawVerticalAxis(area, means[0], 10, compact);
    const toX = (k) => left + (k / last) * (right - left);

    const step = tickStep(last, compact ? 7 : 12);
    for (let k = 0; k <= last; k += step) {
      const x = toX(k);
      this.r.drawLine(x, bottom, x, area.top, COLORS.grid, 1);
      this.r.drawLine(x, bottom, x, bottom + 4, COLORS.tick, 1);
      this.r.drawLabel(String(k), x, bottom + 14, { font: `${compact ? 9.5 : 10.5}px ${FONT_MONO}`, color: COLORS.tick });
    }
    this.r.drawLabel('จำนวนครั้งที่ทอด', (left + right) / 2, bottom + 31, { font: `${compact ? 10.5 : 11.5}px ${FONT_UI}`, color: COLORS.tick });

    readings.forEach(({ level, throws }) => {
      if (throws === null) return;
      const x = toX(throws);
      const y = toY(level);
      this.r.drawLine(left, y, x, y, COLORS.mean, 1.2, [4, 4]);
      this.r.drawLine(x, y, x, bottom, COLORS.mean, 1.2, [4, 4]);
    });

    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    means.forEach((value, k) => (k === 0 ? ctx.moveTo(toX(k), toY(value)) : ctx.lineTo(toX(k), toY(value))));
    ctx.strokeStyle = COLORS.point;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.point;
    means.forEach((value, k) => {
      ctx.beginPath();
      ctx.arc(toX(k), toY(value), last > 25 ? 2.5 : 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    readings.forEach(({ level, throws }) => {
      if (throws === null) return;
      this.r.drawLabel(`${level} ลูก: ${throws.toFixed(1)}`, toX(throws) + 8, toY(level) - 10, {
        font: `bold ${compact ? 10 : 11.5}px ${FONT_UI}`, color: COLORS.mean, align: 'left', bgColor: COLORS.labelBackground, padding: 2
      });
    });

    const x = toX(throwIndex);
    const y = toY(means[throwIndex]);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.selected;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 9.5, 0, Math.PI * 2);
    ctx.strokeStyle = COLORS.selected;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}
