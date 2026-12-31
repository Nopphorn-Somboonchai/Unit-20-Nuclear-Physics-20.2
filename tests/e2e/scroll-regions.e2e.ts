import { describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

/**
 * Unit 20.2 — STB-04 regression: keyboard access to sideways-scrolling equations and tables.
 *
 * Before the fix, at 320–390 px the data tables and KaTeX display equations scrolled sideways
 * inside their container but could not be focused, so a keyboard user could never reach the part
 * that was cut off (found and fixed in Unit 19.3; kept here as a regression test).
 *
 * The fix makes a scroll container focusable (tabindex=0 + role + accessible name) only while it
 * really overflows. These tests use unique ids / attributes (see smoke.e2e.ts for why).
 */

const NARROW = { width: 320, height: 800 }; // the WCAG 1.4.10 reflow reference width
const DESKTOP = { width: 1280, height: 900 };

// `app` and `browser` are the framework fixtures (typed loosely so the helper stays a few lines).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function openPart(app: any, browser: any, size: { width: number; height: number }, part: 'a' | 'b' | 'c' | 'd' | 'e') {
  await browser.setViewport(size);
  await app.open('/');
  await browser.locator('[data-nav-card="learn"]').click();
  await browser.locator(`#btn-tab-part-${part}`).click();
  await expect(browser.locator(`#learn-tab-part-${part}`)).toBeVisible();
}

describe('Unit 20.2 — keyboard access to sideways-scrolling content (STB-04)', () => {
  // The only table of PART A (three short columns) fits at 320 px, so PART A has nothing to scroll.
  test('narrow screen: every overflowing table and equation in PART B–E is a focusable, named region', async ({ app, browser }) => {
    for (const part of ['b', 'c', 'd', 'e'] as const) {
      await openPart(app, browser, NARROW, part);
      // Wait for the adapter to run after the panel is shown and KaTeX has rendered.
      await expect(browser.locator(`#learn-tab-${'part-' + part} [data-scroll-region]`).first()).toBeVisible();

      const report = await browser.evaluate(() => {
        const focusable = 'a[href],button:not([disabled]),input,select,textarea,summary,[tabindex]:not([tabindex="-1"])';
        const scrollers = Array.from(document.querySelectorAll<HTMLElement>('.overflow-x-auto, .katex-display')).filter(
          (el) => el.offsetParent !== null && el.scrollWidth - el.clientWidth > 1
        );
        const unreachable = scrollers.filter((el) => !el.matches(focusable) && !el.querySelector(focusable));
        const regions = Array.from(document.querySelectorAll<HTMLElement>('[data-scroll-region]')).filter((el) => el.offsetParent !== null);
        const badSemantics = regions.filter(
          (el) =>
            el.getAttribute('tabindex') !== '0' ||
            !['region', 'group'].includes(el.getAttribute('role') ?? '') ||
            (el.getAttribute('aria-label') ?? '').trim().length === 0
        );
        const tablist = document.querySelector('[role="tablist"]');
        return {
          overflowing: scrollers.length,
          unreachable: unreachable.length,
          regions: regions.length,
          badSemantics: badSemantics.length,
          tablistHasOwnTabStop: tablist ? tablist.hasAttribute('tabindex') : false,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
        };
      });

      expect(report.overflowing).toBeGreaterThan(0); // the check is meaningful: something really scrolls
      expect(report.unreachable).toBe(0);
      expect(report.regions).toBeGreaterThan(0);
      expect(report.badSemantics).toBe(0);
      expect(report.tablistHasOwnTabStop).toBe(false); // tab strip is reachable through its own buttons
      expect(report.pageOverflow).toBeLessThanOrEqual(1); // the fix adds no page-level sideways scroll
    }
  });

  test('a font that arrives after the page has settled still gives the wider content keyboard access', async ({ app, browser }) => {
    await openPart(app, browser, NARROW, 'b');
    const seen = await browser.evaluate(async () => {
      const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      const box = document.createElement('div');
      box.className = 'overflow-x-auto';
      box.style.cssText = 'font: 12px e2e-late-font, monospace; white-space: nowrap';
      box.textContent = 'E = mc2 E = mc2 E';
      document.getElementById('learn-tab-part-b')!.prepend(box);
      await document.fonts.ready;
      await pause(500);
      const before = box.hasAttribute('data-scroll-region');
      // Only the font changes from here on: no element is added and no class is touched.
      const face = new FontFace('e2e-late-font', 'url(vendor/katex/fonts/KaTeX_Main-Regular.woff2)', { sizeAdjust: '500%' } as FontFaceDescriptors);
      document.fonts.add(face);
      await face.load();
      await pause(500);
      return { before, wide: box.scrollWidth > box.clientWidth + 1, after: box.getAttribute('tabindex') };
    });
    expect(seen).toEqual({ before: false, wide: true, after: '0' });
  });

  test('keyboard: Tab reaches a scroll region, it shows a visible focus ring, arrow keys scroll it, Tab moves on', async ({ app, browser }) => {
    await openPart(app, browser, NARROW, 'c');
    await expect(browser.locator('#learn-tab-part-c [data-scroll-region]').first()).toBeVisible();

    // Start from the PART C tab button and Tab forward until a scroll region has focus.
    await browser.locator('#btn-tab-part-c').focus();
    let reached = false;
    for (let i = 0; i < 40 && !reached; i++) {
      await browser.keyboard.press('Tab');
      reached = await browser.evaluate(() => document.activeElement?.hasAttribute('data-scroll-region') ?? false);
    }
    expect(reached).toBe(true);

    const focused = await browser.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const cs = getComputedStyle(el);
      return {
        outlineStyle: cs.outlineStyle,
        outlineWidth: parseFloat(cs.outlineWidth),
        outlineOffset: parseFloat(cs.outlineOffset),
        scrollLeft: el.scrollLeft,
        canScroll: el.scrollWidth - el.clientWidth > 1,
        name: el.getAttribute('aria-label') ?? ''
      };
    });
    expect(focused.outlineStyle).toBe('solid'); // visible focus indicator
    expect(focused.outlineWidth).toBeGreaterThanOrEqual(2);
    expect(focused.outlineOffset).toBeLessThan(0); // drawn inside, so an overflow ancestor cannot clip it
    expect(focused.canScroll).toBe(true);
    expect(focused.name.length).toBeGreaterThan(0);

    // Native keyboard scrolling of the focused container. Chromium animates keyboard scrolling
    // (smooth scroll), so wait for scrollLeft to stop changing before reading it.
    const settledScrollLeft = () =>
      browser.evaluate(async () => {
        const el = document.activeElement as HTMLElement;
        let last = -1;
        let stableReads = 0;
        const deadline = Date.now() + 3000;
        while (stableReads < 3 && Date.now() < deadline) {
          await new Promise((resolve) => setTimeout(resolve, 60));
          if (el.scrollLeft === last) stableReads++;
          else {
            stableReads = 0;
            last = el.scrollLeft;
          }
        }
        return el.scrollLeft;
      });

    await browser.keyboard.press('ArrowRight');
    await browser.keyboard.press('ArrowRight');
    await browser.keyboard.press('ArrowRight');
    const afterRight = await settledScrollLeft();
    expect(afterRight).toBeGreaterThan(focused.scrollLeft);

    await browser.keyboard.press('ArrowLeft');
    const afterLeft = await settledScrollLeft();
    expect(afterLeft).toBeLessThan(afterRight);

    // No keyboard trap: mark the focused region, press Tab, and focus must have moved elsewhere.
    await browser.evaluate(() => {
      document.activeElement?.setAttribute('data-e2e-probe', '1');
      return true;
    });
    await browser.keyboard.press('Tab');
    const state = await browser.evaluate(() => ({
      stuck: document.activeElement?.hasAttribute('data-e2e-probe') ?? false,
      lostFocus: document.activeElement === null || document.activeElement === document.body
    }));
    expect(state.stuck).toBe(false);
    expect(state.lostFocus).toBe(false);

    // Scrolling by keyboard must not make the whole page scroll sideways.
    const pageOverflow = await browser.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(pageOverflow).toBeLessThanOrEqual(1);
  });

  test('desktop: no scroll-region tab stops are added, and they are removed when the window is widened', async ({ app, browser }) => {
    await openPart(app, browser, NARROW, 'c');
    await expect(browser.locator('#learn-tab-part-c [data-scroll-region]').first()).toBeVisible();

    await browser.setViewport(DESKTOP);
    await expect(browser.locator('[data-scroll-region]')).toHaveCount(0);

    for (const part of ['a', 'b', 'c', 'd', 'e']) {
      await browser.locator(`#btn-tab-part-${part}`).click();
      await expect(browser.locator(`#learn-tab-part-${part}`)).toBeVisible();
      await expect(browser.locator('[data-scroll-region]')).toHaveCount(0);
    }

    // And the elements themselves carry no stray tabindex/role from the adapter.
    const stray = await browser.evaluate(
      () => document.querySelectorAll('.overflow-x-auto[tabindex], .katex-display[tabindex]').length
    );
    expect(stray).toBe(0);
  });
});
