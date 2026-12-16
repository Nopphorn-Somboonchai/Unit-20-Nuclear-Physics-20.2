/**
 * @file radiation-explorer.js
 * @description Application Service for SIM02 — alpha, beta and gamma rays. Two views:
 *   deflection   the three paths in a uniform magnetic field (figure 20.7, p.134), with B into or out
 *                of the page;
 *   penetration  paper, a thin metal plate or a thick lead plate in the way (figure 20.8, p.135).
 * No DOM, Canvas, storage or rendering-engine code lives here.
 *
 * Model: qualitative only. The side comes from F = qv × B, "beta bends more than alpha" comes from
 * table 20.4. No radius, speed or energy is calculated and the picture is not to scale.
 */

import { BARRIERS, RADIATIONS, deflectionSide, getRadiation, passesBarrier } from '../physics/radiation-data.js';
import { formatSignificant } from '../utils/format.js';

export const VIEWS = Object.freeze(['deflection', 'penetration']);
export const FIELDS = Object.freeze(['into', 'out']);

/** Relative amount of bending drawn on the canvas: order only (table 20.4), not a calculated value. */
const BENDING = Object.freeze({ alpha: 0.45, beta: 1, gamma: 0 });

const BARRIER_TH = Object.freeze({ paper: 'แผ่นกระดาษ', metal: 'แผ่นโลหะบาง', lead: 'แผ่นตะกั่วหนา' });
const FIELD_TH = Object.freeze({ into: 'พุ่งเข้าหาระนาบภาพ', out: 'พุ่งออกจากระนาบภาพ' });
const SIDE_TH = Object.freeze({ '-1': 'เบนไปทางซ้าย', 0: 'ไม่เบน', 1: 'เบนไปทางขวา' });

const DEFAULT_STATE = Object.freeze({ view: 'deflection', field: 'into', barrier: 'paper', radiationId: 'alpha' });

const requireOneOf = (list, value, name) => {
  if (!list.includes(value)) throw new RangeError(`Unknown ${name}: "${String(value)}"`);
};

const massText = ({ massU, massKg }) => (massU === 0 ? '0' : `${massU} u = ${formatSignificant(massKg, 7)} kg`);

function summaryOf(view, rays, field, barrier) {
  if (view === 'deflection') {
    return `สนามแม่เหล็ก${FIELD_TH[field]}: ${rays.map((ray) => `${ray.nameTh}${SIDE_TH[ray.side]}`).join(' ')} ` +
      'โดยรังสีบีตาเบนมากกว่ารังสีแอลฟา และเบนไปคนละทาง';
  }
  const passing = rays.filter((ray) => ray.passes).map((ray) => ray.nameTh);
  const stopped = rays.filter((ray) => !ray.passes).map((ray) => ray.nameTh);
  const list = (names) => names.join(' ').replace(/ (\S+)$/, ' และ$1');
  return passing.length > 0
    ? `${BARRIER_TH[barrier]}กั้น${list(stopped)}ไว้ได้ แต่${list(passing)}ทะลุผ่านได้`
    : `${BARRIER_TH[barrier]}กั้น${list(stopped)}ไว้ได้ทั้งหมด`;
}

function buildSnapshot({ view, field, barrier, radiationId }) {
  const selected = getRadiation(radiationId);
  const rays = RADIATIONS.map((item) => Object.freeze({
    id: item.id,
    symbol: item.symbol,
    nameTh: item.nameTh,
    side: deflectionSide(item.chargeNumber, field),
    bending: BENDING[item.id],
    passes: passesBarrier(item.id, barrier)
  }));
  const ray = rays.find((item) => item.id === radiationId);
  return Object.freeze({
    view,
    field,
    barrier,
    barrierTh: BARRIER_TH[barrier],
    rays: Object.freeze(rays),
    selectedId: radiationId,
    text: Object.freeze({
      name: `${selected.nameTh} (${selected.symbol})`,
      composition: selected.compositionTh,
      charge: selected.chargeTh,
      mass: massText(selected),
      range: selected.rangeInAirTh,
      deflection: selected.deflectionTh,
      ionisation: `${selected.ionisation} เท่า`,
      now: view === 'deflection'
        ? SIDE_TH[ray.side]
        : `${ray.passes ? 'ทะลุผ่าน' : 'ไม่ทะลุผ่าน'}${BARRIER_TH[barrier]}`
    }),
    summaryTh: summaryOf(view, rays, field, barrier)
  });
}

/** SIM02 orchestrator: state + snapshot, with the plotter and an update callback injected. */
export class RadiationExplorer {
  /**
   * @param {{ plotter?: { render?: Function } | null, onUpdate?: ((snapshot: object) => void) | null }} [options]
   */
  constructor({ plotter = null, onUpdate = null } = {}) {
    this.plotter = plotter;
    this.onUpdate = onUpdate;
    this._apply(DEFAULT_STATE);
  }

  /** @param {'deflection'|'penetration'} view */
  setView(view) {
    requireOneOf(VIEWS, view, 'view');
    this._apply({ ...this.state, view });
  }

  /** Turn the field round: into the page ↔ out of the page. */
  toggleField() {
    this._apply({ ...this.state, field: this.state.field === 'into' ? 'out' : 'into' });
  }

  /** @param {'paper'|'metal'|'lead'} barrier */
  setBarrier(barrier) {
    requireOneOf(BARRIERS, barrier, 'barrier');
    this._apply({ ...this.state, barrier });
  }

  /** @param {'alpha'|'beta'|'gamma'} radiationId */
  selectRadiation(radiationId) {
    getRadiation(radiationId);
    this._apply({ ...this.state, radiationId });
  }

  reset() {
    this._apply(DEFAULT_STATE);
  }

  getSnapshot() {
    return this.snapshot;
  }

  render() {
    this.plotter?.render?.(this.snapshot);
  }

  /** @private */
  _apply(state) {
    this.snapshot = buildSnapshot(state);
    this.state = state;
    this.render();
    this.onUpdate?.(this.snapshot);
  }
}
