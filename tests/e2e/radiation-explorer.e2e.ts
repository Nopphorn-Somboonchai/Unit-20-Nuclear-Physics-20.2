import { beforeEach, describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

/**
 * Unit 20.2 — SIM02 "alpha, beta and gamma rays" E2E.
 * Covers the paths in a magnetic field (figure 20.7), the barriers (figure 20.8), the properties of
 * table 20.4, Reset, accessibility basics and the layouts.
 */

// `browser` is the framework fixture (typed loosely so the helpers stay a few lines).
/* eslint-disable @typescript-eslint/no-explicit-any */
async function openSimulations(browser: any) {
  await browser.locator('[data-nav-card="simulations"]').click();
  await expect(browser.locator('#sec-simulations')).toBeVisible();
  await expect(browser.locator('#sim02-canvas')).toBeAttached();
}

/** A fingerprint of the pixels on the canvas: it must change when the picture changes. */
async function canvasFingerprint(browser: any): Promise<number> {
  return browser.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#sim02-canvas')!;
    const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    let hash = 2166136261;
    for (let i = 0; i < data.length; i += 97) hash = Math.imul(hash ^ data[i], 16777619) >>> 0;
    return hash;
  });
}

const value = (name: string) => `#sim02 [data-sim02-value="${name}"]`;
const ray = (id: string) => `#sim02 input[name="sim02-ray"][value="${id}"]`;
const barrier = (id: string) => `#sim02 input[name="sim02-barrier"][value="${id}"]`;

describe('Unit 20.2 SIM02 — alpha, beta and gamma rays', () => {
  beforeEach(async ({ app }) => {
    await app.open('/');
  });

  test('opens with the field into the page: alpha left, beta right, gamma straight on', async ({ browser }) => {
    await openSimulations(browser);
    const sides: Record<string, string> = { alpha: 'เบนไปทางซ้าย', beta: 'เบนไปทางขวา', gamma: 'ไม่เบน' };
    for (const [id, side] of Object.entries(sides)) {
      await browser.locator(ray(id)).click();
      await expect(browser.locator(value('now'))).toHaveText(side);
    }
    await expect(browser.locator('#sim02-description')).toContainText('รังสีบีตาเบนมากกว่ารังสีแอลฟา');
  });

  test('turning the field round swaps the sides and redraws the picture', async ({ browser }) => {
    await openSimulations(browser);
    const before = await canvasFingerprint(browser);
    await browser.locator('#sim02-field').click();
    await expect(browser.locator(value('now'))).toHaveText('เบนไปทางขวา');
    await expect(browser.locator('#sim02-description')).toContainText('พุ่งออกจากระนาบภาพ');
    expect(await canvasFingerprint(browser)).not.toBe(before);
    await browser.locator('#sim02-field').click();
    expect(await canvasFingerprint(browser)).toBe(before);
  });

  test('paper stops alpha, thin metal stops beta too, thick lead stops all three', async ({ browser }) => {
    await openSimulations(browser);
    await expect(browser.locator('#sim02-barrier-controls')).toBeHidden();
    await browser.locator('[data-sim02-view="penetration"]').click();
    await expect(browser.locator('#sim02-barrier-controls')).toBeVisible();
    await expect(browser.locator('#sim02-field-controls')).toBeHidden();
    const stopped: Record<string, string[]> = { paper: ['alpha'], metal: ['alpha', 'beta'], lead: ['alpha', 'beta', 'gamma'] };
    for (const [material, ids] of Object.entries(stopped)) {
      await browser.locator(barrier(material)).click();
      for (const id of ['alpha', 'beta', 'gamma']) {
        await browser.locator(ray(id)).click();
        await expect(browser.locator(value('now'))).toHaveText(ids.includes(id) ? /^ไม่ทะลุผ่าน/ : /^ทะลุผ่าน/);
      }
    }
  });

  test('the properties are those of table 20.4', async ({ browser }) => {
    await openSimulations(browser);
    const table: Record<string, string[]> = { alpha: ['+2e', '3–5 cm', '2500 เท่า'], beta: ['−1e', '1–30 m', '100 เท่า'], gamma: ['ไม่มีประจุ (เป็นกลาง)', 'มากกว่าแอลฟาและบีตามาก', '1 เท่า'] };
    for (const [id, [charge, range, ionisation]] of Object.entries(table)) {
      await browser.locator(ray(id)).click();
      await expect(browser.locator(value('charge'))).toHaveText(charge);
      await expect(browser.locator(value('range'))).toHaveText(range);
      await expect(browser.locator(value('ionisation'))).toHaveText(ionisation);
    }
  });

  test('Reset returns to the first view, ray and picture', async ({ browser }) => {
    await openSimulations(browser);
    const initial = await canvasFingerprint(browser);
    await browser.locator('[data-sim02-view="penetration"]').click();
    await browser.locator(ray('gamma')).click();
    await browser.locator('#sim02-reset').click();
    await expect(browser.locator('[data-sim02-view="deflection"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(browser.locator('[data-sim02-view="penetration"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(browser.locator(value('name'))).toHaveText('รังสีแอลฟา (α)');
    expect(await canvasFingerprint(browser)).toBe(initial);
  });

  test('accessibility basics: live description and canvas text alternative follow the view', async ({ browser }) => {
    await openSimulations(browser);
    await expect(browser.locator('#sim02-description')).toHaveAttribute('role', 'status');
    await expect(browser.locator('#sim02-canvas')).toHaveAttribute('aria-label', /สนามแม่เหล็ก/);
    await browser.locator('[data-sim02-view="penetration"]').click();
    await expect(browser.locator('#sim02-canvas')).toHaveAttribute('aria-label', /แผ่นกระดาษ/);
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
      await expect(browser.locator('#sim02-canvas')).toBeAttached();
      await browser.locator(ray('beta')).click();
      const layout = await browser.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>('#sim02-canvas')!;
        const inside = (el: Element) => {
          const r = el.getBoundingClientRect();
          return r.width === 0 || (r.left >= -1 && r.right <= window.innerWidth + 1);
        };
        const items = '#sim02-canvas, #sim02-reset, #sim02-field, #sim02 label, #sim02 [data-sim02-view], #sim02 [data-sim02-value]';
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          sharp: Math.abs(canvas.width / (window.devicePixelRatio || 1) - canvas.getBoundingClientRect().width) <= 1,
          inside: [...document.querySelectorAll(items)].every(inside),
          resetHeight: document.querySelector('#sim02-reset')!.getBoundingClientRect().height
        };
      });
      expect(layout.overflow).toBeLessThanOrEqual(1);
      expect(layout.sharp).toBe(true);
      expect(layout.inside).toBe(true);
      expect(layout.resetHeight).toBeGreaterThanOrEqual(43);
    });
  }
});
