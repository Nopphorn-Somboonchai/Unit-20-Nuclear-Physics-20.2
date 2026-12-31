/**
 * @file scroll-regions.js
 * @description Keyboard access to horizontally scrolling content for Unit 20.2
 * (WCAG 2.1.1 Keyboard, 2.4.7 Focus Visible, 4.1.2 Name/Role/Value).
 *
 * On narrow screens long KaTeX display equations and data tables scroll sideways inside their
 * container. A scrolling <div> is not focusable by default, so a keyboard user could never reach
 * the part that is cut off. This adapter makes such a container focusable (tabindex="0"), and gives
 * it a role and an accessible name, ONLY while its content really overflows. When nothing overflows
 * (for example on a desktop screen) no tab stop is added. A focused container scrolls with the
 * browser's native arrow-key / Home / End behaviour, so no key handling is needed here.
 *
 * Containers that already hold a focusable control (such as the PART tab strip) are left alone:
 * the browser scrolls a focused child into view.
 *
 * Re-evaluated on layout-affecting changes (resize, panel switch, KaTeX rendering, font loading).
 * The adapter only writes tabindex / role / aria-label / data-scroll-region, none of which it
 * observes, so it cannot trigger itself.
 */

/** Elements that can scroll sideways: Tailwind `overflow-x-auto` wrappers and KaTeX display math. */
const CANDIDATE_SELECTOR = '.overflow-x-auto, .katex-display';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

/** Marks the containers this adapter manages, so it only ever undoes its own changes. */
const MANAGED_ATTRIBUTE = 'data-scroll-region';

/** Sub-pixel rounding can make scrollWidth exceed clientWidth by 1 even when nothing is cut off. */
const OVERFLOW_TOLERANCE_PX = 1;

export const EQUATION_REGION_LABEL = 'สมการ เลื่อนดูด้านข้างได้';
export const GENERIC_REGION_LABEL = 'เนื้อหา เลื่อนดูด้านข้างได้';

let initialised = false;
let refreshScheduled = false;

function isOverflowing(element) {
  return element.scrollWidth - element.clientWidth > OVERFLOW_TOLERANCE_PX;
}

/** True when a keyboard user can already reach the container's content without help. */
function hasKeyboardAccess(element) {
  return element.matches(FOCUSABLE_SELECTOR) || element.querySelector(FOCUSABLE_SELECTOR) !== null;
}

/**
 * Role and name for a scroll container. A table wrapper is a labelled region named by the table's
 * caption; an equation is a labelled group (a group avoids adding one landmark per equation).
 */
function describeRegion(element) {
  const caption = element.querySelector('table > caption');
  const captionText = caption ? caption.textContent.trim() : '';
  if (captionText) return { role: 'region', label: captionText };
  if (element.classList.contains('katex-display')) return { role: 'group', label: EQUATION_REGION_LABEL };
  return { role: 'group', label: GENERIC_REGION_LABEL };
}

function enable(element) {
  const { role, label } = describeRegion(element);
  element.setAttribute('tabindex', '0');
  element.setAttribute('role', role);
  element.setAttribute('aria-label', label);
  element.setAttribute(MANAGED_ATTRIBUTE, '');
}

function disable(element) {
  element.removeAttribute('tabindex');
  element.removeAttribute('role');
  element.removeAttribute('aria-label');
  element.removeAttribute(MANAGED_ATTRIBUTE);
}

function update(element) {
  const managed = element.hasAttribute(MANAGED_ATTRIBUTE);
  if (isOverflowing(element)) {
    // Never override an element that already has its own role / tabindex, or a reachable child.
    if (!managed && !hasKeyboardAccess(element) && !element.hasAttribute('role')) enable(element);
  } else if (managed && document.activeElement !== element) {
    // Keep a currently focused region until focus leaves it (avoids dropping the user's place).
    disable(element);
  }
}

export class ScrollRegionsAdapter {
  /**
   * Evaluate every scroll container under `root` and add or remove its keyboard access.
   * @param {ParentNode} [root=document]
   */
  static refresh(root = document) {
    if (typeof document === 'undefined') return;
    root.querySelectorAll(CANDIDATE_SELECTOR).forEach(update);
  }

  /** Coalesce bursts of layout changes into one refresh per animation frame. */
  static scheduleRefresh() {
    if (refreshScheduled || typeof requestAnimationFrame !== 'function') return;
    refreshScheduled = true;
    requestAnimationFrame(() => {
      refreshScheduled = false;
      this.refresh();
    });
  }

  /** Start keeping scroll containers keyboard-accessible. Safe to call more than once. */
  static init() {
    if (typeof document === 'undefined' || initialised) return;
    initialised = true;

    window.addEventListener('resize', () => this.scheduleRefresh());
    window.addEventListener('load', () => this.scheduleRefresh());
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => this.scheduleRefresh());
      // Fonts that a later panel needs load after `ready` has resolved and change the widths again.
      document.fonts.addEventListener?.('loadingdone', () => this.scheduleRefresh());
    }

    if (typeof MutationObserver === 'function') {
      // New equations / panels appear through DOM insertion and the `hidden` class toggles.
      new MutationObserver(() => this.scheduleRefresh()).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'hidden']
      });
    }

    this.scheduleRefresh();
  }
}
