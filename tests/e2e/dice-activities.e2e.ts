import { beforeEach, describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

import { runConstantActivity, runHalfLifeActivity } from '../../src/application/dice-lab.js';

/**
 * Unit 20.2 — SIM01A (activity 20.1) and SIM01B (activity 20.2) E2E.
 * Plays both activities from the start form to 100% like a learner, opens the teacher mode, and checks
 * the worksheets, the keyboard and the layouts. The passcode belongs to the tests: static-server.mjs
 * serves the bundle with its hash, because the real one must not be written in the repository.
 */

const TEST_PASSCODE = 'e2e-only';
const SET = 5; // room 1, student number 5
const ANSWER = 'คำตอบจากผลการทอดของฉันเอง';

// `browser` is the framework fixture (typed loosely so the helpers stay a few lines).
/* eslint-disable @typescript-eslint/no-explicit-any */
async function open(app: any, browser: any, card: string) {
  await app.open('/');
  await browser.evaluate((id: string) => (window as any).openSimulation(id), card);
  await expect(browser.locator(`#${card}-start`)).toBeVisible();
}

async function start(browser: any, card: string, room = '1', roll = '5') {
  await browser.locator(`#${card}-room`).fill(room);
  await browser.locator(`#${card}-roll`).fill(roll);
  await browser.locator(`#${card}-start`).click();
}

/** Percent shown by the progress bar: 17 after one of the six steps, 83 after five. */
const progress = (browser: any, card: string) =>
  browser.evaluate((id: string) => Number(document.querySelector(`#${id}-progress-track`)!.getAttribute('aria-valuenow')), card);

const tableText = (browser: any, card: string) =>
  browser.evaluate((id: string) => [...document.querySelectorAll(`#${id}-table-body tr`)].map((row) => [...row.children].map((cell) => cell.textContent)), card);

async function enter(browser: any, selector: string, text: string) {
  await browser.locator(selector).fill(text);
  await browser.locator(selector).press('Enter');
}

/** Throws one part of activity 20.2 to the end: the learner types round 1, the page records the rest. */
async function throwPart(browser: any, painted: 1 | 2) {
  const result = runHalfLifeActivity({ faces: 6, painted, setNumber: SET });
  await browser.locator(`#sim01b-boxes [data-box="${painted}"]`).click();
  for (let k = 1; k < result.means.length; k += 1) {
    await browser.locator('#sim01b-throw').click();
    await enter(browser, '#sim01b-count', String(result.rounds[0][k]));
    if (result.rounds[0][k] === 0) break;
  }
  for (const round of [1, 2]) {
    for (let k = 1; k < result.means.length; k += 1) {
      await browser.locator('#sim01b-throw').click();
      if (result.rounds[round][k] === 0) break;
    }
  }
  await expect(browser.locator('#sim01b-throw')).toBeDisabled();
  return result;
}

async function unlock(browser: any, card: string) {
  await browser.locator(`#${card}-teacher-toggle`).click();
  await enter(browser, `#${card}-teacher-pin`, TEST_PASSCODE);
  await expect(browser.locator(`#${card}-demo`)).toBeVisible();
}

describe('Unit 20.2 SIM01A — activity 20.1', () => {
  beforeEach(async ({ app, browser }) => {
    await open(app, browser, 'sim01a');
  });

  test('asks for room and student number first, and explains a wrong one', async ({ browser }) => {
    await expect(browser.locator('#sim01a-work')).toBeHidden();
    await start(browser, 'sim01a', '99', '5');
    await expect(browser.locator('#sim01a-identity-error')).toContainText('ห้อง');
    await expect(browser.locator('#sim01a-work')).toBeHidden();
    await start(browser, 'sim01a');
    await expect(browser.locator('#sim01a-work')).toBeVisible();
    await expect(browser.locator('#sim01a-owner-label')).toContainText('ห้อง 1 เลขที่ 5');
  });

  test('from the first throw to 100%: count, mean, ratio, questions and model answers', async ({ browser }) => {
    await start(browser, 'sim01a');
    const series = runConstantActivity({ faces: 6, painted: 1, setNumber: SET });
    for (const { dice, throws, mean, ratio } of series) {
      await browser.locator(`#sim01a-boxes [data-box="${dice}"]`).click();
      for (const count of throws) {
        await browser.locator('#sim01a-throw').click();
        await enter(browser, '#sim01a-count', String(count));
      }
      await browser.locator(`#sim01a-mean-${dice}`).fill(String(mean));
      await browser.locator(`#sim01a-ratio-${dice}`).fill(ratio.toFixed(2));
      await browser.locator('#sim01a-forms [data-check="row"]').click();
    }
    expect((await tableText(browser, 'sim01a')).map((row: string[]) => row.slice(0, 6).map(Number))).toEqual(series.map(({ dice, throws }) => [dice, ...throws]));
    expect(await progress(browser, 'sim01a')).toBe(83);
    for (const i of [1, 2, 3]) await browser.locator(`#sim01a-answer-${i}`).fill(ANSWER);
    expect(await progress(browser, 'sim01a')).toBe(100);
    await expect(browser.locator('#sim01a-progress-label')).toContainText('100');
    await expect(browser.locator('#sim01a-questions')).not.toContainText('1/6');
    await browser.locator('#sim01a-questions button').nth(1).click();
    await expect(browser.locator('#sim01a-questions')).toContainText('1/6');
  });

  test('a wrong count stays out of the table and the painted dice are marked after the second one', async ({ browser }) => {
    await start(browser, 'sim01a');
    await browser.locator('#sim01a-boxes [data-box="30"]').click();
    await browser.locator('#sim01a-throw').click();
    await enter(browser, '#sim01a-count', '29');
    await expect(browser.locator('#sim01a-feedback')).toContainText('ลองนับใหม่');
    await enter(browser, '#sim01a-count', '29');
    await expect(browser.locator('#sim01a-feedback')).toContainText('ทำเครื่องหมาย');
    expect((await tableText(browser, 'sim01a'))[0][1]).toBe('–');
  });

  test('there is no graph, and starting again asks first', async ({ browser }) => {
    await start(browser, 'sim01a');
    await browser.locator('#sim01a-boxes [data-box="30"]').click();
    await expect(browser.locator('#sim01a-graph-box')).toBeHidden();
    await browser.locator('#sim01a-restart').click();
    await browser.locator('#sim01a-restart-no').click();
    expect(await progress(browser, 'sim01a')).toBe(17);
    await browser.locator('#sim01a-restart').click();
    await browser.locator('#sim01a-restart-yes').click();
    await expect(browser.locator('#sim01a-work')).toBeHidden();
    expect(await progress(browser, 'sim01a')).toBe(0);
  });
});

describe('Unit 20.2 SIM01B — activity 20.2', () => {
  test('from the first throw to 100%: three rounds, means, readings, and the graph only afterwards', async ({ app, browser }) => {
    await open(app, browser, 'sim01b');
    await start(browser, 'sim01b');
    for (const painted of [1, 2] as const) {
      const { means, readings, rounds } = await throwPart(browser, painted);
      const shown = (await tableText(browser, 'sim01b')).map((row: string[]) => row.slice(0, 4).map(Number));
      expect(shown).toEqual(means.map((_: number, k: number) => [k, ...rounds.map((round: number[]) => round[k])]));
      if (painted === 1) await expect(browser.locator('#sim01b-graph-box')).toBeHidden();
      for (const k of [1, 2, 3]) await browser.locator(`#sim01b-mean-${painted}-${k}`).fill(means[k].toFixed(1));
      await browser.locator('#sim01b-forms [data-check="means"]').click();
      for (const { level, throws } of readings) await browser.locator(`#sim01b-reading-${painted}-${level}`).fill((throws + 0.5).toFixed(1));
      if (painted === 1) await expect(browser.locator('#sim01b-graph-box')).toBeHidden();
      await browser.locator('#sim01b-forms [data-check="readings"]').click();
      await expect(browser.locator('#sim01b-graph-box')).toBeVisible();
      await expect(browser.locator('#sim01b-graph-text')).toContainText(`ตอนที่ ${painted}`);
    }
    for (const i of [1, 2, 3]) await browser.locator(`#sim01b-answer-${i}`).fill(ANSWER);
    expect(await progress(browser, 'sim01b')).toBe(100);
    await expect(browser.locator('#sim01b-graph-text')).not.toContainText(/ทฤษฎี|คาดหวัง|0\.693/);
  });
});

describe('Unit 20.2 SIM01A / SIM01B — teacher mode and worksheets', () => {
  test('a wrong passcode is refused; the right one opens both cards; leaving or reloading closes them', async ({ app, browser }) => {
    await open(app, browser, 'sim01a');
    await browser.locator('#sim01a-teacher-toggle').click();
    await enter(browser, '#sim01a-teacher-pin', 'not-the-passcode');
    await expect(browser.locator('#sim01a-teacher-error')).toBeVisible();
    await expect(browser.locator('#sim01a-demo')).toBeHidden();
    await enter(browser, '#sim01a-teacher-pin', TEST_PASSCODE);
    await expect(browser.locator('#sim01a-demo')).toBeVisible();
    await expect(browser.locator('#sim01b-demo')).toBeVisible();
    await browser.locator('#sim01b-demo-exit').click();
    await expect(browser.locator('#sim01a-demo')).toBeHidden();
    await expect(browser.locator('#sim01b-demo')).toBeHidden();
    await unlock(browser, 'sim01b');
    await app.open('/');
    await browser.evaluate(() => (window as any).openSimulation('sim01b'));
    await expect(browser.locator('#sim01b-demo')).toBeHidden();
  });

  test('a demonstration leaves the work of the learner as it was', async ({ app, browser }) => {
    await open(app, browser, 'sim01a');
    await start(browser, 'sim01a');
    await browser.locator('#sim01a-boxes [data-box="30"]').click();
    await browser.locator('#sim01a-throw').click();
    await browser.locator('#sim01a-answer-1').fill(ANSWER);
    const before = await tableText(browser, 'sim01a');
    await unlock(browser, 'sim01a');
    await browser.locator('#sim01a-demo-next').click();
    await browser.locator('#sim01a-throw').click();
    await browser.locator('#sim01a-demo-show').click();
    await expect(browser.locator('#sim01a-feedback')).toContainText(/หงายหน้าแต้มสี \d+ ลูก/);
    await browser.locator('#sim01a-demo-finish').click();
    await browser.locator('#sim01a-line-all').click();
    await expect(browser.locator('#sim01a-line-list li')).toHaveCount(3);
    await browser.locator('#sim01a-demo-exit').click();
    expect(await tableText(browser, 'sim01a')).toEqual(before);
    expect(await progress(browser, 'sim01a')).toBe(17);
    expect(await browser.evaluate(() => document.querySelector<HTMLTextAreaElement>('#sim01a-answer-1')!.value)).toBe(ANSWER);
    await expect(browser.locator('#sim01a-count')).toBeVisible();
  });

  test('the teacher looks up the set of a learner and draws the graph point by point', async ({ app, browser }) => {
    await open(app, browser, 'sim01b');
    await unlock(browser, 'sim01b');
    await browser.locator('#sim01b-demo-room').fill('1');
    await browser.locator('#sim01b-demo-roll').fill('5');
    await browser.locator('#sim01b-demo-inspect').click();
    await expect(browser.locator('#sim01b-demo-owner')).toContainText('ห้อง 1 เลขที่ 5');
    for (let i = 0; i < 6; i += 1) {
      if (await browser.evaluate(() => (document.querySelector('#sim01b-demo-next') as HTMLButtonElement).disabled)) break;
      await browser.locator('#sim01b-demo-next').click();
    }
    const { means } = runHalfLifeActivity({ faces: 6, painted: 2, setNumber: SET });
    expect((await tableText(browser, 'sim01b')).map((row: string[]) => Number(row[4]))).toEqual(means.map((mean: number) => Number(mean.toFixed(1))));
    await expect(browser.locator('#sim01b-graph-box')).toBeVisible();
  });

  test('both worksheets can be downloaded as Word files with a Thai name', async ({ app, browser }) => {
    await open(app, browser, 'sim01a');
    for (const [card, name] of [['sim01a', '20-1'], ['sim01b', '20-2']]) {
      await expect(browser.locator(`#${card}-worksheet`)).toContainText('ดาวน์โหลดใบงานเปล่า (.docx)');
      await expect(browser.locator(`#${card}-worksheet`)).toHaveAttribute('download', new RegExp(`^ใบงานกิจกรรม-${name}-.+\\.docx$`));
      const file = await browser.evaluate(async (id: string) => {
        const response = await fetch(document.querySelector<HTMLAnchorElement>(`#${id}-worksheet`)!.href);
        const bytes = new Uint8Array(await response.arrayBuffer());
        return { status: response.status, size: bytes.length, zip: bytes[0] === 0x50 && bytes[1] === 0x4b };
      }, card);
      expect(file.status).toBe(200);
      expect(file.zip).toBe(true);
      expect(file.size).toBeGreaterThan(8000);
    }
  });

  test('keyboard: Enter starts the activity and records a count without throwing again', async ({ app, browser }) => {
    await open(app, browser, 'sim01a');
    await browser.locator('#sim01a-room').fill('1');
    await enter(browser, '#sim01a-roll', '5');
    await expect(browser.locator('#sim01a-work')).toBeVisible();
    await browser.locator('#sim01a-boxes [data-box="30"]').press('Enter');
    await browser.locator('#sim01a-throw').press('Enter');
    const { throws } = runConstantActivity({ faces: 6, painted: 1, setNumber: SET })[0];
    await enter(browser, '#sim01a-count', String(throws[0]));
    await expect(browser.locator('#sim01a-entry')).toBeHidden();
    expect((await tableText(browser, 'sim01a'))[0].slice(1, 3)).toEqual([String(throws[0]), '–']);
  });

  for (const [width, height] of [[320, 844], [390, 844], [768, 1024], [1280, 800]]) {
    test(`${width}px wide: no sideways scroll; both cards fit, for learner and teacher`, async ({ app, browser }) => {
      await browser.setViewport({ width, height });
      await open(app, browser, 'sim01a');
      await start(browser, 'sim01a');
      await browser.locator('#sim01a-boxes [data-box="30"]').click();
      await browser.locator('#sim01a-throw').click();
      const measure = () => browser.evaluate(() => {
        const outside = [...document.querySelectorAll('#sim01a button, #sim01a input, #sim01a canvas, #sim01a a, #sim01b button, #sim01b input, #sim01b canvas, #sim01b a')]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.left < -1 || r.right > window.innerWidth + 1);
          }).map((el) => el.id || el.textContent);
        const low = [...document.querySelectorAll('#sim01a button, #sim01b button')]
          .filter((el) => el.getBoundingClientRect().height > 0 && el.getBoundingClientRect().height < 43).map((el) => el.id || el.textContent);
        return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, outside, low };
      });
      for (const teacher of [false, true]) {
        if (teacher) {
          await unlock(browser, 'sim01b');
          for (let i = 0; i < 5; i += 1) await browser.locator('#sim01b-demo-next').click();
          await expect(browser.locator('#sim01b-graph-box')).toBeVisible();
        }
        const layout = await measure();
        expect(layout.overflow).toBeLessThanOrEqual(1);
        expect(layout.outside).toEqual([]);
        expect(layout.low).toEqual([]);
      }
    });
  }
});
