import { beforeEach, describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

/**
 * Unit 20.2 — INFO01 "decay curve and half-life" E2E.
 * Covers iodine-131 on load, the ten isotopes of table 20.5 and element X, the time slider (keyboard),
 * choosing a time on the graph, N / A / m, Reset, the way in, accessibility basics and the layouts.
 */

// `browser` is the framework fixture (typed loosely so the helpers stay a few lines).
/* eslint-disable @typescript-eslint/no-explicit-any */
async function openSimulations(browser: any) {
  await browser.locator('[data-nav-card="simulations"]').click();
  await expect(browser.locator('#sec-simulations')).toBeVisible();
  await expect(browser.locator('#info01-canvas')).toBeAttached();
}

/** A fingerprint of the pixels on the canvas: it must change when the picture changes. */
async function canvasFingerprint(browser: any): Promise<number> {
  return browser.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#info01-canvas')!;
    const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    let hash = 2166136261;
    for (let i = 0; i < data.length; i += 97) hash = Math.imul(hash ^ data[i], 16777619) >>> 0;
    return hash;
  });
}

const TIME = '#info01-time';
const value = (name: string) => `#info01 [data-info01-value="${name}"]`;
const isotope = (id: string) => `#info01-isotopes input[value="${id}"]`;

describe('Unit 20.2 INFO01 — decay curve and half-life', () => {
  beforeEach(async ({ app }) => {
    await app.open('/');
  });

  test('opens on iodine-131 after one half-life: 8 days, one half left', async ({ browser }) => {
    await openSimulations(browser);
    await expect(browser.locator('#info01-isotopes input[type="radio"]')).toHaveCount(11);
    await expect(browser.locator(value('name'))).toHaveText('ไอโอดีน-131');
    await expect(browser.locator(value('halfLife'))).toHaveText('8 วัน');
    await expect(browser.locator(value('lambda'))).toHaveText('0.0866 ต่อวัน');
    await expect(browser.locator(value('ratio'))).toHaveText('0.500');
    await expect(browser.locator('#info01-custom')).toBeHidden();
  });

  test('keyboard: 0 half-lives leave everything, 5 half-lives leave 1/32 (not nothing)', async ({ browser }) => {
    await openSimulations(browser);
    const initial = await canvasFingerprint(browser);
    await browser.locator(TIME).focus();
    await browser.locator(TIME).press('Home');
    await expect(browser.locator(value('ratio'))).toHaveText('1');
    expect(await canvasFingerprint(browser)).not.toBe(initial);
    await browser.locator(TIME).press('End');
    await expect(browser.locator(value('time'))).toHaveText('40 วัน');
    await expect(browser.locator(value('ratio'))).toHaveText('0.0313');
    await expect(browser.locator(TIME)).toHaveAttribute('aria-valuetext', '40 วัน หรือ 5 เท่าของครึ่งชีวิต');
  });

  test('other isotopes keep the number of half-lives and change the time scale', async ({ browser }) => {
    await openSimulations(browser);
    const expected: Record<string, string> = { 'C-14': '5730 ปี', 'Po-194': '0.392 วินาที', 'U-235': '7.1 × 10⁸ ปี', 'K-40': '1.3 × 10⁹ ปี' };
    for (const [id, halfLife] of Object.entries(expected)) {
      await browser.locator(isotope(id)).click();
      await expect(browser.locator(value('halfLife'))).toHaveText(halfLife);
      await expect(browser.locator(value('time'))).toHaveText(halfLife);
      await expect(browser.locator(value('ratio'))).toHaveText('0.500');
    }
  });

  test('element X shows its own half-life slider (1–20 hours)', async ({ browser }) => {
    await openSimulations(browser);
    await browser.locator(isotope('X')).click();
    await expect(browser.locator('#info01-custom')).toBeVisible();
    await expect(browser.locator(value('halfLife'))).toHaveText('10 ชั่วโมง');
    await browser.locator('#info01-half-life').focus();
    await browser.locator('#info01-half-life').press('End');
    await expect(browser.locator(value('halfLife'))).toHaveText('20 ชั่วโมง');
    await browser.locator(isotope('Na-24')).click();
    await expect(browser.locator('#info01-custom')).toBeHidden();
  });

  test('choosing a time on the graph moves the slider', async ({ browser }) => {
    await openSimulations(browser);
    await browser.evaluate(async (plotter: string) => {
      const plot = await import(plotter);
      const canvas = document.querySelector<HTMLCanvasElement>('#info01-canvas')!;
      const box = canvas.getBoundingClientRect();
      const at = plot.pointToCanvas({ halfLives: 3, ratio: 0.5 }, 5, plot.plotArea(box.width, box.height));
      canvas.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: box.left + at.x, clientY: box.top + at.y }));
    }, '/src/adapters/canvas/decay-curve-plotter.js');
    await expect(browser.locator(TIME)).toHaveValue('30');
    await expect(browser.locator(value('ratio'))).toHaveText('0.125');
  });

  test('N, A and m change the name of the axis, not the number; Reset restores the first picture', async ({ browser }) => {
    await openSimulations(browser);
    const initial = await canvasFingerprint(browser);
    for (const [id, name] of [['A', 'A/A₀'], ['m', 'm/m₀']]) {
      await browser.locator(`[data-info01-quantity="${id}"]`).click();
      await expect(browser.locator(`[data-info01-quantity="${id}"]`)).toHaveAttribute('aria-pressed', 'true');
      await expect(browser.locator('#info01 [data-info01-ratio-label]')).toHaveText(name);
      await expect(browser.locator(value('ratio'))).toHaveText('0.500');
    }
    expect(await canvasFingerprint(browser)).not.toBe(initial);
    await browser.locator(isotope('Cs-137')).click();
    await browser.locator('#info01-reset').click();
    await expect(browser.locator(value('name'))).toHaveText('ไอโอดีน-131');
    expect(await canvasFingerprint(browser)).toBe(initial);
  });

  test('the way in: the Home card names INFO01 and the Simulations page links to it', async ({ browser }) => {
    await expect(browser.locator('[data-nav-card="simulations"]')).toContainText('INFO01');
    await openSimulations(browser);
    await browser.locator('#sec-simulations a[href="#info01"]').click();
    const inView = await browser.evaluate(() => {
      const rect = document.querySelector('#info01')!.getBoundingClientRect();
      return rect.top < window.innerHeight && rect.bottom > 0;
    });
    expect(inView).toBe(true);
  });

  test('accessibility basics: labelled sliders, live description and canvas text alternative', async ({ browser }) => {
    await openSimulations(browser);
    await expect(browser.locator('label[for="info01-time"]')).toContainText('เวลาที่ผ่านไป');
    await expect(browser.locator('#info01-description')).toHaveAttribute('role', 'status');
    await expect(browser.locator('#info01-canvas')).toHaveAttribute('aria-label', /N\/N₀.*ไอโอดีน-131/);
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
      await expect(browser.locator('#info01-canvas')).toBeAttached();
      await browser.locator(isotope('U-235')).click();
      await browser.locator(TIME).focus();
      await browser.locator(TIME).press('End');
      const layout = await browser.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>('#info01-canvas')!;
        const inside = (el: Element) => {
          const r = el.getBoundingClientRect();
          return r.width === 0 || (r.left >= -1 && r.right <= window.innerWidth + 1);
        };
        const items = '#info01-canvas, #info01-time, #info01-reset, #info01 label, #info01 [data-info01-value]';
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          sharp: Math.abs(canvas.width / (window.devicePixelRatio || 1) - canvas.getBoundingClientRect().width) <= 1,
          inside: [...document.querySelectorAll(items)].every(inside),
          resetHeight: document.querySelector('#info01-reset')!.getBoundingClientRect().height
        };
      });
      expect(layout.overflow).toBeLessThanOrEqual(1);
      expect(layout.sharp).toBe(true);
      expect(layout.inside).toBe(true);
      expect(layout.resetHeight).toBeGreaterThanOrEqual(43);
    });
  }
});
