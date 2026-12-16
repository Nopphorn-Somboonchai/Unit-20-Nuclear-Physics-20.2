/**
 * @file practice-ui.js
 * @description UI Adapter for PRA01 — the 20-question practice (`#sec-practice`). It binds the markup
 * in `index.html` to `PracticeSession`: mode choice (standard / random numbers), the question
 * navigator, the question form, the answer check and the explanation shown after answering.
 * It defines no physics and no scoring: every question, check and solution comes from the
 * application layer. DOM is written with DOM APIs and `textContent` only (never `innerHTML`).
 * The practice saves nothing: a reload starts a new attempt.
 */

import { PracticeSession } from '../../application/practice-session.js';
import { formatAttemptCode, validateStudentNumber } from '../../application/assessment-rules.js';
import { QUESTION_CATEGORIES } from '../../application/assessment-bank.js';
import {
  el,
  icon,
  createAttemptSeed,
  createQuestionForm,
  createSolution,
  correctAnswerText,
  renderMath
} from './assessment-view.js';

const CHIP_BASE =
  'relative min-w-[44px] min-h-[44px] px-2 rounded-lg border-2 text-sm font-bold flex items-center justify-center gap-1 cursor-pointer transition';
const CHIP_STATE = Object.freeze({
  unanswered: 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50',
  correct: 'bg-emerald-100 border-emerald-600 text-emerald-950',
  incorrect: 'bg-rose-100 border-rose-600 text-rose-950'
});
const CHIP_CURRENT = 'ring-2 ring-offset-2 ring-blue-600';
const STATUS_TEXT = Object.freeze({ unanswered: 'ยังไม่ได้ตอบ', correct: 'ตอบถูก', incorrect: 'ตอบไม่ถูก' });

const BUTTON_PRIMARY =
  'min-h-[44px] px-5 py-2 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 border border-blue-700 cursor-pointer flex items-center justify-center gap-1.5';
const BUTTON_SECONDARY =
  'min-h-[44px] px-5 py-2 rounded-lg text-sm font-bold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed';

export class PracticeUIAdapter {
  /**
   * Wire PRA01 if its markup is present.
   * @param {Document} [root=document]
   * @returns {{ getSession: () => PracticeSession | null } | null} null when `#practice-setup` is absent.
   */
  static init(root = document) {
    const host = root.getElementById('sec-practice');
    const setup = host?.querySelector('#practice-setup');
    if (!host || !setup) return null;

    const q = (selector) => {
      const node = host.querySelector(selector);
      if (!node) throw new Error(`PracticeUIAdapter: missing ${selector}`);
      return node;
    };
    const workspace = q('#practice-workspace');
    const modeRadios = [...host.querySelectorAll('input[name="practice-mode"]')];
    const numberField = q('#practice-number-field');
    const numberInput = q('#practice-number');
    const numberError = q('#practice-number-error');
    const startButton = q('#practice-start');
    const scoreText = q('#practice-score');
    const modeLabel = q('#practice-mode-label');
    const newSetButton = q('#practice-new-set');
    const changeButton = q('#practice-change');
    const navigator = q('#practice-navigator');
    const panel = q('#practice-question');
    const liveStatus = q('#practice-status');

    /** @type {PracticeSession | null} */
    let session = null;
    let index = 0;
    let form = null;

    const selectedMode = () => modeRadios.find((radio) => radio.checked)?.value ?? 'standard';

    const syncModeFields = () => {
      numberField.classList.toggle('hidden', selectedMode() !== 'random');
      numberError.classList.add('hidden');
    };
    modeRadios.forEach((radio) => radio.addEventListener('change', syncModeFields));
    numberInput.addEventListener('input', () => numberError.classList.add('hidden'));
    numberInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        start();
      }
    });
    syncModeFields();

    function announce(message) {
      liveStatus.textContent = message;
    }

    function updateSummary() {
      const progress = session.getProgress();
      scoreText.textContent = `ตอบถูก ${progress.correct} จาก ${progress.total} ข้อ (ตอบแล้ว ${progress.answered} ข้อ)`;
      const base = session.mode === 'random'
        ? `โหมดสุ่มตัวเลข · เลขที่ ${session.studentNumber} · รหัสชุด ${formatAttemptCode(session.seed)}`
        : 'โหมดมาตรฐาน · ตัวเลขตามตำราและตัวอย่างในบทเรียน';
      modeLabel.textContent = base;
      newSetButton.classList.toggle('hidden', session.mode !== 'random');
    }

    function renderNavigator() {
      const progress = session.getProgress();
      const groups = QUESTION_CATEGORIES.map((category) => {
        const info = progress.categories.find((item) => item.id === category.id);
        const group = el('div', 'space-y-1.5');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', category.titleTh);
        group.append(
          el('div', 'text-xs font-bold text-slate-700', `${category.titleTh} (ตอบถูก ${info.correct}/${info.total})`)
        );
        const chips = el('div', 'flex flex-wrap gap-2');
        session.questions.forEach((question, position) => {
          if (question.category !== category.id) return;
          const state = session.getState(question.id).status;
          const chip = el('button', `${CHIP_BASE} ${CHIP_STATE[state]} ${position === index ? CHIP_CURRENT : ''}`);
          chip.type = 'button';
          chip.dataset.questionId = question.id;
          chip.dataset.state = state;
          chip.setAttribute('aria-label', `ข้อ ${position + 1} ${STATUS_TEXT[state]}`);
          if (position === index) chip.setAttribute('aria-current', 'step');
          chip.append(el('span', '', String(position + 1)));
          if (state !== 'unanswered') {
            chip.append(icon(state === 'correct' ? 'fa-solid fa-check text-xs' : 'fa-solid fa-xmark text-xs'));
          }
          chip.addEventListener('click', () => goTo(position));
          chips.append(chip);
        });
        group.append(chips);
        return group;
      });
      navigator.replaceChildren(...groups);
    }

    function feedbackNode(question, graded, answer) {
      const correct = graded.status === 'correct';
      const box = el(
        'div',
        `space-y-3 rounded-2xl border-2 p-4 ${correct ? 'border-emerald-500 bg-emerald-50' : 'border-rose-400 bg-rose-50'}`
      );
      box.dataset.feedback = graded.status;
      if (question.type === 'numeric') box.dataset.expected = String(question.expected);
      box.tabIndex = -1;
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', `ผลการตรวจข้อ ${index + 1}: ${correct ? 'ถูกต้อง' : 'ยังไม่ถูกต้อง'}`);

      const title = el('div', `flex items-center gap-2 text-base font-extrabold ${correct ? 'text-emerald-900' : 'text-rose-900'}`);
      title.append(
        icon(correct ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark'),
        el('span', '', correct ? 'ถูกต้อง' : 'ยังไม่ถูกต้อง')
      );
      box.append(title);

      if (question.type === 'numeric') {
        box.append(
          el('p', 'text-sm text-slate-900', `คำตอบของคุณ: ${answer} ${question.unitLabel}`),
          el('p', 'text-sm text-slate-900', `คำตอบที่ถูกต้อง: ${correctAnswerText(question)}`)
        );
      }
      const details = el('details', 'rounded-xl bg-white border border-slate-200 p-3');
      details.open = true;
      const body = el('div', 'mt-3');
      body.append(createSolution(question));
      details.append(el('summary', 'cursor-pointer text-sm font-bold text-blue-700', 'คำอธิบายและวิธีคิด'), body);
      box.append(details);
      return box;
    }

    function renderQuestion({ focus = false } = {}) {
      const question = session.questions[index];
      const state = session.getState(question.id);
      const answered = state.status !== 'unanswered';
      const feedbackHost = el('div', 'space-y-3');

      form = createQuestionForm(question, {
        idPrefix: 'practice-q',
        number: index + 1,
        value: state.answer,
        disabled: answered,
        onEnter: () => check()
      });

      const checkButton = el('button', BUTTON_PRIMARY);
      checkButton.type = 'button';
      checkButton.id = 'practice-check';
      checkButton.append(icon('fa-solid fa-circle-check'), el('span', '', 'ตรวจคำตอบ'));
      checkButton.addEventListener('click', () => check());
      checkButton.classList.toggle('hidden', answered);

      const retryButton = el('button', BUTTON_SECONDARY);
      retryButton.type = 'button';
      retryButton.id = 'practice-retry';
      retryButton.append(icon('fa-solid fa-rotate-left'), el('span', '', 'ลองตอบใหม่'));
      retryButton.addEventListener('click', () => {
        session.retry(question.id);
        refresh({ focusForm: true });
      });
      retryButton.classList.toggle('hidden', !answered);

      const prev = el('button', BUTTON_SECONDARY);
      prev.type = 'button';
      prev.id = 'practice-prev';
      prev.append(icon('fa-solid fa-chevron-left'), el('span', '', 'ข้อก่อนหน้า'));
      prev.disabled = index === 0;
      prev.addEventListener('click', () => goTo(index - 1));

      const next = el('button', BUTTON_SECONDARY);
      next.type = 'button';
      next.id = 'practice-next';
      next.append(el('span', '', 'ข้อถัดไป'), icon('fa-solid fa-chevron-right'));
      next.disabled = index === session.questions.length - 1;
      next.addEventListener('click', () => goTo(index + 1));

      const actions = el('div', 'flex flex-wrap items-center gap-2');
      actions.append(checkButton, retryButton, prev, next);

      if (answered) {
        feedbackHost.append(feedbackNode(question, { status: state.status }, state.answer));
      }

      panel.replaceChildren(form.root, actions, feedbackHost);
      renderMath(panel);
      if (focus) form.heading.focus();
    }

    function refresh({ focusForm = false, focusHeading = false } = {}) {
      updateSummary();
      renderNavigator();
      renderQuestion({ focus: focusHeading });
      if (focusForm) form.focus();
    }

    function goTo(position) {
      if (position < 0 || position >= session.questions.length) return;
      index = position;
      refresh({ focusHeading: true });
    }

    function check() {
      const question = session.questions[index];
      if (session.getState(question.id).status !== 'unanswered') return;
      const graded = session.check(question.id, form.getValue());
      if (graded.status === 'blank') {
        form.showError(question.type === 'choice' ? 'กรุณาเลือกคำตอบก่อนตรวจ' : 'กรุณาพิมพ์คำตอบก่อนตรวจ');
        return;
      }
      if (graded.status === 'invalid') {
        form.showError(graded.messageTh);
        return;
      }
      refresh();
      const progress = session.getProgress();
      announce(`ข้อ ${index + 1} ${STATUS_TEXT[graded.status]} · ตอบถูกสะสม ${progress.correct} จาก ${progress.total} ข้อ`);
      // The check button is gone after re-rendering, so move focus to the result instead of losing it.
      panel.querySelector('[data-feedback]')?.focus();
    }

    function begin(options) {
      try {
        session = new PracticeSession(options);
      } catch (err) {
        console.error('[PracticeUIAdapter]', err);
        numberError.textContent = err.messageTh ?? 'ไม่สามารถสร้างชุดโจทย์ได้ โปรดลองใหม่อีกครั้ง';
        numberError.classList.remove('hidden');
        return;
      }
      index = 0;
      setup.classList.add('hidden');
      workspace.classList.remove('hidden');
      refresh({ focusHeading: true });
      announce(`เริ่มชุดโจทย์ ${session.questions.length} ข้อ`);
    }

    function start() {
      const mode = selectedMode();
      if (mode === 'random') {
        const checked = validateStudentNumber(numberInput.value);
        if (!checked.ok) {
          numberError.textContent = checked.messageTh;
          numberError.classList.remove('hidden');
          numberInput.focus();
          return;
        }
        begin({ mode, studentNumber: checked.value, seed: createAttemptSeed() });
      } else {
        begin({ mode });
      }
    }

    startButton.addEventListener('click', start);
    newSetButton.addEventListener('click', () => {
      begin({ mode: 'random', studentNumber: session.studentNumber, seed: createAttemptSeed() });
    });
    changeButton.addEventListener('click', () => {
      workspace.classList.add('hidden');
      setup.classList.remove('hidden');
      announce('กลับไปเลือกโหมด');
      (selectedMode() === 'random' ? numberInput : startButton).focus();
    });

    return { getSession: () => session };
  }
}
