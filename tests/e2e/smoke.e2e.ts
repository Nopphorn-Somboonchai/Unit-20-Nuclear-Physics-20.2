import { beforeEach, describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

/**
 * Unit 20.2 Radioactivity — smoke E2E.
 * Covers navigation, PART A–E content, rendered worked examples, the four home cards, the way into
 * Practice and Exam (their behaviour is covered by practice-assessment.e2e.ts; Simulations by the
 * SIM01A / SIM01B / SIM01 / SIM02 / INFO01 suites), and the mobile menu. Locators use unique ids.
 */
describe('Unit 20.2 Radioactivity Portal — smoke', () => {
  beforeEach(async ({ app }) => {
    await app.open('/');
  });

  test('home shows the 20.2 identity and four available cards (learn, simulations, practice, exam)', async ({ browser }) => {
    await expect(browser.locator('#sec-home')).toBeVisible();
    await expect(browser.locator('#sec-home')).toContainText('20.2 กัมมันตภาพรังสี');
    await expect(browser.locator('#sec-home')).toContainText('ครึ่งชีวิต');
    await expect(browser.locator('#sec-home')).toContainText('นิวเคลียสที่ไม่เสถียรเปลี่ยนแปลงอย่างไร');

    await expect(browser.locator('[data-nav-card]')).toHaveCount(4);
    await expect(browser.locator('[data-nav-card][data-availability="available"]')).toHaveCount(4);
    await expect(browser.locator('[data-nav-card][data-availability="unavailable"]')).toHaveCount(0);
    await expect(browser.locator('[data-nav-card="practice"]')).toContainText('20 ข้อ');
    await expect(browser.locator('[data-nav-card="exam"]')).toContainText('15 นาที');
    await expect(browser.locator('#sec-home')).not.toContainText('เร็ว ๆ นี้');

    // Only the home section is shown until another one is chosen.
    await expect(browser.locator('#sec-learn')).toBeHidden();
    await expect(browser.locator('#sec-exam')).toBeHidden();
  });

  test('learn section: PART A–E tabs switch, keep ARIA state in sync, and show their content', async ({ browser }) => {
    await browser.locator('[data-nav-card="learn"]').click();
    await expect(browser.locator('#sec-learn')).toBeVisible();
    const content: Record<string, string> = {
      a: 'การทดลองของแบ็กเกอแรล', b: '20.2.2 รังสีแอลฟา บีตา และแกมมา', c: 'สมการการสลายทั้ง 4 สมการ', d: 'เครื่องนับรังสีแบบไกเกอร์มิลเลอร์', e: 'คำถามตรวจสอบความเข้าใจ 20.2'
    };
    await expect(browser.locator('#btn-tab-part-a')).toHaveAttribute('aria-selected', 'true');
    let previous = '';
    for (const [part, text] of Object.entries(content)) {
      await browser.locator(`#btn-tab-part-${part}`).click();
      await expect(browser.locator(`#learn-tab-part-${part}`)).toBeVisible();
      await expect(browser.locator(`#learn-tab-part-${part}`)).toContainText(text);
      await expect(browser.locator(`#btn-tab-part-${part}`)).toHaveAttribute('aria-selected', 'true');
      if (previous) {
        await expect(browser.locator(`#learn-tab-part-${previous}`)).toBeHidden();
        await expect(browser.locator(`#btn-tab-part-${previous}`)).toHaveAttribute('aria-selected', 'false');
      }
      previous = part;
    }
  });

  test('worked examples 20.4–20.9 are rendered from the physics domain with the textbook answers', async ({ browser }) => {
    await browser.locator('[data-nav-card="learn"]').click();
    const answers: Record<string, Record<string, string[]>> = {
      c: {
        'radium-226': ['ตัวอย่าง 20.4', '222', 'Rn'], 'polonium-215': ['ตัวอย่าง 20.5 ก', '82', 'Pb'],
        'iron-55': ['ตัวอย่าง 20.5 ข', '27', 'Co'], 'nickel-65': ['ตัวอย่าง 20.5 ค', '28', 'Ni']
      },
      d: { 'bismuth-210': ['ตัวอย่าง 20.6', '0.11'], 'lead-214': ['ตัวอย่าง 20.7', '4.38'] },
      e: { 'sodium-24': ['ตัวอย่าง 20.8', '0.0462', '0.03125'], 'iodine-126': ['ตัวอย่าง 20.9', '26.6', '3.53'] }
    };
    for (const [part, examples] of Object.entries(answers)) {
      await browser.locator(`#btn-tab-part-${part}`).click();
      for (const [id, texts] of Object.entries(examples)) {
        await expect(browser.locator(`[data-worked-example="${id}"]`)).toBeVisible();
        for (const text of texts) await expect(browser.locator(`[data-worked-example="${id}"]`)).toContainText(text);
      }
    }
  });

  test('every formula of PART B–E is typeset by the offline KaTeX without errors', async ({ browser }) => {
    await browser.locator('[data-nav-card="learn"]').click();
    for (const part of ['b', 'c', 'd', 'e']) {
      await browser.locator(`#btn-tab-part-${part}`).click();
      const math = await browser.evaluate((id: string) => {
        const root = document.getElementById(id)!;
        return {
          katex: root.querySelectorAll('.katex').length,
          errors: root.querySelectorAll('.katex-error').length,
          rawDelimiters: /\\\(|\\\[/.test(root.textContent ?? '')
        };
      }, `learn-tab-part-${part}`);
      expect(math.katex).toBeGreaterThan(5);
      expect(math.errors).toBe(0);
      expect(math.rawDelimiters).toBe(false);
    }
  });

  test('the check questions of PART E open to show the suggested answers', async ({ browser }) => {
    await browser.locator('[data-nav-card="learn"]').click();
    await browser.locator('#btn-tab-part-e').click();
    const isOpen = () => browser.evaluate(() => document.querySelector<HTMLDetailsElement>('#learn-tab-part-e ol li details')!.open);
    expect(await isOpen()).toBe(false);
    await browser.locator('#learn-tab-part-e ol li details summary').first().click();
    expect(await isOpen()).toBe(true);
    await expect(browser.locator('#learn-tab-part-e ol li details').first()).toContainText('ปรากฏการณ์ที่ธาตุแผ่รังสีได้เอง');
  });

  test('the lesson opens the simulations: SIM02 from PART B, SIM01A from PART D, SIM01B and INFO01 from PART E', async ({ browser }) => {
    for (const [part, link] of [['b', 'sim02'], ['d', 'sim01a'], ['e', 'sim01b'], ['e', 'info01']]) {
      await browser.locator('#btn-header-home').click();
      await browser.locator('[data-nav-card="learn"]').click();
      await browser.locator(`#btn-tab-part-${part}`).click();
      await expect(browser.locator(`#learn-tab-part-${part} [data-link="${link}"]`)).toContainText(link.toUpperCase());
      await browser.locator(`#learn-tab-part-${part} [data-link="${link}"] button`).click();
      await expect(browser.locator('#sec-simulations')).toBeVisible();
      if (link.startsWith('sim01')) {
        await expect(browser.locator(`#${link}-start`)).toBeVisible();
        expect(await browser.evaluate(() => document.activeElement?.id)).toBe(`${link}-title`);
      } else {
        await expect(browser.locator(`#${link}-canvas`)).toBeAttached();
      }
    }
  });

  test('Practice and Exam open their pages (no "coming soon") and offer a way back home', async ({ browser }) => {
    for (const id of ['practice', 'exam']) {
      await browser.locator('#btn-header-home').click();
      await expect(browser.locator('#sec-home')).toBeVisible();
      await browser.locator(`[data-nav-card="${id}"]`).click();
      await expect(browser.locator(`#sec-${id}`)).toBeVisible();
      await expect(browser.locator(`#sec-${id}`)).toHaveAttribute('data-availability', 'available');
      await expect(browser.locator(`#sec-${id}`)).not.toContainText('เร็ว ๆ นี้');
      await expect(browser.locator(`#sec-${id} canvas`)).toHaveCount(0);
      await browser.locator(`#sec-${id} button[onclick="showSection('home')"]`).first().click();
      await expect(browser.locator('#sec-home')).toBeVisible();
      await expect(browser.locator(`#sec-${id}`)).toBeHidden();
    }
  });

  test('mobile: the menu toggles, navigates, and the page does not scroll sideways', async ({ app, browser }) => {
    await browser.setViewport({ width: 390, height: 844 });
    await app.open('/');

    await expect(browser.locator('#btn-mobile-menu')).toBeVisible();
    await expect(browser.locator('#mobile-menu')).toBeHidden();
    await browser.locator('#btn-mobile-menu').click();
    await expect(browser.locator('#mobile-menu')).toBeVisible();
    await expect(browser.locator('#btn-mobile-menu')).toHaveAttribute('aria-expanded', 'true');

    await browser.locator('#mobile-menu [data-nav-target="learn"]').click();
    await expect(browser.locator('#sec-learn')).toBeVisible();
    await expect(browser.locator('#mobile-menu')).toBeHidden();

    for (const part of ['a', 'b', 'c', 'd', 'e']) {
      await browser.locator(`#btn-tab-part-${part}`).click();
      await expect(browser.locator(`#learn-tab-part-${part}`)).toBeVisible();
      const overflow = await browser.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow).toBeLessThanOrEqual(1);
    }
  });
});
