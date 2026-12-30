import { beforeEach, describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

/**
 * Unit 20.2 — P03 PRA01 (practice) and EXAM01 (timed practice exam) E2E.
 * Practice: 20 questions in 3 categories, Standard and Random modes, automatic checking with the
 * explanation and method after each answer, retry, and the student-number rules of Random Mode.
 * Exam: warning panel + identity fields, validation next to the fields, the countdown, answering,
 * confirm-and-submit, the result review, the Local Storage record, refresh recovery, a timeout while
 * away, damaged saved data, and the phone / tablet / desktop layouts.
 *
 * The expected answers of random questions are NOT copied from the page: the test imports the same
 * domain modules in the browser and rebuilds the paper from the student number and seed that the
 * page itself shows or stores, then types those answers through the real UI.
 */

const SESSION_KEY = 'u20_2_exam_active_session';
const RESULT_KEY = 'u20_2_exam_latest_result';
const PAPER_MODULE = '/src/application/assessment-bank.js';

// `browser` and `app` are framework fixtures (typed loosely so the helpers stay a few lines).
/* eslint-disable @typescript-eslint/no-explicit-any */

async function freshPage(app: any, browser: any) {
  await app.open('/');
  await browser.evaluate(() => localStorage.clear());
  await app.open('/');
}

async function checkedState(browser: any, selector: string): Promise<boolean> {
  return browser.evaluate((sel: string) => (document.querySelector(sel) as HTMLInputElement).checked, selector);
}

async function disabledState(browser: any, selector: string): Promise<boolean> {
  return browser.evaluate((sel: string) => (document.querySelector(sel) as HTMLButtonElement).disabled, selector);
}

/** "14:05" → 845 */
function clockSeconds(clock: string): number {
  const [m, sec] = clock.split(':').map(Number);
  return m * 60 + sec;
}

async function openSection(browser: any, id: 'practice' | 'exam') {
  await browser.locator(`[data-nav-card="${id}"]`).click();
  await expect(browser.locator(`#sec-${id}`)).toBeVisible();
}

async function text(browser: any, selector: string): Promise<string> {
  return browser.evaluate((sel: string) => document.querySelector(sel)?.textContent ?? '', selector);
}

async function startPractice(browser: any, mode: 'standard' | 'random' = 'standard', studentNumber = '') {
  await openSection(browser, 'practice');
  if (mode === 'random') {
    await browser.locator('#sec-practice input[name="practice-mode"][value="random"]').click();
    await browser.locator('#practice-number').fill(studentNumber);
  }
  await browser.locator('#practice-start').click();
  await expect(browser.locator('#practice-workspace')).toBeVisible();
}

async function gotoQuestion(browser: any, id: string) {
  await browser.locator(`#practice-navigator [data-question-id="${id}"]`).click();
  await expect(browser.locator(`#practice-navigator [data-question-id="${id}"]`)).toHaveAttribute('aria-current', 'step');
}

async function fillExamIdentity(browser: any, name = 'สมชาย ใจดี', classroom = 'ม.6/1', number = '7') {
  await browser.locator('#exam-name').fill(name);
  await browser.locator('#exam-class').fill(classroom);
  await browser.locator('#exam-number').fill(number);
}

async function startExam(browser: any) {
  await openSection(browser, 'exam');
  await fillExamIdentity(browser);
  await browser.locator('#exam-start').click();
  await expect(browser.locator('#exam-running-view')).toBeVisible();
}

/** The correct answers of the paper the page stored for this attempt (rebuilt with the domain modules). */
async function examAnswers(browser: any): Promise<{ id: string; type: string; answer: string }[]> {
  return browser.evaluate(
    async ({ key, path }: { key: string; path: string }) => {
      const record = JSON.parse(localStorage.getItem(key)!);
      const bank = await import(path);
      const paper = bank.buildExamPaper({ studentNumber: record.studentNumber, seed: record.seed });
      return paper.map((q: any) => ({
        id: q.id,
        type: q.type,
        answer: q.type === 'choice' ? q.correctOptionId : String(q.expected)
      }));
    },
    { key: SESSION_KEY, path: PAPER_MODULE }
  );
}

async function answerExamQuestion(browser: any, position: number, item: { type: string; answer: string }, correct = true) {
  await browser.locator(`#exam-navigator button:nth-child(${position + 1})`).click();
  if (item.type === 'choice') {
    const option = correct ? item.answer : item.answer === 'a' ? 'b' : 'a';
    await browser.locator(`#exam-q-option-${option}`).click();
  } else {
    await browser.locator('#exam-q-answer').fill(correct ? item.answer : String(Number(item.answer) * 2));
  }
}

/** Pretend the open attempt started `secondsAgo` seconds ago (keeps the attempt id consistent). */
async function backdateAttempt(browser: any, secondsAgo: number) {
  await browser.evaluate(
    ({ key, secondsAgo }: { key: string; secondsAgo: number }) => {
      const record = JSON.parse(localStorage.getItem(key)!);
      record.startedAt = Date.now() - secondsAgo * 1000;
      record.attemptId = `exam01-${record.seed.toString(16).toUpperCase().padStart(8, '0')}-${record.startedAt.toString(36)}`;
      localStorage.setItem(key, JSON.stringify(record));
    },
    { key: SESSION_KEY, secondsAgo }
  );
}

async function readStored(browser: any, key: string): Promise<any> {
  return browser.evaluate((k: string) => {
    const raw = localStorage.getItem(k);
    return raw === null ? null : JSON.parse(raw);
  }, key);
}

async function installErrorCapture(browser: any) {
  await browser.evaluate(() => {
    const w = window as unknown as { __errors: string[] };
    w.__errors = [];
    window.addEventListener('error', (e) => w.__errors.push(String(e.message)));
    window.addEventListener('unhandledrejection', (e) => w.__errors.push(String(e.reason)));
    const original = console.error;
    console.error = (...args: unknown[]) => {
      w.__errors.push(args.map(String).join(' '));
      original(...args);
    };
  });
}

describe('Unit 20.2 PRA01 — practice (P03)', () => {
  beforeEach(async ({ app, browser }) => {
    await app.open('/');
    await browser.evaluate(() => localStorage.clear());
  });

  test('the Practice page explains the 20 questions and offers Standard and Random modes', async ({ browser }) => {
    await openSection(browser, 'practice');
    await expect(browser.locator('#sec-practice h2')).toContainText('ฝึกทำโจทย์');
    await expect(browser.locator('#practice-setup')).toBeVisible();
    await expect(browser.locator('#practice-workspace')).toBeHidden();
    await expect(browser.locator('#practice-setup')).toContainText('20 ข้อ');
    await expect(browser.locator('#practice-setup')).toContainText('3 หมวด');
    await expect(browser.locator('#practice-setup')).toContainText('±3%');
    await expect(browser.locator('#sec-practice input[name="practice-mode"]')).toHaveCount(2);
    expect(await checkedState(browser, '#sec-practice input[name="practice-mode"][value="standard"]')).toBe(true);
    await expect(browser.locator('#practice-number-field')).toBeHidden();
    await browser.locator('#sec-practice input[name="practice-mode"][value="random"]').click();
    await expect(browser.locator('#practice-number-field')).toBeVisible();
    await browser.locator('#sec-practice input[name="practice-mode"][value="standard"]').click();
    await expect(browser.locator('#practice-number-field')).toBeHidden();
  });

  test('Standard Mode: 20 question chips in three categories, 0 of 20 correct to begin with', async ({ browser }) => {
    await startPractice(browser);
    await expect(browser.locator('#practice-navigator [data-question-id]')).toHaveCount(20);
    await expect(browser.locator('#practice-navigator [role="group"]')).toHaveCount(3);
    await expect(browser.locator('#practice-navigator')).toContainText('หมวด 1');
    await expect(browser.locator('#practice-navigator')).toContainText('หมวด 2');
    await expect(browser.locator('#practice-navigator')).toContainText('หมวด 3');
    await expect(browser.locator('#practice-score')).toContainText('ตอบถูก 0 จาก 20 ข้อ');
    await expect(browser.locator('#practice-mode-label')).toContainText('โหมดมาตรฐาน');
    await expect(browser.locator('#practice-question')).toContainText('ข้อ 1');
    await expect(browser.locator('#practice-q-option-a')).toBeVisible();
    await expect(browser.locator('#practice-new-set')).toBeHidden();
  });

  test('a correct choice answer is checked automatically and shows the explanation', async ({ browser }) => {
    await startPractice(browser);
    await browser.locator('#practice-q-option-b').click();
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-question [data-feedback="correct"]')).toBeVisible();
    await expect(browser.locator('#practice-question [data-feedback]')).toContainText('ถูกต้อง');
    await expect(browser.locator('#practice-question [data-feedback]')).toContainText('คำอธิบาย');
    await expect(browser.locator('#practice-navigator [data-question-id="C1"]')).toHaveAttribute('data-state', 'correct');
    await expect(browser.locator('#practice-score')).toContainText('ตอบถูก 1 จาก 20 ข้อ');
    // Keyboard users land on the result.
    const focused = await browser.evaluate(() => document.activeElement?.getAttribute('data-feedback') ?? '');
    expect(focused).toBe('correct');
  });

  test('a wrong choice answer is marked, explained, and can be retried', async ({ browser }) => {
    await startPractice(browser);
    await gotoQuestion(browser, 'C2');
    await browser.locator('#practice-q-option-a').click();
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-question [data-feedback="incorrect"]')).toBeVisible();
    await expect(browser.locator('#practice-question [data-feedback]')).toContainText('ยังไม่ถูกต้อง');
    await expect(browser.locator('#practice-navigator [data-question-id="C2"]')).toHaveAttribute('data-state', 'incorrect');
    await expect(browser.locator('#practice-score')).toContainText('ตอบถูก 0 จาก 20 ข้อ (ตอบแล้ว 1 ข้อ)');

    await browser.locator('#practice-retry').click();
    await expect(browser.locator('#practice-question [data-feedback]')).toHaveCount(0);
    await expect(browser.locator('#practice-navigator [data-question-id="C2"]')).toHaveAttribute('data-state', 'unanswered');
    await browser.locator('#practice-q-option-c').click();
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-question [data-feedback="correct"]')).toBeVisible();
    await expect(browser.locator('#practice-score')).toContainText('ตอบถูก 1 จาก 20 ข้อ');
  });

  test('a numeric answer is accepted inside ±3% and rejected outside; the method (วิธีคิด) is shown', async ({ browser }) => {
    await startPractice(browser);
    await gotoQuestion(browser, 'N5');
    await expect(browser.locator('#practice-question')).toContainText('ไอโอดีน-126');
    await expect(browser.locator('#practice-question')).toContainText('0.353');
    await expect(browser.locator('#practice-q-unit')).toHaveText('กรัม (g)');
    await expect(browser.locator('#practice-question')).toContainText('±3%');

    // 3.53 is the textbook answer; 3.65 is +3.4%, 3.6 is +2.0%.
    await browser.locator('#practice-q-answer').fill('3.65');
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-question [data-feedback="incorrect"]')).toBeVisible();
    await expect(browser.locator('#practice-question [data-feedback]')).toContainText('คำตอบที่ถูกต้อง');
    await expect(browser.locator('#practice-question [data-feedback]')).toContainText('วิธีคิด');
    await expect(browser.locator('#practice-question [data-feedback] .katex').first()).toBeAttached();
    await expect(browser.locator('#practice-question [data-feedback]')).toContainText('3.43 – 3.63');

    await browser.locator('#practice-retry').click();
    await browser.locator('#practice-q-answer').fill('3.6');
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-question [data-feedback="correct"]')).toBeVisible();
    await expect(browser.locator('#practice-navigator [data-question-id="N5"]')).toHaveAttribute('data-state', 'correct');
  });

  test('an atomic number must be exactly right: 87 is wrong, 86 is right, and ±3% is not mentioned', async ({ browser }) => {
    await startPractice(browser);
    await gotoQuestion(browser, 'N1');
    await expect(browser.locator('#practice-question')).toContainText('คำตอบต้องตรงทุกหลัก');
    await expect(browser.locator('#practice-question')).not.toContainText('±');
    await browser.locator('#practice-q-answer').fill('87');
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-question [data-feedback="incorrect"]')).toBeVisible();
    await expect(browser.locator('#practice-question [data-feedback]')).toContainText('ต้องตรงทุกหลัก');
    await expect(browser.locator('#practice-question [data-feedback]')).not.toContainText('±');
    await browser.locator('#practice-retry').click();
    await browser.locator('#practice-q-answer').fill('86');
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-question [data-feedback="correct"]')).toBeVisible();
  });

  test('typing is forgiving about notation, and unreadable input is a message, not a wrong answer', async ({ browser }) => {
    await startPractice(browser);
    await gotoQuestion(browser, 'N3');
    await browser.locator('#practice-q-answer').fill('4.38e-4 s');
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-q-error')).toBeVisible();
    await expect(browser.locator('#practice-question [data-feedback]')).toHaveCount(0);
    await expect(browser.locator('#practice-navigator [data-question-id="N3"]')).toHaveAttribute('data-state', 'unanswered');

    await browser.locator('#practice-q-answer').fill('4.38×10^-4');
    await browser.locator('#practice-q-answer').press('Enter');
    await expect(browser.locator('#practice-question [data-feedback="correct"]')).toBeVisible();
  });

  test('N8 (end-of-chapter problem 12): the half-life of iodine-131 in days, with a full worked method', async ({ browser }) => {
    await startPractice(browser);
    await gotoQuestion(browser, 'N8');
    await expect(browser.locator('#practice-question')).toContainText('ไอโอดีน-131');
    await expect(browser.locator('#practice-question')).toContainText('86400');
    await browser.locator('#practice-q-answer').fill('8.0');
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-question [data-feedback="correct"]')).toBeVisible();
    await expect(browser.locator('#practice-question [data-feedback]')).toContainText('เปลี่ยนหน่วยเป็นวัน');
    const rendering = await browser.evaluate(() => {
      const root = document.querySelector('#practice-question') as HTMLElement;
      return { errors: root.querySelectorAll('.katex-error').length, raw: /\\\(|\\\[/.test(root.textContent || '') };
    });
    expect(rendering).toEqual({ errors: 0, raw: false });
  });

  test('C7: a four-option question shows ก–ง, rejects a wrong option and explains the correct one', async ({ browser }) => {
    await startPractice(browser);
    await gotoQuestion(browser, 'C7');
    await expect(browser.locator('#practice-question input[type="radio"]')).toHaveCount(4);
    await browser.locator('#practice-q-option-b').click();
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-question [data-feedback="incorrect"]')).toBeVisible();
    await expect(browser.locator('#practice-question [data-feedback]')).toContainText('ง.');
    await expect(browser.locator('#practice-question [data-feedback]')).toContainText('สลายไป 500 000');
    const rendering = await browser.evaluate(() => {
      const root = document.querySelector('#practice-question') as HTMLElement;
      return { errors: root.querySelectorAll('.katex-error').length, raw: /\\\(|\\\[/.test(root.textContent || '') };
    });
    expect(rendering).toEqual({ errors: 0, raw: false });
  });

  test('every question can be answered correctly in Standard Mode (20 of 20) with its explanation', async ({ browser }) => {
    await startPractice(browser);
    const answers: Record<string, string> = await browser.evaluate(async (path: string) => {
      const bank = await import(path);
      return Object.fromEntries(
        bank.buildPracticePaper({ mode: 'standard' }).map((q: any) => [q.id, q.type === 'choice' ? q.correctOptionId : String(q.expected)])
      );
    }, PAPER_MODULE);
    for (const [id, answer] of Object.entries(answers)) {
      await gotoQuestion(browser, id);
      if (/^[a-e]$/.test(answer)) await browser.locator(`#practice-q-option-${answer}`).click();
      else await browser.locator('#practice-q-answer').fill(answer);
      await browser.locator('#practice-check').click();
      await expect(browser.locator('#practice-question [data-feedback="correct"]')).toBeVisible();
    }
    await expect(browser.locator('#practice-score')).toContainText('ตอบถูก 20 จาก 20 ข้อ');
    await expect(browser.locator('#practice-navigator [data-state="correct"]')).toHaveCount(20);
  });

  test('Random Mode asks for a student number from 1 to 40 and rejects anything else', async ({ browser }) => {
    await openSection(browser, 'practice');
    await browser.locator('#sec-practice input[name="practice-mode"][value="random"]').click();
    for (const bad of ['', '0', '41', 'abc', '3.5']) {
      await browser.locator('#practice-number').fill(bad);
      await browser.locator('#practice-start').click();
      await expect(browser.locator('#practice-number-error')).toBeVisible();
      await expect(browser.locator('#practice-number-error')).toContainText('เลขที่');
      await expect(browser.locator('#practice-workspace')).toBeHidden();
    }
    await browser.locator('#practice-number').fill('7');
    await browser.locator('#practice-start').click();
    await expect(browser.locator('#practice-workspace')).toBeVisible();
    await expect(browser.locator('#practice-mode-label')).toContainText('โหมดสุ่มตัวเลข');
    await expect(browser.locator('#practice-mode-label')).toContainText('เลขที่ 7');
    await expect(browser.locator('#practice-mode-label')).toContainText('รหัสชุด');
  });

  test('Random Mode builds the numbers from the student number and the attempt, and the answers match the formulas', async ({ browser }) => {
    await startPractice(browser, 'random', '7');
    await expect(browser.locator('#practice-new-set')).toBeVisible();
    const code = await browser.evaluate(() => /รหัสชุด\s+([0-9A-F]{8})/.exec(document.querySelector('#practice-mode-label')!.textContent!)![1]);
    const seed = parseInt(code, 16);

    await gotoQuestion(browser, 'N2');
    const randomStem = await text(browser, '#practice-q-stem');
    const expected: number = await browser.evaluate(
      async ({ path, seed }: { path: string; seed: number }) => {
        const bank = await import(path);
        return bank.buildQuestion('N2', { mode: 'random', studentNumber: 7, seed }).expected;
      },
      { path: PAPER_MODULE, seed }
    );
    await browser.locator('#practice-q-answer').fill(String(expected));
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-question [data-feedback="correct"]')).toBeVisible();

    // The textbook answer for N2 is not an accepted answer in Random Mode; the stem is not the textbook one.
    await browser.locator('#practice-retry').click();
    await browser.locator('#practice-q-answer').fill('4000');
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-question [data-feedback="incorrect"]')).toBeVisible();

    await browser.locator('#practice-change').click();
    await expect(browser.locator('#practice-setup')).toBeVisible();
    await browser.locator('#sec-practice input[name="practice-mode"][value="standard"]').click();
    await browser.locator('#practice-start').click();
    await expect(browser.locator('#practice-workspace')).toBeVisible();
    await gotoQuestion(browser, 'N2');
    expect(await text(browser, '#practice-q-stem')).not.toBe(randomStem);
  });

  test('"สุ่มชุดใหม่" gives a new attempt code and clears the answers', async ({ browser }) => {
    await startPractice(browser, 'random', '12');
    const read = () => text(browser, '#practice-mode-label');
    const before = await read();
    await browser.locator('#practice-q-option-a').click();
    await browser.locator('#practice-check').click();
    await expect(browser.locator('#practice-score')).toContainText('ตอบแล้ว 1 ข้อ');
    await browser.locator('#practice-new-set').click();
    await expect(browser.locator('#practice-score')).toContainText('ตอบถูก 0 จาก 20 ข้อ (ตอบแล้ว 0 ข้อ)');
    expect(await read()).not.toBe(before);
    expect(await read()).toContain('เลขที่ 12');
  });

  test('practice never stores anything in the browser', async ({ browser }) => {
    await startPractice(browser, 'random', '5');
    await browser.locator('#practice-q-option-b').click();
    await browser.locator('#practice-check').click();
    const keys = await browser.evaluate(() => Object.keys(localStorage));
    expect(keys).toEqual([]);
  });

  test('accessibility basics: named chips, a live status region, labelled fields and a visible keyboard focus path', async ({ browser }) => {
    await openSection(browser, 'practice');
    await expect(browser.locator('label[for="practice-number"]')).toContainText('เลขที่');
    await browser.locator('#practice-start').click();
    await expect(browser.locator('#practice-status')).toHaveAttribute('aria-live', 'polite');
    await expect(browser.locator('#practice-navigator [data-question-id="C1"]')).toHaveAttribute('aria-label', /ข้อ 1 .*/);
    const labels = await browser.evaluate(() =>
      [...document.querySelectorAll('#practice-navigator [data-question-id]')].every((chip) => (chip.getAttribute('aria-label') ?? '').length > 4)
    );
    expect(labels).toBe(true);
    await browser.locator('#practice-next').click();
    await expect(browser.locator('#practice-navigator [data-question-id="C2"]')).toHaveAttribute('aria-current', 'step');
    await browser.locator('#practice-prev').click();
    await expect(browser.locator('#practice-navigator [data-question-id="C1"]')).toHaveAttribute('aria-current', 'step');
    // Phones: a full keyboard where powers of ten are typed, digits only where the answer is a whole number.
    await gotoQuestion(browser, 'N1');
    await expect(browser.locator('#practice-q-answer')).toHaveAttribute('inputmode', 'numeric');
    await gotoQuestion(browser, 'N3');
    await expect(browser.locator('#practice-q-answer')).toHaveAttribute('inputmode', 'text');
  });
});

describe('Unit 20.2 EXAM01 — timed practice exam (P03)', () => {
  beforeEach(async ({ app, browser }) => {
    await freshPage(app, browser);
  });

  test('the start screen states the rules from the config and asks for name, class and number — nothing starts yet', async ({ browser }) => {
    await openSection(browser, 'exam');
    await expect(browser.locator('#exam-start-view')).toBeVisible();
    await expect(browser.locator('#exam-running-view')).toBeHidden();
    await expect(browser.locator('#exam-result-view')).toBeHidden();
    const rule = (name: string) => text(browser, `#exam-start-view [data-exam-rule="${name}"]`);
    expect(await rule('questionCount')).toBe('5');
    expect(await rule('pointsPerQuestion')).toBe('2');
    expect(await rule('totalScore')).toBe('10');
    expect(await rule('durationMinutes')).toBe('15');
    expect(await rule('passingScore')).toBe('6');
    expect(await rule('passingPercent')).toBe('60');
    expect(await rule('conceptPercent')).toBe('60');
    expect(await rule('calculationPercent')).toBe('40');
    expect(await rule('tolerancePercent')).toBe('3');
    await expect(browser.locator('#exam-start-view')).toContainText('Local Storage');
    await expect(browser.locator('label[for="exam-name"]')).toContainText('ชื่อ-นามสกุล');
    await expect(browser.locator('label[for="exam-class"]')).toContainText('ชั้น/ห้อง');
    await expect(browser.locator('label[for="exam-number"]')).toContainText('เลขที่');
    expect(await readStored(browser, SESSION_KEY)).toBeNull();
    expect(await readStored(browser, RESULT_KEY)).toBeNull();
  });

  test('order on the start screen: warning panel, then the identity fields, then back and start buttons', async ({ browser }) => {
    await openSection(browser, 'exam');
    const tops = await browser.evaluate(() => {
      const top = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().top;
      const warning = [...document.querySelectorAll('#exam-start-view div')].find((d) => d.textContent?.trim().startsWith('อ่านก่อนเริ่มสอบ'))!;
      return {
        warning: warning.getBoundingClientRect().top,
        name: top('#exam-name'),
        number: top('#exam-number'),
        start: top('#exam-start')
      };
    });
    expect(tops.warning).toBeLessThan(tops.name);
    expect(tops.name).toBeLessThan(tops.start);
    expect(tops.number).toBeLessThan(tops.start);
  });

  test('empty or invalid details are rejected next to each field, the clock does not start and nothing is stored', async ({ browser }) => {
    await openSection(browser, 'exam');
    await browser.locator('#exam-start').click();
    await expect(browser.locator('#exam-name-error')).toBeVisible();
    await expect(browser.locator('#exam-class-error')).toBeVisible();
    await expect(browser.locator('#exam-number-error')).toBeVisible();
    await expect(browser.locator('#exam-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(browser.locator('#exam-running-view')).toBeHidden();

    await fillExamIdentity(browser, 'สมชาย ใจดี', 'ม.6/1', '41');
    await browser.locator('#exam-start').click();
    await expect(browser.locator('#exam-number-error')).toContainText('1 ถึง 40');
    await expect(browser.locator('#exam-name-error')).toBeHidden();
    await expect(browser.locator('#exam-class-error')).toBeHidden();
    await expect(browser.locator('#exam-running-view')).toBeHidden();
    expect(await readStored(browser, SESSION_KEY)).toBeNull();
  });

  test('starting begins a 15-minute countdown with 5 questions and saves the open attempt', async ({ browser }) => {
    await startExam(browser);
    await expect(browser.locator('#exam-navigator button')).toHaveCount(5);
    await expect(browser.locator('#exam-progress')).toContainText('ข้อ 1 จาก 5');
    await expect(browser.locator('#exam-code')).toContainText('รหัสข้อสอบ');
    await expect(browser.locator('#exam-code')).toContainText('เลขที่ 7');
    const timer = await text(browser, '#exam-timer');
    expect(timer).toMatch(/^(15:00|14:5\d)$/);
    const record = await readStored(browser, SESSION_KEY);
    expect(record).not.toBeNull();
    expect(record.examId).toBe('EXAM01');
    expect(record.timeLimitSeconds).toBe(900);
    expect(record.studentNumber).toBe(7);
    expect(record.learner).toEqual({ fullName: 'สมชาย ใจดี', classroom: 'ม.6/1' });
    expect(record.questionIds).toHaveLength(5);
    // 3 multiple-choice questions then 2 numeric ones.
    const kinds = await browser.evaluate(async ({ path, key }: { path: string; key: string }) => {
      const r = JSON.parse(localStorage.getItem(key)!);
      const bank = await import(path);
      return bank.buildExamPaper({ studentNumber: r.studentNumber, seed: r.seed }).map((q: any) => q.type);
    }, { path: PAPER_MODULE, key: SESSION_KEY });
    expect(kinds).toEqual(['choice', 'choice', 'choice', 'numeric', 'numeric']);
  });

  test('the countdown goes down, and answers are saved to Local Storage as you go', async ({ browser }) => {
    await startExam(browser);
    const first = clockSeconds(await text(browser, '#exam-timer'));
    await browser.evaluate(() => new Promise((resolve) => setTimeout(resolve, 2200)));
    const second = clockSeconds(await text(browser, '#exam-timer'));
    expect(second).toBeLessThan(first);
    expect(first - second).toBeLessThanOrEqual(4);

    const answers = await examAnswers(browser);
    await answerExamQuestion(browser, 0, answers[0]);
    await expect(browser.locator('#exam-progress')).toContainText('ตอบแล้ว 1 ข้อ');
    const afterAnswer = await readStored(browser, SESSION_KEY);
    expect(afterAnswer.answers[answers[0].id]).toBe(answers[0].answer);
    await expect(browser.locator('#exam-navigator button:nth-child(1)')).toHaveAttribute('data-answered', 'true');
    await expect(browser.locator('#exam-navigator button:nth-child(2)')).toHaveAttribute('data-answered', 'false');
  });

  test('a full correct attempt scores 10 of 10, passes, saves the result locally and clears the open attempt', async ({ browser }) => {
    await startExam(browser);
    const answers = await examAnswers(browser);
    for (const [i, item] of answers.entries()) await answerExamQuestion(browser, i, item);
    await expect(browser.locator('#exam-progress')).toContainText('ตอบแล้ว 5 ข้อ');

    await browser.locator('#exam-submit').click();
    await expect(browser.locator('#exam-confirm')).toBeVisible();
    await expect(browser.locator('#exam-confirm-text')).toContainText('ตอบครบทุกข้อแล้ว');
    await browser.locator('#exam-confirm-yes').click();

    await expect(browser.locator('#exam-result-view')).toBeVisible();
    await expect(browser.locator('#exam-running-view')).toBeHidden();
    await expect(browser.locator('#exam-score')).toHaveText('10 / 10 คะแนน');
    await expect(browser.locator('#exam-result-summary [data-passed="true"]')).toBeVisible();
    await expect(browser.locator('#exam-result-summary')).toContainText('ผ่านเกณฑ์');
    await expect(browser.locator('#exam-result-summary')).toContainText('Local Storage');
    await expect(browser.locator('#exam-result-review li[data-result="correct"]')).toHaveCount(5);
    await expect(browser.locator('#exam-result-review')).toContainText('คำอธิบายและวิธีคิด');

    expect(await readStored(browser, SESSION_KEY)).toBeNull();
    const saved = await readStored(browser, RESULT_KEY);
    expect(saved.score).toBe(10);
    expect(saved.maxScore).toBe(10);
    expect(saved.status).toBe('submitted');
    expect(saved.syncStatus).toBe('local-only');
    expect(saved.lockReason).toBe('not-applicable');
    expect(saved.learner).toEqual({ fullName: 'สมชาย ใจดี', classroom: 'ม.6/1', studentNumber: 7 });
    expect(saved.answers).toHaveLength(5);
    expect(saved.exam.timeLimitSeconds).toBe(900);
  });

  test('the pass line is 6 of 10: three right (and two wrong) passes with 6 points', async ({ browser }) => {
    await startExam(browser);
    const answers = await examAnswers(browser);
    for (const [i, item] of answers.entries()) await answerExamQuestion(browser, i, item, i < 3);
    await browser.locator('#exam-submit').click();
    await browser.locator('#exam-confirm-yes').click();
    await expect(browser.locator('#exam-score')).toHaveText('6 / 10 คะแนน');
    await expect(browser.locator('#exam-result-summary [data-passed="true"]')).toBeVisible();
    await expect(browser.locator('#exam-result-review li[data-result="incorrect"]')).toHaveCount(2);
    await expect(browser.locator('#exam-result-review li[data-result="incorrect"]').first()).toContainText('คำตอบที่ถูกต้อง');
  });

  test('submitting with blank answers asks first; "กลับไปทำต่อ" keeps going; all blank is 0 of 10 and not passed', async ({ browser }) => {
    await startExam(browser);
    await browser.locator('#exam-submit').click();
    await expect(browser.locator('#exam-confirm-text')).toContainText('ยังไม่ได้ตอบ 5 ข้อ');
    await browser.locator('#exam-confirm-no').click();
    await expect(browser.locator('#exam-confirm')).toBeHidden();
    await expect(browser.locator('#exam-running-view')).toBeVisible();
    expect(await readStored(browser, SESSION_KEY)).not.toBeNull();

    await browser.locator('#exam-submit').click();
    await browser.locator('#exam-confirm-yes').click();
    await expect(browser.locator('#exam-score')).toHaveText('0 / 10 คะแนน');
    await expect(browser.locator('#exam-result-summary [data-passed="false"]')).toBeVisible();
    await expect(browser.locator('#exam-result-summary')).toContainText('ยังไม่ผ่านเกณฑ์');
  });

  test('the latest result is offered on the start screen and can be deleted', async ({ browser }) => {
    await startExam(browser);
    await browser.locator('#exam-submit').click();
    await browser.locator('#exam-confirm-yes').click();
    await browser.locator('#exam-again').click();
    await expect(browser.locator('#exam-start-view')).toBeVisible();
    await expect(browser.locator('#exam-last-result')).toBeVisible();
    await expect(browser.locator('#exam-last-result-text')).toContainText('0/10');
    await expect(browser.locator('#exam-last-result-text')).toContainText('สมชาย ใจดี');
    await browser.locator('#exam-clear-result').click();
    await expect(browser.locator('#exam-last-result')).toBeHidden();
    expect(await readStored(browser, RESULT_KEY)).toBeNull();
  });

  test('refresh: the attempt is offered for resuming with its answers, and the clock keeps the ORIGINAL start (no extra time)', async ({ app, browser }) => {
    await startExam(browser);
    const answers = await examAnswers(browser);
    await answerExamQuestion(browser, 0, answers[0]);
    await backdateAttempt(browser, 10 * 60); // pretend 10 minutes have passed

    await app.open('/');
    await openSection(browser, 'exam');
    await expect(browser.locator('#exam-recovery')).toBeVisible();
    await expect(browser.locator('#exam-recovery-text')).toContainText('สมชาย ใจดี');
    expect(await text(browser, '#exam-recovery-text')).toMatch(/0[45]:\d\d/);
    await expect(browser.locator('#exam-running-view')).toBeHidden();
    await browser.locator('#exam-resume').click();
    await expect(browser.locator('#exam-running-view')).toBeVisible();
    expect(await text(browser, '#exam-timer')).toMatch(/^0[45]:\d\d$/);
    await expect(browser.locator('#exam-progress')).toContainText('ตอบแล้ว 1 ข้อ');
    await expect(browser.locator('#exam-navigator button:nth-child(1)')).toHaveAttribute('data-answered', 'true');
    // The saved start time is still the original one.
    expect((await readStored(browser, SESSION_KEY)).startedAt).toBeLessThan(Date.now() - 9 * 60 * 1000);
  });

  test('a refresh with an open attempt does not allow a second attempt to start on top of it', async ({ app, browser }) => {
    await startExam(browser);
    await app.open('/');
    await openSection(browser, 'exam');
    await expect(browser.locator('#exam-recovery')).toBeVisible();
    await fillExamIdentity(browser, 'คนอื่น ทดสอบ', 'ม.6/2', '9');
    await browser.locator('#exam-start').click();
    await expect(browser.locator('#exam-start-error')).toBeVisible();
    await expect(browser.locator('#exam-running-view')).toBeHidden();
    expect((await readStored(browser, SESSION_KEY)).studentNumber).toBe(7);
  });

  test('time up while away: the saved attempt is submitted automatically as a timeout', async ({ app, browser }) => {
    await startExam(browser);
    const answers = await examAnswers(browser);
    await answerExamQuestion(browser, 0, answers[0]);
    await backdateAttempt(browser, 20 * 60);

    await app.open('/');
    await openSection(browser, 'exam');
    await expect(browser.locator('#exam-result-view')).toBeVisible();
    await expect(browser.locator('#exam-result-notice')).toContainText('หมดเวลา');
    await expect(browser.locator('#exam-score')).toHaveText('2 / 10 คะแนน');
    expect(await readStored(browser, SESSION_KEY)).toBeNull();
    const saved = await readStored(browser, RESULT_KEY);
    expect(saved.status).toBe('auto-submitted');
    expect(saved.lockReason).toBe('timeout');
    expect(saved.recoveryAction).toBe('submit-expired');
    expect(saved.durationSeconds).toBe(900);
    expect(saved.score).toBe(2);
  });

  test('time up while the page is open: the exam submits itself when the countdown reaches zero', async ({ app, browser }) => {
    await startExam(browser);
    await backdateAttempt(browser, 15 * 60 - 4); // 4 seconds left
    await app.open('/');
    await openSection(browser, 'exam');
    await expect(browser.locator('#exam-recovery')).toBeVisible();
    await browser.locator('#exam-resume').click();
    await expect(browser.locator('#exam-result-view')).toBeVisible();
    await expect(browser.locator('#exam-result-notice')).toContainText('หมดเวลา');
    await expect(browser.locator('#exam-score')).toHaveText('0 / 10 คะแนน');
    const saved = await readStored(browser, RESULT_KEY);
    expect(saved.status).toBe('auto-submitted');
    expect(saved.lockReason).toBe('timeout');
    expect(saved.durationSeconds).toBe(900);
  });

  test('damaged saved data is explained, cannot be resumed, and does not block a new attempt', async ({ app, browser }) => {
    await browser.evaluate((key: string) => localStorage.setItem(key, '{"version":1,"examId":"EXAM01","seed":"nope"}'), SESSION_KEY);
    await app.open('/');
    await openSection(browser, 'exam');
    await expect(browser.locator('#exam-recovery')).toBeVisible();
    await expect(browser.locator('#exam-recovery-text')).toContainText('ไม่สามารถทำต่อได้');
    expect(await disabledState(browser, '#exam-resume')).toBe(true);
    await fillExamIdentity(browser);
    await browser.locator('#exam-start').click();
    await expect(browser.locator('#exam-running-view')).toBeVisible();
    expect((await readStored(browser, SESSION_KEY)).examId).toBe('EXAM01');
  });

  test('the timer keeps running while another section is open', async ({ browser }) => {
    await startExam(browser);
    await browser.locator('#btn-header-home').click();
    await expect(browser.locator('#sec-exam')).toBeHidden();
    await browser.locator('[data-nav-card="exam"]').click();
    await expect(browser.locator('#exam-running-view')).toBeVisible();
    expect(await text(browser, '#exam-timer')).toMatch(/^(15:00|14:\d\d)$/);
  });

  test('accessibility basics: timer role, live status, labelled answer fields and named question buttons', async ({ browser }) => {
    await startExam(browser);
    await expect(browser.locator('#exam-timer')).toHaveAttribute('role', 'timer');
    await expect(browser.locator('#exam-status')).toHaveAttribute('aria-live', 'polite');
    await expect(browser.locator('#exam-navigator button:nth-child(1)')).toHaveAttribute('aria-label', /ข้อ 1 .*/);
    await expect(browser.locator('#exam-navigator button:nth-child(1)')).toHaveAttribute('aria-current', 'step');
    await browser.locator('#exam-navigator button:nth-child(4)').click();
    await expect(browser.locator('label[for="exam-q-answer"]')).toContainText('คำตอบ');
    await browser.locator('#exam-next').click();
    await expect(browser.locator('#exam-progress')).toContainText('ข้อ 5 จาก 5');
    await browser.locator('#exam-prev').click();
    await expect(browser.locator('#exam-progress')).toContainText('ข้อ 4 จาก 5');
  });

  test('no console errors through practice and a whole exam, including resizing', async ({ app, browser }) => {
    await installErrorCapture(browser);
    await startPractice(browser, 'random', '3');
    await browser.locator('#practice-q-option-b').click();
    await browser.locator('#practice-check').click();
    await gotoQuestion(browser, 'N2');
    await browser.locator('#practice-q-answer').fill('1');
    await browser.locator('#practice-check').click();
    await browser.locator('#practice-new-set').click();
    await browser.locator('#btn-header-home').click();

    await startExam(browser);
    const answers = await examAnswers(browser);
    for (const [i, item] of answers.entries()) await answerExamQuestion(browser, i, item, i % 2 === 0);
    await browser.setViewport({ width: 360, height: 780 });
    await browser.setViewport({ width: 1280, height: 800 });
    await browser.locator('#exam-submit').click();
    await browser.locator('#exam-confirm-yes').click();
    await expect(browser.locator('#exam-result-view')).toBeVisible();
    const errors = await browser.evaluate(() => (window as unknown as { __errors: string[] }).__errors);
    expect(errors).toEqual([]);
  });
});

for (const [width, height] of [[320, 844], [390, 844], [768, 1024], [1280, 800]]) {
  describe(`Unit 20.2 P03 layout at ${width}px`, () => {
    test('practice and exam screens fit the screen: no sideways scroll, touch-sized controls', async ({ app, browser }) => {
      await browser.setViewport({ width, height });
      await freshPage(app, browser);

      const openFromMenu = async (target: string) => {
        if (width < 768) {
          await browser.locator('#btn-mobile-menu').click();
          await browser.locator(`#mobile-menu [data-nav-target="${target}"]`).click();
        } else {
          await browser.locator('#btn-header-home').click();
          await browser.locator(`[data-nav-card="${target}"]`).click();
        }
      };
      const layout = (selectors: string[]) =>
        browser.evaluate((list: string[]) => {
          const inside = (selector: string) => {
            const rect = document.querySelector(selector)!.getBoundingClientRect();
            return rect.left >= -1 && rect.right <= window.innerWidth + 1 && rect.width > 20;
          };
          const tall = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().height >= 43;
          return {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            inside: list.every(inside),
            tall: list.every(tall)
          };
        }, selectors);

      await openFromMenu('practice');
      let result = await layout(['#practice-start', '#practice-setup']);
      expect(result.overflow).toBeLessThanOrEqual(1);
      expect(result.inside).toBe(true);
      expect(result.tall).toBe(true);
      await browser.locator('#practice-start').click();
      await gotoQuestion(browser, 'N1');
      await browser.locator('#practice-q-answer').fill('92');
      await browser.locator('#practice-check').click();
      await expect(browser.locator('#practice-question [data-feedback]')).toBeVisible();
      result = await layout(['#practice-q-answer', '#practice-retry', '#practice-navigator [data-question-id="C1"]', '#practice-question']);
      expect(result.overflow).toBeLessThanOrEqual(1);
      expect(result.inside).toBe(true);

      await openFromMenu('exam');
      result = await layout(['#exam-name', '#exam-class', '#exam-number', '#exam-start']);
      expect(result.overflow).toBeLessThanOrEqual(1);
      expect(result.inside).toBe(true);
      expect(result.tall).toBe(true);
      await fillExamIdentity(browser);
      await browser.locator('#exam-start').click();
      await expect(browser.locator('#exam-running-view')).toBeVisible();
      const answers = await examAnswers(browser);
      await answerExamQuestion(browser, 3, answers[3]);
      result = await layout(['#exam-timer-box', '#exam-navigator button:nth-child(1)', '#exam-question', '#exam-submit', '#exam-q-answer']);
      expect(result.overflow).toBeLessThanOrEqual(1);
      expect(result.inside).toBe(true);
      await browser.locator('#exam-submit').click();
      await browser.locator('#exam-confirm-yes').click();
      await expect(browser.locator('#exam-result-view')).toBeVisible();
      result = await layout(['#exam-result-summary', '#exam-result-review']);
      expect(result.overflow).toBeLessThanOrEqual(1);
      expect(result.inside).toBe(true);
    });
  });
}
