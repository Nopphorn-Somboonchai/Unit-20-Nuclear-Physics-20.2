/**
 * @file dice-activity-ui.js
 * @description UI Adapter for SIM01A (activity 20.1) and SIM01B (activity 20.2). Both cards have the same
 * markup with the prefixes `sim01a` and `sim01b`; everything that differs comes from the snapshots of
 * `ConstantActivity` and `HalfLifeActivity`. It defines no physics and no rules of its own.
 *
 * Each card holds two activities: the learner's own and the demonstration of the teacher. Only one is
 * shown at a time, so a demonstration never touches the learner's work. One passcode opens the teacher
 * mode of both cards; leaving it or loading the page again closes it.
 *
 * DOM is written with DOM APIs only (never innerHTML). Nothing is stored and nothing is animated.
 */

import { CanvasRenderer } from '../canvas/canvas-renderer.js';
import { DiceTrayPlotter } from '../canvas/dice-tray-plotter.js';
import { HalfLifeGraphPlotter } from '../canvas/half-life-graph-plotter.js';
import { ConstantActivity } from '../../application/constant-activity.js';
import { HalfLifeActivity } from '../../application/half-life-activity.js';
import { MIN_ANSWER_LENGTH } from '../../application/activity-content.js';
import { isTeacherPasscode, nextDemoSet, parseIdentity, setNumberFor } from '../../application/lab-access.js';

/** Elements that every card must have in index.html, as `<prefix>-<part>`. */
export const CARD_PARTS = Object.freeze([
  'teacher-toggle', 'teacher-panel', 'teacher-pin', 'teacher-unlock', 'teacher-cancel', 'teacher-error',
  'demo', 'demo-step', 'demo-prev', 'demo-next', 'demo-new', 'demo-exit', 'demo-room', 'demo-roll', 'demo-inspect', 'demo-owner', 'demo-error',
  'progress', 'progress-label', 'progress-track', 'progress-bar', 'steps-toggle', 'steps',
  'identity', 'room', 'roll', 'start', 'identity-error', 'owner', 'owner-label', 'restart', 'restart-confirm', 'restart-yes', 'restart-no',
  'work', 'boxes', 'throw', 'entry', 'entry-label', 'count', 'record', 'demo-show', 'demo-record', 'demo-finish',
  'tray', 'feedback', 'forms', 'lines', 'line-list', 'line-next', 'line-all',
  'graph-box', 'graph', 'graph-text', 'parts', 'table-caption', 'table-head', 'table-body', 'questions'
]);

const CARDS = Object.freeze([
  Object.freeze({ prefix: 'sim01a', Activity: ConstantActivity }),
  Object.freeze({ prefix: 'sim01b', Activity: HalfLifeActivity })
]);

const BUTTON = 'min-h-[44px] px-4 py-2 rounded-lg text-sm font-bold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';
const BUTTON_PLAIN = `${BUTTON} bg-white text-slate-700 border border-slate-300 hover:bg-slate-100`;
const BUTTON_SELECTED = `${BUTTON} bg-cyan-50 text-cyan-900 border-2 border-cyan-600`;
const INPUT = 'min-h-[44px] w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-base text-slate-900';
const FEEDBACK_STYLES = Object.freeze({
  info: 'border-cyan-500 bg-cyan-50 text-cyan-950',
  ok: 'border-emerald-600 bg-emerald-50 text-emerald-950',
  error: 'border-rose-600 bg-rose-50 text-rose-950'
});
const STEP_STYLES = Object.freeze({
  done: { box: 'bg-emerald-50 border-emerald-300', badge: 'bg-emerald-700 text-white' },
  current: { box: 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-300', badge: 'bg-indigo-600 text-white' },
  waiting: { box: 'bg-white border-slate-200', badge: 'bg-slate-200 text-slate-700' }
});

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className, text, onClick) {
  const node = el('button', className, text);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

function icon(name) {
  const node = el('i', `fa-solid ${name}`);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

const show = (node, visible) => node.classList.toggle('hidden', !visible);

/** Only touch a live region when its text changes, so screen readers do not repeat it. */
function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

/** What a thrown tray looks like, in tens, for learners who cannot see it. It does not give the total. */
function describeTray({ diceUp, painted, captionTh }) {
  if (!diceUp) return `ถาดทอดลูกบาศก์: ${captionTh}`;
  const tens = [];
  for (let i = 0; i < diceUp.length; i += 10) {
    const group = diceUp.slice(i, i + 10);
    tens.push(`ลูกที่ ${i + 1} ถึง ${i + group.length} หงายหน้าแต้มสี ${group.filter((face) => face < painted).length} ลูก`);
  }
  return `ถาดทอดลูกบาศก์: ${captionTh} · ${tens.join(', ')}`;
}

/** A canvas with its plotter, or null when the browser has no 2D context (the rest still works). */
function createPlot(canvas, Plotter, draw) {
  try {
    const renderer = new CanvasRenderer(canvas);
    const plotter = new Plotter(renderer);
    renderer.onResize = () => draw();
    return plotter;
  } catch (err) {
    console.warn('[DiceActivity] Canvas is not available; showing text and tables only.', err);
    return null;
  }
}

/** One card: SIM01A or SIM01B. */
class ActivityCard {
  /**
   * @param {Document} root
   * @param {string} prefix
   * @param {typeof ConstantActivity | typeof HalfLifeActivity} Activity
   * @param {{ setTeacher: (on: boolean) => void, shareIdentity: (room: string, roll: string) => void }} actions
   */
  constructor(root, prefix, Activity, actions) {
    this.prefix = prefix;
    this.actions = actions;
    this.at = Object.fromEntries(CARD_PARTS.map((part) => [part, root.getElementById(`${prefix}-${part}`)]));
    this.questionNodes = [];
    this.formsKey = '';
    this.trayKey = null;
    this.teacherOn = false;

    this.trayPlotter = createPlot(this.at.tray, DiceTrayPlotter, () => this.drawTray());
    this.graphPlotter = createPlot(this.at.graph, HalfLifeGraphPlotter, () => this.drawGraph());
    this.learner = new Activity();
    this.demonstration = new Activity({ demo: true });
    for (const activity of [this.learner, this.demonstration]) {
      activity.onUpdate = () => {
        if (activity === this.activity) this.render();
      };
    }
    this.buildQuestions();
    this.bind();
    this.render();
  }

  get activity() {
    return this.teacherOn ? this.demonstration : this.learner;
  }

  get snapshot() {
    return this.activity.getSnapshot();
  }

  /**
   * The default action is stopped because `action` may move the focus to a button, and the browser would
   * then press that button with the same key stroke.
   * @param {HTMLElement} node @param {() => void} action
   */
  onEnter(node, action) {
    node.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      action();
    });
  }

  bind() {
    const { at } = this;
    const on = (part, action) => at[part].addEventListener('click', action);

    on('steps-toggle', () => {
      const open = at.steps.classList.contains('hidden');
      show(at.steps, open);
      at['steps-toggle'].setAttribute('aria-expanded', String(open));
      at['steps-toggle'].textContent = open ? 'ซ่อนขั้นตอน' : 'แสดงขั้นตอน';
    });

    const start = () => this.start();
    on('start', start);
    this.onEnter(at.room, start);
    this.onEnter(at.roll, start);
    on('restart', () => {
      show(at['restart-confirm'], true);
      at['restart-no'].focus();
    });
    on('restart-no', () => {
      show(at['restart-confirm'], false);
      at.restart.focus();
    });
    on('restart-yes', () => {
      show(at['restart-confirm'], false);
      this.learner.reset();
      this.clearQuestions();
      at.room.focus();
    });

    on('throw', () => {
      this.activity.throwDice();
      if (this.snapshot.entryTh && !this.teacherOn) at.count.focus({ preventScroll: true });
    });
    const record = () => {
      this.activity.record(at.count.value);
      if (this.snapshot.entryTh) at.count.select();
      else this.focusAfterRecord();
    };
    on('record', record);
    this.onEnter(at.count, record);

    on('demo-show', () => this.demonstration.demoShowCount());
    on('demo-record', () => {
      this.demonstration.demoRecord();
      this.focusAfterRecord();
    });
    on('demo-finish', () => this.demonstration.demoFinishThrows());
    on('line-next', () => this.demonstration.demoNextLine());
    on('line-all', () => this.demonstration.demoAllLines());
    this.bindTeacher(on);
  }

  bindTeacher(on) {
    const { at } = this;
    const closePanel = () => {
      show(at['teacher-panel'], false);
      at['teacher-pin'].value = '';
      at['teacher-toggle'].setAttribute('aria-expanded', 'false');
    };
    on('teacher-toggle', () => {
      if (this.teacherOn) {
        this.actions.setTeacher(false);
        return;
      }
      const open = at['teacher-panel'].classList.contains('hidden');
      if (!open) {
        closePanel();
        return;
      }
      show(at['teacher-panel'], true);
      show(at['teacher-error'], false);
      at['teacher-toggle'].setAttribute('aria-expanded', 'true');
      at['teacher-pin'].focus();
    });
    on('teacher-cancel', () => {
      closePanel();
      at['teacher-toggle'].focus();
    });
    const unlock = () => {
      if (!isTeacherPasscode(at['teacher-pin'].value)) {
        show(at['teacher-error'], true);
        at['teacher-pin'].select();
        return;
      }
      closePanel();
      this.actions.setTeacher(true);
      at['demo-next'].focus({ preventScroll: true });
    };
    on('teacher-unlock', unlock);
    this.onEnter(at['teacher-pin'], unlock);

    const step = () => this.demonstration.getSnapshot().steps.find((item) => item.current).number;
    on('demo-prev', () => this.demonstration.demoGoTo(Math.max(1, step() - 1)));
    on('demo-next', () => this.demonstration.demoGoTo(Math.min(this.snapshot.steps.length, step() + 1)));
    on('demo-new', () => {
      show(at['demo-error'], false);
      this.demonstration.demoOpen(nextDemoSet(this.demonstration.setNumber), 'ชุดสาธิต');
    });
    on('demo-exit', () => {
      this.actions.setTeacher(false);
      at['teacher-toggle'].focus({ preventScroll: true });
    });
    const inspect = () => {
      const identity = parseIdentity(at['demo-room'].value, at['demo-roll'].value);
      show(at['demo-error'], !identity.ok);
      if (!identity.ok) {
        at['demo-error'].textContent = identity.messageTh;
        return;
      }
      this.demonstration.demoOpen(setNumberFor(identity), `เฉลยของห้อง ${identity.room} เลขที่ ${identity.roll}`);
      this.demonstration.demoGoTo(this.snapshot.steps.length);
    };
    on('demo-inspect', inspect);
    this.onEnter(at['demo-roll'], inspect);
  }

  /** Called for both cards when the passcode is accepted or the teacher mode is left. */
  setTeacher(isOn) {
    this.teacherOn = isOn;
    this.render();
  }

  setIdentityText(room, roll) {
    if (this.learner.getSnapshot().started) return;
    this.at.room.value = room;
    this.at.roll.value = roll;
  }

  start() {
    const { room, roll } = this.at;
    const error = this.at['identity-error'];
    const identity = parseIdentity(room.value, roll.value);
    show(error, !identity.ok);
    room.setAttribute('aria-invalid', String(!identity.ok && identity.field === 'room'));
    roll.setAttribute('aria-invalid', String(!identity.ok && identity.field === 'roll'));
    if (!identity.ok) {
      error.textContent = identity.messageTh;
      (identity.field === 'room' ? room : roll).focus();
      return;
    }
    this.clearQuestions();
    this.learner.start(identity);
    this.actions.shareIdentity(room.value, roll.value);
    this.at.boxes.querySelector('button:not([disabled])')?.focus({ preventScroll: true });
  }

  /** After a throw is recorded its button is gone; go on with the next thing to do. */
  focusAfterRecord() {
    const next = this.at.throw.disabled ? this.at.forms.querySelector('input:not([readonly])') : this.at.throw;
    next?.focus({ preventScroll: true });
  }

  render() {
    if (!this.learner || !this.demonstration) return;
    const { at, snapshot, teacherOn } = this;
    const { progress, steps, feedback } = snapshot;

    show(at.demo, teacherOn);
    at['teacher-toggle'].setAttribute('aria-pressed', String(teacherOn));
    at['teacher-toggle'].lastElementChild.textContent = teacherOn ? 'ออกจากโหมดสาธิต' : 'โหมดสาธิตครู';
    show(at.identity, !teacherOn && !snapshot.started);
    show(at.owner, !teacherOn && snapshot.started);
    setText(at['owner-label'], snapshot.started ? `${snapshot.ownerTh} · ผลชุดที่ ${snapshot.setNumber}` : '');
    show(at.work, snapshot.started);

    show(at.progress, !teacherOn);
    setText(at['progress-label'], `ความคืบหน้า: ${progress.completed} / ${progress.total} ขั้นตอน (${progress.percent}%)`);
    at['progress-track'].setAttribute('aria-valuenow', String(progress.percent));
    at['progress-bar'].style.width = `${progress.percent}%`;
    at.steps.replaceChildren(...steps.map((step) => this.stepNode(step)));

    if (teacherOn) {
      const current = steps.find((step) => step.current);
      setText(at['demo-step'], `สาธิตขั้นที่ ${current.number} จาก ${steps.length}: ${current.titleTh}`);
      setText(at['demo-owner'], `${snapshot.ownerTh} · ผลชุดที่ ${snapshot.setNumber}`);
      at['demo-prev'].disabled = current.number === 1;
      at['demo-next'].disabled = current.number === steps.length;
    }

    this.renderControls(snapshot);
    setText(at.feedback, feedback?.textTh ?? '');
    at.feedback.className = `rounded-r-lg border-l-4 px-3 py-2 text-sm font-semibold ${FEEDBACK_STYLES[feedback?.kind ?? 'info']}${feedback ? '' : ' hidden'}`;
    // Hidden, not removed, during a demonstration: what the learner has typed stays there.
    show(at.forms, !teacherOn);
    if (!teacherOn) this.renderForms(snapshot.forms);
    show(at.lines, teacherOn && (snapshot.demoLines.length > 0 || snapshot.demoNextTh !== null));
    at['line-list'].replaceChildren(...snapshot.demoLines.map((line) => el('li', '', line)));
    show(at['line-next'], snapshot.demoNextTh !== null);
    show(at['line-all'], snapshot.demoNextTh !== null);
    setText(at['line-next'], snapshot.demoNextTh ?? '');
    this.renderTable(snapshot);
    this.renderQuestions(snapshot);

    show(at['graph-box'], snapshot.graph !== null);
    setText(at['graph-text'], snapshot.graphTh);
    at.graph.setAttribute('aria-label', `กราฟค่าเฉลี่ยของจำนวนลูกที่เหลือกับจำนวนครั้งที่ทอด ${snapshot.graphTh}`.trim());
    this.drawTray();
    this.drawGraph();
  }

  drawTray() {
    this.trayPlotter?.render(this.snapshot.tray);
    this.at.tray.setAttribute('aria-label', describeTray(this.snapshot.tray));
  }

  drawGraph() {
    if (this.snapshot.graph) this.graphPlotter?.render(this.snapshot.graph);
  }

  stepNode({ number, titleTh, instructionTh, done, current }) {
    const style = done ? STEP_STYLES.done : current ? STEP_STYLES.current : STEP_STYLES.waiting;
    const item = el('li', `p-3 rounded-xl border flex items-start gap-2.5 min-w-0 ${style.box}`);
    item.dataset.state = done ? 'done' : current ? 'current' : 'waiting';
    if (current) item.setAttribute('aria-current', 'step');
    const badge = el('span', `w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${style.badge}`, done ? undefined : String(number));
    if (done) badge.append(icon('fa-check'), el('span', 'sr-only', `ขั้นที่ ${number} เสร็จแล้ว`));
    const heading = el('div', 'text-sm font-bold text-slate-900 flex items-center gap-1.5 flex-wrap', titleTh);
    if (current) heading.append(el('span', 'text-[11px] px-1.5 py-0.5 rounded bg-indigo-600 text-white', 'ขั้นปัจจุบัน'));
    const text = el('div', 'min-w-0');
    text.append(heading, el('p', 'text-xs text-slate-700 leading-relaxed mt-0.5', instructionTh));
    item.append(badge, text);
    return item;
  }

  renderControls({ boxes, canThrow, entryTh, tray, demoCanFinish }) {
    const { at, teacherOn } = this;
    const focusedBox = at.boxes.contains(document.activeElement);
    at.boxes.replaceChildren(...boxes.map(({ id, labelTh, enabled, selected }) => {
      const node = button(selected ? BUTTON_SELECTED : BUTTON_PLAIN, labelTh, () => this.activity.loadBox(id));
      node.disabled = !enabled;
      node.dataset.box = id;
      if (selected) node.setAttribute('aria-current', 'true');
      return node;
    }));
    at.throw.disabled = !canThrow;
    if (focusedBox && canThrow) at.throw.focus({ preventScroll: true });
    show(at.entry, entryTh !== null && !teacherOn);
    setText(at['entry-label'], entryTh ?? '');
    if (!teacherOn && tray.diceUp !== this.trayKey) {
      at.count.value = '';
      this.trayKey = tray.diceUp;
    }
    show(at['demo-show'], teacherOn && entryTh !== null);
    show(at['demo-record'], teacherOn && entryTh !== null);
    show(at['demo-finish'], demoCanFinish);
  }

  /** The inputs are built again only when the set of forms changes, so typing is never lost. */
  renderForms(forms) {
    const key = forms.map((form) => form.fields.map((field) => field.id).join()).join('|');
    if (key !== this.formsKey) {
      this.formsKey = key;
      this.at.forms.replaceChildren(...forms.map((form) => this.formNode(form)));
    }
    for (const form of forms) {
      show(this.at.forms.querySelector(`[data-check="${form.id}"]`), !form.done);
      for (const field of form.fields) {
        const input = this.at.forms.querySelector(`#${this.prefix}-${field.id}`);
        if (field.value === null || input.readOnly) continue;
        input.value = field.value;
        input.readOnly = true;
        input.className = `${INPUT} !bg-emerald-50 !border-emerald-600 font-bold`;
      }
    }
  }

  formNode({ id, titleTh, hintTh, fields }) {
    const box = el('div', 'rounded-xl border border-indigo-200 bg-indigo-50 p-4 space-y-3');
    box.dataset.form = id;
    const grid = el('div', 'grid grid-cols-1 sm:grid-cols-3 gap-3');
    const inputs = fields.map((field) => {
      const input = el('input', INPUT);
      Object.assign(input, { id: `${this.prefix}-${field.id}`, type: 'text', inputMode: 'decimal', autocomplete: 'off', maxLength: 12 });
      const label = el('label', 'block text-xs font-bold text-slate-800 mb-1', field.labelTh);
      label.htmlFor = input.id;
      const cell = el('div', 'min-w-0');
      cell.append(label, input);
      grid.append(cell);
      return input;
    });
    const submit = () => this.activity.submitForm(id, inputs.map((input) => input.value));
    for (const input of inputs) this.onEnter(input, submit);
    const check = button(`${BUTTON} bg-indigo-600 hover:bg-indigo-700 text-white`, 'ตรวจคำตอบ', submit);
    check.dataset.check = id;
    box.append(el('h4', 'text-sm font-bold text-indigo-950', titleTh), el('p', 'text-xs text-slate-700 leading-relaxed', hintTh), grid, check);
    return box;
  }

  renderTable({ parts, table }) {
    const { at } = this;
    show(at.parts, parts.length > 0);
    at.parts.replaceChildren(...parts.map(({ id, labelTh, enabled, selected }) => {
      const node = button(selected ? BUTTON_SELECTED : BUTTON_PLAIN, labelTh, () => {
        this.activity.selectPart(id);
        this.at.parts.querySelector(`[data-part="${id}"]`).focus({ preventScroll: true });
      });
      node.dataset.part = id;
      node.disabled = !enabled && !selected;
      node.setAttribute('aria-pressed', String(selected));
      return node;
    }));
    setText(at['table-caption'], table.captionTh);
    const headerRow = el('tr', 'bg-slate-900 text-white');
    headerRow.append(...table.headers.map((text) => {
      const cell = el('th', 'px-3 py-2 font-bold whitespace-nowrap', text);
      cell.scope = 'col';
      return cell;
    }));
    at['table-head'].replaceChildren(headerRow);
    at['table-body'].replaceChildren(...table.rows.map((row) => {
      const line = el('tr');
      line.append(...row.map((text, i) => {
        const cell = el(i === 0 ? 'th' : 'td', i === 0 ? 'px-3 py-2 font-semibold text-slate-900' : 'px-3 py-2 font-mono', text);
        if (i === 0) cell.scope = 'row';
        return cell;
      }));
      return line;
    }));
  }

  buildQuestions() {
    this.questionNodes = this.snapshot.answers.map(({ questionTh }, i) => {
      const box = el('li', 'rounded-xl border border-teal-200 bg-white p-4 space-y-2 min-w-0');
      const label = el('label', 'block text-sm font-bold text-slate-900 leading-relaxed', `${i + 1}. ${questionTh}`);
      const input = el('textarea', `${INPUT} leading-relaxed`);
      Object.assign(input, { id: `${this.prefix}-answer-${i + 1}`, rows: 2, maxLength: 600, placeholder: 'พิมพ์คำตอบจากผลการทอดของตนเอง' });
      label.htmlFor = input.id;
      const status = el('span', 'text-xs text-slate-700');
      const reveal = button(BUTTON_PLAIN, '', () => this.activity.toggleModelAnswer(i));
      const row = el('div', 'flex flex-wrap items-center justify-between gap-2');
      row.append(status, reveal);
      const model = el('p', 'hidden rounded-lg bg-teal-50 border border-teal-200 p-3 text-sm text-slate-800 leading-relaxed');
      model.setAttribute('role', 'status');
      input.addEventListener('input', () => this.learner.setAnswer(i, input.value));
      box.append(label, input, row, model);
      return { box, input, status, reveal, model };
    });
    this.at.questions.replaceChildren(...this.questionNodes.map((nodes) => nodes.box));
  }

  clearQuestions() {
    for (const { input } of this.questionNodes) input.value = '';
  }

  renderQuestions({ answers, steps }) {
    const practicalDone = steps.slice(0, -1).every((step) => step.done);
    answers.forEach(({ length, ready, modelTh }, i) => {
      const { input, status, reveal, model } = this.questionNodes[i];
      show(input, !this.teacherOn);
      show(status, !this.teacherOn);
      const short = length < MIN_ANSWER_LENGTH;
      const needsTh = [short && `เขียนอย่างน้อย ${MIN_ANSWER_LENGTH} ตัวอักษร (${length}/${MIN_ANSWER_LENGTH})`, !practicalDone && 'ทำขั้นที่ 1–5 ให้ครบ'].filter(Boolean);
      setText(status, ready ? 'เทียบกับแนวคำตอบได้แล้ว' : `${needsTh.join(' และ')}ก่อนดูแนวคำตอบ`);
      reveal.disabled = !ready;
      reveal.setAttribute('aria-expanded', String(modelTh !== null));
      setText(reveal, modelTh === null ? 'ดูแนวคำตอบ' : 'ซ่อนแนวคำตอบ');
      show(model, modelTh !== null);
      setText(model, modelTh === null ? '' : `แนวคำตอบ: ${modelTh}`);
    });
  }
}

export class DiceActivityUIAdapter {
  /**
   * Wire the cards whose markup is present.
   * @param {Document} [root=document]
   * @returns {ActivityCard[]}
   */
  static init(root = document) {
    const cards = [];
    const actions = {
      setTeacher: (isOn) => cards.forEach((card) => card.setTeacher(isOn)),
      shareIdentity: (room, roll) => cards.forEach((card) => card.setIdentityText(room, roll))
    };
    for (const { prefix, Activity } of CARDS) {
      if (root.getElementById(prefix)) cards.push(new ActivityCard(root, prefix, Activity, actions));
    }
    return cards;
  }
}
