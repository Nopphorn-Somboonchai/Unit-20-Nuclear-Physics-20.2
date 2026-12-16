/**
 * @file timed-assessment-ui.js
 * @description UI Adapter for EXAM01 — the 5-question timed practice exam (`#sec-exam`). It owns
 * everything that touches the browser: the clock (`Date.now`), the one-second timer, the
 * localStorage calls through `LocalStorageAdapter` (active session and latest result) and the DOM.
 * The rules, the questions, the timing arithmetic and the scoring all live in
 * `TimedAssessment` (application layer); this adapter only passes it the time and shows what it returns.
 *
 * Views (one is visible at a time): start (rules + identity form + recovery / last result),
 * running (timer, question navigator, one question at a time, submit with confirmation) and result.
 *
 * Interruptions: the open attempt is saved after every change. On load an unfinished attempt is
 * offered for resuming; remaining time is always derived from the original start time, so reloading
 * never adds time, and an attempt whose time ran out while the learner was away is submitted as a
 * timeout. Browser storage failures are reported on screen. Everything stays on this device.
 * DOM is written with DOM APIs and `textContent` only (never `innerHTML`).
 */

import { APP_CONFIG } from '../../shared/config.js';
import { LocalStorageAdapter } from '../storage/local-storage.js';
import {
  TimedAssessment,
  AssessmentInputError,
  ASSESSMENT_STATUS,
  EXAM_RULES
} from '../../application/timed-assessment.js';
import { formatAttemptCode } from '../../application/assessment-rules.js';
import {
  el,
  icon,
  createAttemptSeed,
  createQuestionForm,
  createSolution,
  correctAnswerText,
  renderMath,
  OPTION_LETTERS
} from './assessment-view.js';

const TIMER_TICK_MS = 500;
const URGENT_SECONDS = 60;
const ANNOUNCE_AT_SECONDS = Object.freeze([300, 60, 30]);

const CHIP_BASE =
  'min-w-[44px] min-h-[44px] px-2 rounded-lg border-2 text-sm font-bold flex items-center justify-center gap-1 cursor-pointer transition';
const BUTTON_PRIMARY =
  'min-h-[44px] px-5 py-2 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 border border-blue-700 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed';
const BUTTON_SECONDARY =
  'min-h-[44px] px-5 py-2 rounded-lg text-sm font-bold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed';
const BUTTON_DANGER =
  'min-h-[44px] px-5 py-2 rounded-lg text-sm font-bold bg-rose-600 text-white hover:bg-rose-700 border border-rose-700 cursor-pointer flex items-center justify-center gap-1.5';

/** @returns {string} "14:05" from a number of seconds. */
function formatClock(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** @returns {string} "6 มิ.ย. 2569 14:05" style date for the last-result card. */
function formatDateTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
}

const LOCK_TEXT = Object.freeze({
  timeout: 'ส่งอัตโนมัติเมื่อหมดเวลา',
  'not-applicable': 'ส่งโดยผู้สอบ'
});

export class TimedAssessmentUIAdapter {
  /**
   * Wire EXAM01 if its markup is present.
   * @param {Document} [root=document]
   * @returns {{ getAssessment: () => TimedAssessment | null } | null} null when `#exam-start-view` is absent.
   */
  static init(root = document) {
    const host = root.getElementById('sec-exam');
    const startView = host?.querySelector('#exam-start-view');
    if (!host || !startView) return null;

    const q = (selector) => {
      const node = host.querySelector(selector);
      if (!node) throw new Error(`TimedAssessmentUIAdapter: missing ${selector}`);
      return node;
    };
    const runningView = q('#exam-running-view');
    const resultView = q('#exam-result-view');

    const recoveryBox = q('#exam-recovery');
    const recoveryText = q('#exam-recovery-text');
    const resumeButton = q('#exam-resume');
    const lastResultBox = q('#exam-last-result');
    const lastResultText = q('#exam-last-result-text');
    const clearResultButton = q('#exam-clear-result');
    const storageWarning = q('#exam-storage-warning');

    const nameInput = q('#exam-name');
    const classInput = q('#exam-class');
    const numberInput = q('#exam-number');
    const fieldErrors = {
      fullName: q('#exam-name-error'),
      classroom: q('#exam-class-error'),
      studentNumber: q('#exam-number-error')
    };
    const startError = q('#exam-start-error');
    const startButton = q('#exam-start');

    const timerText = q('#exam-timer');
    const timerBox = q('#exam-timer-box');
    const timerUrgent = q('#exam-timer-urgent');
    const progressText = q('#exam-progress');
    const codeText = q('#exam-code');
    const navigator = q('#exam-navigator');
    const panel = q('#exam-question');
    const submitButton = q('#exam-submit');
    const confirmBox = q('#exam-confirm');
    const confirmText = q('#exam-confirm-text');
    const confirmYes = q('#exam-confirm-yes');
    const confirmNo = q('#exam-confirm-no');
    const liveStatus = q('#exam-status');
    const runningStorageWarning = q('#exam-running-storage-warning');

    const resultSummary = q('#exam-result-summary');
    const resultReview = q('#exam-result-review');
    const resultAgain = q('#exam-again');
    const resultNotice = q('#exam-result-notice');

    fillRuleSlots(host);

    /** @type {TimedAssessment | null} */
    let assessment = null;
    let index = 0;
    let form = null;
    let timerId = null;
    let announced = new Set();

    const now = () => Date.now();

    function show(view) {
      startView.classList.toggle('hidden', view !== 'start');
      runningView.classList.toggle('hidden', view !== 'running');
      resultView.classList.toggle('hidden', view !== 'result');
    }

    function announce(message) {
      liveStatus.textContent = message;
    }

    // ----------------------------- storage helpers -----------------------------

    function saveSession() {
      if (!assessment || !assessment.isInProgress) return;
      const ok = LocalStorageAdapter.saveExamSession(assessment.toSessionRecord(now()));
      runningStorageWarning.classList.toggle('hidden', ok);
    }

    // ----------------------------- start view -----------------------------

    function refreshStartView() {
      // Unfinished attempt: offer to resume (never silently discard it).
      recoveryBox.classList.add('hidden');
      const saved = LocalStorageAdapter.loadExamSession();
      if (saved) {
        const restored = TimedAssessment.restore(saved, now());
        if (restored.ok && restored.expired) {
          finishRecoveredAttempt(restored.assessment);
          return;
        }
        recoveryBox.classList.remove('hidden');
        if (restored.ok) {
          const left = formatClock(restored.assessment.remainingSeconds(now()));
          recoveryText.textContent =
            `พบข้อสอบที่ทำค้างไว้ของ ${restored.assessment.learner.fullName} ` +
            `เวลาที่เหลือ ${left} นาที (เวลายังเดินต่อแม้ปิดหน้านี้ไว้)`;
          resumeButton.disabled = false;
          resumeButton.onclick = () => {
            assessment = restored.assessment;
            saveSession();
            enterRunning();
          };
        } else {
          recoveryText.textContent = `${restored.reasonTh} ไม่สามารถทำต่อได้ ระบบจะไม่ลบข้อมูลนี้จนกว่าคุณจะเริ่มข้อสอบใหม่`;
          resumeButton.disabled = true;
          resumeButton.onclick = null;
        }
      }

      const last = LocalStorageAdapter.loadExamResult();
      lastResultBox.classList.toggle('hidden', !last);
      if (last) {
        const passed = last.score >= EXAM_RULES.passingScore;
        lastResultText.textContent =
          `ผลล่าสุดที่บันทึกในเบราว์เซอร์นี้: ${last.score}/${last.maxScore} คะแนน (${passed ? 'ผ่าน' : 'ไม่ผ่าน'}) ` +
          `โดย ${last.learner?.fullName ?? '-'} · ${formatDateTime(last.submittedAt)}`;
      }
    }

    function clearFieldErrors() {
      Object.values(fieldErrors).forEach((node) => node.classList.add('hidden'));
      startError.classList.add('hidden');
    }

    function showFieldErrors(errors) {
      let firstInvalid = null;
      const order = [['fullName', nameInput], ['classroom', classInput], ['studentNumber', numberInput]];
      for (const [field, input] of order) {
        const message = errors[field];
        const node = fieldErrors[field];
        input.setAttribute('aria-invalid', String(Boolean(message)));
        if (message) {
          node.textContent = message;
          node.classList.remove('hidden');
          firstInvalid ??= input;
        }
      }
      firstInvalid?.focus();
    }

    function start() {
      clearFieldErrors();
      [nameInput, classInput, numberInput].forEach((input) => input.setAttribute('aria-invalid', 'false'));

      if (LocalStorageAdapter.loadExamSession()) {
        startError.textContent =
          'มีข้อสอบที่ทำค้างไว้ โปรดกด "ทำต่อ" ด้านบนก่อน (หรือรอจนหมดเวลา) แล้วจึงเริ่มข้อสอบใหม่ได้';
        startError.classList.remove('hidden');
        // A damaged record can never be resumed; starting over is the only way out, so allow it.
        const restorable = TimedAssessment.restore(LocalStorageAdapter.loadExamSession(), now());
        if (restorable.ok) return;
        LocalStorageAdapter.clearExamSession();
        startError.classList.add('hidden');
      }

      try {
        assessment = TimedAssessment.start({
          learner: { fullName: nameInput.value, classroom: classInput.value, studentNumber: numberInput.value },
          seed: createAttemptSeed(),
          now: now()
        });
      } catch (err) {
        if (err instanceof AssessmentInputError) {
          showFieldErrors(err.errors);
        } else {
          console.error('[TimedAssessmentUIAdapter]', err);
          startError.textContent = err.messageTh ?? 'ไม่สามารถเริ่มข้อสอบได้ โปรดลองใหม่อีกครั้ง (ยังไม่ได้เริ่มจับเวลา)';
          startError.classList.remove('hidden');
        }
        assessment = null;
        return;
      }
      saveSession();
      enterRunning();
    }

    // ----------------------------- running view -----------------------------

    function enterRunning() {
      index = 0;
      announced = new Set();
      confirmBox.classList.add('hidden');
      show('running');
      codeText.textContent = `รหัสข้อสอบ ${assessment.examCode} · เลขที่ ${assessment.learner.studentNumber}`;
      refreshRunning({ focusHeading: true });
      startTimer();
    }

    function startTimer() {
      stopTimer();
      tick();
      timerId = setInterval(tick, TIMER_TICK_MS);
    }

    function stopTimer() {
      if (timerId !== null) clearInterval(timerId);
      timerId = null;
    }

    function tick() {
      if (!assessment || !assessment.isInProgress) {
        stopTimer();
        return;
      }
      const current = now();
      if (assessment.autoSubmitIfExpired(current)) {
        concludeAttempt();
        return;
      }
      const left = assessment.remainingSeconds(current);
      timerText.textContent = formatClock(left);
      const urgent = left <= URGENT_SECONDS;
      timerBox.classList.toggle('border-rose-600', urgent);
      timerBox.classList.toggle('bg-rose-50', urgent);
      timerBox.classList.toggle('border-slate-300', !urgent);
      timerBox.classList.toggle('bg-slate-50', !urgent);
      timerUrgent.classList.toggle('hidden', !urgent);
      for (const mark of ANNOUNCE_AT_SECONDS) {
        if (left <= mark && !announced.has(mark)) {
          announced.add(mark);
          announce(mark >= 60 ? `เหลือเวลาไม่เกิน ${mark / 60} นาที` : `เหลือเวลาไม่เกิน ${mark} วินาที`);
        }
      }
    }

    function answeredCount() {
      return assessment.questions.filter((question) => (assessment.answers[question.id] ?? '').trim() !== '').length;
    }

    function renderNavigator() {
      const chips = assessment.questions.map((question, position) => {
        const answered = (assessment.answers[question.id] ?? '').trim() !== '';
        const chip = el(
          'button',
          `${CHIP_BASE} ${answered ? 'bg-blue-100 border-blue-600 text-blue-950' : 'bg-white border-slate-300 text-slate-800'} ${position === index ? 'ring-2 ring-offset-2 ring-blue-600' : ''}`
        );
        chip.type = 'button';
        chip.dataset.questionId = question.id;
        chip.dataset.answered = String(answered);
        chip.setAttribute('aria-label', `ข้อ ${position + 1} ${answered ? 'ตอบแล้ว' : 'ยังไม่ได้ตอบ'}`);
        if (position === index) chip.setAttribute('aria-current', 'step');
        chip.append(el('span', '', String(position + 1)));
        if (answered) chip.append(icon('fa-solid fa-pen text-[10px]'));
        chip.addEventListener('click', () => goTo(position));
        return chip;
      });
      navigator.replaceChildren(...chips);
      progressText.textContent = `ข้อ ${index + 1} จาก ${assessment.questions.length} · ตอบแล้ว ${answeredCount()} ข้อ`;
    }

    function renderQuestion({ focus = false } = {}) {
      const question = assessment.questions[index];
      form = createQuestionForm(question, {
        idPrefix: 'exam-q',
        number: index + 1,
        value: assessment.answers[question.id] ?? '',
        onChange: (value) => {
          if (!assessment.setAnswer(question.id, value, now())) {
            if (!assessment.isInProgress) concludeAttempt();
            return;
          }
          saveSession();
          renderNavigator();
        }
      });

      const prev = el('button', BUTTON_SECONDARY);
      prev.type = 'button';
      prev.id = 'exam-prev';
      prev.append(icon('fa-solid fa-chevron-left'), el('span', '', 'ข้อก่อนหน้า'));
      prev.disabled = index === 0;
      prev.addEventListener('click', () => goTo(index - 1));

      const next = el('button', BUTTON_SECONDARY);
      next.type = 'button';
      next.id = 'exam-next';
      next.append(el('span', '', 'ข้อถัดไป'), icon('fa-solid fa-chevron-right'));
      next.disabled = index === assessment.questions.length - 1;
      next.addEventListener('click', () => goTo(index + 1));

      const actions = el('div', 'flex flex-wrap items-center gap-2');
      actions.append(prev, next);
      panel.replaceChildren(form.root, actions);
      renderMath(panel);
      if (focus) form.heading.focus();
    }

    function refreshRunning({ focusHeading = false } = {}) {
      renderNavigator();
      renderQuestion({ focus: focusHeading });
      tick();
    }

    function goTo(position) {
      if (!assessment.isInProgress || position < 0 || position >= assessment.questions.length) return;
      index = position;
      refreshRunning({ focusHeading: true });
    }

    function openConfirm() {
      const blank = assessment.questions.length - answeredCount();
      confirmText.textContent = blank > 0
        ? `ยังไม่ได้ตอบ ${blank} ข้อ ข้อที่ไม่ได้ตอบจะได้ 0 คะแนน ต้องการส่งข้อสอบหรือไม่ (ส่งแล้วแก้ไขไม่ได้)`
        : 'ตอบครบทุกข้อแล้ว ต้องการส่งข้อสอบหรือไม่ (ส่งแล้วแก้ไขไม่ได้)';
      confirmBox.classList.remove('hidden');
      confirmYes.focus();
    }

    function closeConfirm() {
      confirmBox.classList.add('hidden');
      submitButton.focus();
    }

    function submitNow() {
      if (!assessment.isInProgress) return;
      assessment.submit(now());
      concludeAttempt();
    }

    // ----------------------------- result view -----------------------------

    /** Show the result of an attempt that has just ended (submitted, timed out, or recovered as timed out). */
    function concludeAttempt() {
      stopTimer();
      const record = assessment.toResultRecord();
      const saved = LocalStorageAdapter.saveExamResult(record);
      LocalStorageAdapter.clearExamSession();
      renderResult(saved);
    }

    function finishRecoveredAttempt(recovered) {
      assessment = recovered;
      concludeAttempt();
      resultNotice.textContent =
        'หมดเวลาระหว่างที่คุณไม่ได้อยู่ในหน้านี้ ระบบจึงส่งข้อสอบให้อัตโนมัติด้วยคำตอบที่บันทึกไว้';
      resultNotice.classList.remove('hidden');
    }

    function renderResult(saved) {
      const result = assessment.getResult();
      show('result');
      resultNotice.classList.toggle('hidden', result.status !== ASSESSMENT_STATUS.AUTO_SUBMITTED);
      if (result.status === ASSESSMENT_STATUS.AUTO_SUBMITTED) {
        resultNotice.textContent = 'หมดเวลา 15 นาที ระบบส่งข้อสอบให้อัตโนมัติ ข้อที่ยังไม่ได้ตอบได้ 0 คะแนน';
      }

      const card = el(
        'div',
        `rounded-2xl border-2 p-5 space-y-2 ${result.passed ? 'border-emerald-500 bg-emerald-50' : 'border-rose-400 bg-rose-50'}`
      );
      card.dataset.passed = String(result.passed);
      const verdict = el('div', `flex items-center gap-2 text-lg font-extrabold ${result.passed ? 'text-emerald-900' : 'text-rose-900'}`);
      verdict.append(
        icon(result.passed ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark'),
        el('span', '', result.passed ? 'ผ่านเกณฑ์' : 'ยังไม่ผ่านเกณฑ์')
      );
      const score = el('div', 'text-3xl font-extrabold text-slate-900');
      score.id = 'exam-score';
      score.textContent = `${result.score} / ${result.maxScore} คะแนน`;
      card.append(
        verdict,
        score,
        el('p', 'text-sm text-slate-800', `คิดเป็น ${Math.round(result.percent)}% (เกณฑ์ผ่าน ${EXAM_RULES.passingScore} คะแนน = ${EXAM_RULES.passingPercent}%) · ตอบถูก ${result.correctCount} จาก ${EXAM_RULES.questionCount} ข้อ`),
        el('p', 'text-xs text-slate-700', `${LOCK_TEXT[result.lockReason]} · ใช้เวลา ${formatClock(result.durationSeconds)} นาที · รหัสข้อสอบ ${formatAttemptCode(assessment.seed)}`),
        el(
          'p',
          'text-xs text-slate-700',
          saved
            ? 'บันทึกผลล่าสุดไว้ในเบราว์เซอร์นี้เท่านั้น (Local Storage) ไม่ได้ส่งไปที่ใด'
            : 'ไม่สามารถบันทึกผลในเบราว์เซอร์นี้ได้ (พื้นที่เก็บข้อมูลถูกปิดหรือเต็ม) โปรดจดคะแนนนี้ไว้'
        )
      );
      resultSummary.replaceChildren(card);

      const items = result.items.map((item, position) => {
        const correct = item.isCorrect;
        const entry = el('li', `rounded-2xl border-2 p-4 space-y-3 ${correct ? 'border-emerald-400 bg-white' : 'border-rose-300 bg-white'}`);
        entry.dataset.result = correct ? 'correct' : 'incorrect';
        const head = el('div', 'flex flex-wrap items-center justify-between gap-2');
        const label = el('div', `flex items-center gap-2 font-extrabold ${correct ? 'text-emerald-900' : 'text-rose-900'}`);
        label.append(
          icon(correct ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark'),
          el('span', '', `ข้อ ${position + 1}: ${correct ? 'ถูกต้อง' : item.status === 'blank' ? 'ไม่ได้ตอบ' : 'ไม่ถูกต้อง'}`)
        );
        head.append(label, el('span', 'text-sm font-bold text-slate-800', `${item.score}/${item.maxScore} คะแนน`));

        const stem = el('p', 'text-sm text-slate-900 leading-relaxed', item.question.stemTh);
        const given = el('p', 'text-sm text-slate-800');
        given.textContent = `คำตอบของคุณ: ${describeAnswer(item.question, item.answer)}`;
        const right = el('p', 'text-sm text-slate-900 font-semibold', `คำตอบที่ถูกต้อง: ${describeCorrect(item.question)}`);

        const details = el('details', 'rounded-xl bg-slate-50 border border-slate-200 p-3');
        const body = el('div', 'mt-3');
        body.append(createSolution(item.question));
        details.append(el('summary', 'cursor-pointer text-sm font-bold text-blue-700', 'คำอธิบายและวิธีคิด'), body);
        entry.append(head, stem, given, right, details);
        return entry;
      });
      resultReview.replaceChildren(...items);
      renderMath(resultView);
      q('#exam-result-heading').focus();
      announce(`ส่งข้อสอบแล้ว ได้ ${result.score} จาก ${result.maxScore} คะแนน ${result.passed ? 'ผ่านเกณฑ์' : 'ยังไม่ผ่านเกณฑ์'}`);
    }

    function describeAnswer(question, answer) {
      if (answer.trim() === '') return 'ไม่ได้ตอบ';
      if (question.type === 'choice') {
        const position = question.options.findIndex((option) => option.id === answer);
        return position < 0 ? 'ไม่ได้ตอบ' : `${OPTION_LETTERS[position]}. ${question.options[position].textTh}`;
      }
      return `${answer} ${question.unitLabel}`;
    }

    function describeCorrect(question) {
      if (question.type === 'numeric') return correctAnswerText(question);
      const position = question.options.findIndex((option) => option.id === question.correctOptionId);
      return `${OPTION_LETTERS[position]}. ${question.options[position].textTh}`;
    }

    // ----------------------------- events -----------------------------

    startButton.addEventListener('click', start);
    [nameInput, classInput, numberInput].forEach((input) => {
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          start();
        }
      });
    });
    submitButton.addEventListener('click', openConfirm);
    confirmYes.addEventListener('click', submitNow);
    confirmNo.addEventListener('click', closeConfirm);
    clearResultButton.addEventListener('click', () => {
      LocalStorageAdapter.clearExamResult();
      refreshStartView();
      announce('ลบผลที่บันทึกไว้แล้ว');
    });
    resultAgain.addEventListener('click', () => {
      assessment = null;
      show('start');
      refreshStartView();
      nameInput.focus();
    });

    // Coming back to the tab after a pause: check the deadline at once (timers are throttled in the background).
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') tick();
    });

    // First paint: unfinished attempt? offer it. Storage unusable? say so before anything starts.
    storageWarning.classList.toggle('hidden', storageUsable());
    show('start');
    refreshStartView();

    return { getAssessment: () => assessment };
  }
}

/** Fill every `[data-exam-rule]` slot from `EXAM_RULES`, so the screen can never disagree with the scoring. */
function fillRuleSlots(host) {
  const values = {
    questionCount: EXAM_RULES.questionCount,
    pointsPerQuestion: EXAM_RULES.pointsPerQuestion,
    totalScore: EXAM_RULES.totalScore,
    durationMinutes: EXAM_RULES.durationMinutes,
    passingScore: EXAM_RULES.passingScore,
    passingPercent: EXAM_RULES.passingPercent,
    conceptQuestions: EXAM_RULES.conceptQuestions,
    calculationQuestions: EXAM_RULES.calculationQuestions,
    conceptPercent: EXAM_RULES.conceptPercent,
    calculationPercent: EXAM_RULES.calculationPercent,
    tolerancePercent: EXAM_RULES.tolerancePercent
  };
  host.querySelectorAll('[data-exam-rule]').forEach((node) => {
    const key = node.dataset.examRule;
    if (Object.hasOwn(values, key)) node.textContent = String(values[key]);
  });
}

/** Can this browser store data for this page? (Private modes and full quotas may refuse.) */
function storageUsable() {
  try {
    const key = `${APP_CONFIG.storageKeys.userPreferences}_probe`;
    localStorage.setItem(key, '1');
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
