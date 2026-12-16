/**
 * @file tab-navigator.js
 * @description Master Tab & Section Navigation Adapter for Unit 20.2 (Radioactivity).
 * Controls 5 primary sections (Home, Learn, Simulations, Practice, Exam) and the 5 Learn
 * sub-tabs (PART A–E). All five sections are available.
 *
 * Adapted from the Unit 20.1 baseline (4450788): one more Learn tab. The exam timer lives in the EXAM01 adapter and keeps
 * running (from the original start time) while the learner looks at another section.
 */

import { KaTeXAdapter } from '../formula/katex-adapter.js';

export const SECTION_IDS = Object.freeze(['home', 'learn', 'simulations', 'practice', 'exam']);
export const LEARN_TAB_IDS = Object.freeze(['part-a', 'part-b', 'part-c', 'part-d', 'part-e']);

const TAB_ACTIVE_CLASS =
  'flex-1 min-w-[160px] text-center py-2.5 text-xs md:text-sm font-bold rounded-lg transition-all duration-200 bg-white text-blue-600 shadow-sm cursor-pointer';
const TAB_INACTIVE_CLASS =
  'flex-1 min-w-[160px] text-center py-2.5 text-xs md:text-sm font-bold rounded-lg transition-all duration-200 text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 cursor-pointer';

export class TabNavigatorAdapter {
  static currentSection = 'home';
  static currentLearnTab = 'part-a';

  /**
   * Switch between primary sections.
   * @param {'home'|'learn'|'simulations'|'practice'|'exam'} targetSection
   * @param {{ focus?: boolean }} [options] - Move focus to the section heading (default true).
   * @throws {RangeError} For an unknown section id.
   */
  static showSection(targetSection, { focus = true } = {}) {
    if (!SECTION_IDS.includes(targetSection)) {
      throw new RangeError(`Unknown section: "${targetSection}"`);
    }
    this.currentSection = targetSection;

    if (typeof document === 'undefined') return;

    SECTION_IDS.forEach((sec) => {
      const el = document.getElementById(`sec-${sec}`);
      if (el) el.classList.toggle('hidden', sec !== targetSection);
    });

    document.querySelectorAll('[data-nav-target]').forEach((btn) => {
      if (btn.dataset.navTarget === targetSection) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    this.setMobileMenuOpen(false);

    if (targetSection === 'learn') {
      this.switchLearnTab(this.currentLearnTab);
    }

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        const activeContainer = document.getElementById(`sec-${targetSection}`);
        if (activeContainer) KaTeXAdapter.renderAllMath(activeContainer);
      });
    }

    if (focus) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      const heading = document.querySelector(`#sec-${targetSection} h2`);
      if (heading) heading.focus({ preventScroll: true });
    }
  }

  /**
   * Switch between the 5 Learn sub-tabs (PART A–E).
   * @param {'part-a'|'part-b'|'part-c'|'part-d'|'part-e'} tabId
   * @throws {RangeError} For an unknown tab id.
   */
  static switchLearnTab(tabId) {
    if (!LEARN_TAB_IDS.includes(tabId)) {
      throw new RangeError(`Unknown learn tab: "${tabId}"`);
    }
    this.currentLearnTab = tabId;

    if (typeof document === 'undefined') return;

    LEARN_TAB_IDS.forEach((key) => {
      const btn = document.getElementById(`btn-tab-${key}`);
      const content = document.getElementById(`learn-tab-${key}`);
      const isActive = key === tabId;

      if (btn) {
        btn.className = isActive ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS;
        btn.setAttribute('aria-selected', String(isActive));
      }
      if (content) content.classList.toggle('hidden', !isActive);
    });

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        const content = document.getElementById(`learn-tab-${tabId}`);
        if (content) KaTeXAdapter.renderAllMath(content);
      });
    }
  }

  /** Open a specific PART of the Learn section from anywhere (e.g. a Home card). */
  static openLearnPart(tabId) {
    this.switchLearnTab(tabId);
    this.showSection('learn');
  }

  /**
   * Open the Simulations section at one card (e.g. from a link in the lesson).
   * @param {string} cardId - The id of the card; its heading is `<cardId>-title`.
   * @throws {RangeError} For an unknown card.
   */
  static openSimulation(cardId) {
    const heading = document.getElementById(`${cardId}-title`);
    if (!heading) throw new RangeError(`Unknown simulation: "${cardId}"`);
    this.showSection('simulations', { focus: false });
    document.getElementById(cardId).scrollIntoView({ block: 'start' });
    heading.focus({ preventScroll: true });
  }

  static setMobileMenuOpen(isOpen) {
    if (typeof document === 'undefined') return;
    const mobileMenu = document.getElementById('mobile-menu');
    if (mobileMenu) mobileMenu.classList.toggle('hidden', !isOpen);
    const toggle = document.getElementById('btn-mobile-menu');
    if (toggle) toggle.setAttribute('aria-expanded', String(Boolean(isOpen)));
  }

  static toggleMobileMenu() {
    if (typeof document === 'undefined') return;
    const mobileMenu = document.getElementById('mobile-menu');
    if (mobileMenu) this.setMobileMenuOpen(mobileMenu.classList.contains('hidden'));
  }

  static init() {
    if (typeof window !== 'undefined') {
      window.showSection = (sectionId) => this.showSection(sectionId);
      window.switchLearnTab = (tabId) => this.switchLearnTab(tabId);
      window.openLearnPart = (tabId) => this.openLearnPart(tabId);
      window.openSimulation = (cardId) => this.openSimulation(cardId);
      window.toggleMobileMenu = () => this.toggleMobileMenu();
    }
    this.showSection('home', { focus: false });
  }
}
