import { beforeEach, describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

/**
 * Unit 20.2 — SIM01 free exploration E2E (the activities are covered by dice-activities.e2e.ts).
 * Covers both ways of throwing, the dice and painted faces, throwing again, Reset, the record
 * table, that nothing theoretical is shown (decision R2-D02), accessibility basics and the layouts.
 */

// `browser` is the framework fixture (typed loosely so the helpers stay a few lines).
/* eslint-disable @typescript-eslint/no-explicit-any */
async function openSimulations(browser: any) {
  await browser.locator('[data-nav-card="simulations"]').click();
  await expect(browser.locator('#sec-simulations')).toBeVisible();
  await expect(browser.locator('#sim01-canvas')).toBeHidden();
  await browser.locator('#sim01-details > summary').click();
  await expect(browser.locator('#sim01-canvas')).toBeVisible();
}

/** A fingerprint of the pixels on the canvas: it must change when the picture changes. */
async function canvasFingerprint(browser: any): Promise<number> {
  return browser.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#sim01-canvas')!;
    const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    let hash = 2166136261;
    for (let i = 0; i < data.length; i += 97) hash = Math.imul(hash ^ data[i], 16777619) >>> 0;
    return hash;
  });
}

const value = (name: string) => `#sim01 [data-sim01-value="${name}"]`;
const radio = (name: string, v: string) => `#sim01 input[name="sim01-${name}"][value="${v}"]`;
const rows = '#sim01-table-body tr';

/** The numbers of the record table, row by row. */
async function tableNumbers(browser: any): Promise<number[][]> {
  return browser.evaluate(() => [...document.querySelectorAll('#sim01-table-body tr')].map((row) => [...row.children].map((cell) => Number(cell.textContent))));
}

describe('Unit 20.2 SIM01 — free exploration', () => {
  beforeEach(async ({ app }) => {
    await app.open('/');
  });

  test('opens on activity 20.1: 30, 40 and 50 dice, five throws each, with mean and ratio', async ({ browser }) => {
    await openSimulations(browser);
    await expect(browser.locator(rows)).toHaveCount(3);
    await expect(browser.locator('#sim01-set')).toHaveText('1');
    const numbers = await tableNumbers(browser);
    expect(numbers.map((row) => row[0])).toEqual([30, 40, 50]);
    for (const [dice, a, b, c, d, e, mean, ratio] of numbers) {
      const average = (a + b + c + d + e) / 5;
      expect(Math.abs(mean - average)).toBeLessThanOrEqual(0.051);
      expect(Math.abs(ratio - average / dice)).toBeLessThanOrEqual(0.0051);
    }
    await expect(browser.locator(value('n30'))).toContainText(`ครั้งที่ 1: ${numbers[0][1]} ลูก`);
  });

  test('activity 20.2: 40 dice, three rounds, down to 3 or fewer, read at 20, 10 and 5 dice', async ({ browser }) => {
    await openSimulations(browser);
    const before = await canvasFingerprint(browser);
    await browser.locator(radio('mode', 'half-life')).click();
    expect(await canvasFingerprint(browser)).not.toBe(before);
    const numbers = await tableNumbers(browser);
    expect(numbers[0]).toEqual([0, 40, 40, 40, 40]);
    const last = numbers[numbers.length - 1];
    for (const left of last.slice(1, 4)) expect(left).toBeLessThanOrEqual(3);
    for (const [k, r1, r2, r3, mean] of numbers) {
      expect(Math.abs(mean - (r1 + r2 + r3) / 3)).toBeLessThanOrEqual(0.051);
      expect(numbers[k][0]).toBe(k);
    }
    for (const key of ['r20', 'r10', 'r5']) await expect(browser.locator(value(key))).toHaveText(/^ครั้งที่ \d+\.\d$/);
  });

  test('"ทอดใหม่" gives a new set with other results; Reset returns to the first set and picture', async ({ browser }) => {
    await openSimulations(browser);
    const first = await tableNumbers(browser);
    const picture = await canvasFingerprint(browser);
    await browser.locator('#sim01-throw-again').click();
    await expect(browser.locator('#sim01-set')).toHaveText('2');
    expect(await tableNumbers(browser)).not.toEqual(first);
    await browser.locator(radio('faces', '20')).click();
    await browser.locator(radio('painted', '2')).click();
    await expect(browser.locator('#sim01-summary')).toContainText('ลูกเหลี่ยม 20 หน้า แต้มสี 2 หน้า');
    await browser.locator('#sim01-reset').click();
    await expect(browser.locator('#sim01-set')).toHaveText('1');
    expect(await tableNumbers(browser)).toEqual(first);
    expect(await canvasFingerprint(browser)).toBe(picture);
  });

  test('keyboard: the slider moves from throw to throw and announces it', async ({ browser }) => {
    await openSimulations(browser);
    const numbers = await tableNumbers(browser);
    await browser.locator('#sim01-throw').focus();
    await browser.locator('#sim01-throw').press('End');
    await expect(browser.locator('#sim01-throw')).toHaveAttribute('aria-valuetext', 'ครั้งที่ 5');
    await expect(browser.locator(value('n50'))).toContainText(`ครั้งที่ 5: ${numbers[2][5]} ลูก`);
    await browser.locator('#sim01-throw').press('ArrowLeft');
    await expect(browser.locator('#sim01-throw')).toHaveAttribute('aria-valuetext', 'ครั้งที่ 4');
  });

  test('shows thrown results only: no theoretical line, expected value or 0.693 (R2-D02)', async ({ browser }) => {
    await openSimulations(browser);
    for (const mode of ['constant', 'half-life']) {
      await browser.locator(radio('mode', mode)).click();
      await expect(browser.locator('#sim01-summary')).not.toContainText(/ทฤษฎี|คาดหวัง|0\.693/);
      await expect(browser.locator('#sim01-table-body')).not.toContainText(/ทฤษฎี|คาดหวัง/);
    }
  });

  test('accessibility basics: live summary, canvas text alternative, labelled slider and table headers', async ({ browser }) => {
    await openSimulations(browser);
    await expect(browser.locator('#sim01-summary')).toHaveAttribute('role', 'status');
    await expect(browser.locator('#sim01-canvas')).toHaveAttribute('aria-label', /ชุดที่ 1/);
    await expect(browser.locator('label[for="sim01-throw"]')).toBeVisible();
    await expect(browser.locator('#sim01 table[data-table="sim01"] thead th[scope="col"]')).toHaveCount(8);
  });

  for (const [width, height] of [[320, 844], [390, 844], [768, 1024], [1280, 800]]) {
    test(`${width}px wide: no sideways scroll; canvas and controls fit`, async ({ app, browser }) => {
      await browser.setViewport({ width, height });
      await app.open('/');
      if (width < 768) {
        await browser.locator('#btn-mobile-menu').click();
        await browser.locator('#mobile-menu [data-nav-target="simulations"]').click();
      } else {
        await browser.locator('[data-nav-card="simulations"]').click();
      }
      await browser.locator('#sim01-details > summary').click();
      await expect(browser.locator('#sim01-canvas')).toBeVisible();
      await browser.locator(radio('mode', 'half-life')).click();
      const layout = await browser.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>('#sim01-canvas')!;
        const inside = (el: Element) => {
          const r = el.getBoundingClientRect();
          return r.width === 0 || (r.left >= -1 && r.right <= window.innerWidth + 1);
        };
        const items = '#sim01-canvas, #sim01-throw, #sim01-throw-again, #sim01-reset, #sim01 label, #sim01 [data-sim01-value]';
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          sharp: Math.abs(canvas.width / (window.devicePixelRatio || 1) - canvas.getBoundingClientRect().width) <= 1,
          inside: [...document.querySelectorAll(items)].every(inside),
          resetHeight: document.querySelector('#sim01-reset')!.getBoundingClientRect().height
        };
      });
      expect(layout.overflow).toBeLessThanOrEqual(1);
      expect(layout.sharp).toBe(true);
      expect(layout.inside).toBe(true);
      expect(layout.resetHeight).toBeGreaterThanOrEqual(43);
    });
  }
});
