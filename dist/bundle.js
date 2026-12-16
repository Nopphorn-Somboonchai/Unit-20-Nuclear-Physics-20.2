(() => {
  // src/shared/config.js
  var STORAGE_NAMESPACE = "u20_2_";
  var APP_CONFIG = {
    appName: "Physics Unit 20.2: Radioactivity",
    projectName: "Unit-20-Nuclear-Physics-20.2",
    version: "0.1.0",
    standardVersion: "v1.13.0",
    courseCode: "\u0E2733206",
    courseName: "\u0E1F\u0E34\u0E2A\u0E34\u0E01\u0E2A\u0E4C 6 (\u0E21.6)",
    chapterNumber: 20,
    sectionNumber: "20.2",
    chapterTitleTh: "\u0E1F\u0E34\u0E2A\u0E34\u0E01\u0E2A\u0E4C\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E23\u0E4C (20.2 \u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E23\u0E31\u0E07\u0E2A\u0E35)",
    chapterTitleEn: "Nuclear Physics: 20.2 Radioactivity",
    schoolName: "\u0E42\u0E23\u0E07\u0E40\u0E23\u0E35\u0E22\u0E19\u0E2B\u0E49\u0E2D\u0E07\u0E2A\u0E2D\u0E19\u0E28\u0E36\u0E01\u0E29\u0E32 \u0E43\u0E19\u0E1E\u0E23\u0E30\u0E2D\u0E38\u0E1B\u0E16\u0E31\u0E21\u0E20\u0E4C\u0E2F",
    author: "Nopphorn Somboonchai",
    /**
     * Feature availability. P01 delivers the learning content, P02 adds the simulations (SIM01,
     * SIM02 and the INFO01 infographic) and P03 adds PRA01 (20-question practice)
     * and EXAM01 (5-question timed practice exam).
     */
    features: Object.freeze({
      learning: Object.freeze({ available: true, phase: "P01" }),
      simulations: Object.freeze({ available: true, phase: "P02" }),
      practice: Object.freeze({ available: true, phase: "P03" }),
      exam: Object.freeze({ available: true, phase: "P03" })
    }),
    // --- P03 baseline values (Practice / Timed Exam), Owner-approved in P01 and used since P03. ---
    minRollNumber: 1,
    maxRollNumber: 40,
    numericAnswerTolerance: 0.03,
    // ±3% by default; a question may set its own (0 = every digit, decision R2-D03)
    exam: {
      durationMinutes: 15,
      totalQuestions: 5,
      maxScore: 10,
      scorePerQuestion: 2,
      passingScore: 6,
      // 60%
      tolerancePercent: 3
      // ±3% for general numeric answers; mass numbers and atomic numbers are exact
    },
    storageKeys: {
      examResult: `${STORAGE_NAMESPACE}exam_latest_result`,
      examSession: `${STORAGE_NAMESPACE}exam_active_session`,
      userPreferences: `${STORAGE_NAMESPACE}user_prefs`
    }
  };
  var ASSESSMENT_SETTINGS = Object.freeze({
    practiceQuestionCount: 20,
    practiceCategories: 3,
    examConceptQuestions: 3,
    examCalculationQuestions: 2,
    studentNumberRange: Object.freeze({
      min: APP_CONFIG.minRollNumber,
      max: APP_CONFIG.maxRollNumber
    }),
    maxGenerationRetries: 3,
    maxAnswerLength: 40,
    fullNameLength: Object.freeze({ min: 2, max: 60 }),
    classroomLength: Object.freeze({ min: 1, max: 20 })
  });

  // src/shared/constants.js
  var LN2 = 0.693;
  var CURIE_BQ = 37e9;
  var SECONDS_PER_DAY = 86400;
  var AVOGADRO_EXAMPLE = 60221e19;

  // src/adapters/formula/katex-adapter.js
  var KaTeXAdapter = class {
    /**
     * Render LaTeX string into a target DOM element
     * @param {string} latex
     * @param {HTMLElement|string} elementOrId
     * @param {boolean} [displayMode=false]
     * @returns {boolean}
     */
    static render(latex, elementOrId, displayMode = false) {
      if (typeof document === "undefined") return false;
      const el4 = typeof elementOrId === "string" ? document.getElementById(elementOrId) : elementOrId;
      if (!el4) {
        console.warn(`[KaTeXAdapter] Target element "${elementOrId}" not found in DOM`);
        return false;
      }
      if (typeof window.katex === "undefined") {
        el4.textContent = latex;
        return false;
      }
      try {
        window.katex.render(latex, el4, {
          displayMode,
          throwOnError: false,
          strict: false,
          output: "htmlAndMathml"
        });
        return true;
      } catch (err) {
        console.error("[KaTeXAdapter] KaTeX render error:", err);
        el4.textContent = latex;
        return false;
      }
    }
    /**
     * Render LaTeX string to HTML string
     * @param {string} latex
     * @param {boolean} [displayMode=false]
     * @returns {string}
     */
    static renderToString(latex, displayMode = false) {
      if (typeof window === "undefined" || typeof window.katex === "undefined") {
        return latex;
      }
      try {
        return window.katex.renderToString(latex, {
          displayMode,
          throwOnError: false,
          strict: false,
          output: "htmlAndMathml"
        });
      } catch {
        return latex;
      }
    }
    /**
     * Safely scan and render all mathematical formulas in a container element
     * @param {HTMLElement|string} [container=document.body]
     */
    static renderAllMath(container = document.body) {
      if (typeof document === "undefined") return;
      const targetEl = typeof container === "string" ? document.getElementById(container) : container;
      if (!targetEl) return;
      if (typeof window !== "undefined" && typeof window.renderMathInElement === "function") {
        try {
          window.renderMathInElement(targetEl, {
            delimiters: [
              { left: "$$", right: "$$", display: true },
              { left: "\\[", right: "\\]", display: true },
              { left: "\\(", right: "\\)", display: false },
              { left: "$", right: "$", display: false }
            ],
            ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code", "input", "select", "option"],
            throwOnError: false,
            strict: false,
            errorColor: "#ef4444"
          });
        } catch (err) {
          console.warn("[KaTeXAdapter] renderMathInElement failed:", err);
        }
      }
    }
  };

  // src/adapters/ui/tab-navigator.js
  var SECTION_IDS = Object.freeze(["home", "learn", "simulations", "practice", "exam"]);
  var LEARN_TAB_IDS = Object.freeze(["part-a", "part-b", "part-c", "part-d", "part-e"]);
  var TAB_ACTIVE_CLASS = "flex-1 min-w-[160px] text-center py-2.5 text-xs md:text-sm font-bold rounded-lg transition-all duration-200 bg-white text-blue-600 shadow-sm cursor-pointer";
  var TAB_INACTIVE_CLASS = "flex-1 min-w-[160px] text-center py-2.5 text-xs md:text-sm font-bold rounded-lg transition-all duration-200 text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 cursor-pointer";
  var TabNavigatorAdapter = class {
    static currentSection = "home";
    static currentLearnTab = "part-a";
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
      if (typeof document === "undefined") return;
      SECTION_IDS.forEach((sec) => {
        const el4 = document.getElementById(`sec-${sec}`);
        if (el4) el4.classList.toggle("hidden", sec !== targetSection);
      });
      document.querySelectorAll("[data-nav-target]").forEach((btn) => {
        if (btn.dataset.navTarget === targetSection) {
          btn.setAttribute("aria-current", "page");
        } else {
          btn.removeAttribute("aria-current");
        }
      });
      this.setMobileMenuOpen(false);
      if (targetSection === "learn") {
        this.switchLearnTab(this.currentLearnTab);
      }
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => {
          const activeContainer = document.getElementById(`sec-${targetSection}`);
          if (activeContainer) KaTeXAdapter.renderAllMath(activeContainer);
        });
      }
      if (focus) {
        window.scrollTo({ top: 0, behavior: "auto" });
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
      if (typeof document === "undefined") return;
      LEARN_TAB_IDS.forEach((key) => {
        const btn = document.getElementById(`btn-tab-${key}`);
        const content = document.getElementById(`learn-tab-${key}`);
        const isActive = key === tabId;
        if (btn) {
          btn.className = isActive ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS;
          btn.setAttribute("aria-selected", String(isActive));
        }
        if (content) content.classList.toggle("hidden", !isActive);
      });
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => {
          const content = document.getElementById(`learn-tab-${tabId}`);
          if (content) KaTeXAdapter.renderAllMath(content);
        });
      }
    }
    /** Open a specific PART of the Learn section from anywhere (e.g. a Home card). */
    static openLearnPart(tabId) {
      this.switchLearnTab(tabId);
      this.showSection("learn");
    }
    static setMobileMenuOpen(isOpen) {
      if (typeof document === "undefined") return;
      const mobileMenu = document.getElementById("mobile-menu");
      if (mobileMenu) mobileMenu.classList.toggle("hidden", !isOpen);
      const toggle = document.getElementById("btn-mobile-menu");
      if (toggle) toggle.setAttribute("aria-expanded", String(Boolean(isOpen)));
    }
    static toggleMobileMenu() {
      if (typeof document === "undefined") return;
      const mobileMenu = document.getElementById("mobile-menu");
      if (mobileMenu) this.setMobileMenuOpen(mobileMenu.classList.contains("hidden"));
    }
    static init() {
      if (typeof window !== "undefined") {
        window.showSection = (sectionId) => this.showSection(sectionId);
        window.switchLearnTab = (tabId) => this.switchLearnTab(tabId);
        window.openLearnPart = (tabId) => this.openLearnPart(tabId);
        window.toggleMobileMenu = () => this.toggleMobileMenu();
      }
      this.showSection("home", { focus: false });
    }
  };

  // src/physics/units.js
  function requireFiniteNumber(value, name) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError(`${name} must be a finite number (received: ${String(value)})`);
    }
    return value;
  }
  function requirePositive(value, name) {
    requireFiniteNumber(value, name);
    if (value <= 0) {
      throw new RangeError(`${name} must be greater than zero (received: ${value})`);
    }
    return value;
  }
  function requireNonNegative(value, name) {
    requireFiniteNumber(value, name);
    if (value < 0) {
      throw new RangeError(`${name} must not be negative (received: ${value})`);
    }
    return value;
  }
  function requireInteger(value, name) {
    requireFiniteNumber(value, name);
    if (!Number.isInteger(value)) {
      throw new TypeError(`${name} must be an integer (received: ${value})`);
    }
    return value;
  }

  // src/physics/decay.js
  var DECAY_PARTICLES = Object.freeze({
    alpha: Object.freeze({ A: 4, Z: 2 }),
    betaMinus: Object.freeze({ A: 0, Z: -1 }),
    betaPlus: Object.freeze({ A: 0, Z: 1 }),
    gamma: Object.freeze({ A: 0, Z: 0 })
  });
  function requireNucleus(A, Z) {
    requireInteger(A, "A");
    requireInteger(Z, "Z");
    if (Z < 0) throw new RangeError(`Z must not be negative (received: ${Z})`);
    if (A < 1) throw new RangeError(`A must be at least 1 (received: ${A})`);
    if (A < Z) throw new RangeError(`A must not be smaller than Z (received: A = ${A}, Z = ${Z})`);
  }
  function particleOf(kind) {
    if (!Object.hasOwn(DECAY_PARTICLES, kind)) throw new RangeError(`Unknown decay: "${String(kind)}"`);
    return DECAY_PARTICLES[kind];
  }
  function solveUnknownInDecay(kind, { parent, daughter } = {}) {
    const particle = particleOf(kind);
    if (parent === void 0 === (daughter === void 0)) {
      throw new TypeError("Give either the parent or the daughter nucleus, not both");
    }
    const known = parent ?? daughter;
    requireNucleus(known.A, known.Z);
    const sign = parent ? -1 : 1;
    const A = known.A + sign * particle.A;
    const Z = known.Z + sign * particle.Z;
    requireNucleus(A, Z);
    return Object.freeze({ A, Z });
  }
  function activity(decayConstant, nuclei) {
    return requirePositive(decayConstant, "decayConstant") * requireNonNegative(nuclei, "nuclei");
  }
  function decayConstantFromActivity(activityBq, nuclei) {
    return requirePositive(activityBq, "activityBq") / requirePositive(nuclei, "nuclei");
  }
  var curieToBq = (curies) => requireNonNegative(curies, "curies") * CURIE_BQ;
  var bqToCurie = (becquerels) => requireNonNegative(becquerels, "becquerels") / CURIE_BQ;
  function nucleiFromMass(mass, molarMass, avogadro) {
    return requirePositive(avogadro, "avogadro") * requireNonNegative(mass, "mass") / requirePositive(molarMass, "molarMass");
  }
  function remainingExp(initial, decayConstant, time) {
    requireNonNegative(initial, "initial");
    requirePositive(decayConstant, "decayConstant");
    requireNonNegative(time, "time");
    return initial * Math.exp(-decayConstant * time);
  }
  function remainingHalvings(initial, halvings) {
    requireNonNegative(initial, "initial");
    requireInteger(halvings, "halvings");
    requireNonNegative(halvings, "halvings");
    return initial / 2 ** halvings;
  }
  var halfLifeFromLambda = (decayConstant) => LN2 / requirePositive(decayConstant, "decayConstant");
  var lambdaFromHalfLife = (halfLife2) => LN2 / requirePositive(halfLife2, "halfLife");
  function timeForFraction(halfLife2, fraction) {
    requirePositive(halfLife2, "halfLife");
    requireFiniteNumber(fraction, "fraction");
    if (fraction <= 0 || fraction > 1) throw new RangeError(`fraction must be in (0, 1] (received: ${fraction})`);
    const halvings = Math.round(-Math.log2(fraction));
    if (Math.abs(fraction * 2 ** halvings - 1) > 1e-9) {
      throw new RangeError(`fraction must be 1/2\u207F with a whole n (received: ${fraction})`);
    }
    return { halvings, time: halvings * halfLife2 };
  }

  // src/physics/element-symbols.js
  var element = (Z, symbol, nameTh) => Object.freeze({ Z, symbol, nameTh });
  var ELEMENTS = Object.freeze([
    element(1, "H", "\u0E44\u0E2E\u0E42\u0E14\u0E23\u0E40\u0E08\u0E19"),
    element(2, "He", "\u0E2E\u0E35\u0E40\u0E25\u0E35\u0E22\u0E21"),
    element(3, "Li", "\u0E25\u0E34\u0E40\u0E17\u0E35\u0E22\u0E21"),
    element(4, "Be", "\u0E40\u0E1A\u0E23\u0E34\u0E25\u0E40\u0E25\u0E35\u0E22\u0E21"),
    element(5, "B", "\u0E42\u0E1A\u0E23\u0E2D\u0E19"),
    element(6, "C", "\u0E04\u0E32\u0E23\u0E4C\u0E1A\u0E2D\u0E19"),
    element(7, "N", "\u0E44\u0E19\u0E42\u0E15\u0E23\u0E40\u0E08\u0E19"),
    element(8, "O", "\u0E2D\u0E2D\u0E01\u0E0B\u0E34\u0E40\u0E08\u0E19"),
    element(10, "Ne", "\u0E19\u0E35\u0E2D\u0E2D\u0E19"),
    element(11, "Na", "\u0E42\u0E0B\u0E40\u0E14\u0E35\u0E22\u0E21"),
    element(12, "Mg", "\u0E41\u0E21\u0E01\u0E19\u0E35\u0E40\u0E0B\u0E35\u0E22\u0E21"),
    element(13, "Al", "\u0E2D\u0E30\u0E25\u0E39\u0E21\u0E34\u0E40\u0E19\u0E35\u0E22\u0E21"),
    element(15, "P", "\u0E1F\u0E2D\u0E2A\u0E1F\u0E2D\u0E23\u0E31\u0E2A"),
    element(16, "S", "\u0E01\u0E33\u0E21\u0E30\u0E16\u0E31\u0E19"),
    element(17, "Cl", null),
    element(19, "K", "\u0E42\u0E1E\u0E41\u0E17\u0E2A\u0E40\u0E0B\u0E35\u0E22\u0E21"),
    element(20, "Ca", "\u0E41\u0E04\u0E25\u0E40\u0E0B\u0E35\u0E22\u0E21"),
    element(21, "Sc", "\u0E2A\u0E41\u0E01\u0E19\u0E40\u0E14\u0E35\u0E22\u0E21"),
    element(26, "Fe", "\u0E40\u0E2B\u0E25\u0E47\u0E01"),
    element(27, "Co", "\u0E42\u0E04\u0E1A\u0E2D\u0E25\u0E15\u0E4C"),
    element(28, "Ni", "\u0E19\u0E34\u0E01\u0E40\u0E01\u0E34\u0E25"),
    element(36, "Kr", "\u0E04\u0E23\u0E34\u0E1B\u0E15\u0E2D\u0E19"),
    element(38, "Sr", null),
    element(48, "Cd", "\u0E41\u0E04\u0E14\u0E40\u0E21\u0E35\u0E22\u0E21"),
    element(53, "I", "\u0E44\u0E2D\u0E42\u0E2D\u0E14\u0E35\u0E19"),
    element(54, "Xe", "\u0E0B\u0E35\u0E19\u0E2D\u0E19"),
    element(55, "Cs", "\u0E0B\u0E35\u0E40\u0E0B\u0E35\u0E22\u0E21"),
    element(56, "Ba", "\u0E41\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E21"),
    element(78, "Pt", "\u0E41\u0E1E\u0E25\u0E17\u0E34\u0E19\u0E31\u0E21"),
    element(79, "Au", "\u0E17\u0E2D\u0E07\u0E04\u0E33"),
    element(80, "Hg", "\u0E1B\u0E23\u0E2D\u0E17"),
    element(82, "Pb", "\u0E15\u0E30\u0E01\u0E31\u0E48\u0E27"),
    element(83, "Bi", "\u0E1A\u0E34\u0E2A\u0E21\u0E31\u0E17"),
    element(84, "Po", "\u0E1E\u0E2D\u0E42\u0E25\u0E40\u0E19\u0E35\u0E22\u0E21"),
    element(86, "Rn", "\u0E40\u0E23\u0E14\u0E2D\u0E19"),
    element(88, "Ra", "\u0E40\u0E23\u0E40\u0E14\u0E35\u0E22\u0E21"),
    element(89, "Ac", null),
    element(90, "Th", "\u0E17\u0E2D\u0E40\u0E23\u0E35\u0E22\u0E21"),
    element(91, "Pa", "\u0E42\u0E1E\u0E23\u0E41\u0E17\u0E01\u0E17\u0E34\u0E40\u0E19\u0E35\u0E22\u0E21"),
    element(92, "U", "\u0E22\u0E39\u0E40\u0E23\u0E40\u0E19\u0E35\u0E22\u0E21"),
    element(94, "Pu", "\u0E1E\u0E25\u0E39\u0E42\u0E17\u0E40\u0E19\u0E35\u0E22\u0E21"),
    element(95, "Am", "\u0E2D\u0E40\u0E21\u0E23\u0E34\u0E40\u0E0B\u0E35\u0E22\u0E21")
  ]);
  var BY_NUMBER = new Map(ELEMENTS.map((item) => [item.Z, item]));
  function elementOf(Z) {
    const found = BY_NUMBER.get(Z);
    if (!found) throw new RangeError(`Element with Z = ${String(Z)} is not in the textbook's section`);
    return found;
  }

  // src/physics/radiation-data.js
  var TABLE_20_4 = "\u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E2A\u0E2A\u0E27\u0E17. \u0E1F\u0E34\u0E2A\u0E34\u0E01\u0E2A\u0E4C \u0E40\u0E25\u0E48\u0E21 6 \u0E15\u0E32\u0E23\u0E32\u0E07 20.4 \u0E2B\u0E19\u0E49\u0E32 136";
  var TABLE_20_5 = "\u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E2A\u0E2A\u0E27\u0E17. \u0E1F\u0E34\u0E2A\u0E34\u0E01\u0E2A\u0E4C \u0E40\u0E25\u0E48\u0E21 6 \u0E15\u0E32\u0E23\u0E32\u0E07 20.5 \u0E2B\u0E19\u0E49\u0E32 156";
  var RADIATIONS = Object.freeze([
    Object.freeze({
      id: "alpha",
      symbol: "\u03B1",
      nameTh: "\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E2D\u0E25\u0E1F\u0E32",
      compositionTh: "\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E2E\u0E35\u0E40\u0E25\u0E35\u0E22\u0E21\u0E04\u0E27\u0E32\u0E21\u0E40\u0E23\u0E47\u0E27\u0E2A\u0E39\u0E07",
      chargeNumber: 2,
      chargeTh: "+2e",
      massU: 4.001506,
      massKg: 6644657e-33,
      rangeInAirTh: "3\u20135 cm",
      deflectionTh: "\u0E40\u0E1A\u0E35\u0E48\u0E22\u0E07\u0E40\u0E1A\u0E19",
      ionisation: 2500,
      stoppedBy: "paper",
      source: TABLE_20_4
    }),
    Object.freeze({
      id: "beta",
      symbol: "\u03B2",
      nameTh: "\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E1A\u0E35\u0E15\u0E32",
      compositionTh: "\u0E2D\u0E34\u0E40\u0E25\u0E47\u0E01\u0E15\u0E23\u0E2D\u0E19\u0E04\u0E27\u0E32\u0E21\u0E40\u0E23\u0E47\u0E27\u0E2A\u0E39\u0E07",
      chargeNumber: -1,
      chargeTh: "\u22121e",
      massU: 549e-6,
      massKg: 910939e-36,
      rangeInAirTh: "1\u201330 m",
      deflectionTh: "\u0E40\u0E1A\u0E35\u0E48\u0E22\u0E07\u0E40\u0E1A\u0E19\u0E44\u0E1B\u0E43\u0E19\u0E17\u0E34\u0E28\u0E17\u0E32\u0E07\u0E15\u0E23\u0E07\u0E02\u0E49\u0E32\u0E21\u0E01\u0E31\u0E1A\u0E41\u0E2D\u0E25\u0E1F\u0E32 \u0E41\u0E25\u0E30\u0E40\u0E1A\u0E35\u0E48\u0E22\u0E07\u0E40\u0E1A\u0E19\u0E21\u0E32\u0E01\u0E01\u0E27\u0E48\u0E32\u0E41\u0E2D\u0E25\u0E1F\u0E32",
      ionisation: 100,
      stoppedBy: "metal",
      source: TABLE_20_4
    }),
    Object.freeze({
      id: "gamma",
      symbol: "\u03B3",
      nameTh: "\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E01\u0E21\u0E21\u0E32",
      compositionTh: "\u0E04\u0E25\u0E37\u0E48\u0E19\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01\u0E44\u0E1F\u0E1F\u0E49\u0E32\u0E04\u0E27\u0E32\u0E21\u0E16\u0E35\u0E48\u0E2A\u0E39\u0E07",
      chargeNumber: 0,
      chargeTh: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E1B\u0E23\u0E30\u0E08\u0E38 (\u0E40\u0E1B\u0E47\u0E19\u0E01\u0E25\u0E32\u0E07)",
      massU: 0,
      massKg: 0,
      rangeInAirTh: "\u0E21\u0E32\u0E01\u0E01\u0E27\u0E48\u0E32\u0E41\u0E2D\u0E25\u0E1F\u0E32\u0E41\u0E25\u0E30\u0E1A\u0E35\u0E15\u0E32\u0E21\u0E32\u0E01",
      deflectionTh: "\u0E44\u0E21\u0E48\u0E40\u0E1A\u0E35\u0E48\u0E22\u0E07\u0E40\u0E1A\u0E19",
      ionisation: 1,
      stoppedBy: "lead",
      source: TABLE_20_4
    })
  ]);
  var BARRIERS = Object.freeze(["paper", "metal", "lead"]);
  function passesBarrier(radiationId, barrier) {
    if (!BARRIERS.includes(barrier)) throw new RangeError(`Unknown barrier: "${String(barrier)}"`);
    return BARRIERS.indexOf(barrier) < BARRIERS.indexOf(getRadiation(radiationId).stoppedBy);
  }
  function deflectionSide(chargeNumber, field) {
    if (field !== "into" && field !== "out") throw new RangeError(`Unknown field direction: "${String(field)}"`);
    if (!Number.isFinite(chargeNumber)) throw new RangeError("chargeNumber must be a finite number");
    if (chargeNumber === 0) return 0;
    return chargeNumber > 0 === (field === "into") ? -1 : 1;
  }
  function getRadiation(id) {
    const found = RADIATIONS.find((item) => item.id === id);
    if (!found) throw new RangeError(`Unknown radiation: "${String(id)}"`);
    return found;
  }
  var halfLife = (id, symbol, A, nameTh, value, unit, unitTh) => Object.freeze({ id, symbol, A, nameTh, halfLife: value, unit, unitTh, source: TABLE_20_5 });
  var HALF_LIVES = Object.freeze([
    halfLife("Po-194", "Po", 194, "\u0E1E\u0E2D\u0E42\u0E25\u0E40\u0E19\u0E35\u0E22\u0E21-194", 0.392, "s", "\u0E27\u0E34\u0E19\u0E32\u0E17\u0E35"),
    halfLife("Rn-220", "Rn", 220, "\u0E40\u0E23\u0E14\u0E2D\u0E19-220", 55.6, "s", "\u0E27\u0E34\u0E19\u0E32\u0E17\u0E35"),
    halfLife("Na-24", "Na", 24, "\u0E42\u0E0B\u0E40\u0E14\u0E35\u0E22\u0E21-24", 15, "h", "\u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07"),
    halfLife("I-131", "I", 131, "\u0E44\u0E2D\u0E42\u0E2D\u0E14\u0E35\u0E19-131", 8, "day", "\u0E27\u0E31\u0E19"),
    halfLife("S-35", "S", 35, "\u0E01\u0E33\u0E21\u0E30\u0E16\u0E31\u0E19-35", 87, "day", "\u0E27\u0E31\u0E19"),
    halfLife("Co-60", "Co", 60, "\u0E42\u0E04\u0E1A\u0E2D\u0E25\u0E15\u0E4C-60", 5.3, "year", "\u0E1B\u0E35"),
    halfLife("Cs-137", "Cs", 137, "\u0E0B\u0E35\u0E40\u0E0B\u0E35\u0E22\u0E21-137", 30, "year", "\u0E1B\u0E35"),
    halfLife("C-14", "C", 14, "\u0E04\u0E32\u0E23\u0E4C\u0E1A\u0E2D\u0E19-14", 5730, "year", "\u0E1B\u0E35"),
    halfLife("U-235", "U", 235, "\u0E22\u0E39\u0E40\u0E23\u0E40\u0E19\u0E35\u0E22\u0E21-235", 71e7, "year", "\u0E1B\u0E35"),
    halfLife("K-40", "K", 40, "\u0E42\u0E1E\u0E41\u0E17\u0E2A\u0E40\u0E0B\u0E35\u0E22\u0E21-40", 13e8, "year", "\u0E1B\u0E35")
  ]);
  function getHalfLife(id) {
    const found = HALF_LIVES.find((item) => item.id === id);
    if (!found) throw new RangeError(`"${String(id)}" is not in table 20.5`);
    return found;
  }

  // src/utils/format.js
  function toSuperscriptExponent(exp) {
    const map = {
      "-": "\u207B",
      "0": "\u2070",
      "1": "\xB9",
      "2": "\xB2",
      "3": "\xB3",
      "4": "\u2074",
      "5": "\u2075",
      "6": "\u2076",
      "7": "\u2077",
      "8": "\u2078",
      "9": "\u2079"
    };
    return String(exp).split("").map((ch) => map[ch] || ch).join("");
  }
  function splitScientific(val, decimals) {
    const [mantissa, exponent] = val.toExponential(decimals).split("e");
    return { mantissa, exponent: Number(exponent) };
  }
  function requireNumber(num) {
    const val = Number(num);
    if (typeof num === "boolean" || num === null || num === void 0 || Number.isNaN(val)) {
      throw new TypeError(`Cannot format a non-numeric value: ${String(num)}`);
    }
    return val;
  }
  function formatSignificantWith(num, sigFigs, scientific, infinityText) {
    const val = requireNumber(num);
    if (!Number.isInteger(sigFigs) || sigFigs < 1 || sigFigs > 15) {
      throw new RangeError(`sigFigs must be an integer from 1 to 15 (received: ${sigFigs})`);
    }
    if (val === 0) return "0";
    if (!Number.isFinite(val)) return val > 0 ? infinityText : `-${infinityText}`;
    const absVal = Math.abs(val);
    if (absVal >= 0.01 && absVal < 1e4) {
      const fixed = val.toPrecision(sigFigs);
      return fixed.includes("e") ? String(Math.round(Number(fixed))) : fixed;
    }
    const { mantissa, exponent } = splitScientific(val, sigFigs - 1);
    return scientific(mantissa, exponent);
  }
  function formatLatexSignificant(num, sigFigs = 3) {
    return formatSignificantWith(
      num,
      sigFigs,
      (m, e) => `${m} \\times 10^{${e}}`,
      "\\infty"
    );
  }
  function formatSignificant(num, sigFigs = 3) {
    return formatSignificantWith(
      num,
      sigFigs,
      (m, e) => `${m} \xD7 10${toSuperscriptExponent(e)}`,
      "\u221E"
    );
  }

  // src/application/nuclide-format.js
  var nuclearSymbolLatex = ({ symbol, Z, A, excited = false }) => `{}^{${A}}_{${Z}}\\text{${symbol}}${excited ? "^{*}" : ""}`;
  var nucleusLatex = ({ A, Z }, { excited = false } = {}) => nuclearSymbolLatex({ symbol: elementOf(Z).symbol, Z, A, excited });
  var EMITTED_LATEX = Object.freeze({
    alpha: "{}^{4}_{2}\\text{He}",
    betaMinus: "{}^{0}_{-1}\\text{e} + \\overline{\\nu}_e",
    betaPlus: "{}^{0}_{+1}\\text{e} + \\nu_e",
    gamma: "\\gamma"
  });
  var DECAY_TH = Object.freeze({
    alpha: "\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E41\u0E2D\u0E25\u0E1F\u0E32",
    betaMinus: "\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E1A\u0E35\u0E15\u0E32\u0E25\u0E1A",
    betaPlus: "\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E1A\u0E35\u0E15\u0E32\u0E1A\u0E27\u0E01",
    gamma: "\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E41\u0E01\u0E21\u0E21\u0E32"
  });
  var decayEquationLatex = (kind, parent, daughter) => `${parent} \\rightarrow ${daughter} + ${EMITTED_LATEX[kind]}`;
  var quantityLatex = (value, figures, unitLatex = "") => `${formatLatexSignificant(value, figures)}${unitLatex ? `\\ ${unitLatex}` : ""}`;
  var TIME_UNIT_LATEX = Object.freeze({ s: "\\text{s}", min: "\\text{min}", h: "\\text{h}", day: "\\text{day}", year: "\\text{year}" });
  var perTimeLatex = (unit) => `${TIME_UNIT_LATEX[unit]}^{-1}`;

  // src/application/worked-examples.js
  var X_LATEX = "{}^{A}_{Z}\\text{X}";
  var signed = (value) => value < 0 ? `(${value})` : String(value);
  function buildRadium() {
    const parent = { A: 226, Z: 88 };
    const daughter = solveUnknownInDecay("alpha", { parent });
    const found = elementOf(daughter.Z);
    return {
      titleTh: "\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E41\u0E2D\u0E25\u0E1F\u0E32\u0E02\u0E2D\u0E07\u0E40\u0E23\u0E40\u0E14\u0E35\u0E22\u0E21-226",
      problemTh: "\u0E40\u0E23\u0E40\u0E14\u0E35\u0E22\u0E21-226 \u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E41\u0E2D\u0E25\u0E1F\u0E32\u0E41\u0E25\u0E49\u0E27\u0E01\u0E25\u0E32\u0E22\u0E40\u0E1B\u0E47\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A X \u0E15\u0E32\u0E21\u0E2A\u0E21\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14 \u0E01. A \u0E41\u0E25\u0E30 Z \u0E21\u0E35\u0E04\u0E48\u0E32\u0E40\u0E17\u0E48\u0E32\u0E43\u0E14 \u0E02. X \u0E04\u0E37\u0E2D\u0E18\u0E32\u0E15\u0E38\u0E2D\u0E30\u0E44\u0E23",
      given: [decayEquationLatex("alpha", nucleusLatex(parent), X_LATEX)],
      steps: [
        { labelTh: "\u0E1C\u0E25\u0E23\u0E27\u0E21\u0E02\u0E2D\u0E07\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E01\u0E48\u0E2D\u0E19\u0E41\u0E25\u0E30\u0E2B\u0E25\u0E31\u0E07\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19", latex: `${parent.A} = A + ${DECAY_PARTICLES.alpha.A} \\quad\\Rightarrow\\quad A = ${daughter.A}` },
        { labelTh: "\u0E1C\u0E25\u0E23\u0E27\u0E21\u0E02\u0E2D\u0E07\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E01\u0E48\u0E2D\u0E19\u0E41\u0E25\u0E30\u0E2B\u0E25\u0E31\u0E07\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19", latex: `${parent.Z} = Z + ${DECAY_PARTICLES.alpha.Z} \\quad\\Rightarrow\\quad Z = ${daughter.Z}` },
        { labelTh: `\u0E18\u0E32\u0E15\u0E38\u0E17\u0E35\u0E48\u0E21\u0E35\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21 ${daughter.Z} \u0E04\u0E37\u0E2D${found.nameTh}`, latex: decayEquationLatex("alpha", nucleusLatex(parent), nucleusLatex(daughter)) }
      ],
      answer: { ...daughter, latex: `A = ${daughter.A},\\quad Z = ${daughter.Z},\\quad \\text{X} = \\text{${found.symbol}}` },
      notes: []
    };
  }
  function buildWhichElement({ kind, parent, daughter, titleTh, noteTh }) {
    const isParentUnknown = parent === void 0;
    const unknown = solveUnknownInDecay(kind, isParentUnknown ? { daughter } : { parent });
    const found = elementOf(unknown.Z);
    const particle = DECAY_PARTICLES[kind];
    const excited = kind === "gamma";
    const known = parent ?? daughter;
    const equation = isParentUnknown ? (x) => decayEquationLatex(kind, x, nucleusLatex(daughter)) : (x) => decayEquationLatex(kind, nucleusLatex(parent), x);
    const balance = (letter) => isParentUnknown ? `${letter} = ${known[letter]} + ${signed(particle[letter])}` : `${known[letter]} = ${letter} + ${signed(particle[letter])}`;
    const symbol = `\\text{${found.symbol}}${excited ? "^{*}" : ""}`;
    return {
      titleTh,
      problemTh: "\u0E08\u0E32\u0E01\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E15\u0E48\u0E2D\u0E44\u0E1B\u0E19\u0E35\u0E49 X \u0E04\u0E37\u0E2D\u0E18\u0E32\u0E15\u0E38\u0E2D\u0E30\u0E44\u0E23",
      given: [equation("\\text{X}")],
      steps: [
        { labelTh: "\u0E40\u0E02\u0E35\u0E22\u0E19\u0E2A\u0E21\u0E01\u0E32\u0E23\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E42\u0E14\u0E22\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25 A \u0E41\u0E25\u0E30\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21 Z \u0E02\u0E2D\u0E07 X", latex: equation(`${X_LATEX}`) },
        { labelTh: "\u0E1C\u0E25\u0E23\u0E27\u0E21\u0E02\u0E2D\u0E07\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E01\u0E48\u0E2D\u0E19\u0E41\u0E25\u0E30\u0E2B\u0E25\u0E31\u0E07\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19", latex: `${balance("Z")} \\quad\\Rightarrow\\quad Z = ${unknown.Z}` },
        { labelTh: "\u0E1C\u0E25\u0E23\u0E27\u0E21\u0E02\u0E2D\u0E07\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E01\u0E48\u0E2D\u0E19\u0E41\u0E25\u0E30\u0E2B\u0E25\u0E31\u0E07\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19", latex: `${balance("A")} \\quad\\Rightarrow\\quad A = ${unknown.A}` }
      ],
      answer: { ...unknown, latex: `Z = ${unknown.Z} \\quad\\Rightarrow\\quad \\text{X} = ${symbol}` },
      notes: [{ kind: "info", textTh: noteTh }]
    };
  }
  function buildBismuth() {
    const lambda = 16e-7;
    const nuclei = 25e11;
    const becquerels = activity(lambda, nuclei);
    const curies = bqToCurie(becquerels);
    return {
      titleTh: "\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E02\u0E2D\u0E07\u0E1A\u0E34\u0E2A\u0E21\u0E31\u0E17-210",
      problemTh: "\u0E1A\u0E34\u0E2A\u0E21\u0E31\u0E17-210 \u0E21\u0E35\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 1.6 \xD7 10\u207B\u2076 \u0E15\u0E48\u0E2D\u0E27\u0E34\u0E19\u0E32\u0E17\u0E35 \u0E41\u0E25\u0E30\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E1A\u0E35\u0E15\u0E32\u0E25\u0E1A \u0E16\u0E49\u0E32\u0E43\u0E19\u0E02\u0E13\u0E30\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E21\u0E35\u0E1A\u0E34\u0E2A\u0E21\u0E31\u0E17-210 \u0E08\u0E33\u0E19\u0E27\u0E19 2.5 \xD7 10\xB9\xB2 \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A \u0E08\u0E07\u0E2B\u0E32\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E \u0E13 \u0E40\u0E27\u0E25\u0E32\u0E19\u0E31\u0E49\u0E19 \u0E43\u0E19\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E01\u0E34\u0E42\u0E25\u0E40\u0E1A\u0E47\u0E01\u0E40\u0E04\u0E2D\u0E40\u0E23\u0E25\u0E41\u0E25\u0E30\u0E21\u0E34\u0E25\u0E25\u0E34\u0E04\u0E39\u0E23\u0E35",
      given: [
        `\\lambda = ${quantityLatex(lambda, 2, "\\text{s}^{-1}")}`,
        `N = ${quantityLatex(nuclei, 2)}`,
        `1\\ \\text{Ci} = ${quantityLatex(CURIE_BQ, 2, "\\text{Bq}")}`
      ],
      steps: [
        {
          labelTh: "\u0E2B\u0E32\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E08\u0E32\u0E01\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.8)",
          latex: `A = \\lambda N = (${quantityLatex(lambda, 2, "\\text{s}^{-1}")})(${quantityLatex(nuclei, 2)}) = ${quantityLatex(becquerels, 2, "\\text{Bq}")}`
        },
        { labelTh: "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E01\u0E34\u0E42\u0E25\u0E40\u0E1A\u0E47\u0E01\u0E40\u0E04\u0E2D\u0E40\u0E23\u0E25", latex: `A = ${(becquerels / 1e6).toFixed(1)} \\times 10^{3}\\ \\text{kBq}` },
        {
          labelTh: "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E04\u0E39\u0E23\u0E35 \u0E41\u0E25\u0E49\u0E27\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E21\u0E34\u0E25\u0E25\u0E34\u0E04\u0E39\u0E23\u0E35",
          latex: `A = \\dfrac{${quantityLatex(becquerels, 2, "\\text{Bq}")}}{${quantityLatex(CURIE_BQ, 2, "\\text{Bq/Ci}")}} = ${quantityLatex(curies, 3, "\\text{Ci}")} \\approx ${quantityLatex(curies * 1e3, 2, "\\text{mCi}")}`
        }
      ],
      answer: {
        becquerels,
        millicuries: curies * 1e3,
        latex: `A = ${(becquerels / 1e6).toFixed(1)} \\times 10^{3}\\ \\text{kBq} \\approx ${quantityLatex(curies * 1e3, 2, "\\text{mCi}")}`
      },
      notes: []
    };
  }
  function buildLead() {
    const massKg = 3e-14;
    const molarMassKg = 0.214;
    const nuclei = nucleiFromMass(massKg, molarMassKg, AVOGADRO_EXAMPLE);
    const becquerels = curieToBq(1e-3);
    const lambda = decayConstantFromActivity(becquerels, nuclei);
    return {
      titleTh: "\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E02\u0E2D\u0E07\u0E15\u0E30\u0E01\u0E31\u0E48\u0E27-214",
      problemTh: "\u0E15\u0E30\u0E01\u0E31\u0E48\u0E27-214 \u0E1B\u0E23\u0E34\u0E21\u0E32\u0E13 3 \xD7 10\u207B\xB9\u2074 \u0E01\u0E34\u0E42\u0E25\u0E01\u0E23\u0E31\u0E21 \u0E21\u0E35\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E 1 \u0E21\u0E34\u0E25\u0E25\u0E34\u0E04\u0E39\u0E23\u0E35 \u0E08\u0E07\u0E2B\u0E32\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 \u0E01\u0E33\u0E2B\u0E19\u0E14\u0E43\u0E2B\u0E49\u0E15\u0E30\u0E01\u0E31\u0E48\u0E27-214 1 \u0E42\u0E21\u0E25 \u0E21\u0E35\u0E21\u0E27\u0E25 214 \u0E01\u0E23\u0E31\u0E21",
      given: [
        `m = ${quantityLatex(massKg, 1, "\\text{kg}")}`,
        "A = 1\\ \\text{mCi}",
        "M = 214\\ \\text{g/mol}",
        `N_{\\text{A}} = ${quantityLatex(AVOGADRO_EXAMPLE, 5, "\\text{mol}^{-1}")}`
      ],
      steps: [
        {
          labelTh: "\u0E2B\u0E32\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E08\u0E32\u0E01\u0E21\u0E27\u0E25",
          latex: `N = \\dfrac{(${quantityLatex(AVOGADRO_EXAMPLE, 5)})(${quantityLatex(massKg, 1, "\\text{kg}")})}{214 \\times 10^{-3}\\ \\text{kg}} = ${quantityLatex(nuclei, 3)}`
        },
        { labelTh: "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E40\u0E1B\u0E47\u0E19\u0E40\u0E1A\u0E47\u0E01\u0E40\u0E04\u0E2D\u0E40\u0E23\u0E25", latex: `A = 1\\ \\text{mCi} = ${quantityLatex(becquerels, 2, "\\text{Bq}")}` },
        {
          labelTh: "\u0E2B\u0E32\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E08\u0E32\u0E01\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.8)",
          latex: `\\lambda = \\dfrac{A}{N} = \\dfrac{${quantityLatex(becquerels, 2, "\\text{s}^{-1}")}}{${quantityLatex(nuclei, 3)}} = ${quantityLatex(lambda, 3, "\\text{s}^{-1}")}`
        }
      ],
      answer: { nuclei, lambda, latex: `\\lambda = ${quantityLatex(lambda, 3, "\\text{s}^{-1}")}` },
      notes: []
    };
  }
  function buildSodium() {
    const item = getHalfLife("Na-24");
    const time = 75;
    const lambda = lambdaFromHalfLife(item.halfLife);
    const ratio = remainingExp(1, lambda, time);
    const halvings = time / item.halfLife;
    const ratioHalvings = remainingHalvings(1, halvings);
    return {
      titleTh: "\u0E1B\u0E23\u0E34\u0E21\u0E32\u0E13\u0E42\u0E0B\u0E40\u0E14\u0E35\u0E22\u0E21-24 \u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E40\u0E27\u0E25\u0E32\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E1B 75 \u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07",
      problemTh: "\u0E08\u0E32\u0E01\u0E15\u0E32\u0E23\u0E32\u0E07 20.5 \u0E01. \u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E02\u0E2D\u0E07\u0E42\u0E0B\u0E40\u0E14\u0E35\u0E22\u0E21-24 \u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E1A\u0E40\u0E17\u0E48\u0E32\u0E43\u0E14 \u0E02. \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E40\u0E27\u0E25\u0E32\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E1B 75 \u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07 \u0E08\u0E30\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E42\u0E0B\u0E40\u0E14\u0E35\u0E22\u0E21-24 \u0E40\u0E1B\u0E47\u0E19\u0E01\u0E35\u0E48\u0E40\u0E17\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E04\u0E48\u0E32\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19",
      given: [`T_{\\frac{1}{2}} = ${item.halfLife}\\ \\text{h}`, `t = ${time}\\ \\text{h}`, "e^{3.465} = 31.98"],
      steps: [
        {
          labelTh: "\u0E01. \u0E2B\u0E32\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E08\u0E32\u0E01\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.10b)",
          latex: `\\lambda = \\dfrac{${LN2}}{T_{\\frac{1}{2}}} = \\dfrac{${LN2}}{${item.halfLife}\\ \\text{h}} = ${quantityLatex(lambda, 3, "\\text{h}^{-1}")}`
        },
        {
          labelTh: "\u0E02. \u0E2B\u0E32\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E08\u0E32\u0E01\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.9a)",
          latex: `\\begin{aligned} N &= N_0 e^{-\\lambda t} = N_0 e^{-(${quantityLatex(lambda, 3, "\\text{h}^{-1}")})(${time}\\ \\text{h})} \\\\ &= N_0\\left(\\dfrac{1}{e^{3.465}}\\right) = (${quantityLatex(ratio, 3)})N_0 \\end{aligned}`
        },
        { labelTh: "\u0E2D\u0E35\u0E01\u0E27\u0E34\u0E18\u0E35: 75 \u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E08\u0E33\u0E19\u0E27\u0E19\u0E40\u0E15\u0E47\u0E21\u0E40\u0E17\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15", latex: `${time}\\ \\text{h} = n(${item.halfLife}\\ \\text{h}) \\quad\\Rightarrow\\quad n = ${halvings}` },
        { labelTh: "\u0E41\u0E17\u0E19\u0E04\u0E48\u0E32\u0E43\u0E19\u0E2A\u0E21\u0E01\u0E32\u0E23\u0E02\u0E2D\u0E07\u0E08\u0E33\u0E19\u0E27\u0E19\u0E40\u0E15\u0E47\u0E21\u0E40\u0E17\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15", latex: `N = \\dfrac{N_0}{2^n} = \\dfrac{N_0}{2^{${halvings}}} = (${ratioHalvings})N_0` }
      ],
      answer: {
        lambda,
        ratio,
        ratioHalvings,
        latex: `\\lambda = ${quantityLatex(lambda, 3, "\\text{h}^{-1}")},\\quad N \\approx ${ratioHalvings.toFixed(2)}\\,N_0`
      },
      notes: [
        { kind: "info", textTh: "\u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E02\u0E35\u0E22\u0E19\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E19\u0E1A\u0E23\u0E23\u0E17\u0E31\u0E14\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E40\u0E1B\u0E47\u0E19 0.05 \u0E15\u0E48\u0E2D\u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07 \u0E0B\u0E36\u0E48\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E04\u0E48\u0E32\u0E17\u0E35\u0E48\u0E1B\u0E31\u0E14\u0E08\u0E32\u0E01 0.0462 \u0E15\u0E48\u0E2D\u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07" },
        { kind: "info", textTh: "\u0E2A\u0E2D\u0E07\u0E27\u0E34\u0E18\u0E35\u0E43\u0E2B\u0E49\u0E1C\u0E25\u0E15\u0E23\u0E07\u0E01\u0E31\u0E19: 0.03125 \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E1B\u0E31\u0E14\u0E40\u0E1B\u0E47\u0E19\u0E40\u0E25\u0E02\u0E19\u0E31\u0E22\u0E2A\u0E33\u0E04\u0E31\u0E0D 3 \u0E15\u0E31\u0E27\u0E44\u0E14\u0E49 0.0313" }
      ]
    };
  }
  function buildIodine() {
    const halfLife2 = 13.3;
    const initial = 10;
    const left = 2.5;
    const time = 20;
    const { halvings, time: needed } = timeForFraction(halfLife2, left / initial);
    const lambda = lambdaFromHalfLife(halfLife2);
    const exponent = lambda * time;
    const mass = remainingExp(initial, lambda, time);
    return {
      titleTh: "\u0E40\u0E27\u0E25\u0E32\u0E41\u0E25\u0E30\u0E21\u0E27\u0E25\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E02\u0E2D\u0E07\u0E44\u0E2D\u0E42\u0E2D\u0E14\u0E35\u0E19-126",
      problemTh: "\u0E44\u0E2D\u0E42\u0E2D\u0E14\u0E35\u0E19-126 \u0E21\u0E35\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15 13.3 \u0E27\u0E31\u0E19 \u0E16\u0E49\u0E32\u0E43\u0E19\u0E02\u0E13\u0E30\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E21\u0E35\u0E21\u0E27\u0E25 10 \u0E01\u0E23\u0E31\u0E21 \u0E08\u0E07\u0E2B\u0E32\u0E27\u0E48\u0E32 \u0E01. \u0E15\u0E49\u0E2D\u0E07\u0E43\u0E0A\u0E49\u0E40\u0E27\u0E25\u0E32\u0E19\u0E32\u0E19\u0E40\u0E17\u0E48\u0E32\u0E43\u0E14 \u0E08\u0E36\u0E07\u0E08\u0E30\u0E40\u0E2B\u0E25\u0E37\u0E2D 2.5 \u0E01\u0E23\u0E31\u0E21 \u0E02. \u0E16\u0E49\u0E32\u0E40\u0E27\u0E25\u0E32\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E1B 20 \u0E27\u0E31\u0E19 \u0E08\u0E30\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E2D\u0E22\u0E39\u0E48\u0E01\u0E35\u0E48\u0E01\u0E23\u0E31\u0E21",
      given: [`T_{\\frac{1}{2}} = ${halfLife2}\\ \\text{day}`, `m_0 = ${initial}\\ \\text{g}`],
      steps: [
        { labelTh: "\u0E01. \u0E40\u0E02\u0E35\u0E22\u0E19\u0E21\u0E27\u0E25\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E43\u0E19\u0E23\u0E39\u0E1B m\u2080/2\u207F", latex: `${left}\\ \\text{g} = \\dfrac{${initial}\\ \\text{g}}{${initial / left}} = \\dfrac{${initial}\\ \\text{g}}{2^{${halvings}}} \\quad\\Rightarrow\\quad n = ${halvings}` },
        { labelTh: "\u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E43\u0E0A\u0E49\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E1A n \u0E40\u0E17\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15", latex: `t = nT_{\\frac{1}{2}} = ${halvings}(${halfLife2}\\ \\text{day}) = ${quantityLatex(needed, 3, "\\text{day}")}` },
        { labelTh: "\u0E02. \u0E2B\u0E32\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E08\u0E32\u0E01\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.10b)", latex: `\\lambda = \\dfrac{${LN2}}{${halfLife2}\\ \\text{day}} = ${quantityLatex(lambda, 3, "\\text{day}^{-1}")}` },
        {
          labelTh: "\u0E2B\u0E32\u0E21\u0E27\u0E25\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E08\u0E32\u0E01\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.9c)",
          latex: `\\begin{aligned} m &= m_0 e^{-\\lambda t} = (${initial}\\ \\text{g})e^{-(${quantityLatex(lambda, 3, "\\text{day}^{-1}")})(${time}\\ \\text{day})} \\\\ &= (${initial}\\ \\text{g})e^{-${exponent.toFixed(3)}} = ${quantityLatex(mass, 3, "\\text{g}")} \\end{aligned}`
        }
      ],
      answer: {
        time: needed,
        lambda,
        mass,
        latex: `t = ${quantityLatex(needed, 3, "\\text{day}")},\\quad m \\approx ${quantityLatex(mass, 3, "\\text{g}")}`
      },
      notes: [
        {
          kind: "info",
          textTh: "\u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D\u0E40\u0E23\u0E35\u0E22\u0E19\u0E40\u0E02\u0E35\u0E22\u0E19\u0E02\u0E31\u0E49\u0E19\u0E01\u0E25\u0E32\u0E07\u0E40\u0E1B\u0E47\u0E19 e\u207B\xB9\xB7\u2070 \u0E41\u0E25\u0E30 10/e \u0E0B\u0E36\u0E48\u0E07\u0E43\u0E2B\u0E49\u0E04\u0E48\u0E32 3.68 \u0E01\u0E23\u0E31\u0E21 \u0E41\u0E15\u0E48\u0E04\u0E33\u0E15\u0E2D\u0E1A 3.53 \u0E01\u0E23\u0E31\u0E21\u0E43\u0E19\u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 \u0E17\u0E35\u0E48\u0E19\u0E35\u0E48\u0E08\u0E36\u0E07\u0E41\u0E2A\u0E14\u0E07\u0E40\u0E25\u0E02\u0E0A\u0E35\u0E49\u0E01\u0E33\u0E25\u0E31\u0E07 1.042 \u0E42\u0E14\u0E22\u0E44\u0E21\u0E48\u0E1B\u0E31\u0E14"
        }
      ]
    };
  }
  var EXAMPLES = /* @__PURE__ */ new Map([
    ["radium-226", buildRadium],
    ["polonium-215", () => buildWhichElement({
      kind: "alpha",
      parent: { A: 215, Z: 84 },
      titleTh: "\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E25\u0E39\u0E01\u0E02\u0E2D\u0E07\u0E1E\u0E2D\u0E42\u0E25\u0E40\u0E19\u0E35\u0E22\u0E21-215",
      noteTh: "\u0E18\u0E32\u0E15\u0E38\u0E17\u0E35\u0E48\u0E21\u0E35\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21 82 \u0E04\u0E37\u0E2D\u0E15\u0E30\u0E01\u0E31\u0E48\u0E27"
    })],
    ["iron-55", () => buildWhichElement({
      kind: "betaPlus",
      daughter: { A: 55, Z: 26 },
      titleTh: "\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E41\u0E21\u0E48\u0E02\u0E2D\u0E07\u0E40\u0E2B\u0E25\u0E47\u0E01-55",
      noteTh: "\u0E18\u0E32\u0E15\u0E38\u0E17\u0E35\u0E48\u0E21\u0E35\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21 27 \u0E04\u0E37\u0E2D\u0E42\u0E04\u0E1A\u0E2D\u0E25\u0E15\u0E4C"
    })],
    ["nickel-65", () => buildWhichElement({
      kind: "gamma",
      daughter: { A: 65, Z: 28 },
      titleTh: "\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E41\u0E21\u0E48\u0E02\u0E2D\u0E07\u0E19\u0E34\u0E01\u0E40\u0E01\u0E34\u0E25-65",
      noteTh: "X \u0E04\u0E37\u0E2D\u0E19\u0E34\u0E01\u0E40\u0E01\u0E34\u0E25\u0E17\u0E35\u0E48\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E23\u0E30\u0E15\u0E38\u0E49\u0E19 \u0E08\u0E36\u0E07\u0E40\u0E02\u0E35\u0E22\u0E19\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E2B\u0E21\u0E32\u0E22 * \u0E01\u0E33\u0E01\u0E31\u0E1A"
    })],
    ["bismuth-210", buildBismuth],
    ["lead-214", buildLead],
    ["sodium-24", buildSodium],
    ["iodine-126", buildIodine]
  ]);
  function buildWorkedExample(id) {
    const build = EXAMPLES.get(id);
    if (!build) throw new RangeError(`Unknown worked example: "${id}"`);
    return { id, ...build() };
  }

  // src/adapters/ui/worked-examples-ui.js
  var NOTE_STYLES = Object.freeze({
    info: {
      box: "bg-sky-50 border-sky-200 text-sky-900",
      icon: "fa-solid fa-circle-info text-sky-600"
    },
    warning: {
      box: "bg-amber-50 border-amber-300 text-amber-900",
      icon: "fa-solid fa-triangle-exclamation text-amber-600"
    }
  });
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== void 0) node.textContent = text;
    return node;
  }
  var WorkedExamplesUIAdapter = class {
    /** Render every worked example placeholder found under `root`. */
    static renderAll(root = document) {
      root.querySelectorAll("[data-worked-example]").forEach((host) => this.renderExample(host));
    }
    /** @param {HTMLElement} host */
    static renderExample(host) {
      const id = host.dataset.workedExample;
      const label = host.dataset.exampleLabel || "\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07";
      let example;
      try {
        example = buildWorkedExample(id);
      } catch (err) {
        console.error("[WorkedExamplesUIAdapter]", err);
        host.replaceChildren(el("p", "text-sm text-red-700", `\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E2A\u0E14\u0E07\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 "${id}" \u0E44\u0E14\u0E49`));
        return;
      }
      const title = el("h4", "text-base font-bold text-slate-900", `${label}: ${example.titleTh}`);
      const problem = el("p", "text-sm text-slate-700 leading-relaxed", example.problemTh);
      const givenList = el("ul", "flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-800");
      example.given.forEach((latex) => givenList.append(el("li", "", `\\(${latex}\\)`)));
      const givenBlock = el("div", "space-y-1");
      givenBlock.append(el("div", "text-xs font-bold text-slate-500 uppercase tracking-wide", "\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E43\u0E2B\u0E49"), givenList);
      const stepList = el("ol", "space-y-2");
      example.steps.forEach((step, index) => {
        const item = el("li", "rounded-xl bg-slate-50 border border-slate-200 px-3 py-2");
        item.append(
          el("div", "text-xs font-bold text-slate-600", `${index + 1}. ${step.labelTh}`),
          el("div", "text-sm text-slate-900 overflow-x-auto", `\\[${step.latex}\\]`)
        );
        stepList.append(item);
      });
      const answer = el("div", "rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-2");
      answer.append(
        el("div", "text-xs font-bold text-emerald-800", "\u0E04\u0E33\u0E15\u0E2D\u0E1A"),
        el("div", "text-sm text-emerald-950 overflow-x-auto", `\\[${example.answer.latex}\\]`)
      );
      const noteNodes = example.notes.map((note) => {
        const style = NOTE_STYLES[note.kind] ?? NOTE_STYLES.info;
        const box = el("div", `flex items-start gap-2 rounded-xl border px-3 py-2 text-xs leading-relaxed ${style.box}`);
        const icon2 = el("i", `${style.icon} mt-0.5`);
        icon2.setAttribute("aria-hidden", "true");
        box.append(icon2, el("span", "", note.textTh));
        return box;
      });
      host.replaceChildren(title, problem, givenBlock, stepList, answer, ...noteNodes);
    }
  };

  // src/adapters/ui/scroll-regions.js
  var CANDIDATE_SELECTOR = ".overflow-x-auto, .katex-display";
  var FOCUSABLE_SELECTOR = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "summary",
    '[tabindex]:not([tabindex="-1"])'
  ].join(",");
  var MANAGED_ATTRIBUTE = "data-scroll-region";
  var OVERFLOW_TOLERANCE_PX = 1;
  var EQUATION_REGION_LABEL = "\u0E2A\u0E21\u0E01\u0E32\u0E23 \u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E14\u0E39\u0E14\u0E49\u0E32\u0E19\u0E02\u0E49\u0E32\u0E07\u0E44\u0E14\u0E49";
  var GENERIC_REGION_LABEL = "\u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32 \u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E14\u0E39\u0E14\u0E49\u0E32\u0E19\u0E02\u0E49\u0E32\u0E07\u0E44\u0E14\u0E49";
  var initialised = false;
  var refreshScheduled = false;
  function isOverflowing(element2) {
    return element2.scrollWidth - element2.clientWidth > OVERFLOW_TOLERANCE_PX;
  }
  function hasKeyboardAccess(element2) {
    return element2.matches(FOCUSABLE_SELECTOR) || element2.querySelector(FOCUSABLE_SELECTOR) !== null;
  }
  function describeRegion(element2) {
    const caption = element2.querySelector("table > caption");
    const captionText = caption ? caption.textContent.trim() : "";
    if (captionText) return { role: "region", label: captionText };
    if (element2.classList.contains("katex-display")) return { role: "group", label: EQUATION_REGION_LABEL };
    return { role: "group", label: GENERIC_REGION_LABEL };
  }
  function enable(element2) {
    const { role, label } = describeRegion(element2);
    element2.setAttribute("tabindex", "0");
    element2.setAttribute("role", role);
    element2.setAttribute("aria-label", label);
    element2.setAttribute(MANAGED_ATTRIBUTE, "");
  }
  function disable(element2) {
    element2.removeAttribute("tabindex");
    element2.removeAttribute("role");
    element2.removeAttribute("aria-label");
    element2.removeAttribute(MANAGED_ATTRIBUTE);
  }
  function update(element2) {
    const managed = element2.hasAttribute(MANAGED_ATTRIBUTE);
    if (isOverflowing(element2)) {
      if (!managed && !hasKeyboardAccess(element2) && !element2.hasAttribute("role")) enable(element2);
    } else if (managed && document.activeElement !== element2) {
      disable(element2);
    }
  }
  var ScrollRegionsAdapter = class {
    /**
     * Evaluate every scroll container under `root` and add or remove its keyboard access.
     * @param {ParentNode} [root=document]
     */
    static refresh(root = document) {
      if (typeof document === "undefined") return;
      root.querySelectorAll(CANDIDATE_SELECTOR).forEach(update);
    }
    /** Coalesce bursts of layout changes into one refresh per animation frame. */
    static scheduleRefresh() {
      if (refreshScheduled || typeof requestAnimationFrame !== "function") return;
      refreshScheduled = true;
      requestAnimationFrame(() => {
        refreshScheduled = false;
        this.refresh();
      });
    }
    /** Start keeping scroll containers keyboard-accessible. Safe to call more than once. */
    static init() {
      if (typeof document === "undefined" || initialised) return;
      initialised = true;
      window.addEventListener("resize", () => this.scheduleRefresh());
      window.addEventListener("load", () => this.scheduleRefresh());
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => this.scheduleRefresh());
      }
      if (typeof MutationObserver === "function") {
        new MutationObserver(() => this.scheduleRefresh()).observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["class", "hidden"]
        });
      }
      this.scheduleRefresh();
    }
  };

  // src/adapters/canvas/canvas-renderer.js
  var CanvasRenderer = class {
    /**
     * @param {HTMLCanvasElement} canvas
     */
    constructor(canvas) {
      if (!canvas || !(canvas instanceof HTMLCanvasElement)) {
        throw new Error("[CanvasRenderer] Valid HTMLCanvasElement is required");
      }
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.dpr = typeof window !== "undefined" && window.devicePixelRatio || 1;
      this.onResize = null;
      this.resize();
      this._handleResize = () => {
        this.resize();
        if (typeof this.onResize === "function") {
          this.onResize();
        }
      };
      if (typeof window !== "undefined") {
        window.addEventListener("resize", this._handleResize);
      }
      if (typeof ResizeObserver !== "undefined") {
        this._resizeObserver = new ResizeObserver((entries) => {
          for (const entry of entries) {
            const { width, height } = entry.contentRect;
            if (width > 0 && height > 0) {
              if (Math.abs(width - this.width) > 1 || Math.abs(height - this.height) > 1) {
                this.resize();
                if (typeof this.onResize === "function") {
                  this.onResize();
                }
              }
            }
          }
        });
        this._resizeObserver.observe(this.canvas);
      }
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const width = Math.round(rect.width) || this.canvas.clientWidth || 800;
      const height = Math.round(rect.height) || this.canvas.clientHeight || 380;
      this.width = width;
      this.height = height;
      const targetWidth = Math.floor(width * this.dpr);
      const targetHeight = Math.floor(height * this.dpr);
      if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
        this.canvas.width = targetWidth;
        this.canvas.height = targetHeight;
      }
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    clear(bgColor = "#090D16") {
      this.ctx.fillStyle = bgColor;
      this.ctx.fillRect(0, 0, this.width, this.height);
    }
    drawLine(x1, y1, x2, y2, color = "#FFFFFF", lineWidth = 1, dash = []) {
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = lineWidth;
      if (dash.length > 0) this.ctx.setLineDash(dash);
      this.ctx.moveTo(x1, y1);
      this.ctx.lineTo(x2, y2);
      this.ctx.stroke();
      this.ctx.restore();
    }
    drawArrow(x1, y1, x2, y2, color = "#3B82F6", lineWidth = 2, headSize = 7) {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.strokeStyle = color;
      this.ctx.fillStyle = color;
      this.ctx.lineWidth = lineWidth;
      this.ctx.moveTo(x1, y1);
      this.ctx.lineTo(x2, y2);
      this.ctx.stroke();
      this.ctx.beginPath();
      this.ctx.moveTo(x2, y2);
      this.ctx.lineTo(
        x2 - headSize * Math.cos(angle - Math.PI / 6),
        y2 - headSize * Math.sin(angle - Math.PI / 6)
      );
      this.ctx.lineTo(
        x2 - headSize * Math.cos(angle + Math.PI / 6),
        y2 - headSize * Math.sin(angle + Math.PI / 6)
      );
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.restore();
    }
    drawRoundedRect(x, y, w, h, r = 8, { fill = null, stroke = null, lineWidth = 1 } = {}) {
      const radius = Math.min(r, w / 2, h / 2);
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
      ctx.restore();
    }
    drawLabel(text, x, y, {
      font = "12px Prompt, Sarabun, sans-serif",
      color = "#F8FAFC",
      align = "center",
      bgColor = null,
      borderColor = null,
      padding = 4
    } = {}) {
      const ctx = this.ctx;
      ctx.save();
      ctx.font = font;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      if (bgColor || borderColor) {
        const metrics = ctx.measureText(text);
        const textWidth = metrics.width;
        const textHeight = 14;
        let rectX = x - textWidth / 2 - padding;
        if (align === "left") rectX = x - padding;
        if (align === "right") rectX = x - textWidth - padding;
        this.drawRoundedRect(
          rectX,
          y - textHeight / 2 - padding / 2,
          textWidth + padding * 2,
          textHeight + padding,
          5,
          { fill: bgColor, stroke: borderColor, lineWidth: 1 }
        );
      }
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      ctx.restore();
    }
    drawStackedLabel(lines, x, y, {
      font = "11px Prompt, Sarabun, sans-serif",
      color = "#F8FAFC",
      align = "center",
      lineHeight = 15,
      bgColor = null,
      padding = 4
    } = {}) {
      if (!lines || lines.length === 0) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.font = font;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      const totalHeight = lines.length * lineHeight;
      const startY = y - totalHeight / 2 + lineHeight / 2;
      if (bgColor) {
        let maxWidth = 0;
        for (const line of lines) {
          const w = ctx.measureText(line).width;
          if (w > maxWidth) maxWidth = w;
        }
        let rectX = x - maxWidth / 2 - padding;
        if (align === "left") rectX = x - padding;
        if (align === "right") rectX = x - maxWidth - padding;
        this.drawRoundedRect(
          rectX,
          y - totalHeight / 2 - padding / 2,
          maxWidth + padding * 2,
          totalHeight + padding,
          6,
          { fill: bgColor }
        );
      }
      ctx.fillStyle = color;
      lines.forEach((line, idx) => {
        ctx.fillText(line, x, startY + idx * lineHeight);
      });
      ctx.restore();
    }
    destroy() {
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", this._handleResize);
      }
      if (this._resizeObserver) {
        this._resizeObserver.disconnect();
      }
    }
  };

  // src/adapters/canvas/dice-lab-plotter.js
  var COLORS = Object.freeze({
    background: "#090D16",
    panel: "#0f172a",
    panelBorder: "#1e293b",
    axis: "#cbd5e1",
    tick: "#94a3b8",
    grid: "rgba(148, 163, 184, 0.14)",
    title: "#67e8f9",
    point: "#22d3ee",
    selected: "#fbbf24",
    mean: "#f472b6",
    labelBackground: "rgba(15, 23, 42, 0.92)"
  });
  var FONT_UI = "Prompt, Sarabun, sans-serif";
  var FONT_MONO = "Fira Code, monospace";
  function plotArea(width, height) {
    const pad = width < 420 ? 8 : 14;
    return { left: pad + 44, right: width - pad - 14, top: pad + 40, bottom: height - pad - 44 };
  }
  function tickStep(max, count) {
    return [1, 2, 5, 10, 20, 50, 100].find((step) => max / step <= count) ?? 200;
  }
  var DiceLabPlotter = class {
    /**
     * @param {import('./canvas-renderer.js').CanvasRenderer} renderer
     */
    constructor(renderer) {
      this.r = renderer;
      this.ctx = renderer.ctx;
    }
    resize() {
      this.r.resize();
    }
    destroy() {
      this.r.destroy();
    }
    /**
     * @param {object} snapshot - From `DiceLab.getSnapshot()`.
     */
    render(snapshot) {
      const { width, height } = this.r;
      const compact = width < 420;
      const pad = compact ? 8 : 14;
      const area = plotArea(width, height);
      this.r.clear(COLORS.background);
      this.r.drawRoundedRect(pad, pad, width - 2 * pad, height - 2 * pad, 10, { fill: COLORS.panel, stroke: COLORS.panelBorder });
      const title = snapshot.mode === "constant" ? "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E25\u0E39\u0E01\u0E17\u0E35\u0E48\u0E2B\u0E07\u0E32\u0E22\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E15\u0E49\u0E21\u0E2A\u0E35" : "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E25\u0E39\u0E01\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22 3 \u0E23\u0E2D\u0E1A";
      this.r.drawLabel(compact ? title : `${title} \xB7 ${snapshot.diceTh}`, pad + 10, pad + 15, {
        font: `bold ${compact ? 11 : 12}px ${FONT_UI}`,
        color: COLORS.title,
        align: "left"
      });
      if (snapshot.mode === "constant") this.#drawConstant(snapshot, area, compact);
      else this.#drawHalfLife(snapshot, area, compact);
    }
    /** Vertical axis from 0 to `max` with grid lines. @returns {(value: number) => number} value → y */
    #drawVerticalAxis(area, max, step, compact) {
      const { left, right, top, bottom } = area;
      const toY = (value) => bottom - value / max * (bottom - top);
      for (let value = 0; value <= max; value += step) {
        const y = toY(value);
        this.r.drawLine(left, y, right, y, COLORS.grid, 1);
        this.r.drawLine(left - 4, y, left, y, COLORS.tick, 1);
        this.r.drawLabel(String(value), left - 8, y, { font: `${compact ? 9.5 : 10.5}px ${FONT_MONO}`, color: COLORS.tick, align: "right" });
      }
      this.r.drawLine(left, bottom, right, bottom, COLORS.axis, 1.2);
      this.r.drawLine(left, bottom, left, top, COLORS.axis, 1.2);
      this.ctx.save();
      this.ctx.translate(left - 32, (top + bottom) / 2);
      this.ctx.rotate(-Math.PI / 2);
      this.r.drawLabel("\u0E08\u0E33\u0E19\u0E27\u0E19\u0E25\u0E39\u0E01", 0, 0, { font: `${compact ? 10.5 : 11.5}px ${FONT_UI}`, color: COLORS.tick });
      this.ctx.restore();
      return toY;
    }
    #drawConstant({ series, throwIndex }, area, compact) {
      const { left, right, bottom } = area;
      const highest = Math.max(...series.flatMap((row) => row.throws));
      const step = tickStep(Math.max(highest, 1), 6);
      const max = (Math.floor(highest / step) + 1) * step;
      const toY = this.#drawVerticalAxis(area, max, step, compact);
      const groupWidth = (right - left) / series.length;
      series.forEach((row, g) => {
        const start = left + g * groupWidth;
        const slot = (groupWidth - 16) / row.throws.length;
        row.throws.forEach((value, i) => {
          const isSelected = i + 1 === throwIndex;
          const x = start + 8 + i * slot;
          const barWidth = Math.max(3, slot - (compact ? 3 : 8));
          this.ctx.fillStyle = isSelected ? COLORS.selected : COLORS.point;
          this.ctx.fillRect(x, toY(value), barWidth, bottom - toY(value));
        });
        const y = toY(row.mean);
        this.r.drawLine(start + 4, y, start + groupWidth - 6, y, COLORS.mean, 2, [5, 4]);
        row.throws.forEach((value, i) => {
          const isSelected = i + 1 === throwIndex;
          if (compact && !isSelected) return;
          const barWidth = Math.max(3, slot - (compact ? 3 : 8));
          this.r.drawLabel(String(value), start + 8 + i * slot + barWidth / 2, toY(value) - 11, {
            font: `bold ${compact ? 10 : 11}px ${FONT_MONO}`,
            color: isSelected ? COLORS.selected : COLORS.axis,
            bgColor: COLORS.labelBackground,
            padding: 2
          });
        });
        this.r.drawLabel(`\u0E17\u0E2D\u0E14 ${row.dice} \u0E25\u0E39\u0E01`, start + groupWidth / 2, bottom + 14, { font: `${compact ? 10 : 11.5}px ${FONT_UI}`, color: COLORS.axis });
        this.r.drawLabel(`\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22 ${row.mean.toFixed(1)}`, start + groupWidth / 2, bottom + 31, { font: `bold ${compact ? 10 : 11.5}px ${FONT_UI}`, color: COLORS.mean });
        if (g > 0) this.r.drawLine(start, bottom, start, area.top, COLORS.grid, 1);
      });
    }
    #drawHalfLife({ halfLife: halfLife2, throwIndex }, area, compact) {
      const { left, right, bottom } = area;
      const { means, readings } = halfLife2;
      const last = means.length - 1;
      const toY = this.#drawVerticalAxis(area, means[0], 10, compact);
      const toX = (k) => left + k / last * (right - left);
      const step = tickStep(last, compact ? 7 : 12);
      for (let k = 0; k <= last; k += step) {
        const x2 = toX(k);
        this.r.drawLine(x2, bottom, x2, area.top, COLORS.grid, 1);
        this.r.drawLine(x2, bottom, x2, bottom + 4, COLORS.tick, 1);
        this.r.drawLabel(String(k), x2, bottom + 14, { font: `${compact ? 9.5 : 10.5}px ${FONT_MONO}`, color: COLORS.tick });
      }
      this.r.drawLabel("\u0E08\u0E33\u0E19\u0E27\u0E19\u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48\u0E17\u0E2D\u0E14", (left + right) / 2, bottom + 31, { font: `${compact ? 10.5 : 11.5}px ${FONT_UI}`, color: COLORS.tick });
      readings.forEach(({ level, throws }) => {
        if (throws === null) return;
        const x2 = toX(throws);
        const y2 = toY(level);
        this.r.drawLine(left, y2, x2, y2, COLORS.mean, 1.2, [4, 4]);
        this.r.drawLine(x2, y2, x2, bottom, COLORS.mean, 1.2, [4, 4]);
      });
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      means.forEach((value, k) => k === 0 ? ctx.moveTo(toX(k), toY(value)) : ctx.lineTo(toX(k), toY(value)));
      ctx.strokeStyle = COLORS.point;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = COLORS.point;
      means.forEach((value, k) => {
        ctx.beginPath();
        ctx.arc(toX(k), toY(value), last > 25 ? 2.5 : 4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
      readings.forEach(({ level, throws }) => {
        if (throws === null) return;
        this.r.drawLabel(`${level} \u0E25\u0E39\u0E01: ${throws.toFixed(1)}`, toX(throws) + 8, toY(level) - 10, {
          font: `bold ${compact ? 10 : 11.5}px ${FONT_UI}`,
          color: COLORS.mean,
          align: "left",
          bgColor: COLORS.labelBackground,
          padding: 2
        });
      });
      const x = toX(throwIndex);
      const y = toY(means[throwIndex]);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.selected;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 9.5, 0, Math.PI * 2);
      ctx.strokeStyle = COLORS.selected;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  };

  // src/utils/seeded-random.js
  function hashSeed(...parts) {
    let hash = 2166136261;
    const text = parts.map((part) => String(part)).join("");
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash >>> 0;
  }
  function createSeededRandom(seed) {
    if (typeof seed !== "number" || !Number.isInteger(seed)) {
      throw new TypeError(`seed must be an integer (received: ${String(seed)})`);
    }
    let state = seed >>> 0;
    return function next() {
      state = state + 1831565813 >>> 0;
      let t = state;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function randomIndex(random, size) {
    if (!Number.isInteger(size) || size < 1) {
      throw new RangeError(`size must be a positive integer (received: ${String(size)})`);
    }
    return Math.min(size - 1, Math.floor(random() * size));
  }
  function seededShuffle(items, random) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = randomIndex(random, i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // src/application/dice-lab.js
  var MODES = Object.freeze(["constant", "half-life"]);
  var FACE_CHOICES = Object.freeze([6, 10, 20]);
  var PAINTED_CHOICES = Object.freeze([1, 2]);
  var DICE_COUNTS = Object.freeze([30, 40, 50]);
  var THROWS_PER_COUNT = 5;
  var HALF_LIFE_DICE = 40;
  var ROUNDS = 3;
  var STOP_AT = 3;
  var READING_LEVELS = Object.freeze([20, 10, 5]);
  var MAX_THROWS = 1e3;
  var MAX_SET = 999;
  var DEFAULT_STATE = Object.freeze({ mode: "constant", faces: 6, painted: 1, setNumber: 1, throwIndex: 1 });
  var mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  function throwDice(random, count, faces, painted) {
    let up = 0;
    for (let i = 0; i < count; i += 1) if (Math.floor(random() * faces) < painted) up += 1;
    return up;
  }
  function requireDice(faces, painted, setNumber) {
    if (!FACE_CHOICES.includes(faces)) throw new RangeError(`faces must be one of ${FACE_CHOICES.join(", ")} (received: ${String(faces)})`);
    if (!PAINTED_CHOICES.includes(painted)) throw new RangeError(`painted must be 1 or 2 (received: ${String(painted)})`);
    if (!Number.isInteger(setNumber) || setNumber < 1 || setNumber > MAX_SET) {
      throw new RangeError(`setNumber must be an integer from 1 to ${MAX_SET} (received: ${String(setNumber)})`);
    }
  }
  function runConstantActivity({ faces, painted, setNumber }) {
    requireDice(faces, painted, setNumber);
    return Object.freeze(DICE_COUNTS.map((dice) => {
      const random = createSeededRandom(hashSeed("dice-constant", setNumber, faces, painted, dice));
      const throws = Object.freeze(Array.from({ length: THROWS_PER_COUNT }, () => throwDice(random, dice, faces, painted)));
      const average = mean(throws);
      return Object.freeze({ dice, throws, mean: average, ratio: average / dice });
    }));
  }
  function readThrowsAt(values, level) {
    if (values[0] <= level) return 0;
    for (let k = 1; k < values.length; k += 1) {
      if (values[k] <= level) return k - 1 + (values[k - 1] - level) / (values[k - 1] - values[k]);
    }
    return null;
  }
  function runHalfLifeActivity({ faces, painted, setNumber }) {
    requireDice(faces, painted, setNumber);
    const generators = Array.from({ length: ROUNDS }, (_, round) => createSeededRandom(hashSeed("dice-half-life", setNumber, faces, painted, round + 1)));
    const rounds = generators.map(() => [HALF_LIFE_DICE]);
    for (let k = 0; k < MAX_THROWS && rounds.some((round) => round.at(-1) > STOP_AT); k += 1) {
      rounds.forEach((round, i) => round.push(round.at(-1) - throwDice(generators[i], round.at(-1), faces, painted)));
    }
    const means = rounds[0].map((_, k) => mean(rounds.map((round) => round[k])));
    return Object.freeze({
      rounds: Object.freeze(rounds.map((round) => Object.freeze(round))),
      means: Object.freeze(means),
      readings: Object.freeze(READING_LEVELS.map((level) => Object.freeze({ level, throws: readThrowsAt(means, level) })))
    });
  }
  var diceNameTh = ({ faces, painted }) => `${faces === 6 ? "\u0E25\u0E39\u0E01\u0E1A\u0E32\u0E28\u0E01\u0E4C 6 \u0E2B\u0E19\u0E49\u0E32" : `\u0E25\u0E39\u0E01\u0E40\u0E2B\u0E25\u0E35\u0E48\u0E22\u0E21 ${faces} \u0E2B\u0E19\u0E49\u0E32`} \u0E41\u0E15\u0E49\u0E21\u0E2A\u0E35 ${painted} \u0E2B\u0E19\u0E49\u0E32`;
  function constantSnapshot(state) {
    const series = runConstantActivity(state);
    const throwIndex = Math.min(state.throwIndex, THROWS_PER_COUNT);
    const ratios = series.map((row) => formatSignificant(row.ratio, 2));
    return {
      series,
      halfLife: null,
      throwIndex,
      minThrow: 1,
      maxThrow: THROWS_PER_COUNT,
      table: {
        headers: ["\u0E08\u0E33\u0E19\u0E27\u0E19\u0E25\u0E39\u0E01", ...Array.from({ length: THROWS_PER_COUNT }, (_, i) => `\u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48 ${i + 1}`), "\u0E04\u0E48\u0E32\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22", "\u0E2D\u0E31\u0E15\u0E23\u0E32\u0E2A\u0E48\u0E27\u0E19"],
        rows: series.map((row) => [String(row.dice), ...row.throws.map(String), row.mean.toFixed(1), formatSignificant(row.ratio, 2)])
      },
      readouts: series.map((row) => ({
        id: `n${row.dice}`,
        labelTh: `\u0E17\u0E2D\u0E14 ${row.dice} \u0E25\u0E39\u0E01`,
        valueTh: `\u0E2B\u0E07\u0E32\u0E22\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E15\u0E49\u0E21\u0E2A\u0E35\u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48 ${throwIndex}: ${row.throws[throwIndex - 1]} \u0E25\u0E39\u0E01`
      })),
      summaryTh: `\u0E0A\u0E38\u0E14\u0E17\u0E35\u0E48 ${state.setNumber}: \u0E17\u0E2D\u0E14${diceNameTh(state)} \u0E08\u0E33\u0E19\u0E27\u0E19 ${DICE_COUNTS.join(", ")} \u0E25\u0E39\u0E01 \u0E2D\u0E22\u0E48\u0E32\u0E07\u0E25\u0E30 ${THROWS_PER_COUNT} \u0E04\u0E23\u0E31\u0E49\u0E07 \u0E44\u0E14\u0E49\u0E04\u0E48\u0E32\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E02\u0E2D\u0E07\u0E25\u0E39\u0E01\u0E17\u0E35\u0E48\u0E2B\u0E07\u0E32\u0E22\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E15\u0E49\u0E21\u0E2A\u0E35 ${series.map((row) => row.mean.toFixed(1)).join(", ")} \u0E25\u0E39\u0E01 \u0E04\u0E34\u0E14\u0E40\u0E1B\u0E47\u0E19\u0E2D\u0E31\u0E15\u0E23\u0E32\u0E2A\u0E48\u0E27\u0E19\u0E15\u0E48\u0E2D\u0E08\u0E33\u0E19\u0E27\u0E19\u0E25\u0E39\u0E01\u0E17\u0E35\u0E48\u0E17\u0E2D\u0E14 ${ratios.join(", ")} \u0E15\u0E32\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A`
    };
  }
  var throwsText = (throws) => throws === null ? "\u0E2D\u0E48\u0E32\u0E19\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49" : throws.toFixed(1);
  function halfLifeSnapshot(state) {
    const result = runHalfLifeActivity(state);
    const maxThrow = result.means.length - 1;
    const throwIndex = Math.min(state.throwIndex, maxThrow);
    const [at20, at10, at5] = result.readings.map((reading) => reading.throws);
    return {
      series: null,
      halfLife: result,
      throwIndex,
      minThrow: 0,
      maxThrow,
      table: {
        headers: ["\u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48\u0E17\u0E2D\u0E14", ...result.rounds.map((_, i) => `\u0E23\u0E2D\u0E1A\u0E17\u0E35\u0E48 ${i + 1}`), "\u0E04\u0E48\u0E32\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D"],
        rows: result.means.map((value, k) => [String(k), ...result.rounds.map((round) => String(round[k])), value.toFixed(1)])
      },
      readouts: result.readings.map((reading) => ({
        id: `r${reading.level}`,
        labelTh: `\u0E40\u0E2B\u0E25\u0E37\u0E2D ${reading.level} \u0E25\u0E39\u0E01`,
        valueTh: `\u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48 ${throwsText(reading.throws)}`
      })),
      summaryTh: `\u0E0A\u0E38\u0E14\u0E17\u0E35\u0E48 ${state.setNumber}: \u0E40\u0E23\u0E34\u0E48\u0E21\u0E08\u0E32\u0E01${diceNameTh(state)} ${HALF_LIFE_DICE} \u0E25\u0E39\u0E01 \u0E2B\u0E25\u0E31\u0E07\u0E17\u0E2D\u0E14\u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48 ${throwIndex} \u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22 ${result.means[throwIndex].toFixed(1)} \u0E25\u0E39\u0E01 \xB7 \u0E2D\u0E48\u0E32\u0E19\u0E08\u0E32\u0E01\u0E01\u0E23\u0E32\u0E1F \u0E08\u0E32\u0E01 40 \u0E40\u0E2B\u0E25\u0E37\u0E2D 20 \u0E25\u0E39\u0E01\u0E43\u0E0A\u0E49\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13 ${throwsText(at20)} \u0E04\u0E23\u0E31\u0E49\u0E07 \u0E08\u0E32\u0E01 20 \u0E40\u0E2B\u0E25\u0E37\u0E2D 10 \u0E25\u0E39\u0E01\u0E43\u0E0A\u0E49\u0E2D\u0E35\u0E01\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13 ${throwsText(at10 - at20)} \u0E04\u0E23\u0E31\u0E49\u0E07 \u0E41\u0E25\u0E30\u0E08\u0E32\u0E01 10 \u0E40\u0E2B\u0E25\u0E37\u0E2D 5 \u0E25\u0E39\u0E01\u0E43\u0E0A\u0E49\u0E2D\u0E35\u0E01\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13 ${throwsText(at5 - at10)} \u0E04\u0E23\u0E31\u0E49\u0E07`
    };
  }
  function buildSnapshot(state) {
    const detail = state.mode === "constant" ? constantSnapshot(state) : halfLifeSnapshot(state);
    return Object.freeze({
      mode: state.mode,
      faces: state.faces,
      painted: state.painted,
      setNumber: state.setNumber,
      diceTh: diceNameTh(state),
      ...detail
    });
  }
  var DiceLab = class {
    /**
     * @param {{ plotter?: { render?: Function } | null, onUpdate?: ((snapshot: object) => void) | null }} [options]
     */
    constructor({ plotter = null, onUpdate = null } = {}) {
      this.plotter = plotter;
      this.onUpdate = onUpdate;
      this._apply(DEFAULT_STATE);
    }
    /** @param {'constant'|'half-life'} mode @throws {RangeError} */
    setMode(mode) {
      if (!MODES.includes(mode)) throw new RangeError(`Unknown mode: "${String(mode)}"`);
      this._apply({ ...this.state, mode, throwIndex: 1 });
    }
    /** @param {number} faces - 6, 10 or 20. */
    setFaces(faces) {
      this._apply({ ...this.state, faces, throwIndex: 1 });
    }
    /** @param {number} painted - 1 or 2. */
    setPainted(painted) {
      this._apply({ ...this.state, painted, throwIndex: 1 });
    }
    /** Show the result of one throw. @param {number} throwIndex - Clamped to the throws that exist. */
    selectThrow(throwIndex) {
      if (!Number.isInteger(throwIndex)) throw new TypeError(`throwIndex must be an integer (received: ${String(throwIndex)})`);
      const { minThrow, maxThrow } = this.snapshot;
      this._apply({ ...this.state, throwIndex: Math.max(minThrow, Math.min(maxThrow, throwIndex)) });
    }
    /** Throw a new set of dice. */
    throwAgain() {
      this._apply({ ...this.state, setNumber: this.state.setNumber % MAX_SET + 1, throwIndex: 1 });
    }
    reset() {
      this._apply(DEFAULT_STATE);
    }
    getSnapshot() {
      return this.snapshot;
    }
    render() {
      this.plotter?.render?.(this.snapshot);
    }
    /** @private */
    _apply(state) {
      this.snapshot = buildSnapshot(state);
      this.state = state;
      this.render();
      this.onUpdate?.(this.snapshot);
    }
  };

  // src/adapters/ui/dice-lab-ui.js
  var READOUT_STYLES = Object.freeze([
    Object.freeze({ box: "rounded-xl bg-amber-50 border border-amber-300 p-3 min-w-0", label: "text-[11px] font-bold text-amber-800", value: "mt-0.5 text-sm md:text-base font-bold text-amber-950 break-words" }),
    Object.freeze({ box: "rounded-xl bg-cyan-50 border border-cyan-300 p-3 min-w-0", label: "text-[11px] font-bold text-cyan-800", value: "mt-0.5 text-sm md:text-base font-bold text-cyan-950 break-words" }),
    Object.freeze({ box: "rounded-xl bg-pink-50 border border-pink-300 p-3 min-w-0", label: "text-[11px] font-bold text-pink-800", value: "mt-0.5 text-sm md:text-base font-bold text-pink-950 break-words" })
  ]);
  function el2(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== void 0) node.textContent = text;
    return node;
  }
  function showReadouts(host, readouts) {
    host.replaceChildren(...readouts.map((item, i) => {
      const style = READOUT_STYLES[i % READOUT_STYLES.length];
      const box = el2("div", style.box);
      const value = el2("dd", style.value, item.valueTh);
      value.dataset.sim01Value = item.id;
      box.append(el2("dt", style.label, item.labelTh), value);
      return box;
    }));
  }
  function showTable(head, body, { headers, rows }) {
    const headerRow = el2("tr", "bg-slate-900 text-white");
    headerRow.append(...headers.map((text) => {
      const cell = el2("th", "p-3 font-bold", text);
      cell.scope = "col";
      return cell;
    }));
    head.replaceChildren(headerRow);
    body.replaceChildren(...rows.map((row) => {
      const line = document.createElement("tr");
      line.append(...row.map((text, i) => {
        const cell = el2(i === 0 ? "th" : "td", i === 0 ? "p-3 font-semibold text-slate-900" : "p-3 font-mono", text);
        if (i === 0) cell.scope = "row";
        return cell;
      }));
      return line;
    }));
  }
  var DiceLabUIAdapter = class {
    /**
     * Wire SIM01 if its markup is present.
     * @param {Document} [root=document]
     * @returns {DiceLab | null} The laboratory, or null when `#sim01` is absent.
     */
    static init(root = document) {
      const host = root.getElementById("sim01");
      if (!host) return null;
      const canvas = host.querySelector("#sim01-canvas");
      const slider = host.querySelector("#sim01-throw");
      const sliderLabel = host.querySelector("#sim01-throw-label");
      const setLabel = host.querySelector("#sim01-set");
      const readouts = host.querySelector("#sim01-readouts");
      const summary = host.querySelector("#sim01-summary");
      const tableHead = host.querySelector("#sim01-table-head");
      const tableBody = host.querySelector("#sim01-table-body");
      const throwButton = host.querySelector("#sim01-throw-again");
      const resetButton = host.querySelector("#sim01-reset");
      const radios = (name) => [...host.querySelectorAll(`input[name="${name}"]`)];
      const groups = [
        { radios: radios("sim01-mode"), valueOf: (s) => s.mode, apply: (value) => lab.setMode(value) },
        { radios: radios("sim01-faces"), valueOf: (s) => String(s.faces), apply: (value) => lab.setFaces(Number(value)) },
        { radios: radios("sim01-painted"), valueOf: (s) => String(s.painted), apply: (value) => lab.setPainted(Number(value)) }
      ];
      const showSnapshot = (snapshot) => {
        for (const group of groups) {
          for (const radio of group.radios) radio.checked = radio.value === group.valueOf(snapshot);
        }
        slider.min = String(snapshot.minThrow);
        slider.max = String(snapshot.maxThrow);
        slider.value = String(snapshot.throwIndex);
        slider.setAttribute("aria-valuetext", `\u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48 ${snapshot.throwIndex}`);
        sliderLabel.textContent = `\u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48 ${snapshot.throwIndex}`;
        setLabel.textContent = String(snapshot.setNumber);
        showReadouts(readouts, snapshot.readouts);
        showTable(tableHead, tableBody, snapshot.table);
        if (summary.textContent !== snapshot.summaryTh) summary.textContent = snapshot.summaryTh;
        canvas.setAttribute("aria-label", `\u0E01\u0E23\u0E32\u0E1F\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E17\u0E2D\u0E14: ${snapshot.summaryTh}`);
      };
      let renderer = null;
      let plotter = null;
      try {
        renderer = new CanvasRenderer(canvas);
        plotter = new DiceLabPlotter(renderer);
      } catch (err) {
        console.warn("[DiceLab] Canvas is not available; showing numbers only.", err);
      }
      const lab = new DiceLab({ plotter, onUpdate: showSnapshot });
      if (renderer) renderer.onResize = () => lab.render();
      for (const group of groups) {
        for (const radio of group.radios) {
          radio.addEventListener("change", () => {
            if (radio.checked) group.apply(radio.value);
          });
        }
      }
      slider.addEventListener("input", () => lab.selectThrow(Number(slider.value)));
      throwButton.addEventListener("click", () => lab.throwAgain());
      resetButton.addEventListener("click", () => lab.reset());
      return lab;
    }
  };

  // src/adapters/canvas/radiation-plotter.js
  var COLORS2 = Object.freeze({
    background: "#090D16",
    panel: "#0f172a",
    panelBorder: "#1e293b",
    axis: "#cbd5e1",
    faint: "#64748b",
    title: "#67e8f9",
    lead: "#475569",
    field: "rgba(148, 163, 184, 0.55)",
    film: "#e2e8f0",
    selected: "#fbbf24",
    labelBackground: "rgba(15, 23, 42, 0.92)"
  });
  var RAY_STYLES = Object.freeze({
    alpha: Object.freeze({ color: "#f472b6", dash: Object.freeze([]) }),
    beta: Object.freeze({ color: "#22d3ee", dash: Object.freeze([9, 5]) }),
    gamma: Object.freeze({ color: "#a3e635", dash: Object.freeze([2, 4]) })
  });
  var BARRIER_STYLES = Object.freeze({
    paper: Object.freeze({ width: 6, color: "#f8fafc" }),
    metal: Object.freeze({ width: 14, color: "#94a3b8" }),
    lead: Object.freeze({ width: 40, color: "#475569" })
  });
  var FONT_UI2 = "Prompt, Sarabun, sans-serif";
  var FONT_MONO2 = "Fira Code, monospace";
  function pathEnd({ side, bending }, { centre, reach, top }) {
    return { x: centre + side * bending * reach, y: top };
  }
  var RadiationPlotter = class {
    /**
     * @param {import('./canvas-renderer.js').CanvasRenderer} renderer
     */
    constructor(renderer) {
      this.r = renderer;
      this.ctx = renderer.ctx;
    }
    resize() {
      this.r.resize();
    }
    destroy() {
      this.r.destroy();
    }
    /**
     * @param {object} snapshot - From `RadiationExplorer.getSnapshot()`.
     */
    render(snapshot) {
      const { width, height } = this.r;
      const compact = width < 420;
      const pad = compact ? 8 : 14;
      this.r.clear(COLORS2.background);
      this.r.drawRoundedRect(pad, pad, width - 2 * pad, height - 2 * pad, 10, { fill: COLORS2.panel, stroke: COLORS2.panelBorder });
      const title = snapshot.view === "deflection" ? "\u0E41\u0E19\u0E27\u0E01\u0E32\u0E23\u0E40\u0E04\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E17\u0E35\u0E48\u0E43\u0E19\u0E2A\u0E19\u0E32\u0E21\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01" : `\u0E01\u0E32\u0E23\u0E17\u0E30\u0E25\u0E38\u0E1C\u0E48\u0E32\u0E19${snapshot.barrierTh}`;
      this.r.drawLabel(title, pad + 10, pad + 15, { font: `bold ${compact ? 11 : 12}px ${FONT_UI2}`, color: COLORS2.title, align: "left" });
      this.r.drawLabel(compact ? "\u0E44\u0E21\u0E48\u0E15\u0E23\u0E07\u0E2A\u0E40\u0E01\u0E25" : "\u0E44\u0E21\u0E48\u0E15\u0E23\u0E07\u0E2A\u0E40\u0E01\u0E25\u0E08\u0E23\u0E34\u0E07", width - pad - 10, height - pad - 13, { font: `${compact ? 9.5 : 10.5}px ${FONT_UI2}`, color: COLORS2.axis, align: "right" });
      if (snapshot.view === "deflection") this.#drawDeflection(snapshot, pad, compact);
      else this.#drawPenetration(snapshot, pad, compact);
    }
    #strokeRay(id, isSelected, draw) {
      const ctx = this.ctx;
      const { color, dash } = RAY_STYLES[id];
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = isSelected ? 4 : 2;
      ctx.setLineDash([...dash]);
      ctx.beginPath();
      draw(ctx);
      ctx.stroke();
      ctx.restore();
    }
    #label(ray, isSelected, x, y, compact, align = "center") {
      this.r.drawLabel(`${ray.symbol} ${ray.nameTh}`, x, y, {
        font: `bold ${compact ? 10 : 12}px ${FONT_UI2}`,
        color: RAY_STYLES[ray.id].color,
        align,
        bgColor: COLORS2.labelBackground,
        borderColor: isSelected ? COLORS2.selected : null,
        padding: 3
      });
    }
    #drawDeflection(snapshot, pad, compact) {
      const { width, height } = this.r;
      const ctx = this.ctx;
      const centre = width / 2;
      const film = pad + 66;
      const slit = height - pad - 78;
      const reach = Math.min(width / 2 - pad - (compact ? 34 : 60), 260);
      const frame = { centre, reach, top: film };
      const gap = compact ? 34 : 44;
      const columns = Math.floor((width - 2 * pad - 24) / gap);
      const startX = centre - (columns - 1) * gap / 2;
      for (let y = film + 24; y < slit - 8; y += gap) {
        for (let c = 0; c < columns; c += 1) {
          const x = startX + c * gap;
          if (snapshot.field === "into") {
            this.r.drawLine(x - 4, y - 4, x + 4, y + 4, COLORS2.field, 1.4);
            this.r.drawLine(x - 4, y + 4, x + 4, y - 4, COLORS2.field, 1.4);
          } else {
            ctx.beginPath();
            ctx.arc(x, y, 2.6, 0, Math.PI * 2);
            ctx.fillStyle = COLORS2.field;
            ctx.fill();
          }
        }
      }
      this.r.drawRoundedRect(pad + 14, film - 8, width - 2 * pad - 28, 6, 3, { fill: COLORS2.film });
      this.r.drawLabel("\u0E41\u0E1C\u0E48\u0E19\u0E1F\u0E34\u0E25\u0E4C\u0E21", pad + 16, film - 18, { font: `${compact ? 10 : 11}px ${FONT_UI2}`, color: COLORS2.axis, align: "left" });
      const box = { w: compact ? 92 : 120, h: 48 };
      this.r.drawRoundedRect(centre - box.w / 2, slit, box.w, box.h, 6, { fill: COLORS2.lead, stroke: COLORS2.axis });
      this.r.drawRoundedRect(centre - 4, slit - 1, 8, box.h / 2 + 2, 2, { fill: COLORS2.background });
      ctx.beginPath();
      ctx.arc(centre, slit + box.h / 2, 5, 0, Math.PI * 2);
      ctx.fillStyle = COLORS2.selected;
      ctx.fill();
      this.r.drawLabel(compact ? "\u0E20\u0E32\u0E0A\u0E19\u0E30\u0E15\u0E30\u0E01\u0E31\u0E48\u0E27" : "\u0E18\u0E32\u0E15\u0E38\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E43\u0E19\u0E20\u0E32\u0E0A\u0E19\u0E30\u0E15\u0E30\u0E01\u0E31\u0E48\u0E27", centre, slit + box.h + 13, { font: `${compact ? 9.5 : 11}px ${FONT_UI2}`, color: COLORS2.axis });
      for (const ray of snapshot.rays) {
        const end = pathEnd(ray, frame);
        this.#strokeRay(ray.id, ray.id === snapshot.selectedId, (c) => {
          c.moveTo(centre, slit);
          c.quadraticCurveTo(centre, (slit + film) / 2, end.x, end.y);
        });
      }
      for (const ray of snapshot.rays) {
        const end = pathEnd(ray, frame);
        const lift = ray.side === 0 ? 0 : 22;
        this.r.drawLabel(ray.symbol, end.x, end.y + 16 + lift, {
          font: `bold ${compact ? 13 : 16}px ${FONT_MONO2}`,
          color: RAY_STYLES[ray.id].color,
          bgColor: COLORS2.labelBackground,
          borderColor: ray.id === snapshot.selectedId ? COLORS2.selected : null,
          padding: 4
        });
      }
      this.r.drawLabel(snapshot.field === "into" ? "B \u0E1E\u0E38\u0E48\u0E07\u0E40\u0E02\u0E49\u0E32 (\xD7)" : "B \u0E1E\u0E38\u0E48\u0E07\u0E2D\u0E2D\u0E01 (\u2022)", width - pad - 10, film - 18, {
        font: `bold ${compact ? 10 : 11.5}px ${FONT_UI2}`,
        color: COLORS2.axis,
        align: "right"
      });
    }
    #drawPenetration(snapshot, pad, compact) {
      const { width, height } = this.r;
      const top = pad + 44;
      const bottom = height - pad - 36;
      const source = pad + 16;
      const { width: thickness, color } = BARRIER_STYLES[snapshot.barrier];
      const barrier = Math.round(width * 0.55);
      this.r.drawRoundedRect(barrier, top - 8, thickness, bottom - top + 16, 3, { fill: color, stroke: COLORS2.axis });
      this.r.drawLabel(snapshot.barrierTh, barrier + thickness / 2, bottom + 20, { font: `bold ${compact ? 10 : 12}px ${FONT_UI2}`, color: COLORS2.axis });
      const lane = (bottom - top) / snapshot.rays.length;
      snapshot.rays.forEach((ray, i) => {
        const y = top + lane * (i + 0.6);
        const isSelected = ray.id === snapshot.selectedId;
        const end = ray.passes ? width - pad - 24 : barrier;
        this.#label(ray, isSelected, source, y - 18, compact, "left");
        this.#strokeRay(ray.id, isSelected, (c) => {
          c.moveTo(source, y);
          c.lineTo(end, y);
        });
        if (ray.passes) {
          this.r.drawArrow(end, y, end + 10, y, RAY_STYLES[ray.id].color, 2, 8);
        } else {
          this.r.drawLine(barrier - 8, y - 7, barrier, y + 7, COLORS2.selected, 2.5);
          this.r.drawLine(barrier - 8, y + 7, barrier, y - 7, COLORS2.selected, 2.5);
        }
        const after = barrier + thickness + 8;
        this.r.drawLabel(ray.passes ? "\u0E17\u0E30\u0E25\u0E38\u0E1C\u0E48\u0E32\u0E19" : "\u0E44\u0E21\u0E48\u0E1C\u0E48\u0E32\u0E19", after, y - 14, {
          font: `bold ${compact ? 10 : 12}px ${FONT_UI2}`,
          color: ray.passes ? RAY_STYLES[ray.id].color : COLORS2.selected,
          align: "left"
        });
      });
    }
  };

  // src/application/radiation-explorer.js
  var VIEWS = Object.freeze(["deflection", "penetration"]);
  var FIELDS = Object.freeze(["into", "out"]);
  var BENDING = Object.freeze({ alpha: 0.45, beta: 1, gamma: 0 });
  var BARRIER_TH = Object.freeze({ paper: "\u0E41\u0E1C\u0E48\u0E19\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29", metal: "\u0E41\u0E1C\u0E48\u0E19\u0E42\u0E25\u0E2B\u0E30\u0E1A\u0E32\u0E07", lead: "\u0E41\u0E1C\u0E48\u0E19\u0E15\u0E30\u0E01\u0E31\u0E48\u0E27\u0E2B\u0E19\u0E32" });
  var FIELD_TH = Object.freeze({ into: "\u0E1E\u0E38\u0E48\u0E07\u0E40\u0E02\u0E49\u0E32\u0E2B\u0E32\u0E23\u0E30\u0E19\u0E32\u0E1A\u0E20\u0E32\u0E1E", out: "\u0E1E\u0E38\u0E48\u0E07\u0E2D\u0E2D\u0E01\u0E08\u0E32\u0E01\u0E23\u0E30\u0E19\u0E32\u0E1A\u0E20\u0E32\u0E1E" });
  var SIDE_TH = Object.freeze({ "-1": "\u0E40\u0E1A\u0E19\u0E44\u0E1B\u0E17\u0E32\u0E07\u0E0B\u0E49\u0E32\u0E22", 0: "\u0E44\u0E21\u0E48\u0E40\u0E1A\u0E19", 1: "\u0E40\u0E1A\u0E19\u0E44\u0E1B\u0E17\u0E32\u0E07\u0E02\u0E27\u0E32" });
  var DEFAULT_STATE2 = Object.freeze({ view: "deflection", field: "into", barrier: "paper", radiationId: "alpha" });
  var requireOneOf = (list, value, name) => {
    if (!list.includes(value)) throw new RangeError(`Unknown ${name}: "${String(value)}"`);
  };
  var massText = ({ massU, massKg }) => massU === 0 ? "0" : `${massU} u = ${formatSignificant(massKg, 7)} kg`;
  function summaryOf(view, rays, field, barrier) {
    if (view === "deflection") {
      return `\u0E2A\u0E19\u0E32\u0E21\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01${FIELD_TH[field]}: ${rays.map((ray) => `${ray.nameTh}${SIDE_TH[ray.side]}`).join(" ")} \u0E42\u0E14\u0E22\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E1A\u0E35\u0E15\u0E32\u0E40\u0E1A\u0E19\u0E21\u0E32\u0E01\u0E01\u0E27\u0E48\u0E32\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E2D\u0E25\u0E1F\u0E32 \u0E41\u0E25\u0E30\u0E40\u0E1A\u0E19\u0E44\u0E1B\u0E04\u0E19\u0E25\u0E30\u0E17\u0E32\u0E07`;
    }
    const passing = rays.filter((ray) => ray.passes).map((ray) => ray.nameTh);
    const stopped = rays.filter((ray) => !ray.passes).map((ray) => ray.nameTh);
    const list = (names) => names.join(" ").replace(/ (\S+)$/, " \u0E41\u0E25\u0E30$1");
    return passing.length > 0 ? `${BARRIER_TH[barrier]}\u0E01\u0E31\u0E49\u0E19${list(stopped)}\u0E44\u0E27\u0E49\u0E44\u0E14\u0E49 \u0E41\u0E15\u0E48${list(passing)}\u0E17\u0E30\u0E25\u0E38\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E14\u0E49` : `${BARRIER_TH[barrier]}\u0E01\u0E31\u0E49\u0E19${list(stopped)}\u0E44\u0E27\u0E49\u0E44\u0E14\u0E49\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14`;
  }
  function buildSnapshot2({ view, field, barrier, radiationId }) {
    const selected = getRadiation(radiationId);
    const rays = RADIATIONS.map((item) => Object.freeze({
      id: item.id,
      symbol: item.symbol,
      nameTh: item.nameTh,
      side: deflectionSide(item.chargeNumber, field),
      bending: BENDING[item.id],
      passes: passesBarrier(item.id, barrier)
    }));
    const ray = rays.find((item) => item.id === radiationId);
    return Object.freeze({
      view,
      field,
      barrier,
      barrierTh: BARRIER_TH[barrier],
      rays: Object.freeze(rays),
      selectedId: radiationId,
      text: Object.freeze({
        name: `${selected.nameTh} (${selected.symbol})`,
        composition: selected.compositionTh,
        charge: selected.chargeTh,
        mass: massText(selected),
        range: selected.rangeInAirTh,
        deflection: selected.deflectionTh,
        ionisation: `${selected.ionisation} \u0E40\u0E17\u0E48\u0E32`,
        now: view === "deflection" ? SIDE_TH[ray.side] : `${ray.passes ? "\u0E17\u0E30\u0E25\u0E38\u0E1C\u0E48\u0E32\u0E19" : "\u0E44\u0E21\u0E48\u0E17\u0E30\u0E25\u0E38\u0E1C\u0E48\u0E32\u0E19"}${BARRIER_TH[barrier]}`
      }),
      summaryTh: summaryOf(view, rays, field, barrier)
    });
  }
  var RadiationExplorer = class {
    /**
     * @param {{ plotter?: { render?: Function } | null, onUpdate?: ((snapshot: object) => void) | null }} [options]
     */
    constructor({ plotter = null, onUpdate = null } = {}) {
      this.plotter = plotter;
      this.onUpdate = onUpdate;
      this._apply(DEFAULT_STATE2);
    }
    /** @param {'deflection'|'penetration'} view */
    setView(view) {
      requireOneOf(VIEWS, view, "view");
      this._apply({ ...this.state, view });
    }
    /** Turn the field round: into the page ↔ out of the page. */
    toggleField() {
      this._apply({ ...this.state, field: this.state.field === "into" ? "out" : "into" });
    }
    /** @param {'paper'|'metal'|'lead'} barrier */
    setBarrier(barrier) {
      requireOneOf(BARRIERS, barrier, "barrier");
      this._apply({ ...this.state, barrier });
    }
    /** @param {'alpha'|'beta'|'gamma'} radiationId */
    selectRadiation(radiationId) {
      getRadiation(radiationId);
      this._apply({ ...this.state, radiationId });
    }
    reset() {
      this._apply(DEFAULT_STATE2);
    }
    getSnapshot() {
      return this.snapshot;
    }
    render() {
      this.plotter?.render?.(this.snapshot);
    }
    /** @private */
    _apply(state) {
      this.snapshot = buildSnapshot2(state);
      this.state = state;
      this.render();
      this.onUpdate?.(this.snapshot);
    }
  };

  // src/adapters/ui/radiation-explorer-ui.js
  var RadiationExplorerUIAdapter = class {
    /**
     * Wire SIM02 if its markup is present.
     * @param {Document} [root=document]
     * @returns {RadiationExplorer | null} The explorer, or null when `#sim02` is absent.
     */
    static init(root = document) {
      const host = root.getElementById("sim02");
      if (!host) return null;
      const canvas = host.querySelector("#sim02-canvas");
      const viewButtons = [...host.querySelectorAll("[data-sim02-view]")];
      const fieldControls = host.querySelector("#sim02-field-controls");
      const fieldButton = host.querySelector("#sim02-field");
      const barrierControls = host.querySelector("#sim02-barrier-controls");
      const barrierRadios = [...host.querySelectorAll('input[name="sim02-barrier"]')];
      const rayRadios = [...host.querySelectorAll('input[name="sim02-ray"]')];
      const resetButton = host.querySelector("#sim02-reset");
      const description = host.querySelector("#sim02-description");
      const showSnapshot = (snapshot) => {
        for (const button of viewButtons) button.setAttribute("aria-pressed", String(button.dataset.sim02View === snapshot.view));
        fieldControls.classList.toggle("hidden", snapshot.view !== "deflection");
        barrierControls.classList.toggle("hidden", snapshot.view !== "penetration");
        fieldButton.setAttribute("aria-pressed", String(snapshot.field === "out"));
        for (const radio of barrierRadios) radio.checked = radio.value === snapshot.barrier;
        for (const radio of rayRadios) radio.checked = radio.value === snapshot.selectedId;
        host.querySelectorAll("[data-sim02-value]").forEach((el4) => {
          el4.textContent = snapshot.text[el4.dataset.sim02Value];
        });
        if (description.textContent !== snapshot.summaryTh) description.textContent = snapshot.summaryTh;
        canvas.setAttribute("aria-label", `\u0E41\u0E1C\u0E19\u0E20\u0E32\u0E1E\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E2D\u0E25\u0E1F\u0E32 \u0E1A\u0E35\u0E15\u0E32 \u0E41\u0E25\u0E30\u0E41\u0E01\u0E21\u0E21\u0E32: ${snapshot.summaryTh}`);
      };
      let renderer = null;
      let plotter = null;
      try {
        renderer = new CanvasRenderer(canvas);
        plotter = new RadiationPlotter(renderer);
      } catch (err) {
        console.warn("[RadiationExplorer] Canvas is not available; showing text only.", err);
      }
      const explorer = new RadiationExplorer({ plotter, onUpdate: showSnapshot });
      if (renderer) renderer.onResize = () => explorer.render();
      for (const button of viewButtons) button.addEventListener("click", () => explorer.setView(button.dataset.sim02View));
      fieldButton.addEventListener("click", () => explorer.toggleField());
      for (const radio of barrierRadios) {
        radio.addEventListener("change", () => {
          if (radio.checked) explorer.setBarrier(radio.value);
        });
      }
      for (const radio of rayRadios) {
        radio.addEventListener("change", () => {
          if (radio.checked) explorer.selectRadiation(radio.value);
        });
      }
      resetButton.addEventListener("click", () => explorer.reset());
      return explorer;
    }
  };

  // src/adapters/canvas/decay-curve-plotter.js
  var COLORS3 = Object.freeze({
    background: "#090D16",
    panel: "#0f172a",
    panelBorder: "#1e293b",
    axis: "#cbd5e1",
    tick: "#94a3b8",
    grid: "rgba(148, 163, 184, 0.14)",
    title: "#67e8f9",
    curve: "#22d3ee",
    mark: "#f472b6",
    selected: "#fbbf24",
    labelBackground: "rgba(15, 23, 42, 0.92)"
  });
  var FONT_UI3 = "Prompt, Sarabun, sans-serif";
  var FONT_MONO3 = "Fira Code, monospace";
  var LABELLED_MARKS = 3;
  function plotArea2(width, height) {
    const pad = width < 420 ? 8 : 14;
    return { left: pad + 46, right: width - pad - 16, top: pad + 44, bottom: height - pad - 62 };
  }
  function pointToCanvas({ halfLives, ratio }, maxHalfLives, { left, right, top, bottom }) {
    return { x: left + halfLives / maxHalfLives * (right - left), y: bottom - ratio * (bottom - top) };
  }
  function halfLivesAt({ width, height }, maxHalfLives, x) {
    const { left, right } = plotArea2(width, height);
    return Math.max(0, Math.min(maxHalfLives, (x - left) / (right - left) * maxHalfLives));
  }
  var DecayCurvePlotter = class {
    /**
     * @param {import('./canvas-renderer.js').CanvasRenderer} renderer
     */
    constructor(renderer) {
      this.r = renderer;
      this.ctx = renderer.ctx;
    }
    resize() {
      this.r.resize();
    }
    destroy() {
      this.r.destroy();
    }
    /** @returns {{ width: number, height: number }} Canvas size in CSS px, for `halfLivesAt`. */
    get size() {
      return { width: this.r.width, height: this.r.height };
    }
    /**
     * @param {object} snapshot - From `DecayCurveExplorer.getSnapshot()`.
     */
    render(snapshot) {
      const { width, height } = this.r;
      const compact = width < 420;
      const pad = compact ? 8 : 14;
      const area = plotArea2(width, height);
      this.r.clear(COLORS3.background);
      this.r.drawRoundedRect(pad, pad, width - 2 * pad, height - 2 * pad, 10, { fill: COLORS3.panel, stroke: COLORS3.panelBorder });
      this.r.drawLabel(`\u0E01\u0E23\u0E32\u0E1F\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E02\u0E2D\u0E07${snapshot.isCustom ? "\u0E18\u0E32\u0E15\u0E38 X" : snapshot.text.name}`, pad + 10, pad + 15, {
        font: `bold ${compact ? 11 : 12}px ${FONT_UI3}`,
        color: COLORS3.title,
        align: "left"
      });
      this.#drawAxes(snapshot, area, compact);
      this.#drawMarks(snapshot, area, compact);
      this.#drawCurve(snapshot, area);
      this.#drawSelected(snapshot, area, compact);
    }
    #drawAxes(snapshot, area, compact) {
      const { left, right, top, bottom } = area;
      const max = snapshot.maxHalfLives;
      const tickFont = `${compact ? 9.5 : 10.5}px ${FONT_MONO3}`;
      for (const ratio of [0, 0.25, 0.5, 0.75, 1]) {
        const { y } = pointToCanvas({ halfLives: 0, ratio }, max, area);
        this.r.drawLine(left, y, right, y, COLORS3.grid, 1);
        this.r.drawLine(left - 4, y, left, y, COLORS3.tick, 1);
        this.r.drawLabel(String(ratio), left - 8, y, { font: tickFont, color: COLORS3.tick, align: "right" });
      }
      for (let n = 0; n <= max; n += 1) {
        const { x } = pointToCanvas({ halfLives: n, ratio: 0 }, max, area);
        this.r.drawLine(x, bottom, x, bottom + 4, COLORS3.tick, 1);
        this.r.drawLabel(n === 0 ? "0" : `${n === 1 ? "" : n}T\xBD`, x, bottom + 14, { font: `bold ${compact ? 10 : 11}px ${FONT_MONO3}`, color: COLORS3.axis });
        const isLong = snapshot.tickTexts.some((text) => text.length > 6);
        if (n > 0 && (!compact || !isLong || n % 2 === 0)) {
          this.r.drawLabel(snapshot.tickTexts[n], x, bottom + 30, { font: `${compact ? 9 : 10}px ${FONT_MONO3}`, color: COLORS3.tick, align: n === max && isLong ? "right" : "center" });
        }
      }
      this.r.drawLine(left, bottom, right, bottom, COLORS3.axis, 1.2);
      this.r.drawLine(left, bottom, left, top, COLORS3.axis, 1.2);
      this.r.drawLabel(`\u0E40\u0E27\u0E25\u0E32 t (${snapshot.unitTh})`, (left + right) / 2, bottom + 48, { font: `${compact ? 10.5 : 11.5}px ${FONT_UI3}`, color: COLORS3.tick });
      this.r.drawLabel(snapshot.quantity.ratio, left, top - 14, { font: `bold ${compact ? 11 : 12}px ${FONT_MONO3}`, color: COLORS3.axis });
    }
    #drawMarks({ marks, maxHalfLives }, area, compact) {
      for (const mark of marks.slice(0, LABELLED_MARKS)) {
        const { x, y } = pointToCanvas({ halfLives: mark.n, ratio: mark.ratio }, maxHalfLives, area);
        this.r.drawLine(area.left, y, x, y, COLORS3.mark, 1.2, [4, 4]);
        this.r.drawLine(x, y, x, area.bottom, COLORS3.mark, 1.2, [4, 4]);
        this.r.drawLabel(`1/${2 ** mark.n}`, x + 8, y - 10, {
          font: `bold ${compact ? 10.5 : 12}px ${FONT_MONO3}`,
          color: COLORS3.mark,
          align: "left"
        });
      }
    }
    #drawCurve({ curve, maxHalfLives }, area) {
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      curve.forEach((point, i) => {
        const { x, y } = pointToCanvas(point, maxHalfLives, area);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = COLORS3.curve;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
    #drawSelected(snapshot, area, compact) {
      const ctx = this.ctx;
      const { x, y } = pointToCanvas(snapshot, snapshot.maxHalfLives, area);
      this.r.drawLine(x, y, x, area.bottom, COLORS3.selected, 1, [2, 3]);
      this.r.drawLine(area.left, y, x, y, COLORS3.selected, 1, [2, 3]);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = COLORS3.selected;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.strokeStyle = COLORS3.selected;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      const label = `t = ${snapshot.text.time}  \u0E40\u0E2B\u0E25\u0E37\u0E2D ${snapshot.text.ratio}`;
      const font = `bold ${compact ? 10.5 : 12}px ${FONT_UI3}`;
      ctx.save();
      ctx.font = font;
      const labelWidth = ctx.measureText(label).width + 8;
      ctx.restore();
      const left = Math.max(area.left + 6, Math.min(x + 14, area.right - labelWidth));
      this.r.drawLabel(label, left, compact ? area.top + 10 : Math.max(area.top + 8, y - 30), {
        font,
        align: "left",
        color: COLORS3.selected,
        bgColor: COLORS3.labelBackground,
        padding: 4
      });
    }
  };

  // src/application/decay-curve-explorer.js
  var MAX_HALF_LIVES = 5;
  var STEPS_PER_HALF_LIFE = 10;
  var ELEMENT_X_ID = "X";
  var ELEMENT_X_HALF_LIFE = Object.freeze({ min: 1, max: 20, step: 1, initial: 10, unitTh: "\u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07" });
  var DECAY_CHOICES = Object.freeze([
    ...HALF_LIVES.map((item) => Object.freeze({ id: item.id, element: item.symbol, A: item.A, nameTh: item.nameTh, captionTh: "" })),
    Object.freeze({ id: ELEMENT_X_ID, element: "\u0E18\u0E32\u0E15\u0E38 X", A: null, nameTh: "\u0E18\u0E32\u0E15\u0E38 X (\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15\u0E40\u0E2D\u0E07)", captionTh: "" })
  ]);
  var QUANTITIES = Object.freeze({
    N: Object.freeze({ id: "N", ratio: "N/N\u2080", nameTh: "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A" }),
    A: Object.freeze({ id: "A", ratio: "A/A\u2080", nameTh: "\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E" }),
    m: Object.freeze({ id: "m", ratio: "m/m\u2080", nameTh: "\u0E21\u0E27\u0E25" })
  });
  var DEFAULT_ISOTOPE_ID = "I-131";
  var DEFAULT_STATE3 = Object.freeze({ isotopeId: DEFAULT_ISOTOPE_ID, customHalfLife: ELEMENT_X_HALF_LIFE.initial, quantityId: "N", step: STEPS_PER_HALF_LIFE });
  var CURVE = Object.freeze(
    Array.from({ length: MAX_HALF_LIVES * 20 + 1 }, (_, i) => {
      const halfLives = i / 20;
      return Object.freeze({ halfLives, ratio: remainingExp(1, lambdaFromHalfLife(1), halfLives) });
    })
  );
  var MARKS = Object.freeze(
    Array.from({ length: MAX_HALF_LIVES }, (_, i) => Object.freeze({ n: i + 1, ratio: remainingHalvings(1, i + 1) }))
  );
  var tidy = (value) => Number(value.toPrecision(12));
  function timeText(value) {
    const tidied = tidy(value);
    if (tidied === 0) return "0";
    return tidied >= 1e5 ? formatSignificant(tidied, 3).replace(/\.?0+ ×/, " \xD7") : String(Number(tidied.toPrecision(5)));
  }
  function buildSnapshot3({ isotopeId, customHalfLife, quantityId, step }) {
    const isCustom = isotopeId === ELEMENT_X_ID;
    const item = isCustom ? { id: ELEMENT_X_ID, nameTh: "\u0E18\u0E32\u0E15\u0E38 X", halfLife: customHalfLife, unitTh: ELEMENT_X_HALF_LIFE.unitTh } : getHalfLife(isotopeId);
    const quantity = QUANTITIES[quantityId];
    if (!quantity) throw new RangeError(`Unknown quantity: "${String(quantityId)}"`);
    const halfLives = step / STEPS_PER_HALF_LIFE;
    const time = halfLives * item.halfLife;
    const lambda = lambdaFromHalfLife(item.halfLife);
    const ratio = Number.isInteger(halfLives) ? remainingHalvings(1, halfLives) : remainingExp(1, lambda, time);
    const percent = ratio * 100;
    const ratioText = ratio === 1 ? "1" : formatSignificant(ratio, 3);
    return Object.freeze({
      isotopeId,
      isCustom,
      customHalfLife,
      quantity,
      step,
      halfLives,
      ratio,
      curve: CURVE,
      marks: MARKS,
      maxHalfLives: MAX_HALF_LIVES,
      unitTh: item.unitTh,
      halfLifeText: timeText(item.halfLife),
      tickTexts: Object.freeze(Array.from({ length: MAX_HALF_LIVES + 1 }, (_, n) => timeText(n * item.halfLife))),
      text: Object.freeze({
        name: item.nameTh,
        halfLife: `${timeText(item.halfLife)} ${item.unitTh}`,
        lambda: `${formatSignificant(lambda, 3)} \u0E15\u0E48\u0E2D${item.unitTh}`,
        time: `${timeText(time)} ${item.unitTh}`,
        halfLives: `${halfLives} \u0E40\u0E17\u0E48\u0E32`,
        ratio: ratioText
      }),
      summaryTh: `${item.nameTh} \u0E21\u0E35\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15 ${timeText(item.halfLife)} ${item.unitTh} \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E40\u0E27\u0E25\u0E32\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E1B ${timeText(time)} ${item.unitTh} (${halfLives} \u0E40\u0E17\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15) ${quantity.nameTh}\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E40\u0E1B\u0E47\u0E19 ${ratioText} \u0E40\u0E17\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E04\u0E48\u0E32\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13\u0E23\u0E49\u0E2D\u0E22\u0E25\u0E30 ${formatSignificant(percent, 3)}`
    });
  }
  var DecayCurveExplorer = class {
    /**
     * @param {{ plotter?: { render?: Function } | null, onUpdate?: ((snapshot: object) => void) | null }} [options]
     */
    constructor({ plotter = null, onUpdate = null } = {}) {
      this.plotter = plotter;
      this.onUpdate = onUpdate;
      this._apply(DEFAULT_STATE3);
    }
    /** @param {string} isotopeId - An id of `DECAY_CHOICES`. */
    selectIsotope(isotopeId) {
      this._apply({ ...this.state, isotopeId });
    }
    /** Half-life of element X in hours; also selects element X. @throws {RangeError} Outside 1–20. */
    setCustomHalfLife(hours) {
      const { min, max } = ELEMENT_X_HALF_LIFE;
      if (!Number.isInteger(hours) || hours < min || hours > max) {
        throw new RangeError(`The half-life of element X must be a whole number from ${min} to ${max} hours (received: ${String(hours)})`);
      }
      this._apply({ ...this.state, isotopeId: ELEMENT_X_ID, customHalfLife: hours });
    }
    /** @param {'N'|'A'|'m'} quantityId */
    setQuantity(quantityId) {
      this._apply({ ...this.state, quantityId });
    }
    /** @param {number} step - Time in tenths of a half-life, 0 to 10 × MAX_HALF_LIVES. */
    setStep(step) {
      if (!Number.isInteger(step) || step < 0 || step > MAX_HALF_LIVES * STEPS_PER_HALF_LIFE) {
        throw new RangeError(`step must be an integer from 0 to ${MAX_HALF_LIVES * STEPS_PER_HALF_LIFE} (received: ${String(step)})`);
      }
      this._apply({ ...this.state, step });
    }
    reset() {
      this._apply(DEFAULT_STATE3);
    }
    getSnapshot() {
      return this.snapshot;
    }
    render() {
      this.plotter?.render?.(this.snapshot);
    }
    /** @private */
    _apply(state) {
      this.snapshot = buildSnapshot3(state);
      this.state = state;
      this.render();
      this.onUpdate?.(this.snapshot);
    }
  };

  // src/adapters/ui/nuclide-picker.js
  var CHIP_CLASS = "inline-flex items-center gap-1.5 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 cursor-pointer hover:bg-slate-50 has-[:checked]:border-cyan-600 has-[:checked]:bg-cyan-50 has-[:checked]:font-bold";
  function buildNuclidePicker(host, { name, choices, onSelect }) {
    const radios = choices.map((choice) => {
      const label = document.createElement("label");
      label.className = CHIP_CLASS;
      label.title = choice.nameTh;
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = name;
      radio.value = choice.id;
      radio.className = "h-4 w-4 shrink-0 accent-cyan-600";
      radio.setAttribute("aria-label", choice.nameTh);
      radio.addEventListener("change", () => {
        if (radio.checked) onSelect(choice.id);
      });
      const symbol = document.createElement("span");
      symbol.className = "font-mono";
      if (choice.A !== null) {
        const massNumber = document.createElement("sup");
        massNumber.textContent = String(choice.A);
        symbol.append(massNumber);
      }
      symbol.append(choice.element);
      label.append(radio, symbol);
      if (choice.captionTh) {
        const caption = document.createElement("span");
        caption.className = "text-[11px] font-mono text-slate-600";
        caption.textContent = choice.captionTh;
        label.append(caption);
      }
      host.append(label);
      return radio;
    });
    return {
      select(id) {
        for (const radio of radios) radio.checked = radio.value === id;
      }
    };
  }

  // src/adapters/ui/decay-curve-ui.js
  var noBreak = (text) => text.replace(/ /g, "\xA0");
  var DecayCurveUIAdapter = class {
    /**
     * Wire INFO01 if its markup is present.
     * @param {Document} [root=document]
     * @returns {DecayCurveExplorer | null} The explorer, or null when `#info01` is absent.
     */
    static init(root = document) {
      const host = root.getElementById("info01");
      if (!host) return null;
      const canvas = host.querySelector("#info01-canvas");
      const timeSlider = host.querySelector("#info01-time");
      const timeLabel = host.querySelector("#info01-time-label");
      const customField = host.querySelector("#info01-custom");
      const customSlider = host.querySelector("#info01-half-life");
      const customLabel = host.querySelector("#info01-half-life-label");
      const quantityButtons = [...host.querySelectorAll("[data-info01-quantity]")];
      const resetButton = host.querySelector("#info01-reset");
      const description = host.querySelector("#info01-description");
      timeSlider.min = "0";
      timeSlider.max = String(MAX_HALF_LIVES * STEPS_PER_HALF_LIFE);
      timeSlider.step = "1";
      customSlider.min = String(ELEMENT_X_HALF_LIFE.min);
      customSlider.max = String(ELEMENT_X_HALF_LIFE.max);
      customSlider.step = String(ELEMENT_X_HALF_LIFE.step);
      const picker = buildNuclidePicker(host.querySelector("#info01-isotopes"), {
        name: "info01-isotope",
        choices: DECAY_CHOICES,
        onSelect: (id) => explorer.selectIsotope(id)
      });
      const showSnapshot = (snapshot) => {
        picker.select(snapshot.isotopeId);
        timeSlider.value = String(snapshot.step);
        timeSlider.setAttribute("aria-valuetext", `${snapshot.text.time} \u0E2B\u0E23\u0E37\u0E2D ${snapshot.text.halfLives}\u0E02\u0E2D\u0E07\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15`);
        timeLabel.textContent = noBreak(`${snapshot.text.time} (${snapshot.text.halfLives}\u0E02\u0E2D\u0E07 T\xBD)`);
        customField.classList.toggle("hidden", !snapshot.isCustom);
        customSlider.value = String(snapshot.customHalfLife);
        customSlider.setAttribute("aria-valuetext", `${snapshot.customHalfLife} ${ELEMENT_X_HALF_LIFE.unitTh}`);
        customLabel.textContent = noBreak(`${snapshot.customHalfLife} ${ELEMENT_X_HALF_LIFE.unitTh}`);
        for (const button of quantityButtons) {
          button.setAttribute("aria-pressed", String(button.dataset.info01Quantity === snapshot.quantity.id));
        }
        host.querySelectorAll("[data-info01-value]").forEach((el4) => {
          el4.textContent = noBreak(snapshot.text[el4.dataset.info01Value]);
        });
        host.querySelectorAll("[data-info01-ratio-label]").forEach((el4) => {
          el4.textContent = snapshot.quantity.ratio;
        });
        if (description.textContent !== snapshot.summaryTh) description.textContent = snapshot.summaryTh;
        canvas.setAttribute("aria-label", `\u0E01\u0E23\u0E32\u0E1F ${snapshot.quantity.ratio} \u0E01\u0E31\u0E1A\u0E40\u0E27\u0E25\u0E32: ${snapshot.summaryTh}`);
      };
      let renderer = null;
      let plotter = null;
      try {
        renderer = new CanvasRenderer(canvas);
        plotter = new DecayCurvePlotter(renderer);
      } catch (err) {
        console.warn("[DecayCurve] Canvas is not available; showing numbers only.", err);
      }
      const explorer = new DecayCurveExplorer({ plotter, onUpdate: showSnapshot });
      if (renderer) {
        renderer.onResize = () => explorer.render();
        canvas.addEventListener("click", (event) => {
          const box = canvas.getBoundingClientRect();
          const halfLives = halfLivesAt(plotter.size, MAX_HALF_LIVES, event.clientX - box.left);
          explorer.setStep(Math.round(halfLives * STEPS_PER_HALF_LIFE));
        });
      }
      timeSlider.addEventListener("input", () => explorer.setStep(Number(timeSlider.value)));
      customSlider.addEventListener("input", () => explorer.setCustomHalfLife(Number(customSlider.value)));
      for (const button of quantityButtons) button.addEventListener("click", () => explorer.setQuantity(button.dataset.info01Quantity));
      resetButton.addEventListener("click", () => explorer.reset());
      return explorer;
    }
  };

  // src/utils/numeric-answer.js
  var THAI_DIGIT_ZERO = 3664;
  var SUPERSCRIPT_MAP = Object.freeze({
    "\u2070": "0",
    "\xB9": "1",
    "\xB2": "2",
    "\xB3": "3",
    "\u2074": "4",
    "\u2075": "5",
    "\u2076": "6",
    "\u2077": "7",
    "\u2078": "8",
    "\u2079": "9",
    "\u207B": "-",
    "\u207A": "+"
  });
  var DECIMAL = "(?:\\d+\\.?\\d*|\\.\\d+)";
  var PLAIN = new RegExp(`^[+-]?${DECIMAL}(?:[eE][+-]?\\d+)?$`);
  var TIMES_TEN = new RegExp(`^([+-]?${DECIMAL})[\xD7xX*\xB7\u22C5]10\\^?\\(?([+-]?\\d+)\\)?$`);
  var FRACTION = new RegExp(`^([+-]?${DECIMAL})/(${DECIMAL})$`);
  var MAX_EXPONENT = 400;
  function normalise(text) {
    let out = "";
    for (const ch of text) {
      const code = ch.codePointAt(0);
      if (code >= THAI_DIGIT_ZERO && code <= THAI_DIGIT_ZERO + 9) {
        out += String(code - THAI_DIGIT_ZERO);
      } else if (Object.hasOwn(SUPERSCRIPT_MAP, ch)) {
        out += SUPERSCRIPT_MAP[ch];
      } else if (ch === "\u2212" || ch === "\u2013" || ch === "\u2014") {
        out += "-";
      } else if (/\s/u.test(ch)) {
      } else {
        out += ch;
      }
    }
    return out;
  }
  function parseNumericAnswer(input) {
    if (typeof input !== "string") return { ok: false, reason: "empty" };
    const text = normalise(input);
    if (text === "") return { ok: false, reason: "empty" };
    let value;
    let match;
    if (PLAIN.test(text)) {
      value = Number(text);
    } else if ((match = TIMES_TEN.exec(text)) !== null) {
      const exponent = Number(match[2]);
      if (Math.abs(exponent) > MAX_EXPONENT) return { ok: false, reason: "range" };
      value = Number(match[1]) * 10 ** exponent;
    } else if ((match = FRACTION.exec(text)) !== null) {
      const denominator = Number(match[2]);
      if (denominator === 0) return { ok: false, reason: "range" };
      value = Number(match[1]) / denominator;
    } else {
      return { ok: false, reason: "format" };
    }
    if (!Number.isFinite(value)) return { ok: false, reason: "range" };
    return { ok: true, value };
  }
  var BOUNDARY_SLACK = 1e-9;
  function isWithinRelativeTolerance(actual, expected, tolerance) {
    if (!Number.isFinite(expected) || expected === 0) {
      throw new RangeError(`expected must be a non-zero finite number (received: ${String(expected)})`);
    }
    if (!Number.isFinite(tolerance) || tolerance < 0) {
      throw new RangeError(`tolerance must be a non-negative number (received: ${String(tolerance)})`);
    }
    if (!Number.isFinite(actual)) return false;
    return Math.abs(actual - expected) <= Math.abs(expected) * tolerance * (1 + BOUNDARY_SLACK);
  }

  // src/application/assessment-bank.js
  var QUESTION_CATEGORIES = Object.freeze([
    Object.freeze({ id: "concept", shortTh: "\u0E41\u0E19\u0E27\u0E04\u0E34\u0E14", titleTh: "\u0E2B\u0E21\u0E27\u0E14 1 \xB7 \u0E41\u0E19\u0E27\u0E04\u0E34\u0E14\u0E40\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E23\u0E31\u0E07\u0E2A\u0E35 \u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 \u0E41\u0E25\u0E30\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22" }),
    Object.freeze({ id: "calculation", shortTh: "\u0E01\u0E32\u0E23\u0E04\u0E33\u0E19\u0E27\u0E13", titleTh: "\u0E2B\u0E21\u0E27\u0E14 2 \xB7 \u0E01\u0E32\u0E23\u0E04\u0E33\u0E19\u0E27\u0E13\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21 \u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E \u0E41\u0E25\u0E30\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15" }),
    Object.freeze({ id: "application", shortTh: "\u0E01\u0E32\u0E23\u0E1B\u0E23\u0E30\u0E22\u0E38\u0E01\u0E15\u0E4C", titleTh: "\u0E2B\u0E21\u0E27\u0E14 3 \xB7 \u0E01\u0E32\u0E23\u0E1B\u0E23\u0E30\u0E22\u0E38\u0E01\u0E15\u0E4C\u0E41\u0E25\u0E30\u0E01\u0E32\u0E23\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C" })
  ]);
  var PART_LABELS = Object.freeze({
    A: "PART A",
    B: "PART B",
    C: "PART C",
    D: "PART D",
    E: "PART E"
  });
  var QuestionGenerationError = class extends Error {
    /**
     * @param {string} templateId
     * @param {number} retries - Regenerations that were tried after the first candidate.
     */
    constructor(templateId, retries) {
      super(`Question ${templateId} could not be generated safely after ${retries} retries`);
      this.name = "QuestionGenerationError";
      this.templateId = templateId;
      this.retries = retries;
      this.code = "GENERATION_FAILED";
      this.messageTh = "\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E42\u0E08\u0E17\u0E22\u0E4C\u0E02\u0E49\u0E2D\u0E19\u0E35\u0E49\u0E44\u0E14\u0E49\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E1B\u0E25\u0E2D\u0E14\u0E20\u0E31\u0E22 \u0E42\u0E1B\u0E23\u0E14\u0E41\u0E08\u0E49\u0E07\u0E04\u0E23\u0E39\u0E1C\u0E39\u0E49\u0E2A\u0E2D\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E23\u0E34\u0E48\u0E21\u0E43\u0E2B\u0E21\u0E48\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07";
    }
  };
  var math = (latex) => `\\(${latex}\\)`;
  var HALF_LIFE = "T_{\\frac{1}{2}}";
  var X_LATEX2 = "{}^{A}_{Z}\\text{X}";
  var ASK = Object.freeze({
    integer: "\u0E15\u0E2D\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E08\u0E33\u0E19\u0E27\u0E19\u0E40\u0E15\u0E47\u0E21",
    twoFigures: "\u0E15\u0E2D\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E40\u0E25\u0E02\u0E19\u0E31\u0E22\u0E2A\u0E33\u0E04\u0E31\u0E0D 2 \u0E15\u0E31\u0E27",
    threeFigures: "\u0E15\u0E2D\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E40\u0E25\u0E02\u0E19\u0E31\u0E22\u0E2A\u0E33\u0E04\u0E31\u0E0D 3 \u0E15\u0E31\u0E27",
    twoDecimals: "\u0E15\u0E2D\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E17\u0E28\u0E19\u0E34\u0E22\u0E21 2 \u0E15\u0E33\u0E41\u0E2B\u0E19\u0E48\u0E07",
    threeDecimals: "\u0E15\u0E2D\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E17\u0E28\u0E19\u0E34\u0E22\u0E21 3 \u0E15\u0E33\u0E41\u0E2B\u0E19\u0E48\u0E07"
  });
  var BOOK_HALF_LIVES = Object.freeze({
    "I-126": Object.freeze({ nameTh: "\u0E44\u0E2D\u0E42\u0E2D\u0E14\u0E35\u0E19-126", halfLife: 13.3, unit: "day", unitTh: "\u0E27\u0E31\u0E19" }),
    // example 20.9, p.157
    "P-32": Object.freeze({ nameTh: "\u0E1F\u0E2D\u0E2A\u0E1F\u0E2D\u0E23\u0E31\u0E2A-32", halfLife: 14, unit: "day", unitTh: "\u0E27\u0E31\u0E19" }),
    // exercise 20.2 item 5, p.160
    "Po-210": Object.freeze({ nameTh: "\u0E1E\u0E2D\u0E42\u0E25\u0E40\u0E19\u0E35\u0E22\u0E21-210", halfLife: 140, unit: "day", unitTh: "\u0E27\u0E31\u0E19" }),
    // exercise 20.2 item 8, p.160
    "I-125": Object.freeze({ nameTh: "\u0E44\u0E2D\u0E42\u0E2D\u0E14\u0E35\u0E19-125", halfLife: 60, unit: "day", unitTh: "\u0E27\u0E31\u0E19" })
    // problem 18, p.215
  });
  var isotope = (id) => BOOK_HALF_LIVES[id] ?? getHalfLife(id);
  function activityLatex(value, unitLatex) {
    const digits = [2, 3, 4].find((n) => Math.abs(Number(value.toPrecision(n)) / value - 1) < 1e-9) ?? 4;
    return quantityLatex(value, digits, unitLatex);
  }
  var timeLatex = (value, unit) => `${value}\\ ${TIME_UNIT_LATEX[unit]}`;
  var DECAYS = Object.freeze({
    "Ra-226": Object.freeze({ kind: "alpha", A: 226, Z: 88 }),
    // example 20.4
    "Po-218": Object.freeze({ kind: "alpha", A: 218, Z: 84 }),
    // exercise 20.2 item 1 ก
    "Rn-220": Object.freeze({ kind: "alpha", A: 220, Z: 86 }),
    // exercise 20.2 item 2 ข
    "Th-232": Object.freeze({ kind: "alpha", A: 232, Z: 90 }),
    // figure 20.9, exercise 20.2 item 3
    "U-238": Object.freeze({ kind: "alpha", A: 238, Z: 92 }),
    // figure 20.10
    "Pb-210": Object.freeze({ kind: "betaMinus", A: 210, Z: 82 }),
    // figure 20.9, problem 4
    "C-14": Object.freeze({ kind: "betaMinus", A: 14, Z: 6 }),
    // figure 20.11
    "Co-60": Object.freeze({ kind: "betaMinus", A: 60, Z: 27 }),
    // end-of-chapter question 10
    "K-44": Object.freeze({ kind: "betaMinus", A: 44, Z: 19 }),
    // problem 17
    "Au-198": Object.freeze({ kind: "betaMinus", A: 198, Z: 79 })
    // end-of-chapter question 9
  });
  var SERIES_DECAYS = Object.freeze(["alpha", "betaMinus", "betaMinus", "alpha", "alpha"]);
  var SERIES_SYMBOLS = Object.freeze(["Ra", "Ac", "X", "Y", "Rn"]);
  var THORIUM = Object.freeze({ A: 232, Z: 90 });
  function thoriumSeries() {
    const members = [];
    let parent = THORIUM;
    for (const kind of SERIES_DECAYS) {
      parent = solveUnknownInDecay(kind, { parent });
      members.push({ kind, ...parent });
    }
    return members;
  }
  var SERIES_LATEX = [
    nucleusLatex(THORIUM),
    ...SERIES_DECAYS.map((kind, i) => `\\xrightarrow{${kind === "alpha" ? "\\alpha" : "\\beta"}} {}^{A_${i + 1}}_{Z_${i + 1}}\\text{${SERIES_SYMBOLS[i]}}`)
  ].join(" ");
  var BOOK_READINGS = Object.freeze({
    times: Object.freeze([0, 2, 4, 6, 8, 10, 12]),
    activities: Object.freeze([116, 96, 80, 69, 58, 50, 44])
  });
  function imaginedReadings(initial, halfLife2) {
    const times = [0, 1, 2, 3, 4, 5, 6].map((i) => i * halfLife2 / 4);
    const lambda = lambdaFromHalfLife(halfLife2);
    return { times, activities: times.map((t) => Math.round(remainingExp(initial, lambda, t))) };
  }
  function timeOfHalfReading({ times, activities }) {
    const index = activities.indexOf(activities[0] / 2);
    return index < 0 ? Number.NaN : times[index];
  }
  function choiceTemplate(def) {
    return Object.freeze({ type: "choice", kind: "concept", ...def });
  }
  function numericTemplate(def) {
    return Object.freeze({ type: "numeric", kind: "calculation", check: () => true, ...def });
  }
  var BOOK = "\u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D\u0E40\u0E23\u0E35\u0E22\u0E19 \u0E2A\u0E2A\u0E27\u0E17. \u0E1F\u0E34\u0E2A\u0E34\u0E01\u0E2A\u0E4C \u0E40\u0E25\u0E48\u0E21 6";
  var provenance = (sourceTh, changeTh) => ({ mode }) => mode === "standard" ? `${BOOK} \xB7 ${sourceTh}` : `\u0E14\u0E31\u0E14\u0E41\u0E1B\u0E25\u0E07\u0E08\u0E32\u0E01${BOOK} \xB7 ${sourceTh} \u0E42\u0E14\u0E22${changeTh}`;
  var TEMPLATES = Object.freeze([
    // ============================== Category 1 — concept ==============================
    choiceTemplate({
      id: "C1",
      category: "concept",
      part: "A",
      provenanceTh: `PART A \xB7 ${BOOK} \u0E04\u0E33\u0E16\u0E32\u0E21\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E04\u0E27\u0E32\u0E21\u0E40\u0E02\u0E49\u0E32\u0E43\u0E08 20.2 \u0E02\u0E49\u0E2D 1 \u0E2B\u0E19\u0E49\u0E32 159`,
      stemTh: '\u0E02\u0E49\u0E2D\u0E43\u0E14\u0E04\u0E37\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E2B\u0E21\u0E32\u0E22\u0E02\u0E2D\u0E07 "\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E23\u0E31\u0E07\u0E2A\u0E35"',
      options: [
        { id: "a", textTh: "\u0E27\u0E31\u0E15\u0E16\u0E38\u0E17\u0E35\u0E48\u0E41\u0E1C\u0E48\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E44\u0E14\u0E49\u0E40\u0E2D\u0E07\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E15\u0E48\u0E2D\u0E40\u0E19\u0E37\u0E48\u0E2D\u0E07" },
        { id: "b", textTh: "\u0E1B\u0E23\u0E32\u0E01\u0E0F\u0E01\u0E32\u0E23\u0E13\u0E4C\u0E17\u0E35\u0E48\u0E18\u0E32\u0E15\u0E38\u0E41\u0E1C\u0E48\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E44\u0E14\u0E49\u0E40\u0E2D\u0E07" },
        { id: "c", textTh: "\u0E44\u0E2D\u0E42\u0E0B\u0E42\u0E17\u0E1B\u0E02\u0E2D\u0E07\u0E18\u0E32\u0E15\u0E38\u0E17\u0E35\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E1C\u0E48\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E44\u0E14\u0E49\u0E40\u0E2D\u0E07" },
        { id: "d", textTh: "\u0E2D\u0E19\u0E38\u0E20\u0E32\u0E04\u0E04\u0E27\u0E32\u0E21\u0E40\u0E23\u0E47\u0E27\u0E2A\u0E39\u0E07\u0E2B\u0E23\u0E37\u0E2D\u0E04\u0E25\u0E37\u0E48\u0E19\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01\u0E44\u0E1F\u0E1F\u0E49\u0E32\u0E04\u0E27\u0E32\u0E21\u0E16\u0E35\u0E48\u0E2A\u0E39\u0E07\u0E17\u0E35\u0E48\u0E2D\u0E2D\u0E01\u0E08\u0E32\u0E01\u0E41\u0E2B\u0E25\u0E48\u0E07\u0E01\u0E33\u0E40\u0E19\u0E34\u0E14" }
      ],
      correctOptionId: "b",
      explanationTh: "\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E40\u0E1B\u0E47\u0E19\u0E04\u0E33\u0E19\u0E32\u0E21\u0E17\u0E35\u0E48\u0E2B\u0E21\u0E32\u0E22\u0E16\u0E36\u0E07\u0E1B\u0E23\u0E32\u0E01\u0E0F\u0E01\u0E32\u0E23\u0E13\u0E4C\u0E17\u0E35\u0E48\u0E18\u0E32\u0E15\u0E38\u0E41\u0E1C\u0E48\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E44\u0E14\u0E49\u0E40\u0E2D\u0E07 \u0E44\u0E21\u0E48\u0E43\u0E0A\u0E48\u0E0A\u0E37\u0E48\u0E2D\u0E40\u0E23\u0E35\u0E22\u0E01\u0E27\u0E31\u0E15\u0E16\u0E38 \u0E2A\u0E48\u0E27\u0E19\u0E44\u0E2D\u0E42\u0E0B\u0E42\u0E17\u0E1B\u0E17\u0E35\u0E48\u0E41\u0E1C\u0E48\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E44\u0E14\u0E49\u0E40\u0E2D\u0E07\u0E40\u0E23\u0E35\u0E22\u0E01\u0E27\u0E48\u0E32\u0E44\u0E2D\u0E42\u0E0B\u0E42\u0E17\u0E1B\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35 \u0E41\u0E25\u0E30\u0E2D\u0E19\u0E38\u0E20\u0E32\u0E04\u0E04\u0E27\u0E32\u0E21\u0E40\u0E23\u0E47\u0E27\u0E2A\u0E39\u0E07\u0E2B\u0E23\u0E37\u0E2D\u0E04\u0E25\u0E37\u0E48\u0E19\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01\u0E44\u0E1F\u0E1F\u0E49\u0E32\u0E04\u0E27\u0E32\u0E21\u0E16\u0E35\u0E48\u0E2A\u0E39\u0E07\u0E17\u0E35\u0E48\u0E40\u0E04\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E17\u0E35\u0E48\u0E2D\u0E2D\u0E01\u0E08\u0E32\u0E01\u0E41\u0E2B\u0E25\u0E48\u0E07\u0E01\u0E33\u0E40\u0E19\u0E34\u0E14\u0E04\u0E37\u0E2D\u0E23\u0E31\u0E07\u0E2A\u0E35"
    }),
    choiceTemplate({
      id: "C2",
      category: "concept",
      part: "B",
      provenanceTh: `PART B \xB7 ${BOOK} \u0E04\u0E33\u0E16\u0E32\u0E21\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E04\u0E27\u0E32\u0E21\u0E40\u0E02\u0E49\u0E32\u0E43\u0E08 20.2 \u0E02\u0E49\u0E2D 2 \u0E2B\u0E19\u0E49\u0E32 159 \u0E41\u0E25\u0E30\u0E15\u0E32\u0E23\u0E32\u0E07 20.4 \u0E2B\u0E19\u0E49\u0E32 136 \xB7 \u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E01\u0E31\u0E1A SIM02`,
      stemTh: "\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E0A\u0E19\u0E34\u0E14\u0E43\u0E14\u0E21\u0E35\u0E2D\u0E33\u0E19\u0E32\u0E08\u0E17\u0E30\u0E25\u0E38\u0E1C\u0E48\u0E32\u0E19\u0E19\u0E49\u0E2D\u0E22\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14 \u0E41\u0E15\u0E48\u0E17\u0E33\u0E43\u0E2B\u0E49\u0E41\u0E01\u0E4A\u0E2A\u0E41\u0E15\u0E01\u0E15\u0E31\u0E27\u0E40\u0E1B\u0E47\u0E19\u0E44\u0E2D\u0E2D\u0E2D\u0E19\u0E44\u0E14\u0E49\u0E14\u0E35\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14",
      options: [
        { id: "a", textTh: "\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E01\u0E21\u0E21\u0E32" },
        { id: "b", textTh: "\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E1A\u0E35\u0E15\u0E32" },
        { id: "c", textTh: "\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E2D\u0E25\u0E1F\u0E32" },
        { id: "d", textTh: "\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E17\u0E31\u0E49\u0E07\u0E2A\u0E32\u0E21\u0E0A\u0E19\u0E34\u0E14\u0E21\u0E35\u0E2A\u0E21\u0E1A\u0E31\u0E15\u0E34\u0E17\u0E31\u0E49\u0E07\u0E2A\u0E2D\u0E07\u0E02\u0E49\u0E2D\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19" }
      ],
      correctOptionId: "c",
      explanationTh: "\u0E08\u0E32\u0E01\u0E15\u0E32\u0E23\u0E32\u0E07 20.4 \u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E2D\u0E25\u0E1F\u0E32\u0E40\u0E04\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E17\u0E35\u0E48\u0E43\u0E19\u0E2D\u0E32\u0E01\u0E32\u0E28\u0E44\u0E14\u0E49\u0E40\u0E1E\u0E35\u0E22\u0E07 3\u20135 cm \u0E0B\u0E36\u0E48\u0E07\u0E19\u0E49\u0E2D\u0E22\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14 \u0E41\u0E15\u0E48\u0E17\u0E33\u0E43\u0E2B\u0E49\u0E2D\u0E32\u0E01\u0E32\u0E28\u0E41\u0E15\u0E01\u0E15\u0E31\u0E27\u0E40\u0E1B\u0E47\u0E19\u0E44\u0E2D\u0E2D\u0E2D\u0E19\u0E44\u0E14\u0E49 2500 \u0E40\u0E17\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E01\u0E21\u0E21\u0E32 \u0E0B\u0E36\u0E48\u0E07\u0E21\u0E32\u0E01\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14 \u0E2A\u0E48\u0E27\u0E19\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E01\u0E21\u0E21\u0E32\u0E21\u0E35\u0E2D\u0E33\u0E19\u0E32\u0E08\u0E17\u0E30\u0E25\u0E38\u0E1C\u0E48\u0E32\u0E19\u0E21\u0E32\u0E01\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14 \u0E41\u0E15\u0E48\u0E17\u0E33\u0E43\u0E2B\u0E49\u0E2D\u0E32\u0E01\u0E32\u0E28\u0E41\u0E15\u0E01\u0E15\u0E31\u0E27\u0E40\u0E1B\u0E47\u0E19\u0E44\u0E2D\u0E2D\u0E2D\u0E19\u0E44\u0E14\u0E49\u0E19\u0E49\u0E2D\u0E22\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14"
    }),
    choiceTemplate({
      id: "C3",
      category: "concept",
      part: "C",
      provenanceTh: `PART C \xB7 ${BOOK} \u0E04\u0E33\u0E16\u0E32\u0E21\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E04\u0E27\u0E32\u0E21\u0E40\u0E02\u0E49\u0E32\u0E43\u0E08 20.2 \u0E02\u0E49\u0E2D 3 \u0E2B\u0E19\u0E49\u0E32 159`,
      stemTh: "\u0E18\u0E32\u0E15\u0E38\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E0A\u0E19\u0E34\u0E14\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E1A\u0E35\u0E15\u0E32\u0E25\u0E1A \u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E41\u0E25\u0E30\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E02\u0E2D\u0E07\u0E18\u0E32\u0E15\u0E38\u0E43\u0E2B\u0E21\u0E48\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E1B\u0E08\u0E32\u0E01\u0E18\u0E32\u0E15\u0E38\u0E40\u0E14\u0E34\u0E21\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E44\u0E23",
      options: [
        { id: "a", textTh: "\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E02\u0E36\u0E49\u0E19 1 \u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E40\u0E17\u0E48\u0E32\u0E40\u0E14\u0E34\u0E21" },
        { id: "b", textTh: "\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E25\u0E14\u0E25\u0E07 1 \u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E40\u0E17\u0E48\u0E32\u0E40\u0E14\u0E34\u0E21" },
        { id: "c", textTh: "\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E25\u0E14\u0E25\u0E07 2 \u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E25\u0E14\u0E25\u0E07 4" },
        { id: "d", textTh: "\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E40\u0E17\u0E48\u0E32\u0E40\u0E14\u0E34\u0E21 \u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E25\u0E14\u0E25\u0E07 1" }
      ],
      correctOptionId: "a",
      explanationTh: `\u0E43\u0E19\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E1A\u0E35\u0E15\u0E32\u0E25\u0E1A \u0E19\u0E34\u0E27\u0E15\u0E23\u0E2D\u0E19\u0E43\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E1B\u0E40\u0E1B\u0E47\u0E19\u0E42\u0E1B\u0E23\u0E15\u0E2D\u0E19 \u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E08\u0E36\u0E07\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E02\u0E36\u0E49\u0E19 1 \u0E41\u0E15\u0E48\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E04\u0E25\u0E35\u0E2D\u0E2D\u0E19\u0E40\u0E17\u0E48\u0E32\u0E40\u0E14\u0E34\u0E21 \u0E15\u0E32\u0E21\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.5) ${math(decayEquationLatex("betaMinus", X_LATEX2, "{}^{A}_{Z+1}\\text{Y}"))}`
    }),
    choiceTemplate({
      id: "C4",
      category: "concept",
      part: "C",
      provenanceTh: `PART C \xB7 ${BOOK} \u0E04\u0E33\u0E16\u0E32\u0E21\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E04\u0E27\u0E32\u0E21\u0E40\u0E02\u0E49\u0E32\u0E43\u0E08 20.2 \u0E02\u0E49\u0E2D 4 \u0E2B\u0E19\u0E49\u0E32 159`,
      stemTh: "\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E02\u0E2D\u0E07\u0E18\u0E32\u0E15\u0E38\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E0A\u0E19\u0E34\u0E14\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E41\u0E01\u0E21\u0E21\u0E32\u0E41\u0E25\u0E49\u0E27 \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E19\u0E31\u0E49\u0E19\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E44\u0E23",
      options: [
        { id: "a", textTh: "\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E25\u0E14\u0E25\u0E07 \u0E41\u0E15\u0E48\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E04\u0E07\u0E40\u0E14\u0E34\u0E21" },
        { id: "b", textTh: "\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E25\u0E14\u0E25\u0E07 \u0E41\u0E15\u0E48\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E04\u0E07\u0E40\u0E14\u0E34\u0E21" },
        { id: "c", textTh: "\u0E01\u0E25\u0E32\u0E22\u0E40\u0E1B\u0E47\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E02\u0E2D\u0E07\u0E18\u0E32\u0E15\u0E38\u0E43\u0E2B\u0E21\u0E48\u0E17\u0E35\u0E48\u0E40\u0E2A\u0E16\u0E35\u0E22\u0E23\u0E01\u0E27\u0E48\u0E32\u0E40\u0E14\u0E34\u0E21" },
        { id: "d", textTh: "\u0E21\u0E35\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E1E\u0E25\u0E31\u0E07\u0E07\u0E32\u0E19\u0E25\u0E14\u0E25\u0E07 \u0E42\u0E14\u0E22\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E41\u0E25\u0E30\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E04\u0E07\u0E40\u0E14\u0E34\u0E21" }
      ],
      correctOptionId: "d",
      explanationTh: `\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E01\u0E21\u0E21\u0E32\u0E40\u0E1B\u0E47\u0E19\u0E04\u0E25\u0E37\u0E48\u0E19\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01\u0E44\u0E1F\u0E1F\u0E49\u0E32 \u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E41\u0E01\u0E21\u0E21\u0E32\u0E08\u0E36\u0E07\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E08\u0E33\u0E19\u0E27\u0E19\u0E42\u0E1B\u0E23\u0E15\u0E2D\u0E19\u0E41\u0E25\u0E30\u0E19\u0E34\u0E27\u0E15\u0E23\u0E2D\u0E19 \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E40\u0E1E\u0E35\u0E22\u0E07\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E08\u0E32\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E23\u0E30\u0E15\u0E38\u0E49\u0E19\u0E44\u0E1B\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E30\u0E14\u0E31\u0E1A\u0E1E\u0E25\u0E31\u0E07\u0E07\u0E32\u0E19\u0E17\u0E35\u0E48\u0E15\u0E48\u0E33\u0E01\u0E27\u0E48\u0E32 \u0E15\u0E32\u0E21\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.7) ${math(decayEquationLatex("gamma", `${X_LATEX2}^*`, X_LATEX2))}`
    }),
    choiceTemplate({
      id: "C5",
      category: "concept",
      part: "D",
      provenanceTh: `PART D \xB7 ${BOOK} \u0E04\u0E33\u0E16\u0E32\u0E21\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E04\u0E27\u0E32\u0E21\u0E40\u0E02\u0E49\u0E32\u0E43\u0E08 20.2 \u0E02\u0E49\u0E2D 5 \u0E2B\u0E19\u0E49\u0E32 159`,
      stemTh: "\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E43\u0E14\u0E40\u0E1B\u0E47\u0E19\u0E18\u0E23\u0E23\u0E21\u0E0A\u0E32\u0E15\u0E34\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E02\u0E2D\u0E07\u0E18\u0E32\u0E15\u0E38\u0E41\u0E25\u0E30\u0E44\u0E2D\u0E42\u0E0B\u0E42\u0E17\u0E1B\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35",
      options: [
        { id: "a", textTh: "\u0E01\u0E32\u0E23\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E2D\u0E38\u0E13\u0E2B\u0E20\u0E39\u0E21\u0E34\u0E17\u0E33\u0E43\u0E2B\u0E49\u0E2D\u0E31\u0E15\u0E23\u0E32\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E02\u0E36\u0E49\u0E19" },
        { id: "b", textTh: "\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E41\u0E21\u0E48\u0E2A\u0E25\u0E32\u0E22\u0E41\u0E25\u0E49\u0E27 \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E25\u0E39\u0E01\u0E17\u0E35\u0E48\u0E44\u0E14\u0E49\u0E15\u0E49\u0E2D\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E17\u0E35\u0E48\u0E40\u0E2A\u0E16\u0E35\u0E22\u0E23\u0E40\u0E2A\u0E21\u0E2D" },
        { id: "c", textTh: "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E17\u0E35\u0E48\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E19\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E40\u0E27\u0E25\u0E32\u0E02\u0E36\u0E49\u0E19\u0E2D\u0E22\u0E39\u0E48\u0E01\u0E31\u0E1A\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E17\u0E35\u0E48\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E02\u0E13\u0E30\u0E19\u0E31\u0E49\u0E19" },
        { id: "d", textTh: "\u0E40\u0E23\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E44\u0E14\u0E49\u0E27\u0E48\u0E32\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E43\u0E14\u0E08\u0E30\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E19\u0E27\u0E34\u0E19\u0E32\u0E17\u0E35\u0E16\u0E31\u0E14\u0E44\u0E1B" }
      ],
      correctOptionId: "c",
      explanationTh: `\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E1A ${math("\\lambda N")} \u0E08\u0E36\u0E07\u0E02\u0E36\u0E49\u0E19\u0E2D\u0E22\u0E39\u0E48\u0E01\u0E31\u0E1A\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E17\u0E35\u0E48\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E02\u0E13\u0E30\u0E19\u0E31\u0E49\u0E19 \u0E2A\u0E48\u0E27\u0E19\u0E02\u0E49\u0E2D\u0E2D\u0E37\u0E48\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 \u0E40\u0E1E\u0E23\u0E32\u0E30\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E44\u0E21\u0E48\u0E02\u0E36\u0E49\u0E19\u0E01\u0E31\u0E1A\u0E2D\u0E38\u0E13\u0E2B\u0E20\u0E39\u0E21\u0E34 \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E25\u0E39\u0E01\u0E2D\u0E32\u0E08\u0E40\u0E2A\u0E16\u0E35\u0E22\u0E23\u0E2B\u0E23\u0E37\u0E2D\u0E2A\u0E25\u0E32\u0E22\u0E15\u0E48\u0E2D\u0E44\u0E1B\u0E44\u0E14\u0E49\u0E2D\u0E35\u0E01 \u0E41\u0E25\u0E30\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E40\u0E01\u0E34\u0E14\u0E02\u0E36\u0E49\u0E19\u0E41\u0E1A\u0E1A\u0E2A\u0E38\u0E48\u0E21`
    }),
    choiceTemplate({
      id: "C6",
      category: "concept",
      part: "D",
      provenanceTh: `PART D \xB7 ${BOOK} \u0E04\u0E33\u0E16\u0E32\u0E21\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E04\u0E27\u0E32\u0E21\u0E40\u0E02\u0E49\u0E32\u0E43\u0E08 20.2 \u0E02\u0E49\u0E2D 7 \u0E2B\u0E19\u0E49\u0E32 159 \xB7 \u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E01\u0E31\u0E1A SIM01`,
      stemTh: "\u0E16\u0E49\u0E32\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E43\u0E2B\u0E49\u0E25\u0E39\u0E01\u0E1A\u0E32\u0E28\u0E01\u0E4C 6 \u0E2B\u0E19\u0E49\u0E32\u0E40\u0E1B\u0E47\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35 \u0E41\u0E25\u0E30\u0E01\u0E32\u0E23\u0E2B\u0E07\u0E32\u0E22\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E15\u0E49\u0E21\u0E2A\u0E35\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E44\u0E14\u0E49\u0E01\u0E31\u0E1A\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 \u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E44\u0E14\u0E49\u0E01\u0E31\u0E1A\u0E1B\u0E23\u0E34\u0E21\u0E32\u0E13\u0E43\u0E14",
      options: [
        { id: "a", textTh: "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E25\u0E39\u0E01\u0E1A\u0E32\u0E28\u0E01\u0E4C\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14\u0E17\u0E35\u0E48\u0E43\u0E0A\u0E49\u0E17\u0E2D\u0E14" },
        { id: "b", textTh: "\u0E04\u0E27\u0E32\u0E21\u0E19\u0E48\u0E32\u0E08\u0E30\u0E40\u0E1B\u0E47\u0E19\u0E17\u0E35\u0E48\u0E25\u0E39\u0E01\u0E1A\u0E32\u0E28\u0E01\u0E4C\u0E08\u0E30\u0E2B\u0E07\u0E32\u0E22\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E15\u0E49\u0E21\u0E2A\u0E35\u0E43\u0E19\u0E01\u0E32\u0E23\u0E17\u0E2D\u0E14\u0E41\u0E15\u0E48\u0E25\u0E30\u0E04\u0E23\u0E31\u0E49\u0E07" },
        { id: "c", textTh: "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48\u0E17\u0E2D\u0E14\u0E41\u0E25\u0E49\u0E27\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E25\u0E39\u0E01\u0E1A\u0E32\u0E28\u0E01\u0E4C\u0E04\u0E23\u0E36\u0E48\u0E07\u0E2B\u0E19\u0E36\u0E48\u0E07" },
        { id: "d", textTh: "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E25\u0E39\u0E01\u0E1A\u0E32\u0E28\u0E01\u0E4C\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E2B\u0E25\u0E31\u0E07\u0E01\u0E32\u0E23\u0E17\u0E2D\u0E14\u0E41\u0E15\u0E48\u0E25\u0E30\u0E04\u0E23\u0E31\u0E49\u0E07" }
      ],
      correctOptionId: "b",
      explanationTh: "\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E04\u0E37\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E19\u0E48\u0E32\u0E08\u0E30\u0E40\u0E1B\u0E47\u0E19\u0E17\u0E35\u0E48\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E08\u0E30\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E19\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E40\u0E27\u0E25\u0E32 \u0E08\u0E36\u0E07\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E44\u0E14\u0E49\u0E01\u0E31\u0E1A\u0E04\u0E27\u0E32\u0E21\u0E19\u0E48\u0E32\u0E08\u0E30\u0E40\u0E1B\u0E47\u0E19\u0E17\u0E35\u0E48\u0E25\u0E39\u0E01\u0E1A\u0E32\u0E28\u0E01\u0E4C\u0E08\u0E30\u0E2B\u0E07\u0E32\u0E22\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E15\u0E49\u0E21\u0E2A\u0E35\u0E43\u0E19\u0E01\u0E32\u0E23\u0E17\u0E2D\u0E14\u0E41\u0E15\u0E48\u0E25\u0E30\u0E04\u0E23\u0E31\u0E49\u0E07 \u0E2A\u0E48\u0E27\u0E19\u0E08\u0E33\u0E19\u0E27\u0E19\u0E04\u0E23\u0E31\u0E49\u0E07\u0E17\u0E35\u0E48\u0E17\u0E2D\u0E14\u0E41\u0E25\u0E49\u0E27\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E04\u0E23\u0E36\u0E48\u0E07\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E44\u0E14\u0E49\u0E01\u0E31\u0E1A\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15"
    }),
    choiceTemplate({
      id: "C7",
      category: "concept",
      part: "E",
      provenanceTh: `PART E \xB7 ${BOOK} \u0E04\u0E33\u0E16\u0E32\u0E21\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E04\u0E27\u0E32\u0E21\u0E40\u0E02\u0E49\u0E32\u0E43\u0E08 20.2 \u0E02\u0E49\u0E2D 8 \u0E2B\u0E19\u0E49\u0E32 160`,
      stemTh: "\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19\u0E21\u0E35\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35 X \u0E41\u0E25\u0E30 Y \u0E2D\u0E22\u0E48\u0E32\u0E07\u0E25\u0E30 1 \u0E25\u0E49\u0E32\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E40\u0E27\u0E25\u0E32\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E1B 1 \u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07 X \u0E40\u0E2B\u0E25\u0E37\u0E2D 550 000 \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A \u0E2A\u0E48\u0E27\u0E19 Y \u0E40\u0E2B\u0E25\u0E37\u0E2D 500 000 \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A \u0E02\u0E49\u0E2D\u0E43\u0E14\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07",
      options: [
        { id: "a", textTh: "X \u0E21\u0E35\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E21\u0E32\u0E01\u0E01\u0E27\u0E48\u0E32 \u0E40\u0E1E\u0E23\u0E32\u0E30\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E21\u0E32\u0E01\u0E01\u0E27\u0E48\u0E32" },
        { id: "b", textTh: "\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19 \u0E40\u0E1E\u0E23\u0E32\u0E30\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19\u0E21\u0E35\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19" },
        { id: "c", textTh: "\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E40\u0E17\u0E35\u0E22\u0E1A\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 \u0E40\u0E1E\u0E23\u0E32\u0E30\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E40\u0E01\u0E34\u0E14\u0E02\u0E36\u0E49\u0E19\u0E41\u0E1A\u0E1A\u0E2A\u0E38\u0E48\u0E21" },
        { id: "d", textTh: "Y \u0E21\u0E35\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E21\u0E32\u0E01\u0E01\u0E27\u0E48\u0E32 \u0E40\u0E1E\u0E23\u0E32\u0E30\u0E43\u0E19\u0E40\u0E27\u0E25\u0E32\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19\u0E2A\u0E25\u0E32\u0E22\u0E44\u0E1B\u0E21\u0E32\u0E01\u0E01\u0E27\u0E48\u0E32" }
      ],
      correctOptionId: "d",
      explanationTh: "\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19\u0E21\u0E35\u0E08\u0E33\u0E19\u0E27\u0E19\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19\u0E41\u0E25\u0E30\u0E40\u0E27\u0E25\u0E32\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E1B\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19 Y \u0E2A\u0E25\u0E32\u0E22\u0E44\u0E1B 500 000 \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A \u0E2A\u0E48\u0E27\u0E19 X \u0E2A\u0E25\u0E32\u0E22\u0E44\u0E1B 450 000 \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A \u0E04\u0E27\u0E32\u0E21\u0E19\u0E48\u0E32\u0E08\u0E30\u0E40\u0E1B\u0E47\u0E19\u0E17\u0E35\u0E48 Y \u0E08\u0E30\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E19\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E40\u0E27\u0E25\u0E32\u0E08\u0E36\u0E07\u0E21\u0E32\u0E01\u0E01\u0E27\u0E48\u0E32 \u0E41\u0E21\u0E49\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E08\u0E30\u0E40\u0E1B\u0E47\u0E19\u0E41\u0E1A\u0E1A\u0E2A\u0E38\u0E48\u0E21 \u0E41\u0E15\u0E48\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E21\u0E35\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E08\u0E33\u0E19\u0E27\u0E19\u0E21\u0E32\u0E01\u0E01\u0E47\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E40\u0E17\u0E35\u0E22\u0E1A\u0E44\u0E14\u0E49"
    }),
    // ============================== Category 2 — calculation ==============================
    numericTemplate({
      id: "N1",
      category: "calculation",
      part: "C",
      tolerance: 0,
      standard: Object.freeze({ decay: "Ra-226" }),
      grid: Object.freeze({ decay: ["Po-218", "Rn-220", "Th-232", "U-238", "Pb-210", "C-14", "Co-60", "K-44", "Au-198"] }),
      provenanceTh: provenance("\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 20.4 \u0E2B\u0E19\u0E49\u0E32 142", "\u0E43\u0E0A\u0E49\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E2D\u0E37\u0E48\u0E19\u0E17\u0E35\u0E48\u0E21\u0E35\u0E43\u0E19\u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D\u0E40\u0E23\u0E35\u0E22\u0E19"),
      unitLabel: "(\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21 Z)",
      build: ({ decay }) => {
        const { kind, A, Z } = DECAYS[decay];
        const daughter = solveUnknownInDecay(kind, { parent: { A, Z } });
        const emitted = kind === "alpha" ? { A: 4, Z: 2 } : { A: 0, Z: -1 };
        const found = elementOf(daughter.Z);
        const parent = nucleusLatex({ A, Z });
        const signed2 = emitted.Z < 0 ? `(${emitted.Z})` : String(emitted.Z);
        return {
          stemTh: `\u0E08\u0E32\u0E01\u0E2A\u0E21\u0E01\u0E32\u0E23${DECAY_TH[kind]} ${math(decayEquationLatex(kind, parent, X_LATEX2))} \u0E08\u0E07\u0E2B\u0E32\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21 (Z) \u0E02\u0E2D\u0E07\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A X (${ASK.integer})`,
          expected: daughter.Z,
          expectedText: `Z = ${daughter.Z}`,
          solution: {
            given: [decayEquationLatex(kind, parent, X_LATEX2)],
            steps: [
              { labelTh: "\u0E1C\u0E25\u0E23\u0E27\u0E21\u0E02\u0E2D\u0E07\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E01\u0E48\u0E2D\u0E19\u0E41\u0E25\u0E30\u0E2B\u0E25\u0E31\u0E07\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19", latex: `${Z} = Z + ${signed2} \\quad\\Rightarrow\\quad Z = ${daughter.Z}` },
              { labelTh: "\u0E1C\u0E25\u0E23\u0E27\u0E21\u0E02\u0E2D\u0E07\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E01\u0E48\u0E2D\u0E19\u0E41\u0E25\u0E30\u0E2B\u0E25\u0E31\u0E07\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E19", latex: `${A} = A + ${emitted.A} \\quad\\Rightarrow\\quad A = ${daughter.A}` },
              {
                labelTh: found.nameTh ? `\u0E18\u0E32\u0E15\u0E38\u0E17\u0E35\u0E48\u0E21\u0E35\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21 ${daughter.Z} \u0E04\u0E37\u0E2D${found.nameTh}` : `\u0E18\u0E32\u0E15\u0E38\u0E17\u0E35\u0E48\u0E21\u0E35\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21 ${daughter.Z}`,
                latex: decayEquationLatex(kind, parent, nucleusLatex(daughter))
              }
            ],
            answerLatex: `Z = ${daughter.Z}`,
            notes: []
          }
        };
      }
    }),
    numericTemplate({
      id: "N2",
      category: "calculation",
      part: "D",
      standard: Object.freeze({ nuclei: 25e11 }),
      grid: Object.freeze({ nuclei: [15e11, 2e12, 3e12, 35e11, 4e12, 45e11, 5e12, 55e11, 6e12] }),
      provenanceTh: provenance("\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 20.6 \u0E2B\u0E19\u0E49\u0E32 148", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A"),
      unitLabel: "kBq",
      build: ({ nuclei }) => {
        const lambda = 16e-7;
        const becquerels = activity(lambda, nuclei);
        const kilo = becquerels / 1e3;
        const symbol = nucleusLatex({ A: 210, Z: 83 });
        const thousands = (kilo / 1e3).toFixed(1);
        const kiloLatex = `${thousands} \\times 10^{3}\\ \\text{kBq}`;
        return {
          stemTh: `${math(symbol)} \u0E21\u0E35\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 ${math(quantityLatex(lambda, 2))} \u0E15\u0E48\u0E2D\u0E27\u0E34\u0E19\u0E32\u0E17\u0E35 \u0E16\u0E49\u0E32\u0E43\u0E19\u0E02\u0E13\u0E30\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E21\u0E35 ${math(symbol)} \u0E08\u0E33\u0E19\u0E27\u0E19 ${math(quantityLatex(nuclei, 2))} \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A \u0E08\u0E07\u0E2B\u0E32\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E \u0E13 \u0E40\u0E27\u0E25\u0E32\u0E19\u0E31\u0E49\u0E19\u0E43\u0E19\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E01\u0E34\u0E42\u0E25\u0E40\u0E1A\u0E47\u0E01\u0E40\u0E04\u0E2D\u0E40\u0E23\u0E25 (${ASK.twoFigures})`,
          expected: kilo,
          expectedText: `${thousands} \xD7 10\xB3 kBq`,
          solution: {
            given: [`\\lambda = ${quantityLatex(lambda, 2, "\\text{s}^{-1}")}`, `N = ${quantityLatex(nuclei, 2)}`],
            steps: [
              {
                labelTh: "\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E \u0E15\u0E32\u0E21\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.8)",
                latex: `A = \\lambda N = (${quantityLatex(lambda, 2, "\\text{s}^{-1}")})(${quantityLatex(nuclei, 2)}) = ${activityLatex(becquerels, "\\text{Bq}")}`
              },
              { labelTh: "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E40\u0E1B\u0E47\u0E19\u0E01\u0E34\u0E42\u0E25\u0E40\u0E1A\u0E47\u0E01\u0E40\u0E04\u0E2D\u0E40\u0E23\u0E25", latex: `${activityLatex(becquerels, "\\text{Bq}")} = ${kiloLatex}` }
            ],
            answerLatex: `A = ${kiloLatex}`,
            notes: []
          }
        };
      }
    }),
    numericTemplate({
      id: "N3",
      category: "calculation",
      part: "D",
      standard: Object.freeze({ molarMass: 214, mass: 3e-14, millicuries: 1, element: "Pb-214" }),
      grid: Object.freeze({ molarMass: [100, 120, 150, 180, 200, 240], mass: [2e-14, 4e-14, 5e-14, 6e-14, 8e-14], millicuries: [1, 2, 3] }),
      provenanceTh: provenance("\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 20.7 \u0E2B\u0E19\u0E49\u0E32 149", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E18\u0E32\u0E15\u0E38\u0E2A\u0E21\u0E21\u0E15\u0E34 X \u0E41\u0E25\u0E30\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02"),
      unitLabel: "\u0E15\u0E48\u0E2D\u0E27\u0E34\u0E19\u0E32\u0E17\u0E35 (s\u207B\xB9)",
      build: ({ molarMass, mass, millicuries, element: element2 }) => {
        const nuclei = nucleiFromMass(mass, molarMass / 1e3, AVOGADRO_EXAMPLE);
        const becquerels = curieToBq(millicuries / 1e3);
        const lambda = decayConstantFromActivity(becquerels, nuclei);
        const nucleiLatex = quantityLatex(nuclei, element2 ? 3 : 4);
        const name = element2 ? math(nucleusLatex({ A: 214, Z: 82 })) : "\u0E18\u0E32\u0E15\u0E38\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35 X";
        return {
          stemTh: `${name} \u0E1B\u0E23\u0E34\u0E21\u0E32\u0E13 ${math(quantityLatex(mass, 1))} \u0E01\u0E34\u0E42\u0E25\u0E01\u0E23\u0E31\u0E21 \u0E21\u0E35\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E ${millicuries} \u0E21\u0E34\u0E25\u0E25\u0E34\u0E04\u0E39\u0E23\u0E35 \u0E08\u0E07\u0E2B\u0E32\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 \u0E01\u0E33\u0E2B\u0E19\u0E14\u0E43\u0E2B\u0E49 ${name} 1 \u0E42\u0E21\u0E25 \u0E21\u0E35\u0E21\u0E27\u0E25 ${molarMass} \u0E01\u0E23\u0E31\u0E21 \u0E08\u0E33\u0E19\u0E27\u0E19\u0E2D\u0E30\u0E15\u0E2D\u0E21 1 \u0E42\u0E21\u0E25\u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E1A ${math(quantityLatex(AVOGADRO_EXAMPLE, 5))} \u0E2D\u0E30\u0E15\u0E2D\u0E21 \u0E41\u0E25\u0E30 ${math(`1\\ \\text{Ci} = ${quantityLatex(CURIE_BQ, 2, "\\text{Bq}")}`)} (${ASK.threeFigures})`,
          expected: lambda,
          decimals: 3,
          solution: {
            given: [
              `m = ${quantityLatex(mass, 1, "\\text{kg}")}`,
              `M = ${molarMass}\\ \\text{g/mol} = ${molarMass} \\times 10^{-3}\\ \\text{kg/mol}`,
              `A = ${millicuries}\\ \\text{mCi}`
            ],
            steps: [
              {
                labelTh: "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A",
                latex: `N = \\dfrac{(${quantityLatex(AVOGADRO_EXAMPLE, 5)})(${quantityLatex(mass, 1, "\\text{kg}")})}{${molarMass} \\times 10^{-3}\\ \\text{kg}} = ${nucleiLatex}`
              },
              { labelTh: "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E02\u0E2D\u0E07\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E", latex: `A = ${millicuries}\\ \\text{mCi} = ${activityLatex(becquerels, "\\text{Bq}")}` },
              {
                labelTh: "\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 \u0E15\u0E32\u0E21\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.8)",
                latex: `\\lambda = \\dfrac{A}{N} = \\dfrac{${activityLatex(becquerels, "\\text{s}^{-1}")}}{${nucleiLatex}} = ${quantityLatex(lambda, 3, "\\text{s}^{-1}")}`
              }
            ],
            answerLatex: `\\lambda = ${quantityLatex(lambda, 3, "\\text{s}^{-1}")}`,
            notes: element2 ? [] : [{ kind: "info", textTh: "\u0E18\u0E32\u0E15\u0E38 X \u0E40\u0E1B\u0E47\u0E19\u0E18\u0E32\u0E15\u0E38\u0E2A\u0E21\u0E21\u0E15\u0E34 \u0E43\u0E0A\u0E49\u0E1D\u0E36\u0E01\u0E04\u0E33\u0E19\u0E27\u0E13\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" }]
          }
        };
      }
    }),
    numericTemplate({
      id: "N4",
      category: "calculation",
      part: "E",
      standard: Object.freeze({ id: "Na-24", halvings: 5 }),
      grid: Object.freeze({ id: ["Na-24", "I-131", "S-35", "Co-60", "Cs-137", "C-14"], halvings: [2, 3, 4, 6] }),
      provenanceTh: provenance("\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 20.8 \u0E02 \u0E2B\u0E19\u0E49\u0E32 156\u2013157 \u0E41\u0E25\u0E30\u0E15\u0E32\u0E23\u0E32\u0E07 20.5", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E2D\u0E42\u0E0B\u0E42\u0E17\u0E1B\u0E43\u0E19\u0E15\u0E32\u0E23\u0E32\u0E07 20.5 \u0E41\u0E25\u0E30\u0E40\u0E27\u0E25\u0E32"),
      unitLabel: "\u0E40\u0E17\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E04\u0E48\u0E32\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19",
      build: ({ id, halvings }) => {
        const item = isotope(id);
        const time = halvings * item.halfLife;
        const timeText2 = String(Number(time.toFixed(6)));
        const ratio = remainingHalvings(1, halvings);
        return {
          stemTh: `${item.nameTh} \u0E21\u0E35\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15 ${item.halfLife} ${item.unitTh} \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E40\u0E27\u0E25\u0E32\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E1B ${timeText2} ${item.unitTh} \u0E08\u0E30\u0E40\u0E2B\u0E25\u0E37\u0E2D${item.nameTh} \u0E40\u0E1B\u0E47\u0E19\u0E01\u0E35\u0E48\u0E40\u0E17\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E04\u0E48\u0E32\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19 (${ASK.threeFigures})`,
          expected: ratio,
          decimals: 3,
          solution: {
            given: [`${HALF_LIFE} = ${timeLatex(item.halfLife, item.unit)}`, `t = ${timeLatex(timeText2, item.unit)}`],
            steps: [
              {
                labelTh: "\u0E40\u0E27\u0E25\u0E32\u0E40\u0E1B\u0E47\u0E19\u0E01\u0E35\u0E48\u0E40\u0E17\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15",
                latex: `n = \\dfrac{t}{${HALF_LIFE}} = \\dfrac{${timeLatex(timeText2, item.unit)}}{${timeLatex(item.halfLife, item.unit)}} = ${halvings}`
              },
              { labelTh: "\u0E1B\u0E23\u0E34\u0E21\u0E32\u0E13\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D", latex: `N = \\dfrac{N_0}{2^n} = \\dfrac{N_0}{2^{${halvings}}} = \\dfrac{N_0}{${2 ** halvings}} = (${quantityLatex(ratio, 3)})N_0` }
            ],
            answerLatex: `\\dfrac{N}{N_0} = ${quantityLatex(ratio, 3)}`,
            notes: []
          }
        };
      }
    }),
    numericTemplate({
      id: "N5",
      category: "calculation",
      part: "E",
      standard: Object.freeze({ initial: 10, time: 20 }),
      grid: Object.freeze({ initial: [5, 8, 12, 15, 20], time: [5, 10, 15, 25, 30] }),
      provenanceTh: provenance("\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 20.9 \u0E02 \u0E2B\u0E19\u0E49\u0E32 157\u2013158", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E21\u0E27\u0E25\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19\u0E41\u0E25\u0E30\u0E40\u0E27\u0E25\u0E32"),
      unitLabel: "\u0E01\u0E23\u0E31\u0E21 (g)",
      build: ({ initial, time }) => {
        const item = isotope("I-126");
        const lambda = Number(lambdaFromHalfLife(item.halfLife).toPrecision(3));
        const exponent = Number((lambda * time).toFixed(4));
        const factor = Number(remainingExp(1, lambda, time).toFixed(3));
        const mass = initial * factor;
        const massText2 = (Math.round(initial * Math.round(factor * 1e3) / 10) / 100).toFixed(2);
        const givenFactor = `e^{-${exponent}} = ${factor.toFixed(3)}`;
        return {
          stemTh: `${item.nameTh} \u0E21\u0E35\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15 ${item.halfLife} \u0E27\u0E31\u0E19 \u0E16\u0E49\u0E32\u0E43\u0E19\u0E02\u0E13\u0E30\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E21\u0E35\u0E21\u0E27\u0E25 ${initial} \u0E01\u0E23\u0E31\u0E21 \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E40\u0E27\u0E25\u0E32\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E1B ${time} \u0E27\u0E31\u0E19 \u0E08\u0E30\u0E21\u0E35${item.nameTh} \u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E2D\u0E22\u0E39\u0E48\u0E01\u0E35\u0E48\u0E01\u0E23\u0E31\u0E21 \u0E01\u0E33\u0E2B\u0E19\u0E14 ${math("\\ln 2 = 0.693")} \u0E41\u0E25\u0E30 ${math(givenFactor)} (${ASK.twoDecimals})`,
          expected: mass,
          expectedText: `${massText2} \u0E01\u0E23\u0E31\u0E21`,
          solution: {
            given: [`${HALF_LIFE} = ${timeLatex(item.halfLife, "day")}`, `m_0 = ${initial}\\ \\text{g}`, `t = ${timeLatex(time, "day")}`, givenFactor],
            steps: [
              {
                labelTh: "\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 \u0E15\u0E32\u0E21\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.10b)",
                latex: `\\lambda = \\dfrac{${LN2}}{${HALF_LIFE}} = \\dfrac{${LN2}}{${timeLatex(item.halfLife, "day")}} = ${lambda}\\ ${perTimeLatex("day")}`
              },
              { labelTh: "\u0E40\u0E25\u0E02\u0E0A\u0E35\u0E49\u0E01\u0E33\u0E25\u0E31\u0E07", latex: `\\lambda t = (${lambda}\\ ${perTimeLatex("day")})(${timeLatex(time, "day")}) = ${exponent}` },
              {
                labelTh: "\u0E21\u0E27\u0E25\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D \u0E15\u0E32\u0E21\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.9c)",
                latex: `m = m_0 e^{-\\lambda t} = (${initial}\\ \\text{g})e^{-${exponent}} = (${initial}\\ \\text{g})(${factor.toFixed(3)}) = ${massText2}\\ \\text{g}`
              }
            ],
            answerLatex: `m = ${massText2}\\ \\text{g}`,
            notes: []
          }
        };
      }
    }),
    numericTemplate({
      id: "N6",
      category: "calculation",
      part: "E",
      standard: Object.freeze({ id: "P-32", halvings: 2 }),
      grid: Object.freeze({ id: ["P-32", "I-125", "Po-210", "I-131", "S-35"], halvings: [1, 2, 3, 4] }),
      check: ({ id, halvings }) => !(id === "P-32" && halvings === 2),
      provenanceTh: provenance("\u0E41\u0E1A\u0E1A\u0E1D\u0E36\u0E01\u0E2B\u0E31\u0E14 20.2 \u0E02\u0E49\u0E2D 5 \u0E2B\u0E19\u0E49\u0E32 160", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E2D\u0E42\u0E0B\u0E42\u0E17\u0E1B (\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15\u0E15\u0E32\u0E21\u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D\u0E40\u0E23\u0E35\u0E22\u0E19) \u0E41\u0E25\u0E30\u0E1B\u0E23\u0E34\u0E21\u0E32\u0E13\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D"),
      unitLabel: "\u0E27\u0E31\u0E19",
      build: ({ id, halvings }) => {
        const item = isotope(id);
        const fraction = remainingHalvings(1, halvings);
        const { time } = timeForFraction(item.halfLife, fraction);
        const percent = fraction * 100;
        return {
          stemTh: `${item.nameTh} \u0E21\u0E35\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15 ${item.halfLife} \u0E27\u0E31\u0E19 \u0E08\u0E30\u0E43\u0E0A\u0E49\u0E40\u0E27\u0E25\u0E32\u0E19\u0E32\u0E19\u0E40\u0E17\u0E48\u0E32\u0E43\u0E14 \u0E08\u0E36\u0E07\u0E08\u0E30\u0E40\u0E2B\u0E25\u0E37\u0E2D${item.nameTh} \u0E23\u0E49\u0E2D\u0E22\u0E25\u0E30 ${percent} \u0E02\u0E2D\u0E07\u0E1B\u0E23\u0E34\u0E21\u0E32\u0E13\u0E40\u0E14\u0E34\u0E21 (${ASK.integer})`,
          expected: time,
          expectedText: `${time} \u0E27\u0E31\u0E19`,
          solution: {
            given: [`${HALF_LIFE} = ${timeLatex(item.halfLife, "day")}`, `\\dfrac{N}{N_0} = \\dfrac{${percent}}{100}`],
            steps: [
              { labelTh: "\u0E40\u0E02\u0E35\u0E22\u0E19\u0E1B\u0E23\u0E34\u0E21\u0E32\u0E13\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E43\u0E19\u0E23\u0E39\u0E1B\u0E02\u0E2D\u0E07 2 \u0E22\u0E01\u0E01\u0E33\u0E25\u0E31\u0E07", latex: `\\dfrac{N}{N_0} = \\dfrac{${percent}}{100} = \\dfrac{1}{${2 ** halvings}} = \\dfrac{1}{2^{${halvings}}} \\quad\\Rightarrow\\quad n = ${halvings}` },
              { labelTh: "\u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E43\u0E0A\u0E49", latex: `t = n${HALF_LIFE} = ${halvings}(${timeLatex(item.halfLife, "day")}) = ${timeLatex(time, "day")}` }
            ],
            answerLatex: `t = ${timeLatex(time, "day")}`,
            notes: []
          }
        };
      }
    }),
    numericTemplate({
      id: "N7",
      category: "calculation",
      part: "E",
      standard: Object.freeze({ initial: 8e20, halfLife: 10, halvings: 1 }),
      grid: Object.freeze({ initial: [32e19, 48e19, 64e19, 96e19], halfLife: [5, 12, 15, 20], halvings: [1, 2, 3] }),
      provenanceTh: provenance("\u0E41\u0E1A\u0E1A\u0E1D\u0E36\u0E01\u0E2B\u0E31\u0E14 20.2 \u0E02\u0E49\u0E2D 6 \u0E01 \u0E2B\u0E19\u0E49\u0E32 160", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15\u0E02\u0E2D\u0E07\u0E18\u0E32\u0E15\u0E38\u0E2A\u0E21\u0E21\u0E15\u0E34 \u0E08\u0E33\u0E19\u0E27\u0E19\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19 \u0E41\u0E25\u0E30\u0E40\u0E27\u0E25\u0E32"),
      unitLabel: "\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A",
      build: ({ initial, halfLife: halfLife2, halvings }) => {
        const time = halvings * halfLife2;
        const left = remainingHalvings(initial, halvings);
        const decayed = initial - left;
        return {
          stemTh: `\u0E18\u0E32\u0E15\u0E38\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E0A\u0E19\u0E34\u0E14\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E21\u0E35\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15 ${halfLife2} \u0E19\u0E32\u0E17\u0E35 \u0E21\u0E35\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19 ${math(quantityLatex(initial, 2))} \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E40\u0E27\u0E25\u0E32\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E1B ${time} \u0E19\u0E32\u0E17\u0E35 \u0E21\u0E35\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E2A\u0E25\u0E32\u0E22\u0E44\u0E1B\u0E01\u0E35\u0E48\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A (${ASK.twoFigures})`,
          expected: decayed,
          decimals: 2,
          solution: {
            given: [`N_0 = ${quantityLatex(initial, 2)}`, `${HALF_LIFE} = ${timeLatex(halfLife2, "min")}`, `t = ${timeLatex(time, "min")}`],
            steps: [
              { labelTh: "\u0E40\u0E27\u0E25\u0E32\u0E40\u0E1B\u0E47\u0E19\u0E01\u0E35\u0E48\u0E40\u0E17\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15", latex: `n = \\dfrac{${timeLatex(time, "min")}}{${timeLatex(halfLife2, "min")}} = ${halvings}` },
              { labelTh: "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D", latex: `N = \\dfrac{N_0}{2^{${halvings}}} = \\dfrac{${quantityLatex(initial, 2)}}{${2 ** halvings}} = ${quantityLatex(left, 2)}` },
              { labelTh: "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E17\u0E35\u0E48\u0E2A\u0E25\u0E32\u0E22\u0E44\u0E1B", latex: `N_0 - N = ${quantityLatex(initial, 2)} - ${quantityLatex(left, 2)} = ${quantityLatex(decayed, 2)}` }
            ],
            answerLatex: `N_0 - N = ${quantityLatex(decayed, 2)}\\ \\text{nuclei}`,
            notes: []
          }
        };
      }
    }),
    numericTemplate({
      id: "N8",
      category: "calculation",
      part: "E",
      standard: Object.freeze({ nuclei: 369e8, microcuries: 1, element: "I-131" }),
      grid: Object.freeze({ nuclei: [24e9, 48e9, 62e9, 75e9, 9e10], microcuries: [1, 2, 4] }),
      provenanceTh: provenance("\u0E41\u0E1A\u0E1A\u0E1D\u0E36\u0E01\u0E2B\u0E31\u0E14 20.2 \u0E02\u0E49\u0E2D 7 \u0E2B\u0E19\u0E49\u0E32 160", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E18\u0E32\u0E15\u0E38\u0E2A\u0E21\u0E21\u0E15\u0E34 X \u0E41\u0E25\u0E30\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02"),
      unitLabel: "\u0E27\u0E31\u0E19",
      build: ({ nuclei, microcuries, element: element2 }) => {
        const becquerels = curieToBq(microcuries / 1e6);
        const lambda = decayConstantFromActivity(becquerels, nuclei);
        const seconds = halfLifeFromLambda(lambda);
        const days = seconds / SECONDS_PER_DAY;
        const name = element2 ? `\u0E44\u0E2D\u0E42\u0E2D\u0E14\u0E35\u0E19-131 (${math(nuclearSymbolLatex({ symbol: "I", Z: 53, A: 131 }))}) ` : "\u0E18\u0E32\u0E15\u0E38\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35 X ";
        return {
          stemTh: `${name}\u0E21\u0E35\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19 ${math(quantityLatex(nuclei, 3))} \u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A \u0E41\u0E25\u0E30\u0E21\u0E35\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E ${microcuries} \u0E44\u0E21\u0E42\u0E04\u0E23\u0E04\u0E39\u0E23\u0E35 \u0E08\u0E07\u0E2B\u0E32\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15\u0E43\u0E19\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E27\u0E31\u0E19 \u0E01\u0E33\u0E2B\u0E19\u0E14 ${math(`1\\ \\text{Ci} = ${quantityLatex(CURIE_BQ, 2, "\\text{Bq}")}`)}, ${math(`\\ln 2 = ${LN2}`)} \u0E41\u0E25\u0E30 1 \u0E27\u0E31\u0E19 \u0E40\u0E17\u0E48\u0E32\u0E01\u0E31\u0E1A ${SECONDS_PER_DAY} \u0E27\u0E34\u0E19\u0E32\u0E17\u0E35 (${ASK.threeFigures})`,
          expected: days,
          decimals: 3,
          solution: {
            given: [`N = ${quantityLatex(nuclei, 3)}`, `A = ${microcuries}\\ \\mu\\text{Ci} = ${activityLatex(becquerels, "\\text{Bq}")}`],
            steps: [
              { labelTh: "\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 \u0E15\u0E32\u0E21\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.8)", latex: "\\lambda = \\dfrac{A}{N}" },
              {
                labelTh: "\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15 \u0E15\u0E32\u0E21\u0E2A\u0E21\u0E01\u0E32\u0E23 (20.10b)",
                latex: `${HALF_LIFE} = \\dfrac{${LN2}}{\\lambda} = \\dfrac{${LN2}N}{A} = \\dfrac{(${LN2})(${quantityLatex(nuclei, 3)})}{${activityLatex(becquerels, "\\text{s}^{-1}")}} = ${quantityLatex(seconds, 4, "\\text{s}")}`
              },
              { labelTh: "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E40\u0E1B\u0E47\u0E19\u0E27\u0E31\u0E19", latex: `${HALF_LIFE} = \\dfrac{${quantityLatex(seconds, 4, "\\text{s}")}}{${SECONDS_PER_DAY}\\ \\text{s/day}} = ${quantityLatex(days, 3, "\\text{day}")}` }
            ],
            answerLatex: `${HALF_LIFE} = ${quantityLatex(days, 3, "\\text{day}")}`,
            notes: element2 ? [] : [{ kind: "info", textTh: "\u0E18\u0E32\u0E15\u0E38 X \u0E40\u0E1B\u0E47\u0E19\u0E18\u0E32\u0E15\u0E38\u0E2A\u0E21\u0E21\u0E15\u0E34 \u0E43\u0E0A\u0E49\u0E1D\u0E36\u0E01\u0E04\u0E33\u0E19\u0E27\u0E13\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" }]
          }
        };
      }
    }),
    // ============================== Category 3 — application ==============================
    choiceTemplate({
      id: "A1",
      category: "application",
      part: "B",
      provenanceTh: `PART B \xB7 ${BOOK} \u0E04\u0E33\u0E16\u0E32\u0E21\u0E17\u0E49\u0E32\u0E22\u0E1A\u0E17\u0E17\u0E35\u0E48 20 \u0E02\u0E49\u0E2D 6 \u0E2B\u0E19\u0E49\u0E32 209 \xB7 \u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E01\u0E31\u0E1A SIM02`,
      stemTh: "\u0E18\u0E32\u0E15\u0E38\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35 3 \u0E0A\u0E19\u0E34\u0E14\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E01\u0E25\u0E48\u0E2D\u0E07\u0E15\u0E30\u0E01\u0E31\u0E48\u0E27 3 \u0E01\u0E25\u0E48\u0E2D\u0E07 \u0E41\u0E15\u0E48\u0E25\u0E30\u0E01\u0E25\u0E48\u0E2D\u0E07\u0E41\u0E1C\u0E48\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E40\u0E1E\u0E35\u0E22\u0E07\u0E0A\u0E19\u0E34\u0E14\u0E40\u0E14\u0E35\u0E22\u0E27 \u0E23\u0E31\u0E07\u0E2A\u0E35\u0E08\u0E32\u0E01\u0E01\u0E25\u0E48\u0E2D\u0E07 1 \u0E1C\u0E48\u0E32\u0E19\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E44\u0E14\u0E49\u0E41\u0E25\u0E30\u0E44\u0E21\u0E48\u0E40\u0E1A\u0E19\u0E43\u0E19\u0E2A\u0E19\u0E32\u0E21\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01 \u0E23\u0E31\u0E07\u0E2A\u0E35\u0E08\u0E32\u0E01\u0E01\u0E25\u0E48\u0E2D\u0E07 2 \u0E1C\u0E48\u0E32\u0E19\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E41\u0E25\u0E30\u0E40\u0E1A\u0E19\u0E43\u0E19\u0E2A\u0E19\u0E32\u0E21\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01 \u0E23\u0E31\u0E07\u0E2A\u0E35\u0E08\u0E32\u0E01\u0E01\u0E25\u0E48\u0E2D\u0E07 3 \u0E1C\u0E48\u0E32\u0E19\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E44\u0E14\u0E49\u0E41\u0E25\u0E30\u0E40\u0E1A\u0E19\u0E43\u0E19\u0E2A\u0E19\u0E32\u0E21\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01 \u0E01\u0E25\u0E48\u0E2D\u0E07 1, 2 \u0E41\u0E25\u0E30 3 \u0E41\u0E1C\u0E48\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E0A\u0E19\u0E34\u0E14\u0E43\u0E14\u0E15\u0E32\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A",
      options: [
        { id: "a", textTh: "\u0E41\u0E01\u0E21\u0E21\u0E32 \u0E41\u0E2D\u0E25\u0E1F\u0E32 \u0E1A\u0E35\u0E15\u0E32" },
        { id: "b", textTh: "\u0E41\u0E01\u0E21\u0E21\u0E32 \u0E1A\u0E35\u0E15\u0E32 \u0E41\u0E2D\u0E25\u0E1F\u0E32" },
        { id: "c", textTh: "\u0E41\u0E2D\u0E25\u0E1F\u0E32 \u0E1A\u0E35\u0E15\u0E32 \u0E41\u0E01\u0E21\u0E21\u0E32" },
        { id: "d", textTh: "\u0E1A\u0E35\u0E15\u0E32 \u0E41\u0E2D\u0E25\u0E1F\u0E32 \u0E41\u0E01\u0E21\u0E21\u0E32" }
      ],
      correctOptionId: "a",
      explanationTh: "\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E01\u0E21\u0E21\u0E32\u0E40\u0E1B\u0E47\u0E19\u0E01\u0E25\u0E32\u0E07\u0E17\u0E32\u0E07\u0E44\u0E1F\u0E1F\u0E49\u0E32\u0E08\u0E36\u0E07\u0E44\u0E21\u0E48\u0E40\u0E1A\u0E19\u0E43\u0E19\u0E2A\u0E19\u0E32\u0E21\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01 (\u0E01\u0E25\u0E48\u0E2D\u0E07 1) \u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E2D\u0E25\u0E1F\u0E32\u0E40\u0E1A\u0E19\u0E43\u0E19\u0E2A\u0E19\u0E32\u0E21\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01\u0E41\u0E15\u0E48\u0E44\u0E21\u0E48\u0E17\u0E30\u0E25\u0E38\u0E1C\u0E48\u0E32\u0E19\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29 (\u0E01\u0E25\u0E48\u0E2D\u0E07 2) \u0E2A\u0E48\u0E27\u0E19\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E1A\u0E35\u0E15\u0E32\u0E40\u0E1A\u0E19\u0E43\u0E19\u0E2A\u0E19\u0E32\u0E21\u0E41\u0E21\u0E48\u0E40\u0E2B\u0E25\u0E47\u0E01\u0E41\u0E25\u0E30\u0E17\u0E30\u0E25\u0E38\u0E1C\u0E48\u0E32\u0E19\u0E01\u0E23\u0E30\u0E14\u0E32\u0E29\u0E44\u0E14\u0E49 (\u0E01\u0E25\u0E48\u0E2D\u0E07 3)"
    }),
    choiceTemplate({
      id: "A2",
      category: "application",
      part: "C",
      provenanceTh: `PART C \xB7 ${BOOK} \u0E04\u0E33\u0E16\u0E32\u0E21\u0E17\u0E49\u0E32\u0E22\u0E1A\u0E17\u0E17\u0E35\u0E48 20 \u0E02\u0E49\u0E2D 10 \u0E2B\u0E19\u0E49\u0E32 210`,
      stemTh: `\u0E42\u0E23\u0E07\u0E1E\u0E22\u0E32\u0E1A\u0E32\u0E25\u0E43\u0E0A\u0E49\u0E42\u0E04\u0E1A\u0E2D\u0E25\u0E15\u0E4C-60 (${math(nucleusLatex({ A: 60, Z: 27 }))}) \u0E43\u0E19\u0E01\u0E32\u0E23\u0E09\u0E32\u0E22\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E22\u0E31\u0E1A\u0E22\u0E31\u0E49\u0E07\u0E40\u0E0B\u0E25\u0E25\u0E4C\u0E21\u0E30\u0E40\u0E23\u0E47\u0E07 \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E42\u0E04\u0E1A\u0E2D\u0E25\u0E15\u0E4C-60 \u0E41\u0E1C\u0E48\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E25\u0E49\u0E27\u0E08\u0E30\u0E01\u0E25\u0E32\u0E22\u0E40\u0E1B\u0E47\u0E19\u0E19\u0E34\u0E01\u0E40\u0E01\u0E34\u0E25-60 (${math(nucleusLatex({ A: 60, Z: 28 }))}) \u0E0B\u0E36\u0E48\u0E07\u0E41\u0E1C\u0E48\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E01\u0E21\u0E21\u0E32\u0E15\u0E48\u0E2D\u0E44\u0E1B\u0E2D\u0E35\u0E01 \u0E42\u0E04\u0E1A\u0E2D\u0E25\u0E15\u0E4C-60 \u0E2A\u0E25\u0E32\u0E22\u0E44\u0E1B\u0E40\u0E1B\u0E47\u0E19\u0E19\u0E34\u0E01\u0E40\u0E01\u0E34\u0E25-60 \u0E42\u0E14\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E41\u0E1A\u0E1A\u0E43\u0E14`,
      options: [
        { id: "a", textTh: "\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E41\u0E2D\u0E25\u0E1F\u0E32 \u0E40\u0E1E\u0E23\u0E32\u0E30\u0E44\u0E14\u0E49\u0E18\u0E32\u0E15\u0E38\u0E43\u0E2B\u0E21\u0E48" },
        { id: "b", textTh: "\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E1A\u0E35\u0E15\u0E32\u0E1A\u0E27\u0E01 \u0E40\u0E1E\u0E23\u0E32\u0E30\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E1B 1" },
        { id: "c", textTh: "\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E1A\u0E35\u0E15\u0E32\u0E25\u0E1A \u0E40\u0E1E\u0E23\u0E32\u0E30\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E40\u0E17\u0E48\u0E32\u0E40\u0E14\u0E34\u0E21\u0E41\u0E25\u0E30\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E02\u0E36\u0E49\u0E19 1" },
        { id: "d", textTh: "\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E41\u0E01\u0E21\u0E21\u0E32 \u0E40\u0E1E\u0E23\u0E32\u0E30\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E40\u0E17\u0E48\u0E32\u0E40\u0E14\u0E34\u0E21" }
      ],
      correctOptionId: "c",
      explanationTh: `\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E40\u0E17\u0E48\u0E32\u0E40\u0E14\u0E34\u0E21 (60) \u0E41\u0E25\u0E30\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E02\u0E36\u0E49\u0E19\u0E08\u0E32\u0E01 27 \u0E40\u0E1B\u0E47\u0E19 28 \u0E08\u0E36\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E1A\u0E35\u0E15\u0E32\u0E25\u0E1A ${math(decayEquationLatex("betaMinus", nucleusLatex({ A: 60, Z: 27 }), nucleusLatex({ A: 60, Z: 28 }, { excited: true })))} \u0E08\u0E32\u0E01\u0E19\u0E31\u0E49\u0E19\u0E19\u0E34\u0E01\u0E40\u0E01\u0E34\u0E25-60 \u0E17\u0E35\u0E48\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E23\u0E30\u0E15\u0E38\u0E49\u0E19\u0E08\u0E36\u0E07\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E2B\u0E49\u0E41\u0E01\u0E21\u0E21\u0E32`
    }),
    numericTemplate({
      id: "A3",
      category: "application",
      part: "E",
      standard: Object.freeze({ source: "book" }),
      grid: Object.freeze({ initial: [80, 96, 120, 144, 160, 200], halfLife: [4, 12, 16, 20] }),
      provenanceTh: provenance("\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E17\u0E49\u0E32\u0E22\u0E1A\u0E17\u0E17\u0E35\u0E48 20 \u0E02\u0E49\u0E2D 9 \u0E2B\u0E19\u0E49\u0E32 214", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E02\u0E2D\u0E07\u0E18\u0E32\u0E15\u0E38\u0E2A\u0E21\u0E21\u0E15\u0E34"),
      unitLabel: "\u0E19\u0E32\u0E17\u0E35",
      build: ({ source, initial, halfLife: halfLife2 }) => {
        const readings = source === "book" ? BOOK_READINGS : imaginedReadings(initial, halfLife2);
        const found = timeOfHalfReading(readings);
        const first = readings.activities[0];
        return {
          stemTh: `\u0E43\u0E19\u0E01\u0E32\u0E23\u0E17\u0E14\u0E25\u0E2D\u0E07\u0E2B\u0E32\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15\u0E02\u0E2D\u0E07\u0E18\u0E32\u0E15\u0E38\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E0A\u0E19\u0E34\u0E14\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E14\u0E49\u0E27\u0E22\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E19\u0E31\u0E1A\u0E44\u0E01\u0E40\u0E01\u0E2D\u0E23\u0E4C \u0E17\u0E35\u0E48\u0E40\u0E27\u0E25\u0E32 ${readings.times.join(", ")} \u0E19\u0E32\u0E17\u0E35 \u0E27\u0E31\u0E14\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E44\u0E14\u0E49 ${readings.activities.join(", ")} \u0E15\u0E48\u0E2D\u0E27\u0E34\u0E19\u0E32\u0E17\u0E35 \u0E15\u0E32\u0E21\u0E25\u0E33\u0E14\u0E31\u0E1A \u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15\u0E02\u0E2D\u0E07\u0E18\u0E32\u0E15\u0E38\u0E19\u0E35\u0E49\u0E21\u0E35\u0E04\u0E48\u0E32\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13\u0E01\u0E35\u0E48\u0E19\u0E32\u0E17\u0E35 (${ASK.integer})`,
          expected: found,
          expectedText: `${found} \u0E19\u0E32\u0E17\u0E35`,
          solution: {
            given: [`A_0 = ${first}\\ \\text{s}^{-1}`],
            steps: [
              { labelTh: "\u0E04\u0E23\u0E36\u0E48\u0E07\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E02\u0E2D\u0E07\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19", latex: `\\dfrac{A_0}{2} = \\dfrac{${first}\\ \\text{s}^{-1}}{2} = ${first / 2}\\ \\text{s}^{-1}` },
              { labelTh: `\u0E2D\u0E48\u0E32\u0E19\u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E27\u0E31\u0E14\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E44\u0E14\u0E49 ${first / 2} \u0E15\u0E48\u0E2D\u0E27\u0E34\u0E19\u0E32\u0E17\u0E35`, latex: `t = ${timeLatex(found, "min")} = ${HALF_LIFE}` }
            ],
            answerLatex: `${HALF_LIFE} \\approx ${timeLatex(found, "min")}`,
            notes: [{ kind: "info", textTh: "\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E41\u0E25\u0E30\u0E08\u0E33\u0E19\u0E27\u0E19\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E25\u0E14\u0E25\u0E07\u0E14\u0E49\u0E27\u0E22\u0E2A\u0E31\u0E14\u0E2A\u0E48\u0E27\u0E19\u0E40\u0E14\u0E35\u0E22\u0E27\u0E01\u0E31\u0E19 \u0E08\u0E36\u0E07\u0E43\u0E0A\u0E49\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E2B\u0E32\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15\u0E44\u0E14\u0E49" }]
          }
        };
      }
    }),
    numericTemplate({
      id: "A4",
      category: "application",
      part: "D",
      standard: Object.freeze({ faces: 20, painted: 1 }),
      grid: Object.freeze({ faces: [6, 8, 10, 12], painted: [1, 2, 3] }),
      provenanceTh: provenance("\u0E0A\u0E27\u0E19\u0E04\u0E34\u0E14 \u0E2B\u0E19\u0E49\u0E32 147", "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E08\u0E33\u0E19\u0E27\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E25\u0E30\u0E08\u0E33\u0E19\u0E27\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E41\u0E15\u0E49\u0E21\u0E2A\u0E35"),
      unitLabel: "(\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2B\u0E19\u0E48\u0E27\u0E22)",
      build: ({ faces, painted }) => {
        const probability = painted / faces;
        const latex = `\\dfrac{${painted}}{${faces}}`;
        const value = formatLatexSignificant(probability, 3);
        return {
          stemTh: `\u0E25\u0E39\u0E01\u0E40\u0E2B\u0E25\u0E35\u0E48\u0E22\u0E21 ${faces} \u0E2B\u0E19\u0E49\u0E32 \u0E41\u0E15\u0E48\u0E25\u0E30\u0E2B\u0E19\u0E49\u0E32\u0E21\u0E35\u0E42\u0E2D\u0E01\u0E32\u0E2A\u0E2B\u0E07\u0E32\u0E22\u0E44\u0E14\u0E49\u0E40\u0E17\u0E48\u0E32 \u0E46 \u0E01\u0E31\u0E19 \u0E41\u0E25\u0E30\u0E21\u0E35\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E41\u0E15\u0E49\u0E21\u0E2A\u0E35\u0E44\u0E27\u0E49 ${painted} \u0E2B\u0E19\u0E49\u0E32 \u0E04\u0E27\u0E32\u0E21\u0E19\u0E48\u0E32\u0E08\u0E30\u0E40\u0E1B\u0E47\u0E19\u0E17\u0E35\u0E48\u0E25\u0E39\u0E01\u0E40\u0E2B\u0E25\u0E35\u0E48\u0E22\u0E21\u0E19\u0E35\u0E49\u0E08\u0E30\u0E2B\u0E07\u0E32\u0E22\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E41\u0E15\u0E49\u0E21\u0E2A\u0E35\u0E43\u0E19\u0E01\u0E32\u0E23\u0E17\u0E2D\u0E14\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E04\u0E23\u0E31\u0E49\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E40\u0E17\u0E48\u0E32\u0E43\u0E14 (${ASK.threeDecimals} \u0E2B\u0E23\u0E37\u0E2D\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E1B\u0E47\u0E19\u0E40\u0E28\u0E29\u0E2A\u0E48\u0E27\u0E19)`,
          expected: probability,
          expectedText: `${painted}/${faces} \u0E2B\u0E23\u0E37\u0E2D ${probability.toFixed(3)}`,
          solution: {
            given: [`\\text{faces} = ${faces}`, `\\text{painted faces} = ${painted}`],
            steps: [
              { labelTh: "\u0E04\u0E27\u0E32\u0E21\u0E19\u0E48\u0E32\u0E08\u0E30\u0E40\u0E1B\u0E47\u0E19 = \u0E08\u0E33\u0E19\u0E27\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E41\u0E15\u0E49\u0E21\u0E2A\u0E35 \xF7 \u0E08\u0E33\u0E19\u0E27\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14", latex: `${latex} = ${value}` },
              { labelTh: "\u0E04\u0E48\u0E32\u0E19\u0E35\u0E49\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E44\u0E14\u0E49\u0E01\u0E31\u0E1A\u0E04\u0E48\u0E32\u0E04\u0E07\u0E15\u0E31\u0E27\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 \u0E04\u0E37\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E19\u0E48\u0E32\u0E08\u0E30\u0E40\u0E1B\u0E47\u0E19\u0E17\u0E35\u0E48\u0E19\u0E34\u0E27\u0E40\u0E04\u0E25\u0E35\u0E22\u0E2A\u0E08\u0E30\u0E2A\u0E25\u0E32\u0E22\u0E43\u0E19\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E40\u0E27\u0E25\u0E32", latex: `\\lambda \\leftrightarrow ${latex}` }
            ],
            answerLatex: `${latex} = ${value}`,
            notes: []
          }
        };
      }
    }),
    numericTemplate({
      id: "A5",
      category: "application",
      part: "C",
      tolerance: 0,
      standard: Object.freeze({ target: "A5" }),
      grid: Object.freeze({ target: ["A1", "Z2", "A3", "Z3", "A4", "Z4", "Z5"] }),
      provenanceTh: provenance("\u0E1B\u0E31\u0E0D\u0E2B\u0E32\u0E17\u0E49\u0E32\u0E22\u0E1A\u0E17\u0E17\u0E35\u0E48 20 \u0E02\u0E49\u0E2D 7 \u0E2B\u0E19\u0E49\u0E32 213", "\u0E16\u0E32\u0E21\u0E04\u0E48\u0E32\u0E2D\u0E37\u0E48\u0E19\u0E43\u0E19\u0E2D\u0E19\u0E38\u0E01\u0E23\u0E21\u0E40\u0E14\u0E35\u0E22\u0E27\u0E01\u0E31\u0E19"),
      unitLabel: "(\u0E08\u0E33\u0E19\u0E27\u0E19\u0E40\u0E15\u0E47\u0E21)",
      build: ({ target }) => {
        const members = thoriumSeries();
        const isMass = target.startsWith("A");
        const position = Number(target.slice(1));
        const expected = members[position - 1][isMass ? "A" : "Z"];
        const label = `${isMass ? "A" : "Z"}_${position}`;
        const steps = members.slice(0, position).map(({ kind, A, Z }, i) => {
          const before = i === 0 ? THORIUM : members[i - 1];
          const change = kind === "alpha" ? { A: "- 4", Z: "- 2" } : { A: "+ 0", Z: "+ 1" };
          return {
            labelTh: `\u0E02\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48 ${i + 1} ${DECAY_TH[kind]}`,
            latex: `A_${i + 1} = ${before.A} ${change.A} = ${A},\\quad Z_${i + 1} = ${before.Z} ${change.Z} = ${Z}`
          };
        });
        return {
          stemTh: `\u0E1A\u0E32\u0E07\u0E2A\u0E48\u0E27\u0E19\u0E02\u0E2D\u0E07\u0E2D\u0E19\u0E38\u0E01\u0E23\u0E21\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E02\u0E2D\u0E07\u0E17\u0E2D\u0E40\u0E23\u0E35\u0E22\u0E21-232 \u0E40\u0E1B\u0E47\u0E19\u0E14\u0E31\u0E07\u0E19\u0E35\u0E49 ${math(SERIES_LATEX)} (${math("\\beta")} \u0E04\u0E37\u0E2D\u0E1A\u0E35\u0E15\u0E32\u0E25\u0E1A) \u0E08\u0E07\u0E2B\u0E32${isMass ? "\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25" : "\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21"} ${math(label)} (${ASK.integer})`,
          expected,
          expectedText: `${isMass ? "\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25" : "\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21"} = ${expected}`,
          solution: {
            given: ["\\alpha:\\ A - 4,\\ Z - 2", "\\beta^-:\\ A,\\ Z + 1"],
            steps: [...steps, { labelTh: "\u0E2D\u0E19\u0E38\u0E01\u0E23\u0E21\u0E2A\u0E48\u0E27\u0E19\u0E19\u0E35\u0E49\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E40\u0E15\u0E34\u0E21\u0E04\u0E23\u0E1A\u0E17\u0E38\u0E01\u0E04\u0E48\u0E32", latex: [nucleusLatex(THORIUM), ...members.map((m) => nucleusLatex(m))].join(" \\rightarrow ") }],
            answerLatex: `${label} = ${expected}`,
            notes: [
              { kind: "info", textTh: `X \u0E40\u0E1B\u0E47\u0E19\u0E44\u0E2D\u0E42\u0E0B\u0E42\u0E17\u0E1B\u0E02\u0E2D\u0E07${elementOf(members[2].Z).nameTh} \u0E41\u0E25\u0E30 Y \u0E40\u0E1B\u0E47\u0E19\u0E44\u0E2D\u0E42\u0E0B\u0E42\u0E17\u0E1B\u0E02\u0E2D\u0E07${elementOf(members[3].Z).nameTh}` }
            ]
          }
        };
      }
    })
  ]);
  var TEMPLATE_BY_ID = new Map(TEMPLATES.map((template) => [template.id, template]));
  var STUDENT_STRIDES = Object.freeze([1, 2, 3, 5]);
  var PRACTICE_TEMPLATE_IDS = Object.freeze(TEMPLATES.map((template) => template.id));
  var STANDARD_ANSWERS = /* @__PURE__ */ new Map();
  function standardAnswerOf(template) {
    if (!STANDARD_ANSWERS.has(template.id)) {
      STANDARD_ANSWERS.set(template.id, template.build({ ...template.standard }).expected);
    }
    return STANDARD_ANSWERS.get(template.id);
  }
  var toleranceOf = (template) => template.tolerance ?? APP_CONFIG.numericAnswerTolerance;
  function acceptsStandardAnswer(template, params) {
    return isWithinRelativeTolerance(standardAnswerOf(template), template.build(params).expected, toleranceOf(template));
  }
  function generateRandomParams(template, studentNumber, seed) {
    const keys = Object.keys(template.grid);
    const retries = ASSESSMENT_SETTINGS.maxGenerationRetries;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const random = createSeededRandom(hashSeed(seed, template.id, attempt));
      const params = {};
      keys.forEach((key, k) => {
        const values = template.grid[key];
        const base = randomIndex(random, values.length);
        params[key] = values[(base + studentNumber * STUDENT_STRIDES[k]) % values.length];
      });
      if (template.check(params) && !acceptsStandardAnswer(template, params)) return params;
    }
    throw new QuestionGenerationError(template.id, retries);
  }
  function formatRangeLimit(value, inwards) {
    const exponent = Math.floor(Math.log10(value));
    const figures = exponent >= 3 && exponent < 4 ? 4 : 3;
    let shown = Number(value.toPrecision(figures));
    if (inwards * (shown - value) < -1e-9 * value) shown += inwards * 10 ** (exponent - figures + 1);
    return formatSignificant(shown, figures);
  }
  function acceptedRangeText(expected, tolerance, unitLabel) {
    if (tolerance === 0) return String(expected);
    const low = formatRangeLimit(expected * (1 - tolerance), 1);
    const high = formatRangeLimit(expected * (1 + tolerance), -1);
    return `${low} \u2013 ${high} ${unitLabel}`;
  }
  function buildQuestion(templateId, { mode, studentNumber, seed } = {}) {
    const template = TEMPLATE_BY_ID.get(templateId);
    if (!template) throw new RangeError(`Unknown question template: "${templateId}"`);
    if (mode !== "standard" && mode !== "random") {
      throw new RangeError(`mode must be "standard" or "random" (received: ${String(mode)})`);
    }
    if (mode === "random") {
      const { min, max } = ASSESSMENT_SETTINGS.studentNumberRange;
      if (!Number.isInteger(studentNumber) || studentNumber < min || studentNumber > max) {
        throw new RangeError(`studentNumber must be an integer from ${min} to ${max} (received: ${String(studentNumber)})`);
      }
      if (!Number.isInteger(seed)) throw new TypeError(`seed must be an integer (received: ${String(seed)})`);
    }
    const base = {
      id: template.id,
      category: template.category,
      kind: template.kind,
      type: template.type,
      part: template.part,
      mode
    };
    if (template.type === "choice") {
      const options = mode === "random" ? seededShuffle(template.options, createSeededRandom(hashSeed(seed, template.id, "options"))) : [...template.options];
      return Object.freeze({
        ...base,
        provenanceTh: template.provenanceTh,
        stemTh: template.stemTh,
        options: Object.freeze(options.map((option) => Object.freeze({ ...option }))),
        correctOptionId: template.correctOptionId,
        explanationTh: template.explanationTh,
        params: Object.freeze({})
      });
    }
    const params = mode === "standard" ? { ...template.standard } : generateRandomParams(template, studentNumber, seed);
    const built = template.build(params);
    const tolerance = toleranceOf(template);
    const decimals = built.decimals;
    return Object.freeze({
      ...base,
      provenanceTh: template.provenanceTh({ mode }),
      stemTh: built.stemTh,
      unitLabel: template.unitLabel,
      expected: built.expected,
      tolerance,
      expectedText: built.expectedText ?? `${formatSignificant(built.expected, decimals)} ${template.unitLabel}`,
      acceptedRangeText: acceptedRangeText(built.expected, tolerance, template.unitLabel),
      solution: Object.freeze(built.solution),
      params: Object.freeze({ ...params })
    });
  }
  function buildPracticePaper(context) {
    return PRACTICE_TEMPLATE_IDS.map((id) => buildQuestion(id, context));
  }
  function buildExamPaper({ studentNumber, seed }) {
    const concept = TEMPLATES.filter((template) => template.kind === "concept").map((template) => template.id);
    const calculation = TEMPLATES.filter((template) => template.kind === "calculation").map((template) => template.id);
    const pick = (pool, label, count) => seededShuffle(pool, createSeededRandom(hashSeed(seed, "exam", label))).slice(0, count);
    const ids = [
      ...pick(concept, "concept", ASSESSMENT_SETTINGS.examConceptQuestions),
      ...pick(calculation, "calculation", ASSESSMENT_SETTINGS.examCalculationQuestions)
    ];
    return ids.map((id) => buildQuestion(id, { mode: "random", studentNumber, seed }));
  }

  // src/application/assessment-rules.js
  var THAI_DIGIT_ZERO2 = 3664;
  function formatAttemptCode(seed) {
    return seed.toString(16).toUpperCase().padStart(8, "0");
  }
  function toAsciiDigits(text) {
    let out = "";
    for (const ch of text) {
      const code = ch.codePointAt(0);
      out += code >= THAI_DIGIT_ZERO2 && code <= THAI_DIGIT_ZERO2 + 9 ? String(code - THAI_DIGIT_ZERO2) : ch;
    }
    return out;
  }
  function validateStudentNumber(raw) {
    const { min, max } = ASSESSMENT_SETTINGS.studentNumberRange;
    const rangeMessage = `\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E08\u0E33\u0E19\u0E27\u0E19\u0E40\u0E15\u0E47\u0E21\u0E15\u0E31\u0E49\u0E07\u0E41\u0E15\u0E48 ${min} \u0E16\u0E36\u0E07 ${max}`;
    let value;
    if (typeof raw === "number") {
      value = raw;
    } else if (typeof raw === "string") {
      const text = toAsciiDigits(raw.trim());
      if (text === "") return { ok: false, messageTh: `\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48 (${min}\u2013${max})` };
      if (!/^\d{1,3}$/.test(text)) return { ok: false, messageTh: rangeMessage };
      value = Number(text);
    } else {
      return { ok: false, messageTh: `\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48 (${min}\u2013${max})` };
    }
    if (!Number.isInteger(value) || value < min || value > max) {
      return { ok: false, messageTh: rangeMessage };
    }
    return { ok: true, value };
  }
  function validateFullName(raw) {
    const { min, max } = ASSESSMENT_SETTINGS.fullNameLength;
    if (typeof raw !== "string" || raw.trim() === "") {
      return { ok: false, messageTh: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25" };
    }
    const value = raw.trim().replace(/\s+/gu, " ");
    if (value.length < min || value.length > max) {
      return { ok: false, messageTh: `\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E15\u0E49\u0E2D\u0E07\u0E22\u0E32\u0E27 ${min}\u2013${max} \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23` };
    }
    if (!/^[\p{L}\p{M} .'-]+$/u.test(value)) {
      return { ok: false, messageTh: "\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25\u0E43\u0E0A\u0E49\u0E44\u0E14\u0E49\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23 \u0E0A\u0E48\u0E2D\u0E07\u0E27\u0E48\u0E32\u0E07 \u0E08\u0E38\u0E14 \u0E02\u0E35\u0E14\u0E01\u0E25\u0E32\u0E07 \u0E41\u0E25\u0E30\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E2B\u0E21\u0E32\u0E22\u0E2D\u0E31\u0E0D\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E40\u0E14\u0E35\u0E48\u0E22\u0E27" };
    }
    return { ok: true, value };
  }
  function validateClassroom(raw) {
    const { min, max } = ASSESSMENT_SETTINGS.classroomLength;
    if (typeof raw !== "string" || raw.trim() === "") {
      return { ok: false, messageTh: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E0A\u0E31\u0E49\u0E19/\u0E2B\u0E49\u0E2D\u0E07 \u0E40\u0E0A\u0E48\u0E19 \u0E21.6/1" };
    }
    const value = raw.trim().replace(/\s+/gu, " ");
    if (value.length < min || value.length > max) {
      return { ok: false, messageTh: `\u0E0A\u0E31\u0E49\u0E19/\u0E2B\u0E49\u0E2D\u0E07\u0E15\u0E49\u0E2D\u0E07\u0E22\u0E32\u0E27 ${min}\u2013${max} \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23` };
    }
    if (!/^[\p{L}\p{M}\p{N} ./-]+$/u.test(value)) {
      return { ok: false, messageTh: "\u0E0A\u0E31\u0E49\u0E19/\u0E2B\u0E49\u0E2D\u0E07\u0E43\u0E0A\u0E49\u0E44\u0E14\u0E49\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23 \u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 \u0E0A\u0E48\u0E2D\u0E07\u0E27\u0E48\u0E32\u0E07 \u0E08\u0E38\u0E14 \u0E02\u0E35\u0E14\u0E40\u0E09\u0E35\u0E22\u0E07 \u0E41\u0E25\u0E30\u0E02\u0E35\u0E14\u0E01\u0E25\u0E32\u0E07" };
    }
    return { ok: true, value };
  }
  function validateLearner(input = {}) {
    const name = validateFullName(input.fullName);
    const classroom = validateClassroom(input.classroom);
    const number = validateStudentNumber(input.studentNumber);
    if (name.ok && classroom.ok && number.ok) {
      return { ok: true, value: { fullName: name.value, classroom: classroom.value, studentNumber: number.value } };
    }
    const errors = {};
    if (!name.ok) errors.fullName = name.messageTh;
    if (!classroom.ok) errors.classroom = classroom.messageTh;
    if (!number.ok) errors.studentNumber = number.messageTh;
    return { ok: false, errors };
  }
  var NUMERIC_FORMAT_HELP = "\u0E1B\u0E49\u0E2D\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 \u0E40\u0E0A\u0E48\u0E19 12.5 \u0E2B\u0E23\u0E37\u0E2D 2.5e-6 \u0E2B\u0E23\u0E37\u0E2D 2.5\xD710^-6 (\u0E43\u0E0A\u0E49\u0E08\u0E38\u0E14\u0E40\u0E1B\u0E47\u0E19\u0E08\u0E38\u0E14\u0E17\u0E28\u0E19\u0E34\u0E22\u0E21 \u0E44\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E43\u0E2A\u0E48\u0E2B\u0E19\u0E48\u0E27\u0E22)";
  function gradeAnswer(question, rawAnswer) {
    if (typeof rawAnswer !== "string" || rawAnswer.trim() === "") {
      return { status: "blank", isCorrect: false, messageTh: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E1A" };
    }
    if (rawAnswer.length > ASSESSMENT_SETTINGS.maxAnswerLength) {
      return { status: "invalid", isCorrect: false, messageTh: "\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E22\u0E32\u0E27\u0E40\u0E01\u0E34\u0E19\u0E44\u0E1B" };
    }
    if (question.type === "choice") {
      const known = question.options.some((option) => option.id === rawAnswer);
      if (!known) return { status: "invalid", isCorrect: false, messageTh: "\u0E15\u0E31\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" };
      const isCorrect2 = rawAnswer === question.correctOptionId;
      return { status: isCorrect2 ? "correct" : "incorrect", isCorrect: isCorrect2 };
    }
    const parsed = parseNumericAnswer(rawAnswer);
    if (!parsed.ok) {
      return {
        status: "invalid",
        isCorrect: false,
        messageTh: parsed.reason === "range" ? "\u0E04\u0E48\u0E32\u0E19\u0E35\u0E49\u0E43\u0E2B\u0E0D\u0E48\u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E25\u0E47\u0E01\u0E40\u0E01\u0E34\u0E19\u0E44\u0E1B \u0E2B\u0E23\u0E37\u0E2D\u0E2B\u0E32\u0E23\u0E14\u0E49\u0E27\u0E22\u0E28\u0E39\u0E19\u0E22\u0E4C" : NUMERIC_FORMAT_HELP
      };
    }
    const isCorrect = isWithinRelativeTolerance(parsed.value, question.expected, question.tolerance);
    return { status: isCorrect ? "correct" : "incorrect", isCorrect, value: parsed.value };
  }
  function scorePaper(questions, answers) {
    const perQuestion = APP_CONFIG.exam.scorePerQuestion;
    const items = questions.map((question) => {
      const graded = gradeAnswer(question, answers[question.id]);
      return {
        questionId: question.id,
        status: graded.status,
        isCorrect: graded.isCorrect,
        score: graded.isCorrect ? perQuestion : 0,
        maxScore: perQuestion
      };
    });
    const score = items.reduce((sum, item) => sum + item.score, 0);
    const maxScore = items.length * perQuestion;
    return {
      items,
      score,
      maxScore,
      correctCount: items.filter((item) => item.isCorrect).length,
      percent: maxScore === 0 ? 0 : score / maxScore * 100,
      passed: score >= APP_CONFIG.exam.passingScore
    };
  }

  // src/application/practice-session.js
  var PracticeSession = class {
    /**
     * @param {{ mode?: 'standard'|'random', studentNumber?: unknown, seed?: number }} [options]
     *   Random mode needs a valid student number (1–40) and an integer seed.
     * @throws {RangeError|TypeError} For an unknown mode, a bad student number or a missing seed.
     * @throws {import('./assessment-bank.js').QuestionGenerationError} When a question cannot be generated safely.
     */
    constructor({ mode = "standard", studentNumber, seed } = {}) {
      if (mode !== "standard" && mode !== "random") {
        throw new RangeError(`mode must be "standard" or "random" (received: ${String(mode)})`);
      }
      this.mode = mode;
      this.studentNumber = null;
      this.seed = null;
      if (mode === "random") {
        const checked = validateStudentNumber(studentNumber);
        if (!checked.ok) throw new RangeError(checked.messageTh);
        if (!Number.isInteger(seed)) throw new TypeError("seed must be an integer in random mode");
        this.studentNumber = checked.value;
        this.seed = seed;
      }
      this.questions = Object.freeze(
        buildPracticePaper(mode === "random" ? { mode, studentNumber: this.studentNumber, seed } : { mode })
      );
      this.results = /* @__PURE__ */ new Map();
    }
    /**
     * @param {string} questionId
     * @returns {Readonly<object>}
     * @throws {RangeError} For an unknown id.
     */
    getQuestion(questionId) {
      const question = this.questions.find((item) => item.id === questionId);
      if (!question) throw new RangeError(`Unknown question: "${questionId}"`);
      return question;
    }
    /**
     * Check an answer. A blank or unreadable answer is returned as such and is NOT recorded, so a typo
     * never counts as a wrong attempt.
     * @param {string} questionId
     * @param {string} rawAnswer
     * @returns {ReturnType<typeof gradeAnswer>}
     */
    check(questionId, rawAnswer) {
      const question = this.getQuestion(questionId);
      const graded = gradeAnswer(question, rawAnswer);
      if (graded.status === "correct" || graded.status === "incorrect") {
        this.results.set(questionId, { status: graded.status, answer: rawAnswer });
      }
      return graded;
    }
    /** Forget the result of one question so it can be answered again (the numbers stay the same). */
    retry(questionId) {
      this.getQuestion(questionId);
      this.results.delete(questionId);
    }
    /**
     * @param {string} questionId
     * @returns {{ status: QuestionStatus, answer: string }}
     */
    getState(questionId) {
      this.getQuestion(questionId);
      const result = this.results.get(questionId);
      return result ? { status: result.status, answer: result.answer } : { status: "unanswered", answer: "" };
    }
    /**
     * @returns {{ total: number, answered: number, correct: number,
     *             categories: { id: string, shortTh: string, titleTh: string, total: number, answered: number, correct: number }[] }}
     */
    getProgress() {
      const categories = QUESTION_CATEGORIES.map((category) => {
        const members = this.questions.filter((question) => question.category === category.id);
        const answered = members.filter((question) => this.results.has(question.id)).length;
        const correct = members.filter((question) => this.results.get(question.id)?.status === "correct").length;
        return { ...category, total: members.length, answered, correct };
      });
      return {
        total: this.questions.length,
        answered: categories.reduce((sum, item) => sum + item.answered, 0),
        correct: categories.reduce((sum, item) => sum + item.correct, 0),
        categories
      };
    }
  };

  // src/adapters/ui/assessment-view.js
  var OPTION_LETTERS = Object.freeze(["\u0E01", "\u0E02", "\u0E04", "\u0E07", "\u0E08"]);
  var NOTE_STYLES2 = Object.freeze({
    info: { box: "bg-sky-50 border-sky-200 text-sky-900", icon: "fa-solid fa-circle-info text-sky-600" },
    warning: { box: "bg-amber-50 border-amber-300 text-amber-900", icon: "fa-solid fa-triangle-exclamation text-amber-600" }
  });
  function el3(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== void 0) node.textContent = text;
    return node;
  }
  function icon(classes) {
    const node = el3("i", classes);
    node.setAttribute("aria-hidden", "true");
    return node;
  }
  function createAttemptSeed() {
    const cryptoApi = globalThis.crypto;
    if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
      return cryptoApi.getRandomValues(new Uint32Array(1))[0];
    }
    return Math.floor(Math.random() * 4294967296) >>> 0;
  }
  function renderMath(container) {
    KaTeXAdapter.renderAllMath(container);
  }
  function categoryLabel(question) {
    const category = QUESTION_CATEGORIES.find((item) => item.id === question.category);
    return category ? category.shortTh : question.category;
  }
  function createQuestionForm(question, { idPrefix, number, value = "", disabled = false, onChange, onEnter }) {
    const root = el3("div", "space-y-3");
    const heading = el3("h4", "text-base md:text-lg font-bold text-slate-900 focus:outline-none", `\u0E02\u0E49\u0E2D ${number}`);
    heading.id = `${idPrefix}-heading`;
    heading.tabIndex = -1;
    const chips = el3("div", "flex flex-wrap items-center gap-1.5");
    chips.append(
      el3("span", "text-[11px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-300 rounded-full px-2 py-0.5", categoryLabel(question)),
      el3("span", "text-[11px] font-bold bg-cyan-100 text-cyan-900 border border-cyan-300 rounded-full px-2 py-0.5", PART_LABELS[question.part]),
      el3(
        "span",
        "text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-300 rounded-full px-2 py-0.5",
        question.type === "choice" ? "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E04\u0E33\u0E15\u0E2D\u0E1A" : "\u0E04\u0E33\u0E19\u0E27\u0E13"
      )
    );
    const headRow = el3("div", "flex flex-wrap items-center justify-between gap-2");
    headRow.append(heading, chips);
    const provenance2 = el3("p", "text-[11px] text-slate-600 leading-relaxed", `\u0E17\u0E35\u0E48\u0E21\u0E32: ${question.provenanceTh}`);
    const stem = el3("p", "text-sm md:text-base text-slate-900 leading-relaxed", question.stemTh);
    stem.id = `${idPrefix}-stem`;
    root.append(headRow, provenance2, stem);
    const error = el3("p", "hidden text-xs font-bold text-red-700 flex items-start gap-1");
    error.id = `${idPrefix}-error`;
    error.setAttribute("role", "alert");
    let getValue;
    let setValue;
    let setDisabled;
    let focus;
    if (question.type === "choice") {
      const fieldset = el3("fieldset", "space-y-2");
      fieldset.setAttribute("aria-describedby", stem.id);
      fieldset.append(el3("legend", "sr-only", `\u0E02\u0E49\u0E2D ${number} \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E40\u0E1E\u0E35\u0E22\u0E07\u0E02\u0E49\u0E2D\u0E40\u0E14\u0E35\u0E22\u0E27`));
      const radios = [];
      question.options.forEach((option, index) => {
        const label = el3(
          "label",
          "flex items-start gap-3 rounded-xl border border-slate-300 bg-white px-3 py-2.5 min-h-[44px] cursor-pointer hover:bg-slate-50 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 has-[:disabled]:cursor-default"
        );
        const radio = el3("input", "mt-1 h-5 w-5 shrink-0 accent-blue-600");
        radio.type = "radio";
        radio.name = `${idPrefix}-choice`;
        radio.value = option.id;
        radio.id = `${idPrefix}-option-${option.id}`;
        radio.addEventListener("change", () => {
          error.classList.add("hidden");
          if (onChange) onChange(option.id);
        });
        radios.push(radio);
        label.append(
          radio,
          el3("span", "font-bold text-slate-700 shrink-0", `${OPTION_LETTERS[index]}.`),
          el3("span", "text-sm md:text-base text-slate-900 leading-relaxed min-w-0", option.textTh)
        );
        fieldset.append(label);
      });
      root.append(fieldset);
      getValue = () => radios.find((radio) => radio.checked)?.value ?? "";
      setValue = (next) => radios.forEach((radio) => {
        radio.checked = radio.value === next;
      });
      setDisabled = (state) => radios.forEach((radio) => {
        radio.disabled = state;
      });
      focus = () => (radios.find((radio) => radio.checked) ?? radios[0]).focus();
    } else {
      const field = el3("div", "space-y-1.5");
      const label = el3("label", "text-sm font-bold text-slate-800", "\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13");
      label.htmlFor = `${idPrefix}-answer`;
      const row = el3("div", "flex items-center gap-2 flex-wrap");
      const input = el3(
        "input",
        "w-full max-w-xs rounded-lg border-2 border-slate-300 bg-white px-3 py-2 min-h-[44px] font-mono text-base text-slate-900 focus:border-blue-600 disabled:bg-slate-100"
      );
      input.type = "text";
      input.id = `${idPrefix}-answer`;
      input.inputMode = "decimal";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("autocapitalize", "off");
      input.maxLength = ASSESSMENT_SETTINGS.maxAnswerLength;
      input.setAttribute("aria-describedby", `${idPrefix}-hint ${error.id}`);
      input.addEventListener("input", () => {
        error.classList.add("hidden");
        if (onChange) onChange(input.value);
      });
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && onEnter) {
          event.preventDefault();
          onEnter();
        }
      });
      const unit = el3("span", "font-mono font-bold text-slate-800", question.unitLabel);
      unit.id = `${idPrefix}-unit`;
      row.append(input, unit);
      const hint = el3(
        "p",
        "text-xs text-slate-600 leading-relaxed",
        numericHint(question)
      );
      hint.id = `${idPrefix}-hint`;
      field.append(label, row, hint);
      root.append(field);
      getValue = () => input.value;
      setValue = (next) => {
        input.value = next;
      };
      setDisabled = (state) => {
        input.disabled = state;
      };
      focus = () => input.focus();
    }
    root.append(error);
    setValue(value);
    setDisabled(disabled);
    const showError = (message) => {
      error.replaceChildren(icon("fa-solid fa-circle-exclamation mt-0.5"), el3("span", "", message));
      error.classList.remove("hidden");
    };
    const clearError = () => error.classList.add("hidden");
    return { root, heading, getValue, setValue, setDisabled, showError, clearError, focus };
  }
  function toleranceLabel({ tolerance }) {
    return tolerance === 0 ? "\u0E15\u0E49\u0E2D\u0E07\u0E15\u0E23\u0E07\u0E17\u0E38\u0E01\u0E2B\u0E25\u0E31\u0E01" : `\xB1${Math.round(tolerance * 100)}%`;
  }
  function numericHint(question) {
    if (question.tolerance === 0) return "\u0E15\u0E2D\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E08\u0E33\u0E19\u0E27\u0E19\u0E40\u0E15\u0E47\u0E21 (\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E15\u0E49\u0E2D\u0E07\u0E15\u0E23\u0E07\u0E17\u0E38\u0E01\u0E2B\u0E25\u0E31\u0E01)";
    const unit = question.unitLabel.startsWith("(") ? "" : `\u0E43\u0E19\u0E2B\u0E19\u0E48\u0E27\u0E22 ${question.unitLabel} `;
    return `\u0E15\u0E2D\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02${unit === "" ? " " : unit}\u0E43\u0E0A\u0E49\u0E08\u0E38\u0E14\u0E40\u0E1B\u0E47\u0E19\u0E08\u0E38\u0E14\u0E17\u0E28\u0E19\u0E34\u0E22\u0E21 \u0E40\u0E0A\u0E48\u0E19 12.5 \u0E2B\u0E23\u0E37\u0E2D 2.5e-6 \u0E2B\u0E23\u0E37\u0E2D 2.5\xD710^-6 (\u0E22\u0E2D\u0E21\u0E23\u0E31\u0E1A\u0E04\u0E27\u0E32\u0E21\u0E04\u0E25\u0E32\u0E14\u0E40\u0E04\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 ${toleranceLabel(question)} \u0E08\u0E32\u0E01\u0E04\u0E48\u0E32\u0E17\u0E35\u0E48\u0E04\u0E33\u0E19\u0E27\u0E13\u0E44\u0E14\u0E49)`;
  }
  function noteBox(note) {
    const style = NOTE_STYLES2[note.kind] ?? NOTE_STYLES2.info;
    const box = el3("div", `flex items-start gap-2 rounded-xl border px-3 py-2 text-xs leading-relaxed ${style.box}`);
    box.append(icon(`${style.icon} mt-0.5`), el3("span", "", note.textTh));
    return box;
  }
  function createSolution(question) {
    const box = el3("div", "space-y-3");
    if (question.type === "choice") {
      const position = question.options.findIndex((option) => option.id === question.correctOptionId);
      const correct = question.options[position];
      const answer2 = el3("div", "rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-2");
      answer2.append(
        el3("div", "text-xs font-bold text-emerald-800", "\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07"),
        el3("div", "text-sm text-emerald-950", `${OPTION_LETTERS[position]}. ${correct.textTh}`)
      );
      const why = el3("div", "rounded-xl bg-slate-50 border border-slate-200 px-4 py-2");
      why.append(el3("div", "text-xs font-bold text-slate-600", "\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25"), el3("p", "text-sm text-slate-900 leading-relaxed", question.explanationTh));
      box.append(answer2, why);
      return box;
    }
    const { solution } = question;
    const given = el3("ul", "flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-800");
    solution.given.forEach((latex) => given.append(el3("li", "", `\\(${latex}\\)`)));
    const givenBlock = el3("div", "space-y-1");
    givenBlock.append(el3("div", "text-xs font-bold text-slate-500 uppercase tracking-wide", "\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E43\u0E2B\u0E49"), given);
    const steps = el3("ol", "space-y-2");
    solution.steps.forEach((step, index) => {
      const item = el3("li", "rounded-xl bg-slate-50 border border-slate-200 px-3 py-2");
      item.append(
        el3("div", "text-xs font-bold text-slate-600", `${index + 1}. ${step.labelTh}`),
        el3("div", "text-sm text-slate-900 overflow-x-auto", `\\[${step.latex}\\]`)
      );
      steps.append(item);
    });
    const answer = el3("div", "rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-2");
    answer.append(
      el3("div", "text-xs font-bold text-emerald-800", "\u0E04\u0E33\u0E15\u0E2D\u0E1A"),
      el3("div", "text-sm text-emerald-950 overflow-x-auto", `\\[${solution.answerLatex}\\]`),
      el3("div", "text-xs text-emerald-900", `\u0E04\u0E48\u0E32\u0E17\u0E35\u0E48\u0E22\u0E2D\u0E21\u0E23\u0E31\u0E1A (${toleranceLabel(question)}): ${question.acceptedRangeText}`)
    );
    box.append(givenBlock, steps, answer, ...solution.notes.map(noteBox));
    return box;
  }
  function correctAnswerText(question) {
    if (question.type === "choice") {
      const position = question.options.findIndex((option) => option.id === question.correctOptionId);
      return `${OPTION_LETTERS[position]}.`;
    }
    return question.expectedText;
  }

  // src/adapters/ui/practice-ui.js
  var CHIP_BASE = "relative min-w-[44px] min-h-[44px] px-2 rounded-lg border-2 text-sm font-bold flex items-center justify-center gap-1 cursor-pointer transition";
  var CHIP_STATE = Object.freeze({
    unanswered: "bg-white border-slate-300 text-slate-800 hover:bg-slate-50",
    correct: "bg-emerald-100 border-emerald-600 text-emerald-950",
    incorrect: "bg-rose-100 border-rose-600 text-rose-950"
  });
  var CHIP_CURRENT = "ring-2 ring-offset-2 ring-blue-600";
  var STATUS_TEXT = Object.freeze({ unanswered: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E1A", correct: "\u0E15\u0E2D\u0E1A\u0E16\u0E39\u0E01", incorrect: "\u0E15\u0E2D\u0E1A\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01" });
  var BUTTON_PRIMARY = "min-h-[44px] px-5 py-2 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 border border-blue-700 cursor-pointer flex items-center justify-center gap-1.5";
  var BUTTON_SECONDARY = "min-h-[44px] px-5 py-2 rounded-lg text-sm font-bold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed";
  var PracticeUIAdapter = class {
    /**
     * Wire PRA01 if its markup is present.
     * @param {Document} [root=document]
     * @returns {{ getSession: () => PracticeSession | null } | null} null when `#practice-setup` is absent.
     */
    static init(root = document) {
      const host = root.getElementById("sec-practice");
      const setup = host?.querySelector("#practice-setup");
      if (!host || !setup) return null;
      const q = (selector) => {
        const node = host.querySelector(selector);
        if (!node) throw new Error(`PracticeUIAdapter: missing ${selector}`);
        return node;
      };
      const workspace = q("#practice-workspace");
      const modeRadios = [...host.querySelectorAll('input[name="practice-mode"]')];
      const numberField = q("#practice-number-field");
      const numberInput = q("#practice-number");
      const numberError = q("#practice-number-error");
      const startButton = q("#practice-start");
      const scoreText = q("#practice-score");
      const modeLabel = q("#practice-mode-label");
      const newSetButton = q("#practice-new-set");
      const changeButton = q("#practice-change");
      const navigator = q("#practice-navigator");
      const panel = q("#practice-question");
      const liveStatus = q("#practice-status");
      let session = null;
      let index = 0;
      let form = null;
      const selectedMode = () => modeRadios.find((radio) => radio.checked)?.value ?? "standard";
      const syncModeFields = () => {
        numberField.classList.toggle("hidden", selectedMode() !== "random");
        numberError.classList.add("hidden");
      };
      modeRadios.forEach((radio) => radio.addEventListener("change", syncModeFields));
      numberInput.addEventListener("input", () => numberError.classList.add("hidden"));
      numberInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          start();
        }
      });
      syncModeFields();
      function announce(message) {
        liveStatus.textContent = message;
      }
      function updateSummary() {
        const progress = session.getProgress();
        scoreText.textContent = `\u0E15\u0E2D\u0E1A\u0E16\u0E39\u0E01 ${progress.correct} \u0E08\u0E32\u0E01 ${progress.total} \u0E02\u0E49\u0E2D (\u0E15\u0E2D\u0E1A\u0E41\u0E25\u0E49\u0E27 ${progress.answered} \u0E02\u0E49\u0E2D)`;
        const base = session.mode === "random" ? `\u0E42\u0E2B\u0E21\u0E14\u0E2A\u0E38\u0E48\u0E21\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 \xB7 \u0E40\u0E25\u0E02\u0E17\u0E35\u0E48 ${session.studentNumber} \xB7 \u0E23\u0E2B\u0E31\u0E2A\u0E0A\u0E38\u0E14 ${formatAttemptCode(session.seed)}` : "\u0E42\u0E2B\u0E21\u0E14\u0E21\u0E32\u0E15\u0E23\u0E10\u0E32\u0E19 \xB7 \u0E15\u0E31\u0E27\u0E40\u0E25\u0E02\u0E15\u0E32\u0E21\u0E15\u0E33\u0E23\u0E32\u0E41\u0E25\u0E30\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E43\u0E19\u0E1A\u0E17\u0E40\u0E23\u0E35\u0E22\u0E19";
        modeLabel.textContent = base;
        newSetButton.classList.toggle("hidden", session.mode !== "random");
      }
      function renderNavigator() {
        const progress = session.getProgress();
        const groups = QUESTION_CATEGORIES.map((category) => {
          const info = progress.categories.find((item) => item.id === category.id);
          const group = el3("div", "space-y-1.5");
          group.setAttribute("role", "group");
          group.setAttribute("aria-label", category.titleTh);
          group.append(
            el3("div", "text-xs font-bold text-slate-700", `${category.titleTh} (\u0E15\u0E2D\u0E1A\u0E16\u0E39\u0E01 ${info.correct}/${info.total})`)
          );
          const chips = el3("div", "flex flex-wrap gap-2");
          session.questions.forEach((question, position) => {
            if (question.category !== category.id) return;
            const state = session.getState(question.id).status;
            const chip = el3("button", `${CHIP_BASE} ${CHIP_STATE[state]} ${position === index ? CHIP_CURRENT : ""}`);
            chip.type = "button";
            chip.dataset.questionId = question.id;
            chip.dataset.state = state;
            chip.setAttribute("aria-label", `\u0E02\u0E49\u0E2D ${position + 1} ${STATUS_TEXT[state]}`);
            if (position === index) chip.setAttribute("aria-current", "step");
            chip.append(el3("span", "", String(position + 1)));
            if (state !== "unanswered") {
              chip.append(icon(state === "correct" ? "fa-solid fa-check text-xs" : "fa-solid fa-xmark text-xs"));
            }
            chip.addEventListener("click", () => goTo(position));
            chips.append(chip);
          });
          group.append(chips);
          return group;
        });
        navigator.replaceChildren(...groups);
      }
      function feedbackNode(question, graded, answer) {
        const correct = graded.status === "correct";
        const box = el3(
          "div",
          `space-y-3 rounded-2xl border-2 p-4 ${correct ? "border-emerald-500 bg-emerald-50" : "border-rose-400 bg-rose-50"}`
        );
        box.dataset.feedback = graded.status;
        if (question.type === "numeric") box.dataset.expected = String(question.expected);
        box.tabIndex = -1;
        box.setAttribute("role", "group");
        box.setAttribute("aria-label", `\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E15\u0E23\u0E27\u0E08\u0E02\u0E49\u0E2D ${index + 1}: ${correct ? "\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" : "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07"}`);
        const title = el3("div", `flex items-center gap-2 text-base font-extrabold ${correct ? "text-emerald-900" : "text-rose-900"}`);
        title.append(
          icon(correct ? "fa-solid fa-circle-check" : "fa-solid fa-circle-xmark"),
          el3("span", "", correct ? "\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" : "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07")
        );
        box.append(title);
        if (question.type === "numeric") {
          box.append(
            el3("p", "text-sm text-slate-900", `\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13: ${answer} ${question.unitLabel}`),
            el3("p", "text-sm text-slate-900", `\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07: ${correctAnswerText(question)}`)
          );
        }
        const details = el3("details", "rounded-xl bg-white border border-slate-200 p-3");
        details.open = true;
        const body = el3("div", "mt-3");
        body.append(createSolution(question));
        details.append(el3("summary", "cursor-pointer text-sm font-bold text-blue-700", "\u0E04\u0E33\u0E2D\u0E18\u0E34\u0E1A\u0E32\u0E22\u0E41\u0E25\u0E30\u0E27\u0E34\u0E18\u0E35\u0E04\u0E34\u0E14"), body);
        box.append(details);
        return box;
      }
      function renderQuestion({ focus = false } = {}) {
        const question = session.questions[index];
        const state = session.getState(question.id);
        const answered = state.status !== "unanswered";
        const feedbackHost = el3("div", "space-y-3");
        form = createQuestionForm(question, {
          idPrefix: "practice-q",
          number: index + 1,
          value: state.answer,
          disabled: answered,
          onEnter: () => check()
        });
        const checkButton = el3("button", BUTTON_PRIMARY);
        checkButton.type = "button";
        checkButton.id = "practice-check";
        checkButton.append(icon("fa-solid fa-circle-check"), el3("span", "", "\u0E15\u0E23\u0E27\u0E08\u0E04\u0E33\u0E15\u0E2D\u0E1A"));
        checkButton.addEventListener("click", () => check());
        checkButton.classList.toggle("hidden", answered);
        const retryButton = el3("button", BUTTON_SECONDARY);
        retryButton.type = "button";
        retryButton.id = "practice-retry";
        retryButton.append(icon("fa-solid fa-rotate-left"), el3("span", "", "\u0E25\u0E2D\u0E07\u0E15\u0E2D\u0E1A\u0E43\u0E2B\u0E21\u0E48"));
        retryButton.addEventListener("click", () => {
          session.retry(question.id);
          refresh({ focusForm: true });
        });
        retryButton.classList.toggle("hidden", !answered);
        const prev = el3("button", BUTTON_SECONDARY);
        prev.type = "button";
        prev.id = "practice-prev";
        prev.append(icon("fa-solid fa-chevron-left"), el3("span", "", "\u0E02\u0E49\u0E2D\u0E01\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32"));
        prev.disabled = index === 0;
        prev.addEventListener("click", () => goTo(index - 1));
        const next = el3("button", BUTTON_SECONDARY);
        next.type = "button";
        next.id = "practice-next";
        next.append(el3("span", "", "\u0E02\u0E49\u0E2D\u0E16\u0E31\u0E14\u0E44\u0E1B"), icon("fa-solid fa-chevron-right"));
        next.disabled = index === session.questions.length - 1;
        next.addEventListener("click", () => goTo(index + 1));
        const actions = el3("div", "flex flex-wrap items-center gap-2");
        actions.append(checkButton, retryButton, prev, next);
        if (answered) {
          feedbackHost.append(feedbackNode(question, { status: state.status }, state.answer));
        }
        panel.replaceChildren(form.root, actions, feedbackHost);
        renderMath(panel);
        if (focus) form.heading.focus();
      }
      function refresh({ focusForm = false, focusHeading = false } = {}) {
        updateSummary();
        renderNavigator();
        renderQuestion({ focus: focusHeading });
        if (focusForm) form.focus();
      }
      function goTo(position) {
        if (position < 0 || position >= session.questions.length) return;
        index = position;
        refresh({ focusHeading: true });
      }
      function check() {
        const question = session.questions[index];
        if (session.getState(question.id).status !== "unanswered") return;
        const graded = session.check(question.id, form.getValue());
        if (graded.status === "blank") {
          form.showError(question.type === "choice" ? "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E15\u0E23\u0E27\u0E08" : "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E15\u0E23\u0E27\u0E08");
          return;
        }
        if (graded.status === "invalid") {
          form.showError(graded.messageTh);
          return;
        }
        refresh();
        const progress = session.getProgress();
        announce(`\u0E02\u0E49\u0E2D ${index + 1} ${STATUS_TEXT[graded.status]} \xB7 \u0E15\u0E2D\u0E1A\u0E16\u0E39\u0E01\u0E2A\u0E30\u0E2A\u0E21 ${progress.correct} \u0E08\u0E32\u0E01 ${progress.total} \u0E02\u0E49\u0E2D`);
        panel.querySelector("[data-feedback]")?.focus();
      }
      function begin(options) {
        try {
          session = new PracticeSession(options);
        } catch (err) {
          console.error("[PracticeUIAdapter]", err);
          numberError.textContent = err.messageTh ?? "\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E0A\u0E38\u0E14\u0E42\u0E08\u0E17\u0E22\u0E4C\u0E44\u0E14\u0E49 \u0E42\u0E1B\u0E23\u0E14\u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07";
          numberError.classList.remove("hidden");
          return;
        }
        index = 0;
        setup.classList.add("hidden");
        workspace.classList.remove("hidden");
        refresh({ focusHeading: true });
        announce(`\u0E40\u0E23\u0E34\u0E48\u0E21\u0E0A\u0E38\u0E14\u0E42\u0E08\u0E17\u0E22\u0E4C ${session.questions.length} \u0E02\u0E49\u0E2D`);
      }
      function start() {
        const mode = selectedMode();
        if (mode === "random") {
          const checked = validateStudentNumber(numberInput.value);
          if (!checked.ok) {
            numberError.textContent = checked.messageTh;
            numberError.classList.remove("hidden");
            numberInput.focus();
            return;
          }
          begin({ mode, studentNumber: checked.value, seed: createAttemptSeed() });
        } else {
          begin({ mode });
        }
      }
      startButton.addEventListener("click", start);
      newSetButton.addEventListener("click", () => {
        begin({ mode: "random", studentNumber: session.studentNumber, seed: createAttemptSeed() });
      });
      changeButton.addEventListener("click", () => {
        workspace.classList.add("hidden");
        setup.classList.remove("hidden");
        announce("\u0E01\u0E25\u0E31\u0E1A\u0E44\u0E1B\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E2B\u0E21\u0E14");
        (selectedMode() === "random" ? numberInput : startButton).focus();
      });
      return { getSession: () => session };
    }
  };

  // src/adapters/storage/local-storage.js
  var LocalStorageAdapter = class {
    /**
     * Stores the result record exactly as given. Nothing is added: the record carries its own times
     * (startedAt / submittedAt) and assessment-session.schema.json allows no extra properties.
     */
    static saveExamResult(result) {
      try {
        const key = APP_CONFIG.storageKeys.examResult;
        localStorage.setItem(key, JSON.stringify(result));
        return true;
      } catch (err) {
        console.warn("[LocalStorageAdapter] Failed to save exam result:", err);
        return false;
      }
    }
    static loadExamResult() {
      try {
        const key = APP_CONFIG.storageKeys.examResult;
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : null;
      } catch (err) {
        console.warn("[LocalStorageAdapter] Failed to load exam result:", err);
        return null;
      }
    }
    static clearExamResult() {
      try {
        localStorage.removeItem(APP_CONFIG.storageKeys.examResult);
        return true;
      } catch (err) {
        console.warn("[LocalStorageAdapter] Failed to clear exam result:", err);
        return false;
      }
    }
    static saveExamSession(sessionData) {
      try {
        const key = APP_CONFIG.storageKeys.examSession;
        localStorage.setItem(key, JSON.stringify(sessionData));
        return true;
      } catch (err) {
        console.warn("[LocalStorageAdapter] Failed to save exam session:", err);
        return false;
      }
    }
    static loadExamSession() {
      try {
        const key = APP_CONFIG.storageKeys.examSession;
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : null;
      } catch (err) {
        console.warn("[LocalStorageAdapter] Failed to load exam session:", err);
        return null;
      }
    }
    static clearExamSession() {
      try {
        localStorage.removeItem(APP_CONFIG.storageKeys.examSession);
        return true;
      } catch (err) {
        console.warn("[LocalStorageAdapter] Failed to clear exam session:", err);
        return false;
      }
    }
    static saveUserPreferences(prefs) {
      try {
        localStorage.setItem(APP_CONFIG.storageKeys.userPreferences, JSON.stringify(prefs));
        return true;
      } catch (err) {
        console.warn("[LocalStorageAdapter] Failed to save user preferences:", err);
        return false;
      }
    }
    static loadUserPreferences() {
      try {
        const item = localStorage.getItem(APP_CONFIG.storageKeys.userPreferences);
        return item ? JSON.parse(item) : null;
      } catch (err) {
        console.warn("[LocalStorageAdapter] Failed to load user preferences:", err);
        return null;
      }
    }
  };

  // src/application/timed-assessment.js
  var EXAM = APP_CONFIG.exam;
  var SECONDS = 1e3;
  var SESSION_VERSION = 1;
  var MAX_DATE_MS = 864e13;
  var EXAM_RULES = Object.freeze({
    id: "EXAM01",
    titleTh: "\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E08\u0E31\u0E1A\u0E40\u0E27\u0E25\u0E32 (Practice Exam)",
    subtitleTh: "\u0E1A\u0E17\u0E17\u0E35\u0E48 20.2 \u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E23\u0E31\u0E07\u0E2A\u0E35",
    gradeTh: "\u0E21.6",
    unitTh: "20.2",
    topicTh: "\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E23\u0E31\u0E07\u0E2A\u0E35",
    contentScopeTh: Object.freeze([
      "\u0E01\u0E32\u0E23\u0E04\u0E49\u0E19\u0E1E\u0E1A\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E\u0E23\u0E31\u0E07\u0E2A\u0E35 \u0E41\u0E25\u0E30\u0E2A\u0E21\u0E1A\u0E31\u0E15\u0E34\u0E02\u0E2D\u0E07\u0E23\u0E31\u0E07\u0E2A\u0E35\u0E41\u0E2D\u0E25\u0E1F\u0E32 \u0E1A\u0E35\u0E15\u0E32 \u0E41\u0E25\u0E30\u0E41\u0E01\u0E21\u0E21\u0E32",
      "\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22\u0E41\u0E25\u0E30\u0E2A\u0E21\u0E01\u0E32\u0E23\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 (\u0E40\u0E25\u0E02\u0E21\u0E27\u0E25\u0E41\u0E25\u0E30\u0E40\u0E25\u0E02\u0E2D\u0E30\u0E15\u0E2D\u0E21\u0E23\u0E27\u0E21\u0E04\u0E07\u0E40\u0E14\u0E34\u0E21)",
      "\u0E01\u0E31\u0E21\u0E21\u0E31\u0E19\u0E15\u0E20\u0E32\u0E1E A = \u03BBN \u0E41\u0E25\u0E30\u0E01\u0E0E\u0E01\u0E32\u0E23\u0E2A\u0E25\u0E32\u0E22 N = N\u2080e^(\u2212\u03BBt)",
      "\u0E04\u0E23\u0E36\u0E48\u0E07\u0E0A\u0E35\u0E27\u0E34\u0E15 T\xBD = ln 2 / \u03BB"
    ]),
    questionCount: EXAM.totalQuestions,
    pointsPerQuestion: EXAM.scorePerQuestion,
    totalScore: EXAM.maxScore,
    passingScore: EXAM.passingScore,
    passingPercent: EXAM.passingScore / EXAM.maxScore * 100,
    durationMinutes: EXAM.durationMinutes,
    timeLimitSeconds: EXAM.durationMinutes * 60,
    conceptQuestions: ASSESSMENT_SETTINGS.examConceptQuestions,
    calculationQuestions: ASSESSMENT_SETTINGS.examCalculationQuestions,
    conceptPercent: ASSESSMENT_SETTINGS.examConceptQuestions / EXAM.totalQuestions * 100,
    calculationPercent: ASSESSMENT_SETTINGS.examCalculationQuestions / EXAM.totalQuestions * 100,
    tolerancePercent: EXAM.tolerancePercent
  });
  var ASSESSMENT_STATUS = Object.freeze({
    IN_PROGRESS: "in-progress",
    SUBMITTED: "submitted",
    AUTO_SUBMITTED: "auto-submitted"
  });
  var AssessmentInputError = class extends Error {
    /** @param {Record<string, string>} errors - Thai message per invalid field. */
    constructor(errors) {
      super("Invalid learner details");
      this.name = "AssessmentInputError";
      this.errors = errors;
    }
  };
  function makeAttemptId(seed, startedAt) {
    return `exam01-${formatAttemptCode(seed)}-${startedAt.toString(36)}`;
  }
  function numericalAnswerRule(items) {
    const tolerances = new Set(
      items.filter((item) => item.question.type === "numeric").map((item) => item.question.tolerance)
    );
    return tolerances.size === 1 ? { tolerance: [...tolerances][0], unitRequired: false } : { unitRequired: false };
  }
  function isoFromMs(ms) {
    return new Date(ms).toISOString();
  }
  var isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  var isUint32 = (value) => Number.isInteger(value) && value >= 0 && value <= 4294967295;
  var isValidTime = (value) => Number.isFinite(value) && value > 0 && value < MAX_DATE_MS;
  function readSessionRecord(record) {
    const bad = (reasonTh = "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E44\u0E27\u0E49\u0E44\u0E21\u0E48\u0E2A\u0E21\u0E1A\u0E39\u0E23\u0E13\u0E4C\u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E1B\u0E47\u0E19\u0E23\u0E38\u0E48\u0E19\u0E40\u0E01\u0E48\u0E32") => ({ ok: false, reasonTh });
    if (!isPlainObject(record)) return bad();
    if (record.version !== SESSION_VERSION || record.examId !== EXAM_RULES.id) return bad();
    if (!isUint32(record.seed) || !isValidTime(record.startedAt)) return bad();
    if (record.timeLimitSeconds !== EXAM_RULES.timeLimitSeconds) return bad();
    if (record.attemptId !== makeAttemptId(record.seed, record.startedAt)) return bad();
    if (!Array.isArray(record.questionIds) || !isPlainObject(record.answers) || !isPlainObject(record.learner)) return bad();
    const learner = validateLearner({
      fullName: record.learner.fullName,
      classroom: record.learner.classroom,
      studentNumber: record.studentNumber
    });
    if (!learner.ok) return bad();
    let questions;
    try {
      questions = buildExamPaper({ studentNumber: learner.value.studentNumber, seed: record.seed });
    } catch {
      return bad();
    }
    const ids = questions.map((question) => question.id);
    if (ids.length !== record.questionIds.length || ids.some((id, i) => id !== record.questionIds[i])) return bad();
    const answers = {};
    for (const id of ids) {
      const value = record.answers[id];
      if (typeof value === "string") answers[id] = value.slice(0, ASSESSMENT_SETTINGS.maxAnswerLength);
    }
    return {
      ok: true,
      state: { learner: learner.value, seed: record.seed, startedAt: record.startedAt, questions, answers }
    };
  }
  var TimedAssessment = class _TimedAssessment {
    /** @private Use `TimedAssessment.start` or `TimedAssessment.restore`. */
    constructor({ learner, seed, startedAt, questions, answers = {} }) {
      this.learner = Object.freeze({ ...learner });
      this.seed = seed;
      this.startedAt = startedAt;
      this.questions = Object.freeze([...questions]);
      this.attemptId = makeAttemptId(seed, startedAt);
      this.timeLimitSeconds = EXAM_RULES.timeLimitSeconds;
      this.deadline = startedAt + this.timeLimitSeconds * SECONDS;
      this.status = ASSESSMENT_STATUS.IN_PROGRESS;
      this.lockReason = "not-applicable";
      this.recoveryAction = "not-applicable";
      this.recoveredAt = null;
      this.submittedAt = null;
      this.answers = { ...answers };
      this.result = null;
    }
    /**
     * Start a new attempt. Questions are generated BEFORE the clock starts, so a generation failure is
     * a setup error and costs the learner no time.
     * @param {{ learner: { fullName: unknown, classroom: unknown, studentNumber: unknown }, seed: number, now: number }} options
     * @returns {TimedAssessment}
     * @throws {AssessmentInputError} For invalid identity input.
     * @throws {TypeError} For a bad seed or clock value.
     * @throws {import('./assessment-bank.js').QuestionGenerationError} When a question cannot be generated safely.
     */
    static start({ learner, seed, now }) {
      const checked = validateLearner(learner);
      if (!checked.ok) throw new AssessmentInputError(checked.errors);
      if (!isUint32(seed)) throw new TypeError("seed must be an unsigned 32-bit integer");
      if (!isValidTime(now)) throw new TypeError("now must be a valid time in milliseconds");
      const questions = buildExamPaper({ studentNumber: checked.value.studentNumber, seed });
      return new _TimedAssessment({ learner: checked.value, seed, startedAt: now, questions });
    }
    /**
     * Resume an attempt from its saved session record.
     * @param {unknown} record - Value read from storage (never trusted).
     * @param {number} now
     * @returns {{ ok: true, assessment: TimedAssessment, expired: boolean } | { ok: false, reasonTh: string }}
     *   When the time ran out while the learner was away, `assessment` is already submitted as a timeout.
     */
    static restore(record, now) {
      if (!isValidTime(now)) throw new TypeError("now must be a valid time in milliseconds");
      const read = readSessionRecord(record);
      if (!read.ok) return read;
      const assessment = new _TimedAssessment(read.state);
      assessment.recoveredAt = now;
      assessment.recoveryAction = "resume";
      if (now >= assessment.deadline) {
        assessment.finalize(assessment.deadline, "timeout");
        assessment.recoveryAction = "submit-expired";
      }
      return { ok: true, assessment, expired: assessment.status !== ASSESSMENT_STATUS.IN_PROGRESS };
    }
    get isInProgress() {
      return this.status === ASSESSMENT_STATUS.IN_PROGRESS;
    }
    /** @returns {string} The exam code shown to the learner. */
    get examCode() {
      return formatAttemptCode(this.seed);
    }
    /**
     * Whole seconds left, never negative and never above the limit (a clock that moved backwards cannot
     * give extra time). Zero once the attempt is submitted.
     */
    remainingSeconds(now) {
      if (!this.isInProgress) return 0;
      const left = Math.ceil((this.deadline - now) / SECONDS);
      return Math.max(0, Math.min(this.timeLimitSeconds, left));
    }
    /** True when the attempt is still open but its time is up. */
    isExpired(now) {
      return this.isInProgress && now >= this.deadline;
    }
    /**
     * Record (or change) an answer. Ignored once the attempt is over; an answer sent after the deadline
     * triggers the timeout submission instead of being accepted.
     * @param {string} questionId
     * @param {string} rawAnswer - Option id or typed text.
     * @param {number} now
     * @returns {boolean} true when the answer was stored.
     * @throws {RangeError} For a question that is not part of this exam.
     */
    setAnswer(questionId, rawAnswer, now) {
      if (!this.questions.some((question) => question.id === questionId)) {
        throw new RangeError(`Unknown question: "${questionId}"`);
      }
      if (!this.isInProgress) return false;
      if (this.isExpired(now)) {
        this.finalize(this.deadline, "timeout");
        return false;
      }
      this.answers[questionId] = typeof rawAnswer === "string" ? rawAnswer.slice(0, ASSESSMENT_SETTINGS.maxAnswerLength) : "";
      return true;
    }
    /**
     * Submit automatically if the time is up.
     * @returns {boolean} true when this call submitted the attempt.
     */
    autoSubmitIfExpired(now) {
      if (!this.isExpired(now)) return false;
      this.finalize(this.deadline, "timeout");
      return true;
    }
    /**
     * Submit the attempt (the learner pressed the button). If the deadline has already passed the
     * attempt is recorded as a timeout instead.
     * @returns {ReturnType<TimedAssessment['getResult']>}
     */
    submit(now) {
      if (this.isInProgress) {
        this.finalize(Math.min(now, this.deadline), now >= this.deadline ? "timeout" : "manual");
      }
      return this.getResult();
    }
    /** @private */
    finalize(at, reason) {
      const submittedAt = Math.max(this.startedAt, at);
      this.submittedAt = submittedAt;
      this.status = reason === "timeout" ? ASSESSMENT_STATUS.AUTO_SUBMITTED : ASSESSMENT_STATUS.SUBMITTED;
      this.lockReason = reason === "timeout" ? "timeout" : "not-applicable";
      this.result = scorePaper(this.questions, this.answers);
    }
    /**
     * The score and a per-question review, or null while the attempt is in progress.
     * @returns {null | { status: string, lockReason: string, recoveryAction: string, startedAt: number, submittedAt: number,
     *   durationSeconds: number, score: number, maxScore: number, percent: number, passed: boolean, correctCount: number,
     *   items: { question: object, answer: string, status: string, isCorrect: boolean, score: number, maxScore: number }[] }}
     */
    getResult() {
      if (this.isInProgress || !this.result) return null;
      const { items, ...totals } = this.result;
      return {
        status: this.status,
        lockReason: this.lockReason,
        recoveryAction: this.recoveryAction,
        startedAt: this.startedAt,
        submittedAt: this.submittedAt,
        durationSeconds: this.durationSeconds(),
        ...totals,
        items: items.map((item, index) => ({
          ...item,
          question: this.questions[index],
          answer: this.answers[item.questionId] ?? ""
        }))
      };
    }
    /** @private */
    durationSeconds() {
      const seconds = Math.round((this.submittedAt - this.startedAt) / SECONDS);
      return Math.max(0, Math.min(this.timeLimitSeconds, seconds));
    }
    /**
     * The record the adapter saves while the attempt is open.
     * @param {number} now - Time of saving.
     */
    toSessionRecord(now) {
      return {
        version: SESSION_VERSION,
        attemptId: this.attemptId,
        examId: EXAM_RULES.id,
        seed: this.seed,
        studentNumber: this.learner.studentNumber,
        learner: { fullName: this.learner.fullName, classroom: this.learner.classroom },
        questionIds: this.questions.map((question) => question.id),
        startedAt: this.startedAt,
        timeLimitSeconds: this.timeLimitSeconds,
        answers: { ...this.answers },
        savedAt: now
      };
    }
    /**
     * The finished attempt as an `assessment-session` record (schema 1.0.0, local-only).
     * @returns {object}
     * @throws {Error} While the attempt is still in progress.
     */
    toResultRecord() {
      const result = this.getResult();
      if (!result) throw new Error("The attempt has not been submitted yet");
      const record = {
        schemaVersion: "1.0.0",
        exam: {
          id: EXAM_RULES.id,
          title: `${EXAM_RULES.titleTh} ${EXAM_RULES.subtitleTh}`,
          grade: EXAM_RULES.gradeTh,
          unit: EXAM_RULES.unitTh,
          topic: EXAM_RULES.topicTh,
          contentScope: [...EXAM_RULES.contentScopeTh],
          questionCount: EXAM_RULES.questionCount,
          pointsPerQuestion: EXAM_RULES.pointsPerQuestion,
          totalScore: EXAM_RULES.totalScore,
          timeLimitSeconds: EXAM_RULES.timeLimitSeconds,
          numericalAnswerRule: numericalAnswerRule(result.items)
        },
        learner: {
          fullName: this.learner.fullName,
          classroom: this.learner.classroom,
          studentNumber: this.learner.studentNumber
        },
        startedAt: isoFromMs(this.startedAt),
        submittedAt: isoFromMs(this.submittedAt),
        answers: result.items.map((item) => {
          const entry = {
            questionId: item.questionId,
            value: item.answer.trim() === "" ? null : item.answer,
            score: item.score,
            maxScore: item.maxScore,
            isCorrect: item.isCorrect
          };
          if (item.question.type === "numeric") entry.unit = item.question.unitLabel;
          return entry;
        }),
        score: result.score,
        maxScore: result.maxScore,
        status: this.status,
        syncStatus: "local-only",
        lockReason: this.lockReason,
        recoveryAction: this.recoveryAction,
        durationSeconds: result.durationSeconds
      };
      if (this.recoveredAt !== null) record.recoveredAt = isoFromMs(this.recoveredAt);
      return record;
    }
  };

  // src/adapters/ui/timed-assessment-ui.js
  var TIMER_TICK_MS = 500;
  var URGENT_SECONDS = 60;
  var ANNOUNCE_AT_SECONDS = Object.freeze([300, 60, 30]);
  var CHIP_BASE2 = "min-w-[44px] min-h-[44px] px-2 rounded-lg border-2 text-sm font-bold flex items-center justify-center gap-1 cursor-pointer transition";
  var BUTTON_SECONDARY2 = "min-h-[44px] px-5 py-2 rounded-lg text-sm font-bold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed";
  function formatClock(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  function formatDateTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
  }
  var LOCK_TEXT = Object.freeze({
    timeout: "\u0E2A\u0E48\u0E07\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E2B\u0E21\u0E14\u0E40\u0E27\u0E25\u0E32",
    "not-applicable": "\u0E2A\u0E48\u0E07\u0E42\u0E14\u0E22\u0E1C\u0E39\u0E49\u0E2A\u0E2D\u0E1A"
  });
  var TimedAssessmentUIAdapter = class {
    /**
     * Wire EXAM01 if its markup is present.
     * @param {Document} [root=document]
     * @returns {{ getAssessment: () => TimedAssessment | null } | null} null when `#exam-start-view` is absent.
     */
    static init(root = document) {
      const host = root.getElementById("sec-exam");
      const startView = host?.querySelector("#exam-start-view");
      if (!host || !startView) return null;
      const q = (selector) => {
        const node = host.querySelector(selector);
        if (!node) throw new Error(`TimedAssessmentUIAdapter: missing ${selector}`);
        return node;
      };
      const runningView = q("#exam-running-view");
      const resultView = q("#exam-result-view");
      const recoveryBox = q("#exam-recovery");
      const recoveryText = q("#exam-recovery-text");
      const resumeButton = q("#exam-resume");
      const lastResultBox = q("#exam-last-result");
      const lastResultText = q("#exam-last-result-text");
      const clearResultButton = q("#exam-clear-result");
      const storageWarning = q("#exam-storage-warning");
      const nameInput = q("#exam-name");
      const classInput = q("#exam-class");
      const numberInput = q("#exam-number");
      const fieldErrors = {
        fullName: q("#exam-name-error"),
        classroom: q("#exam-class-error"),
        studentNumber: q("#exam-number-error")
      };
      const startError = q("#exam-start-error");
      const startButton = q("#exam-start");
      const timerText = q("#exam-timer");
      const timerBox = q("#exam-timer-box");
      const timerUrgent = q("#exam-timer-urgent");
      const progressText = q("#exam-progress");
      const codeText = q("#exam-code");
      const navigator = q("#exam-navigator");
      const panel = q("#exam-question");
      const submitButton = q("#exam-submit");
      const confirmBox = q("#exam-confirm");
      const confirmText = q("#exam-confirm-text");
      const confirmYes = q("#exam-confirm-yes");
      const confirmNo = q("#exam-confirm-no");
      const liveStatus = q("#exam-status");
      const runningStorageWarning = q("#exam-running-storage-warning");
      const resultSummary = q("#exam-result-summary");
      const resultReview = q("#exam-result-review");
      const resultAgain = q("#exam-again");
      const resultNotice = q("#exam-result-notice");
      fillRuleSlots(host);
      let assessment = null;
      let index = 0;
      let form = null;
      let timerId = null;
      let announced = /* @__PURE__ */ new Set();
      const now = () => Date.now();
      function show(view) {
        startView.classList.toggle("hidden", view !== "start");
        runningView.classList.toggle("hidden", view !== "running");
        resultView.classList.toggle("hidden", view !== "result");
      }
      function announce(message) {
        liveStatus.textContent = message;
      }
      function saveSession() {
        if (!assessment || !assessment.isInProgress) return;
        const ok = LocalStorageAdapter.saveExamSession(assessment.toSessionRecord(now()));
        runningStorageWarning.classList.toggle("hidden", ok);
      }
      function refreshStartView() {
        recoveryBox.classList.add("hidden");
        const saved = LocalStorageAdapter.loadExamSession();
        if (saved) {
          const restored = TimedAssessment.restore(saved, now());
          if (restored.ok && restored.expired) {
            finishRecoveredAttempt(restored.assessment);
            return;
          }
          recoveryBox.classList.remove("hidden");
          if (restored.ok) {
            const left = formatClock(restored.assessment.remainingSeconds(now()));
            recoveryText.textContent = `\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E17\u0E33\u0E04\u0E49\u0E32\u0E07\u0E44\u0E27\u0E49\u0E02\u0E2D\u0E07 ${restored.assessment.learner.fullName} \u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D ${left} \u0E19\u0E32\u0E17\u0E35 (\u0E40\u0E27\u0E25\u0E32\u0E22\u0E31\u0E07\u0E40\u0E14\u0E34\u0E19\u0E15\u0E48\u0E2D\u0E41\u0E21\u0E49\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49\u0E44\u0E27\u0E49)`;
            resumeButton.disabled = false;
            resumeButton.onclick = () => {
              assessment = restored.assessment;
              saveSession();
              enterRunning();
            };
          } else {
            recoveryText.textContent = `${restored.reasonTh} \u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E17\u0E33\u0E15\u0E48\u0E2D\u0E44\u0E14\u0E49 \u0E23\u0E30\u0E1A\u0E1A\u0E08\u0E30\u0E44\u0E21\u0E48\u0E25\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E19\u0E35\u0E49\u0E08\u0E19\u0E01\u0E27\u0E48\u0E32\u0E04\u0E38\u0E13\u0E08\u0E30\u0E40\u0E23\u0E34\u0E48\u0E21\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E43\u0E2B\u0E21\u0E48`;
            resumeButton.disabled = true;
            resumeButton.onclick = null;
          }
        }
        const last = LocalStorageAdapter.loadExamResult();
        lastResultBox.classList.toggle("hidden", !last);
        if (last) {
          const passed = last.score >= EXAM_RULES.passingScore;
          lastResultText.textContent = `\u0E1C\u0E25\u0E25\u0E48\u0E32\u0E2A\u0E38\u0E14\u0E17\u0E35\u0E48\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E43\u0E19\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E19\u0E35\u0E49: ${last.score}/${last.maxScore} \u0E04\u0E30\u0E41\u0E19\u0E19 (${passed ? "\u0E1C\u0E48\u0E32\u0E19" : "\u0E44\u0E21\u0E48\u0E1C\u0E48\u0E32\u0E19"}) \u0E42\u0E14\u0E22 ${last.learner?.fullName ?? "-"} \xB7 ${formatDateTime(last.submittedAt)}`;
        }
      }
      function clearFieldErrors() {
        Object.values(fieldErrors).forEach((node) => node.classList.add("hidden"));
        startError.classList.add("hidden");
      }
      function showFieldErrors(errors) {
        let firstInvalid = null;
        const order = [["fullName", nameInput], ["classroom", classInput], ["studentNumber", numberInput]];
        for (const [field, input] of order) {
          const message = errors[field];
          const node = fieldErrors[field];
          input.setAttribute("aria-invalid", String(Boolean(message)));
          if (message) {
            node.textContent = message;
            node.classList.remove("hidden");
            firstInvalid ??= input;
          }
        }
        firstInvalid?.focus();
      }
      function start() {
        clearFieldErrors();
        [nameInput, classInput, numberInput].forEach((input) => input.setAttribute("aria-invalid", "false"));
        if (LocalStorageAdapter.loadExamSession()) {
          startError.textContent = '\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E17\u0E33\u0E04\u0E49\u0E32\u0E07\u0E44\u0E27\u0E49 \u0E42\u0E1B\u0E23\u0E14\u0E01\u0E14 "\u0E17\u0E33\u0E15\u0E48\u0E2D" \u0E14\u0E49\u0E32\u0E19\u0E1A\u0E19\u0E01\u0E48\u0E2D\u0E19 (\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2D\u0E08\u0E19\u0E2B\u0E21\u0E14\u0E40\u0E27\u0E25\u0E32) \u0E41\u0E25\u0E49\u0E27\u0E08\u0E36\u0E07\u0E40\u0E23\u0E34\u0E48\u0E21\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E43\u0E2B\u0E21\u0E48\u0E44\u0E14\u0E49';
          startError.classList.remove("hidden");
          const restorable = TimedAssessment.restore(LocalStorageAdapter.loadExamSession(), now());
          if (restorable.ok) return;
          LocalStorageAdapter.clearExamSession();
          startError.classList.add("hidden");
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
            console.error("[TimedAssessmentUIAdapter]", err);
            startError.textContent = err.messageTh ?? "\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E40\u0E23\u0E34\u0E48\u0E21\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E44\u0E14\u0E49 \u0E42\u0E1B\u0E23\u0E14\u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07 (\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E40\u0E23\u0E34\u0E48\u0E21\u0E08\u0E31\u0E1A\u0E40\u0E27\u0E25\u0E32)";
            startError.classList.remove("hidden");
          }
          assessment = null;
          return;
        }
        saveSession();
        enterRunning();
      }
      function enterRunning() {
        index = 0;
        announced = /* @__PURE__ */ new Set();
        confirmBox.classList.add("hidden");
        show("running");
        codeText.textContent = `\u0E23\u0E2B\u0E31\u0E2A\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A ${assessment.examCode} \xB7 \u0E40\u0E25\u0E02\u0E17\u0E35\u0E48 ${assessment.learner.studentNumber}`;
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
        timerBox.classList.toggle("border-rose-600", urgent);
        timerBox.classList.toggle("bg-rose-50", urgent);
        timerBox.classList.toggle("border-slate-300", !urgent);
        timerBox.classList.toggle("bg-slate-50", !urgent);
        timerUrgent.classList.toggle("hidden", !urgent);
        for (const mark of ANNOUNCE_AT_SECONDS) {
          if (left <= mark && !announced.has(mark)) {
            announced.add(mark);
            announce(mark >= 60 ? `\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E40\u0E27\u0E25\u0E32\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 ${mark / 60} \u0E19\u0E32\u0E17\u0E35` : `\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E40\u0E27\u0E25\u0E32\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 ${mark} \u0E27\u0E34\u0E19\u0E32\u0E17\u0E35`);
          }
        }
      }
      function answeredCount() {
        return assessment.questions.filter((question) => (assessment.answers[question.id] ?? "").trim() !== "").length;
      }
      function renderNavigator() {
        const chips = assessment.questions.map((question, position) => {
          const answered = (assessment.answers[question.id] ?? "").trim() !== "";
          const chip = el3(
            "button",
            `${CHIP_BASE2} ${answered ? "bg-blue-100 border-blue-600 text-blue-950" : "bg-white border-slate-300 text-slate-800"} ${position === index ? "ring-2 ring-offset-2 ring-blue-600" : ""}`
          );
          chip.type = "button";
          chip.dataset.questionId = question.id;
          chip.dataset.answered = String(answered);
          chip.setAttribute("aria-label", `\u0E02\u0E49\u0E2D ${position + 1} ${answered ? "\u0E15\u0E2D\u0E1A\u0E41\u0E25\u0E49\u0E27" : "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E1A"}`);
          if (position === index) chip.setAttribute("aria-current", "step");
          chip.append(el3("span", "", String(position + 1)));
          if (answered) chip.append(icon("fa-solid fa-pen text-[10px]"));
          chip.addEventListener("click", () => goTo(position));
          return chip;
        });
        navigator.replaceChildren(...chips);
        progressText.textContent = `\u0E02\u0E49\u0E2D ${index + 1} \u0E08\u0E32\u0E01 ${assessment.questions.length} \xB7 \u0E15\u0E2D\u0E1A\u0E41\u0E25\u0E49\u0E27 ${answeredCount()} \u0E02\u0E49\u0E2D`;
      }
      function renderQuestion({ focus = false } = {}) {
        const question = assessment.questions[index];
        form = createQuestionForm(question, {
          idPrefix: "exam-q",
          number: index + 1,
          value: assessment.answers[question.id] ?? "",
          onChange: (value) => {
            if (!assessment.setAnswer(question.id, value, now())) {
              if (!assessment.isInProgress) concludeAttempt();
              return;
            }
            saveSession();
            renderNavigator();
          }
        });
        const prev = el3("button", BUTTON_SECONDARY2);
        prev.type = "button";
        prev.id = "exam-prev";
        prev.append(icon("fa-solid fa-chevron-left"), el3("span", "", "\u0E02\u0E49\u0E2D\u0E01\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32"));
        prev.disabled = index === 0;
        prev.addEventListener("click", () => goTo(index - 1));
        const next = el3("button", BUTTON_SECONDARY2);
        next.type = "button";
        next.id = "exam-next";
        next.append(el3("span", "", "\u0E02\u0E49\u0E2D\u0E16\u0E31\u0E14\u0E44\u0E1B"), icon("fa-solid fa-chevron-right"));
        next.disabled = index === assessment.questions.length - 1;
        next.addEventListener("click", () => goTo(index + 1));
        const actions = el3("div", "flex flex-wrap items-center gap-2");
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
        confirmText.textContent = blank > 0 ? `\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E1A ${blank} \u0E02\u0E49\u0E2D \u0E02\u0E49\u0E2D\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E1A\u0E08\u0E30\u0E44\u0E14\u0E49 0 \u0E04\u0E30\u0E41\u0E19\u0E19 \u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E44\u0E21\u0E48 (\u0E2A\u0E48\u0E07\u0E41\u0E25\u0E49\u0E27\u0E41\u0E01\u0E49\u0E44\u0E02\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49)` : "\u0E15\u0E2D\u0E1A\u0E04\u0E23\u0E1A\u0E17\u0E38\u0E01\u0E02\u0E49\u0E2D\u0E41\u0E25\u0E49\u0E27 \u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E2B\u0E23\u0E37\u0E2D\u0E44\u0E21\u0E48 (\u0E2A\u0E48\u0E07\u0E41\u0E25\u0E49\u0E27\u0E41\u0E01\u0E49\u0E44\u0E02\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49)";
        confirmBox.classList.remove("hidden");
        confirmYes.focus();
      }
      function closeConfirm() {
        confirmBox.classList.add("hidden");
        submitButton.focus();
      }
      function submitNow() {
        if (!assessment.isInProgress) return;
        assessment.submit(now());
        concludeAttempt();
      }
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
        resultNotice.textContent = "\u0E2B\u0E21\u0E14\u0E40\u0E27\u0E25\u0E32\u0E23\u0E30\u0E2B\u0E27\u0E48\u0E32\u0E07\u0E17\u0E35\u0E48\u0E04\u0E38\u0E13\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49 \u0E23\u0E30\u0E1A\u0E1A\u0E08\u0E36\u0E07\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E43\u0E2B\u0E49\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34\u0E14\u0E49\u0E27\u0E22\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E44\u0E27\u0E49";
        resultNotice.classList.remove("hidden");
      }
      function renderResult(saved) {
        const result = assessment.getResult();
        show("result");
        resultNotice.classList.toggle("hidden", result.status !== ASSESSMENT_STATUS.AUTO_SUBMITTED);
        if (result.status === ASSESSMENT_STATUS.AUTO_SUBMITTED) {
          resultNotice.textContent = "\u0E2B\u0E21\u0E14\u0E40\u0E27\u0E25\u0E32 15 \u0E19\u0E32\u0E17\u0E35 \u0E23\u0E30\u0E1A\u0E1A\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E43\u0E2B\u0E49\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34 \u0E02\u0E49\u0E2D\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E1A\u0E44\u0E14\u0E49 0 \u0E04\u0E30\u0E41\u0E19\u0E19";
        }
        const card = el3(
          "div",
          `rounded-2xl border-2 p-5 space-y-2 ${result.passed ? "border-emerald-500 bg-emerald-50" : "border-rose-400 bg-rose-50"}`
        );
        card.dataset.passed = String(result.passed);
        const verdict = el3("div", `flex items-center gap-2 text-lg font-extrabold ${result.passed ? "text-emerald-900" : "text-rose-900"}`);
        verdict.append(
          icon(result.passed ? "fa-solid fa-circle-check" : "fa-solid fa-circle-xmark"),
          el3("span", "", result.passed ? "\u0E1C\u0E48\u0E32\u0E19\u0E40\u0E01\u0E13\u0E11\u0E4C" : "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E1C\u0E48\u0E32\u0E19\u0E40\u0E01\u0E13\u0E11\u0E4C")
        );
        const score = el3("div", "text-3xl font-extrabold text-slate-900");
        score.id = "exam-score";
        score.textContent = `${result.score} / ${result.maxScore} \u0E04\u0E30\u0E41\u0E19\u0E19`;
        card.append(
          verdict,
          score,
          el3("p", "text-sm text-slate-800", `\u0E04\u0E34\u0E14\u0E40\u0E1B\u0E47\u0E19 ${Math.round(result.percent)}% (\u0E40\u0E01\u0E13\u0E11\u0E4C\u0E1C\u0E48\u0E32\u0E19 ${EXAM_RULES.passingScore} \u0E04\u0E30\u0E41\u0E19\u0E19 = ${EXAM_RULES.passingPercent}%) \xB7 \u0E15\u0E2D\u0E1A\u0E16\u0E39\u0E01 ${result.correctCount} \u0E08\u0E32\u0E01 ${EXAM_RULES.questionCount} \u0E02\u0E49\u0E2D`),
          el3("p", "text-xs text-slate-700", `${LOCK_TEXT[result.lockReason]} \xB7 \u0E43\u0E0A\u0E49\u0E40\u0E27\u0E25\u0E32 ${formatClock(result.durationSeconds)} \u0E19\u0E32\u0E17\u0E35 \xB7 \u0E23\u0E2B\u0E31\u0E2A\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A ${formatAttemptCode(assessment.seed)}`),
          el3(
            "p",
            "text-xs text-slate-700",
            saved ? "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E1C\u0E25\u0E25\u0E48\u0E32\u0E2A\u0E38\u0E14\u0E44\u0E27\u0E49\u0E43\u0E19\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E19\u0E35\u0E49\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 (Local Storage) \u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E2A\u0E48\u0E07\u0E44\u0E1B\u0E17\u0E35\u0E48\u0E43\u0E14" : "\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E1C\u0E25\u0E43\u0E19\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E19\u0E35\u0E49\u0E44\u0E14\u0E49 (\u0E1E\u0E37\u0E49\u0E19\u0E17\u0E35\u0E48\u0E40\u0E01\u0E47\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E16\u0E39\u0E01\u0E1B\u0E34\u0E14\u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E15\u0E47\u0E21) \u0E42\u0E1B\u0E23\u0E14\u0E08\u0E14\u0E04\u0E30\u0E41\u0E19\u0E19\u0E19\u0E35\u0E49\u0E44\u0E27\u0E49"
          )
        );
        resultSummary.replaceChildren(card);
        const items = result.items.map((item, position) => {
          const correct = item.isCorrect;
          const entry = el3("li", `rounded-2xl border-2 p-4 space-y-3 ${correct ? "border-emerald-400 bg-white" : "border-rose-300 bg-white"}`);
          entry.dataset.result = correct ? "correct" : "incorrect";
          const head = el3("div", "flex flex-wrap items-center justify-between gap-2");
          const label = el3("div", `flex items-center gap-2 font-extrabold ${correct ? "text-emerald-900" : "text-rose-900"}`);
          label.append(
            icon(correct ? "fa-solid fa-circle-check" : "fa-solid fa-circle-xmark"),
            el3("span", "", `\u0E02\u0E49\u0E2D ${position + 1}: ${correct ? "\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" : item.status === "blank" ? "\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E1A" : "\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07"}`)
          );
          head.append(label, el3("span", "text-sm font-bold text-slate-800", `${item.score}/${item.maxScore} \u0E04\u0E30\u0E41\u0E19\u0E19`));
          const stem = el3("p", "text-sm text-slate-900 leading-relaxed", item.question.stemTh);
          const given = el3("p", "text-sm text-slate-800");
          given.textContent = `\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13: ${describeAnswer(item.question, item.answer)}`;
          const right = el3("p", "text-sm text-slate-900 font-semibold", `\u0E04\u0E33\u0E15\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07: ${describeCorrect(item.question)}`);
          const details = el3("details", "rounded-xl bg-slate-50 border border-slate-200 p-3");
          const body = el3("div", "mt-3");
          body.append(createSolution(item.question));
          details.append(el3("summary", "cursor-pointer text-sm font-bold text-blue-700", "\u0E04\u0E33\u0E2D\u0E18\u0E34\u0E1A\u0E32\u0E22\u0E41\u0E25\u0E30\u0E27\u0E34\u0E18\u0E35\u0E04\u0E34\u0E14"), body);
          entry.append(head, stem, given, right, details);
          return entry;
        });
        resultReview.replaceChildren(...items);
        renderMath(resultView);
        q("#exam-result-heading").focus();
        announce(`\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E2A\u0E2D\u0E1A\u0E41\u0E25\u0E49\u0E27 \u0E44\u0E14\u0E49 ${result.score} \u0E08\u0E32\u0E01 ${result.maxScore} \u0E04\u0E30\u0E41\u0E19\u0E19 ${result.passed ? "\u0E1C\u0E48\u0E32\u0E19\u0E40\u0E01\u0E13\u0E11\u0E4C" : "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E1C\u0E48\u0E32\u0E19\u0E40\u0E01\u0E13\u0E11\u0E4C"}`);
      }
      function describeAnswer(question, answer) {
        if (answer.trim() === "") return "\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E1A";
        if (question.type === "choice") {
          const position = question.options.findIndex((option) => option.id === answer);
          return position < 0 ? "\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E1A" : `${OPTION_LETTERS[position]}. ${question.options[position].textTh}`;
        }
        return `${answer} ${question.unitLabel}`;
      }
      function describeCorrect(question) {
        if (question.type === "numeric") return correctAnswerText(question);
        const position = question.options.findIndex((option) => option.id === question.correctOptionId);
        return `${OPTION_LETTERS[position]}. ${question.options[position].textTh}`;
      }
      startButton.addEventListener("click", start);
      [nameInput, classInput, numberInput].forEach((input) => {
        input.addEventListener("keydown", (event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            start();
          }
        });
      });
      submitButton.addEventListener("click", openConfirm);
      confirmYes.addEventListener("click", submitNow);
      confirmNo.addEventListener("click", closeConfirm);
      clearResultButton.addEventListener("click", () => {
        LocalStorageAdapter.clearExamResult();
        refreshStartView();
        announce("\u0E25\u0E1A\u0E1C\u0E25\u0E17\u0E35\u0E48\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E44\u0E27\u0E49\u0E41\u0E25\u0E49\u0E27");
      });
      resultAgain.addEventListener("click", () => {
        assessment = null;
        show("start");
        refreshStartView();
        nameInput.focus();
      });
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") tick();
      });
      storageWarning.classList.toggle("hidden", storageUsable());
      show("start");
      refreshStartView();
      return { getAssessment: () => assessment };
    }
  };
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
    host.querySelectorAll("[data-exam-rule]").forEach((node) => {
      const key = node.dataset.examRule;
      if (Object.hasOwn(values, key)) node.textContent = String(values[key]);
    });
  }
  function storageUsable() {
    try {
      const key = `${APP_CONFIG.storageKeys.userPreferences}_probe`;
      localStorage.setItem(key, "1");
      localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  // src/main.js
  setupErrorBoundary();
  document.addEventListener("DOMContentLoaded", () => {
    console.log(`[Physics Portal] Initializing ${APP_CONFIG.appName} v${APP_CONFIG.version} (${APP_CONFIG.standardVersion})`);
    console.log(`[Physics Constants] ln 2 = ${LN2}, 1 Ci = ${CURIE_BQ} Bq`);
    verifyKaTeXLoaded();
    try {
      WorkedExamplesUIAdapter.renderAll(document);
      TabNavigatorAdapter.init();
      renderAllMathFormulas();
      ScrollRegionsAdapter.init();
      DiceLabUIAdapter.init(document);
      RadiationExplorerUIAdapter.init(document);
      DecayCurveUIAdapter.init(document);
      initIsolated("PRA01 practice", () => PracticeUIAdapter.init(document));
      initIsolated("EXAM01 exam", () => TimedAssessmentUIAdapter.init(document));
      console.log("[Physics Portal] Unit 20.2 Radioactivity portal initialized successfully.");
    } catch (err) {
      console.error("[Physics Portal Error] Failed to initialize portal modules:", err);
    }
  });
  function initIsolated(label, init) {
    try {
      init();
    } catch (err) {
      console.error(`[Physics Portal Error] ${label} failed to start:`, err);
    }
  }
  function renderAllMathFormulas() {
    let attempts = 0;
    const maxAttempts = 20;
    const tryRender = () => {
      attempts++;
      if (typeof window.katex !== "undefined") {
        KaTeXAdapter.renderAllMath(document.body);
      } else if (attempts < maxAttempts) {
        setTimeout(tryRender, 80);
      }
    };
    tryRender();
    if (document.readyState !== "complete") {
      window.addEventListener("load", () => {
        KaTeXAdapter.renderAllMath(document.body);
      });
    }
  }
  function verifyKaTeXLoaded() {
    if (typeof window.katex !== "undefined") {
      console.log("[KaTeX Adapter] Local offline KaTeX engine loaded successfully.");
    } else {
      console.warn("[KaTeX Adapter] KaTeX not yet ready in global context. Retrying...");
    }
  }
  function setupErrorBoundary() {
    window.addEventListener("error", (evt) => {
      console.error("[Global Error Boundary]", evt.message, evt.filename, evt.lineno);
    });
    window.addEventListener("unhandledrejection", (evt) => {
      console.error("[Unhandled Rejection Boundary]", evt.reason);
    });
  }
})();
