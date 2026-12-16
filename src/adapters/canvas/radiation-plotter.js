/**
 * @file radiation-plotter.js
 * @description Canvas 2D plotter for SIM02 — alpha, beta and gamma rays in a magnetic field
 * (figure 20.7) and in front of a barrier (figure 20.8). It only DRAWS the snapshot built by
 * `src/application/radiation-explorer.js`; it never calculates physics (Canvas-Guidelines.md).
 *
 * Coordinate system: origin at the top-left of the canvas, x to the right, y downwards, in CSS
 * pixels. The picture is qualitative and not to scale: the side of each path comes from the snapshot
 * and the amount of bending only shows that beta bends more than alpha.
 * Each ray has its own colour, dash pattern and letter, so it never depends on colour alone.
 */

const COLORS = Object.freeze({
  background: '#090D16',
  panel: '#0f172a',
  panelBorder: '#1e293b',
  axis: '#cbd5e1',
  faint: '#64748b',
  title: '#67e8f9',
  lead: '#475569',
  field: 'rgba(148, 163, 184, 0.55)',
  film: '#e2e8f0',
  selected: '#fbbf24',
  labelBackground: 'rgba(15, 23, 42, 0.92)'
});

const RAY_STYLES = Object.freeze({
  alpha: Object.freeze({ color: '#f472b6', dash: Object.freeze([]) }),
  beta: Object.freeze({ color: '#22d3ee', dash: Object.freeze([9, 5]) }),
  gamma: Object.freeze({ color: '#a3e635', dash: Object.freeze([2, 4]) })
});

const BARRIER_STYLES = Object.freeze({
  paper: Object.freeze({ width: 6, color: '#f8fafc' }),
  metal: Object.freeze({ width: 14, color: '#94a3b8' }),
  lead: Object.freeze({ width: 40, color: '#475569' })
});

const FONT_UI = 'Prompt, Sarabun, sans-serif';
const FONT_MONO = 'Fira Code, monospace';

/**
 * End point of one path in the magnetic field.
 * @param {{ side: -1|0|1, bending: number }} ray
 * @param {{ centre: number, reach: number, top: number }} frame - Centre line, largest sideways
 *   distance and the height of the film, in CSS px.
 * @returns {{ x: number, y: number }}
 */
export function pathEnd({ side, bending }, { centre, reach, top }) {
  return { x: centre + side * bending * reach, y: top };
}

export class RadiationPlotter {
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
   * @param {object} snapshot - From `RadiationExplorer.getSnapshot()`.
   */
  render(snapshot) {
    const { width, height } = this.r;
    const compact = width < 420;
    const pad = compact ? 8 : 14;

    this.r.clear(COLORS.background);
    this.r.drawRoundedRect(pad, pad, width - 2 * pad, height - 2 * pad, 10, { fill: COLORS.panel, stroke: COLORS.panelBorder });
    const title = snapshot.view === 'deflection' ? 'แนวการเคลื่อนที่ในสนามแม่เหล็ก' : `การทะลุผ่าน${snapshot.barrierTh}`;
    this.r.drawLabel(title, pad + 10, pad + 15, { font: `bold ${compact ? 11 : 12}px ${FONT_UI}`, color: COLORS.title, align: 'left' });
    this.r.drawLabel(compact ? 'ไม่ตรงสเกล' : 'ไม่ตรงสเกลจริง', width - pad - 10, height - pad - 13, { font: `${compact ? 9.5 : 10.5}px ${FONT_UI}`, color: COLORS.axis, align: 'right' });

    if (snapshot.view === 'deflection') this.#drawDeflection(snapshot, pad, compact);
    else this.#drawPenetration(snapshot, pad, compact);
  }

  #strokeRay(id, isSelected, draw) {
    const ctx = this.ctx;
    const { color, dash } = RAY_STYLES[id];
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = isSelected ? 4 : 2;
    ctx.setLineDash([...dash]);
    ctx.beginPath();
    draw(ctx);
    ctx.stroke();
    ctx.restore();
  }

  #label(ray, isSelected, x, y, compact, align = 'center') {
    this.r.drawLabel(`${ray.symbol} ${ray.nameTh}`, x, y, {
      font: `bold ${compact ? 10 : 12}px ${FONT_UI}`,
      color: RAY_STYLES[ray.id].color,
      align,
      bgColor: COLORS.labelBackground,
      borderColor: isSelected ? COLORS.selected : null,
      padding: 3
    });
  }

  #drawDeflection(snapshot, pad, compact) {
    const { width, height } = this.r;
    const ctx = this.ctx;
    const centre = width / 2;
    const film = pad + 66;
    const slit = height - pad - 78;
    const reach = Math.min(width / 2 - pad - (compact ? 34 : 60), 260);
    const frame = { centre, reach, top: film };

    // Magnetic field perpendicular to the picture: crosses = into it, dots = out of it.
    const gap = compact ? 34 : 44;
    const columns = Math.floor((width - 2 * pad - 24) / gap);
    const startX = centre - ((columns - 1) * gap) / 2;
    for (let y = film + 24; y < slit - 8; y += gap) {
      for (let c = 0; c < columns; c += 1) {
        const x = startX + c * gap;
        if (snapshot.field === 'into') {
          this.r.drawLine(x - 4, y - 4, x + 4, y + 4, COLORS.field, 1.4);
          this.r.drawLine(x - 4, y + 4, x + 4, y - 4, COLORS.field, 1.4);
        } else {
          ctx.beginPath();
          ctx.arc(x, y, 2.6, 0, Math.PI * 2);
          ctx.fillStyle = COLORS.field;
          ctx.fill();
        }
      }
    }

    // Film above, thick lead container with a narrow opening below.
    this.r.drawRoundedRect(pad + 14, film - 8, width - 2 * pad - 28, 6, 3, { fill: COLORS.film });
    this.r.drawLabel('แผ่นฟิล์ม', pad + 16, film - 18, { font: `${compact ? 10 : 11}px ${FONT_UI}`, color: COLORS.axis, align: 'left' });
    const box = { w: compact ? 92 : 120, h: 48 };
    this.r.drawRoundedRect(centre - box.w / 2, slit, box.w, box.h, 6, { fill: COLORS.lead, stroke: COLORS.axis });
    this.r.drawRoundedRect(centre - 4, slit - 1, 8, box.h / 2 + 2, 2, { fill: COLORS.background });
    ctx.beginPath();
    ctx.arc(centre, slit + box.h / 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.selected;
    ctx.fill();
    this.r.drawLabel(compact ? 'ภาชนะตะกั่ว' : 'ธาตุกัมมันตรังสีในภาชนะตะกั่ว', centre, slit + box.h + 13, { font: `${compact ? 9.5 : 11}px ${FONT_UI}`, color: COLORS.axis });

    for (const ray of snapshot.rays) {
      const end = pathEnd(ray, frame);
      this.#strokeRay(ray.id, ray.id === snapshot.selectedId, (c) => {
        c.moveTo(centre, slit);
        // The control point lies straight above the opening, so every path leaves it vertically.
        c.quadraticCurveTo(centre, (slit + film) / 2, end.x, end.y);
      });
    }
    for (const ray of snapshot.rays) {
      const end = pathEnd(ray, frame);
      const lift = ray.side === 0 ? 0 : 22;
      this.r.drawLabel(ray.symbol, end.x, end.y + 16 + lift, {
        font: `bold ${compact ? 13 : 16}px ${FONT_MONO}`,
        color: RAY_STYLES[ray.id].color,
        bgColor: COLORS.labelBackground,
        borderColor: ray.id === snapshot.selectedId ? COLORS.selected : null,
        padding: 4
      });
    }
    this.r.drawLabel(snapshot.field === 'into' ? 'B พุ่งเข้า (×)' : 'B พุ่งออก (•)', width - pad - 10, film - 18, {
      font: `bold ${compact ? 10 : 11.5}px ${FONT_UI}`, color: COLORS.axis, align: 'right'
    });
  }

  #drawPenetration(snapshot, pad, compact) {
    const { width, height } = this.r;
    const top = pad + 44;
    const bottom = height - pad - 36;
    const source = pad + 16;
    const { width: thickness, color } = BARRIER_STYLES[snapshot.barrier];
    const barrier = Math.round(width * 0.55);

    this.r.drawRoundedRect(barrier, top - 8, thickness, bottom - top + 16, 3, { fill: color, stroke: COLORS.axis });
    this.r.drawLabel(snapshot.barrierTh, barrier + thickness / 2, bottom + 20, { font: `bold ${compact ? 10 : 12}px ${FONT_UI}`, color: COLORS.axis });

    const lane = (bottom - top) / snapshot.rays.length;
    snapshot.rays.forEach((ray, i) => {
      const y = top + lane * (i + 0.6);
      const isSelected = ray.id === snapshot.selectedId;
      const end = ray.passes ? width - pad - 24 : barrier;
      this.#label(ray, isSelected, source, y - 18, compact, 'left');
      this.#strokeRay(ray.id, isSelected, (c) => {
        c.moveTo(source, y);
        c.lineTo(end, y);
      });
      if (ray.passes) {
        this.r.drawArrow(end, y, end + 10, y, RAY_STYLES[ray.id].color, 2, 8);
      } else {
        this.r.drawLine(barrier - 8, y - 7, barrier, y + 7, COLORS.selected, 2.5);
        this.r.drawLine(barrier - 8, y + 7, barrier, y - 7, COLORS.selected, 2.5);
      }
      const after = barrier + thickness + 8;
      this.r.drawLabel(ray.passes ? 'ทะลุผ่าน' : 'ไม่ผ่าน', after, y - 14, {
        font: `bold ${compact ? 10 : 12}px ${FONT_UI}`, color: ray.passes ? RAY_STYLES[ray.id].color : COLORS.selected, align: 'left'
      });
    });
  }
}
