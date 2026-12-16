/**
 * @file integration.test.js
 * @description Static integration checks for the 20.2 project (no browser needed):
 *  - Domain-Centric Architecture: layers import only downwards; physics/application have no
 *    DOM / Canvas / localStorage / network / KaTeX code.
 *  - Every relative import resolves to an existing file that exports the imported name.
 *  - No residue of Unit 20.1 (binding energy, N–Z graph, u20_1_ keys) or Unit 19.3 in src/ or index.html.
 *  - index.html: unique ids, handler arguments valid, ARIA references resolve, worked-example
 *    placeholders exist, PART A–E content present, static tables equal the physics data.
 *  - Dependency freeze: package.json adds nothing beyond the approved set of Unit 20.1.
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { run, assert } from './helpers/harness.js';
import { APP_CONFIG, ASSESSMENT_SETTINGS, STORAGE_NAMESPACE } from '../src/shared/config.js';
import { SECTION_IDS, LEARN_TAB_IDS } from '../src/adapters/ui/tab-navigator.js';
import { listWorkedExampleIds } from '../src/application/worked-examples.js';
import { DiceLab, EXPLORE_FACES, MODES, PAINTED_CHOICES } from '../src/application/dice-lab.js';
import { CARD_PARTS } from '../src/adapters/ui/dice-activity-ui.js';
import { RadiationExplorer, VIEWS } from '../src/application/radiation-explorer.js';
import { DecayCurveExplorer, ELEMENT_X_HALF_LIFE, MAX_HALF_LIVES, QUANTITIES, STEPS_PER_HALF_LIFE } from '../src/application/decay-curve-explorer.js';
import { BARRIERS, HALF_LIVES, RADIATIONS } from '../src/physics/radiation-data.js';
import { DECAY_PARTICLES } from '../src/physics/decay.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const read = (path) => readFileSync(path, 'utf8');

function listJsFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listJsFiles(full) : full.endsWith('.js') ? [full] : [];
  });
}

/** Remove block comments and whole-line `//` comments so prose cannot trigger code checks. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

const sourceFiles = listJsFiles(SRC);
const layerOf = (file) => relative(SRC, file).split(sep)[0];
const html = read(join(ROOT, 'index.html'));

/** Parse `import ... from '<spec>'` statements (static imports only). */
function parseImports(source) {
  const imports = [];
  const pattern = /import\s+(?:([\w*\s{},]+?)\s+from\s+)?['"]([^'"]+)['"]/g;
  let match;
  while ((match = pattern.exec(source)) !== null) {
    const names = match[1]
      ? [...match[1].matchAll(/\b([A-Za-z_$][\w$]*)\b(?:\s+as\s+[\w$]+)?/g)]
          .map((m) => m[1])
          .filter((n) => n !== 'as')
      : [];
    imports.push({ spec: match[2], names, clause: match[1] ?? '' });
  }
  return imports;
}

function exportedNames(source) {
  const names = new Set();
  for (const m of source.matchAll(/export\s+(?:const|let|var|function\*?|class|async\s+function)\s+([A-Za-z_$][\w$]*)/g)) {
    names.add(m[1]);
  }
  for (const m of source.matchAll(/export\s*\{([^}]+)\}/g)) {
    m[1].split(',').forEach((part) => names.add(part.trim().split(/\s+as\s+/).pop()));
  }
  return names;
}

const ALLOWED_LAYER_IMPORTS = {
  shared: [],
  physics: ['shared', 'physics'],
  utils: ['shared', 'utils'],
  application: ['shared', 'physics', 'utils', 'application'],
  adapters: ['shared', 'physics', 'utils', 'application', 'adapters'],
  'main.js': ['shared', 'physics', 'utils', 'application', 'adapters']
};

function idsIn(markup) {
  return [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
}

function sectionMarkup(id) {
  const start = html.indexOf(`<section id="${id}"`);
  assert.ok(start >= 0, `section ${id} exists`);
  const end = html.indexOf('</section>', start);
  return html.slice(start, end);
}

function panelMarkup(id) {
  const start = html.indexOf(`<div id="${id}"`);
  assert.ok(start >= 0, `panel ${id} exists`);
  const afterTag = html.indexOf('>', start) + 1;
  const candidates = [
    html.indexOf('<div id="learn-tab-', afterTag), // next panel
    html.indexOf('<!-- References -->', afterTag), // references block after the last panel
    html.indexOf('</section>', afterTag)
  ].filter((index) => index > 0);
  return html.slice(start, Math.min(...candidates));
}

await run('Architecture — layering and purity', {
  'source tree has the expected layers and no leftover 20.1 modules'() {
    const layers = new Set(sourceFiles.map(layerOf));
    for (const layer of ['shared', 'physics', 'utils', 'application', 'adapters', 'main.js']) {
      assert.ok(layers.has(layer), `layer ${layer} present`);
    }
    const expected = {
      physics: ['decay.js', 'element-symbols.js', 'radiation-data.js', 'units.js'],
      application: [
        'activity-content.js', 'assessment-bank.js', 'assessment-rules.js', 'constant-activity.js', 'decay-curve-explorer.js', 'dice-lab.js',
        'half-life-activity.js', 'lab-access.js', 'lab-activity.js', 'nuclide-format.js', 'practice-session.js',
        'radiation-explorer.js', 'timed-assessment.js', 'worked-examples.js'
      ]
    };
    for (const [layer, files] of Object.entries(expected)) assert.deepEqual(readdirSync(join(SRC, layer)).sort(), files, `files of src/${layer}`);
  },
  'imports only point downwards through the layers'() {
    for (const file of sourceFiles) {
      const layer = layerOf(file);
      const allowed = ALLOWED_LAYER_IMPORTS[layer];
      assert.ok(allowed, `unknown layer for ${relative(ROOT, file)}`);
      for (const { spec } of parseImports(read(file))) {
        if (!spec.startsWith('.')) continue;
        const target = layerOf(resolve(dirname(file), spec));
        assert.ok(
          allowed.includes(target),
          `${relative(ROOT, file)} (${layer}) must not import from ${target} via "${spec}"`
        );
      }
    }
  },
  'physics, application, utils and shared contain no DOM / Canvas / storage / network / KaTeX code'() {
    const forbidden = [
      /\bdocument\b/, /\bwindow\b/, /\blocalStorage\b/, /\bsessionStorage\b/, /\bnavigator\b/,
      /\bCanvas\w*/, /\bgetContext\b/, /\bfetch\s*\(/, /\bXMLHttpRequest\b/, /\bkatex\b/i,
      /\binnerHTML\b/, /\bsetTimeout\b/, /\bsetInterval\b/, /\bMath\.random\b/, /\bDate\.now\b/
    ];
    for (const file of sourceFiles.filter((f) => ['physics', 'application', 'utils', 'shared'].includes(layerOf(f)))) {
      const code = stripComments(read(file));
      for (const pattern of forbidden) {
        assert.doesNotMatch(code, pattern, `${relative(ROOT, file)} must not use ${pattern}`);
      }
    }
  },
  'every relative import resolves and every imported name is exported'() {
    for (const file of sourceFiles) {
      for (const { spec, names, clause } of parseImports(read(file))) {
        if (!spec.startsWith('.')) continue;
        const target = resolve(dirname(file), spec);
        assert.ok(existsSync(target), `${relative(ROOT, file)}: import "${spec}" does not resolve`);
        if (clause.includes('{')) {
          const exported = exportedNames(read(target));
          const braces = clause.slice(clause.indexOf('{') + 1, clause.indexOf('}'));
          for (const raw of braces.split(',').map((s) => s.trim()).filter(Boolean)) {
            const name = raw.split(/\s+as\s+/)[0];
            assert.ok(exported.has(name), `${relative(ROOT, file)}: "${name}" is not exported by ${spec}`);
          }
        }
        assert.ok(Array.isArray(names));
      }
    }
  },
  'no source file is orphaned: every module is reachable from src/main.js'() {
    const seen = new Set();
    const visit = (file) => {
      if (seen.has(file)) return;
      seen.add(file);
      for (const { spec } of parseImports(read(file))) {
        if (spec.startsWith('.')) visit(resolve(dirname(file), spec));
      }
    };
    visit(join(SRC, 'main.js'));
    for (const file of sourceFiles) {
      assert.ok(seen.has(file), `${relative(ROOT, file)} is not imported by anything`);
    }
  }
});

await run('Residue of Units 20.1 and 19.3 — nothing carried over', {
  'no key, module or concept of Unit 20.1 remains in source code or on the page'() {
    const stale = [
      /u20_1_/, /binding/i, /neutron-?proton/i, /massDefect|mass defect/i, /nuclide-data/, /931\.5/,
      /ยึดเหนี่ยว|ส่วนพร่องมวล|แถบเสถียรภาพ|belt of stability/
    ];
    for (const file of sourceFiles) {
      const source = read(file);
      for (const pattern of stale) assert.doesNotMatch(source, pattern, `${relative(ROOT, file)} still contains ${pattern}`);
    }
    for (const pattern of stale) assert.doesNotMatch(html, pattern, `index.html still contains ${pattern}`);
  },
  '"20.1" appears on the page only as the number of the activity (กิจกรรม 20.1)'() {
    const found = [...html.matchAll(/(.{0,12})20\.1(?!\d)/g)].map((m) => m[1]);
    assert.ok(found.length > 0);
    for (const before of found) assert.match(before, /กิจกรรม $|activit(y|ies) $/, `unexpected "20.1" after "${before}"`);
  },
  'no Unit 19.3 key or identifier remains'() {
    const stale = [
      /u19_\d_/, /de[\s-]?broglie/i, /davisson/i, /double[\s-]?slit/i, /wave[\s–-]?particle/i, /planck/i, /wavelength/i,
      /photoelectric/i, /เดอบรอยล์|ทวิภาวะ|ความยาวคลื่น/
    ];
    for (const file of sourceFiles) {
      const source = read(file);
      for (const pattern of stale) assert.doesNotMatch(source, pattern, `${relative(ROOT, file)} still contains ${pattern}`);
    }
    for (const pattern of stale) assert.doesNotMatch(html, pattern, `index.html still contains ${pattern}`);
    assert.doesNotMatch(html, /บทที่ 19|19\.[123]\b/, 'index.html still refers to chapter 19');
  },
  'index.html has no Firebase/auth; inputs and canvases sit only in the interactive sections'() {
    assert.doesNotMatch(html, /firebase|cloud\s*functions|signInWith|getAuth/i);
    // Canvases live ONLY inside #sec-simulations (P02); text fields, sliders and radios live ONLY
    // inside #sec-simulations (P02), #sec-practice and #sec-exam (P03).
    const outsideSimulations = html.replace(sectionMarkup('sec-simulations'), '');
    assert.doesNotMatch(outsideSimulations, /<canvas\b/i, 'canvases sit only in the simulations section');
    const outsideInteractive = ['sec-simulations', 'sec-practice', 'sec-exam']
      .reduce((rest, id) => rest.replace(sectionMarkup(id), ''), html);
    assert.doesNotMatch(outsideInteractive, /<form\b|<input\b|<textarea\b|<select\b/i, 'inputs only in the simulation, practice and exam sections');
    assert.doesNotMatch(html, /<form\b|<textarea\b|<select\b/i, 'no form, textarea or select anywhere: fields are plain inputs handled by the adapters');
  },
  'index.html loads only local scripts (no CDN JavaScript)'() {
    const scripts = [...html.matchAll(/<script\b[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(scripts.length >= 3);
    for (const src of scripts) {
      assert.ok(src.startsWith('./'), `script "${src}" must be a local file`);
    }
    assert.ok(scripts.includes('./dist/bundle.js'));
    assert.ok(scripts.some((s) => s.includes('vendor/katex/katex.min.js')));
  }
});

await run('Project identity', {
  'config, package.json and page identify Unit 20.2'() {
    const pkg = JSON.parse(read(join(ROOT, 'package.json')));
    assert.equal(pkg.name, 'unit-20-nuclear-physics-20.2');
    assert.equal(APP_CONFIG.projectName, 'Unit-20-Nuclear-Physics-20.2');
    assert.equal(pkg.version, '0.1.0');
    assert.equal(APP_CONFIG.version, '0.1.0');
    assert.equal(APP_CONFIG.sectionNumber, '20.2');
    assert.equal(APP_CONFIG.standardVersion, 'v1.13.0');
    assert.equal(STORAGE_NAMESPACE, 'u20_2_');
    assert.match(html, /<title>[^<]*20\.2[^<]*<\/title>/);
    assert.match(html, /20\.2 กัมมันตภาพรังสี/);
    assert.doesNotMatch(JSON.stringify(pkg), /broglie|davisson|binding|19\.3|20\.1/i);
    const lock = JSON.parse(read(join(ROOT, 'package-lock.json')));
    assert.deepEqual([lock.name, lock.version, lock.packages[''].name], [pkg.name, pkg.version, pkg.name]);
  },
  'course metadata (Owner-confirmed D06): semester 2 and course code ว33206 agree across page, config and README'() {
    assert.equal(APP_CONFIG.courseCode, 'ว33206');
    assert.match(html, /ว33206 ฟิสิกส์ 6 \| ภาคเรียนที่ 2/);
    assert.match(html, /รายวิชา ฟิสิกส์ 6 รหัสวิชา ว33206/);
    assert.match(read(join(ROOT, 'README.md')), /ว33206[^\n]*ภาคเรียนที่ 2/);
    assert.doesNotMatch(html, /ภาคเรียนที่ 1/);
  },
  'dependency freeze: the approved set of Unit 20.1, and docx to build the worksheets (development only)'() {
    const pkg = JSON.parse(read(join(ROOT, 'package.json')));
    assert.deepEqual(Object.keys(pkg.dependencies).sort(), ['@tailwindcss/cli', 'katex', 'tailwindcss']);
    assert.deepEqual(Object.keys(pkg.devDependencies).sort(), ['@e2e-dev/web', 'docx', 'e2e', 'esbuild']);
  },
  'every file named in the npm test script exists'() {
    const pkg = JSON.parse(read(join(ROOT, 'package.json')));
    const files = [...pkg.scripts.test.matchAll(/node\s+(\S+)/g)].map((m) => m[1]);
    assert.ok(files.length >= 4);
    for (const file of files) assert.ok(existsSync(join(ROOT, file)), `${file} listed in npm test must exist`);
  },
  'feature flags: learning (P01), simulations (P02), practice and exam (P03) are all available'() {
    assert.deepEqual({ ...APP_CONFIG.features.learning }, { available: true, phase: 'P01' });
    assert.deepEqual({ ...APP_CONFIG.features.simulations }, { available: true, phase: 'P02' });
    assert.deepEqual({ ...APP_CONFIG.features.practice }, { available: true, phase: 'P03' });
    assert.deepEqual({ ...APP_CONFIG.features.exam }, { available: true, phase: 'P03' });
    assert.ok(Object.isFrozen(APP_CONFIG.features));
  },
  'P03 baseline values in the config match the directive (20 practice questions, 5 exam questions, 10 points, 15 minutes, pass 60%, ±3%)'() {
    assert.equal(APP_CONFIG.minRollNumber, 1);
    assert.equal(APP_CONFIG.maxRollNumber, 40);
    assert.equal(APP_CONFIG.numericAnswerTolerance, 0.03);
    assert.deepEqual(
      { ...APP_CONFIG.exam },
      { durationMinutes: 15, totalQuestions: 5, maxScore: 10, scorePerQuestion: 2, passingScore: 6, tolerancePercent: 3.0 }
    );
    assert.equal(ASSESSMENT_SETTINGS.practiceQuestionCount, 20);
    assert.equal(ASSESSMENT_SETTINGS.practiceCategories, 3);
    assert.equal(ASSESSMENT_SETTINGS.examConceptQuestions + ASSESSMENT_SETTINGS.examCalculationQuestions, APP_CONFIG.exam.totalQuestions);
    assert.ok(Object.isFrozen(ASSESSMENT_SETTINGS));
  }
});

await run('index.html — structure, handlers and accessibility', {
  'ids are unique'() {
    const ids = idsIn(html);
    const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.deepEqual([...new Set(duplicates)], [], 'duplicate ids found');
  },
  'a section with a focusable h2 exists for every navigation target'() {
    assert.deepEqual([...SECTION_IDS], ['home', 'learn', 'simulations', 'practice', 'exam']);
    for (const id of SECTION_IDS) {
      const section = sectionMarkup(`sec-${id}`);
      assert.match(section, /<h2\b[^>]*tabindex="-1"/, `sec-${id} needs <h2 tabindex="-1">`);
    }
  },
  'tabs and panels pair up with matching ARIA references'() {
    assert.deepEqual([...LEARN_TAB_IDS], ['part-a', 'part-b', 'part-c', 'part-d', 'part-e']);
    for (const key of LEARN_TAB_IDS) {
      const tab = html.match(new RegExp(`<button[^>]*id="btn-tab-${key}"[^>]*>`));
      assert.ok(tab, `tab button btn-tab-${key}`);
      assert.match(tab[0], /role="tab"/);
      assert.match(tab[0], new RegExp(`aria-controls="learn-tab-${key}"`));
      assert.match(tab[0], /aria-selected="(true|false)"/);
      const panel = html.match(new RegExp(`<div[^>]*id="learn-tab-${key}"[^>]*>`));
      assert.ok(panel, `panel learn-tab-${key}`);
      assert.match(panel[0], /role="tabpanel"/);
      assert.match(panel[0], new RegExp(`aria-labelledby="btn-tab-${key}"`));
    }
    assert.match(html, /role="tablist"/);
  },
  'initial state shows PART A only (selected tab matches visible panel)'() {
    assert.match(html.match(/<button[^>]*id="btn-tab-part-a"[^>]*>/)[0], /aria-selected="true"/);
    assert.doesNotMatch(html.match(/<div[^>]*id="learn-tab-part-a"[^>]*>/)[0], /\bhidden\b/);
    for (const key of ['part-b', 'part-c', 'part-d', 'part-e']) {
      assert.match(html.match(new RegExp(`<div[^>]*id="learn-tab-${key}"[^>]*>`))[0], /\bhidden\b/);
    }
  },
  'inline handlers call registered functions with valid arguments'() {
    const registered = new Set(['showSection', 'switchLearnTab', 'openLearnPart', 'openSimulation', 'toggleMobileMenu']);
    const ids = new Set(idsIn(html));
    const handlers = [...html.matchAll(/onclick="(\w+)\(([^)]*)\)"/g)];
    assert.ok(handlers.length > 15);
    for (const [, fn, rawArg] of handlers) {
      assert.ok(registered.has(fn), `onclick calls unregistered function ${fn}`);
      const arg = rawArg.replace(/['"]/g, '');
      if (fn === 'showSection') assert.ok(SECTION_IDS.includes(arg), `showSection('${arg}') is not a section`);
      if (fn === 'openSimulation') assert.ok(ids.has(arg) && ids.has(`${arg}-title`), `openSimulation('${arg}') has no card`);
      if (fn === 'switchLearnTab' || fn === 'openLearnPart') {
        assert.ok(LEARN_TAB_IDS.includes(arg), `${fn}('${arg}') is not a tab`);
      }
    }
  },
  'data-nav-target values, aria-controls and aria-labelledby all resolve'() {
    const ids = new Set(idsIn(html));
    for (const [, target] of html.matchAll(/data-nav-target="([^"]+)"/g)) {
      assert.ok(SECTION_IDS.includes(target), `data-nav-target="${target}" is not a section`);
    }
    for (const [, ref] of html.matchAll(/aria-(?:controls|labelledby)="([^"]+)"/g)) {
      assert.ok(ids.has(ref), `ARIA reference "${ref}" has no matching id`);
    }
  },
  'header buttons have unique ids'() {
    assert.equal((html.match(/id="btn-header-home"/g) ?? []).length, 1);
    assert.equal((html.match(/id="btn-mobile-home"/g) ?? []).length, 1);
    assert.match(html, /id="btn-mobile-menu"[^>]*aria-expanded="false"[^>]*aria-controls="mobile-menu"/);
  },
  'skip link, main landmark, lang and viewport are present'() {
    assert.match(html, /<html lang="th">/);
    assert.match(html, /name="viewport"/);
    assert.match(html, /<a href="#main-content" class="skip-link">/);
    assert.match(html, /<main id="main-content"/);
  },
  'skip link does not rely on sr-only (Font Awesome CDN ships an unlayered .sr-only that defeats focus:not-sr-only)'() {
    const skipLink = html.match(/<a href="#main-content"[^>]*>/)[0];
    assert.doesNotMatch(skipLink, /sr-only/);
    const css = read(join(ROOT, 'assets', 'styles', 'main.css'));
    assert.match(css, /\.skip-link\s*\{[^}]*position:\s*absolute/);
    assert.match(css, /\.skip-link:focus\s*\{[^}]*top:\s*0\.5rem/);
  },
  'sideways-scrolling equations and tables are keyboard-reachable only while they overflow (STB-04)'() {
    const adapterPath = join(SRC, 'adapters', 'ui', 'scroll-regions.js');
    assert.ok(existsSync(adapterPath), 'scroll-regions adapter exists in the UI adapter layer');
    const adapter = stripComments(read(adapterPath));
    // Targets both kinds of scroller found in the page, gives a name + role, and is conditional on overflow.
    assert.match(adapter, /\.overflow-x-auto,\s*\.katex-display/);
    assert.match(adapter, /setAttribute\('tabindex',\s*'0'\)/);
    assert.match(adapter, /setAttribute\('role',\s*role\)/);
    assert.match(adapter, /setAttribute\('aria-label',\s*label\)/);
    assert.match(adapter, /scrollWidth\s*-\s*element\.clientWidth\s*>/);
    assert.match(adapter, /removeAttribute\('tabindex'\)/, 'access is removed again when content stops overflowing');
    // Must not observe the attributes it writes (no self-triggering loop).
    assert.match(adapter, /attributeFilter:\s*\['class',\s*'hidden'\]/);
    // Wired from the composition root; the page itself carries no permanent tab stop on scroll wrappers.
    assert.match(stripComments(read(join(SRC, 'main.js'))), /ScrollRegionsAdapter\.init\(\)/);
    assert.doesNotMatch(html, /overflow-x-auto[^"]*"[^>]*tabindex/);
    // Visible focus indicator that is not clipped by an overflow ancestor.
    const css = read(join(ROOT, 'assets', 'styles', 'main.css'));
    assert.match(css, /\[data-scroll-region\]:focus-visible\s*\{[^}]*outline:\s*3px solid[^}]*outline-offset:\s*-3px/);
  },
  'every image-like SVG with meaning has a text alternative and icons are hidden from AT'() {
    for (const svg of html.matchAll(/<svg\b[^>]*>/g)) {
      const tag = svg[0];
      assert.ok(/role="img"/.test(tag) || /aria-hidden="true"/.test(tag), `svg without role/aria-hidden: ${tag.slice(0, 80)}`);
      if (/role="img"/.test(tag)) assert.match(tag, /aria-label="[^"]{10,}"/);
    }
    for (const icon of html.matchAll(/<i class="fa-[^"]*"([^>]*)>/g)) {
      assert.match(icon[1], /aria-hidden="true"/, 'decorative Font Awesome icon needs aria-hidden');
    }
  },
  'data tables have captions and scoped header cells'() {
    const tables = [...html.matchAll(/<table\b[\s\S]*?<\/table>/g)].map((m) => m[0]);
    assert.ok(tables.length >= 3);
    for (const table of tables) {
      assert.match(table, /<caption\b/);
      assert.match(table, /<th scope="col"/);
    }
  }
});

await run('index.html — learning content (PART A–E)', {
  'every worked-example placeholder maps to a registered example and each example is used once'() {
    const used = [...html.matchAll(/data-worked-example="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(used, [...listWorkedExampleIds()], 'the eight cards in the order of the lesson');
  },
  'examples sit in the right parts: PART C has 20.4–20.5, PART D has 20.6–20.7, PART E has 20.8–20.9'() {
    const where = { c: ['radium-226', 'polonium-215', 'iron-55', 'nickel-65'], d: ['bismuth-210', 'lead-214'], e: ['sodium-24', 'iodine-126'] };
    for (const [part, ids] of Object.entries(where)) {
      const panel = panelMarkup(`learn-tab-part-${part}`);
      assert.deepEqual([...panel.matchAll(/data-worked-example="([^"]+)"/g)].map((m) => m[1]), ids, `PART ${part.toUpperCase()}`);
    }
  },
  'the six learning objectives and the 12 hours of the teacher manual are on the home page'() {
    const home = sectionMarkup('sec-home');
    for (const text of [
      'ใช้เวลาเรียนประมาณ 12 ชั่วโมง', 'บอกความหมายของกัมมันตภาพรังสี', 'ระบุชนิดและบอกสมบัติของรังสี', 'เขียนสมการการสลายให้แอลฟา บีตา และแกมมา',
      'บอกความหมายของกัมมันตภาพและคำนวณปริมาณที่เกี่ยวข้อง', 'ทดลองเพื่ออธิบายการสลายของนิวเคลียสกัมมันตรังสีและครึ่งชีวิต',
      'คำนวณจำนวนนิวเคลียสกัมมันตรังสีที่เหลือจากการสลายและครึ่งชีวิต'
    ]) assert.ok(home.includes(text), `home page should contain "${text}"`);
  },
  'PART A covers the discovery, the four terms, the lamp comparison and the bridge to PART B'() {
    const a = panelMarkup('learn-tab-part-a');
    for (const text of ['พ.ศ. 2439', 'พ.ศ. 2441', 'พ.ศ. 2446', 'radioactivity', 'radioactive isotope', 'radioactive element', 'เรเดียม (radium, Ra)', 'พอโลเนียม (polonium, Po)', 'data-table="lamp"']) {
      assert.ok(a.includes(text), `PART A should contain "${text}"`);
    }
    assert.match(a, /openLearnPart\('part-b'\)/);
  },
  'PART B covers the three kinds of radiation, penetration, ionisation and both kinds of beta'() {
    const b = panelMarkup('learn-tab-part-b');
    for (const text of ['alpha rays', 'beta rays', 'gamma rays', 'แผ่นกระดาษบาง', 'แผ่นตะกั่วหนา', 'ionizing radiation', 'non-ionizing radiation', 'data-table="20.4"', 'โพซิตรอน (positron)']) {
      assert.ok(b.includes(text), `PART B should contain "${text}"`);
    }
  },
  'PART C covers equations (20.4)–(20.7) with balanced examples'() {
    const c = panelMarkup('learn-tab-part-c');
    for (const text of ['(20.4)', '(20.5)', '(20.6)', '(20.7)', 'parent nucleus', 'daughter nucleus', 'ผลรวมของเลขอะตอมก่อนและหลังการสลายมีค่าเท่ากัน', 'radioactive series', '146 n']) {
      assert.ok(c.includes(text), `PART C should contain "${text}"`);
    }
  },
  'every decay equation printed on the page keeps the sums of A and of Z'() {
    let checked = 0;
    for (const [, latex] of html.matchAll(/\\[[(]([^<]*?\\rightarrow[^<]*?)\\[\])]/g)) {
      if (/\{A|\{Z|xrightarrow|cdots/.test(latex)) continue;
      const sides = latex.split('\\rightarrow').map((side) =>
        [...side.matchAll(/\{\}\^\{([+-]?\d+)\}_\{([+-]?\d+)\}/g)].reduce(([a, z], m) => [a + Number(m[1]), z + Number(m[2])], [0, 0]));
      assert.equal(sides.length, 2, latex);
      assert.deepEqual(sides[0], sides[1], `not balanced: ${latex}`);
      checked += 1;
    }
    assert.ok(checked >= 6, `${checked} equations checked`);
  },
  'β⁺ turns a proton into a neutron (the textbook line on p.140 has them the other way round, R2-M01)'() {
    const c = panelMarkup('learn-tab-part-c');
    assert.match(c, /บีตาบวก: โปรตอนเปลี่ยนไปเป็นนิวตรอน/);
    assert.match(c, /บีตาลบ: นิวตรอนเปลี่ยนไปเป็นโปรตอน/);
  },
  'PART D covers activity, the Geiger counter, randomness, activity 20.1, λ and A = λN'() {
    const d = panelMarkup('learn-tab-part-d');
    for (const text of ['เบ็กเคอเรล (Bq)', 'Geiger-Müller counter', 'แบบสุ่ม', 'กิจกรรม 20.1', 'decay constant', '(20.8)', 'A = \\lambda N', '3.7 \\times 10^{10}', 'ชวนคิด']) {
      assert.ok(d.includes(text), `PART D should contain "${text}"`);
    }
  },
  'PART E covers activity 20.2, equations (20.9a)–(20.10b), table 20.5 and the nine check questions with answers'() {
    const e = panelMarkup('learn-tab-part-e');
    for (const text of ['half-life', 'กิจกรรม 20.2', '(20.9a)', '(20.9b)', '(20.9c)', '(20.10a)', '(20.10b)', 'data-table="20.5"', 'คำถามตรวจสอบความเข้าใจ 20.2']) {
      assert.ok(e.includes(text), `PART E should contain "${text}"`);
    }
    const questions = e.slice(e.indexOf('คำถามตรวจสอบความเข้าใจ 20.2'));
    assert.equal((questions.match(/ดูแนวคำตอบ/g) ?? []).length, 9, 'nine questions, each with a suggested answer');
  },
  'gamma decay follows alpha or beta decay "in general", not "only" (R2-D04)'() {
    const note = panelMarkup('learn-tab-part-c').match(/<strong>ข้อสังเกต:<\/strong>([^<]*)/)[1];
    assert.match(note, /โดยทั่วไป การสลายให้แกมมาเกิดขึ้นต่อเนื่องหลังจากการสลายให้แอลฟาหรือบีตา/);
    assert.doesNotMatch(note, /เท่านั้น/);
  },
  'the low penetration of alpha rays is explained by mass and by charge (R2-D05)'() {
    assert.match(panelMarkup('learn-tab-part-b'), /<p>รังสีแอลฟามีมวลมากที่สุดและมีขนาดของประจุไฟฟ้ามากที่สุด \(\+2e\)[^<]*แตกตัวเป็นไอออน[^<]*ทะลุผ่านวัตถุได้น้อยที่สุด/);
  },
  'activity is compared with half-life only for the same number of nuclei (R2-D07)'() {
    const e = panelMarkup('learn-tab-part-e');
    const start = e.indexOf('กัมมันตภาพของธาตุกัมมันตรังสีมีความสัมพันธ์กับครึ่งชีวิตอย่างไร');
    assert.ok(start > 0, 'question 14 is in PART E');
    const answer = e.slice(start, e.indexOf('</details>', start));
    for (const text of ['A = \\dfrac{0.693N}{T_{\\frac{1}{2}}}', 'เมื่อจำนวนนิวเคลียส (\\(N\\)) เท่ากัน', 'ครึ่งชีวิตสั้นกว่า', 'ไม่เท่ากัน จะสรุปจากกัมมันตภาพอย่างเดียวไม่ได้']) {
      assert.ok(answer.includes(text), `the answer should contain "${text}"`);
    }
  },
  'the 19 misconceptions of the teacher manual sit in their parts, each with its correction'() {
    for (const [part, count] of Object.entries({ a: 3, b: 6, c: 3, d: 3, e: 4 })) {
      const panel = panelMarkup(`learn-tab-part-${part}`);
      assert.equal((panel.match(/ความเข้าใจคลาดเคลื่อน<\/div>/g) ?? []).length, count, `PART ${part.toUpperCase()}`);
      assert.equal((panel.match(/แนวคิดที่ถูกต้อง<\/div>/g) ?? []).length, count, `PART ${part.toUpperCase()} corrections`);
    }
  },
  'extra-knowledge boxes are labelled "เสริม"'() {
    for (const [part, count] of Object.entries({ a: 3, b: 1, c: 2, d: 0, e: 1 })) {
      assert.equal((panelMarkup(`learn-tab-part-${part}`).match(/>เสริม<\/span>/g) ?? []).length, count, `PART ${part.toUpperCase()}`);
    }
  },
  'no symbol sits in a heading that CSS prints in capitals (t would become T, n would become N)'() {
    for (const [, title] of html.matchAll(/class="sim-formula-title[^"]*"[^>]*>([^<]*)</g)) assert.doesNotMatch(title, /[a-zα-ω]/, title);
  },
  'sections 20.3–20.5 are only pointed to, never taught'() {
    const visible = html.replace(/<!--[\s\S]*?-->/g, '');
    assert.doesNotMatch(visible, /ฟิชชัน|ฟิวชัน|ควาร์ก|เลปตอน|เครื่องปฏิกรณ์|ปฏิกิริยาลูกโซ่|แบบจำลองมาตรฐาน/);
  },
  'sources are disclosed, without copying the source files into the repository'() {
    assert.match(html, /แหล่งอ้างอิงของเนื้อหา/);
    assert.match(html, /หนังสือเรียน/);
    assert.match(html, /คู่มือครู/);
    assert.ok(!existsSync(join(ROOT, 'PhysicsBook6.md')));
  }
});

/** Rows of a data table as arrays of plain text (tags removed, LaTeX kept). */
function tableRows(name) {
  const table = html.match(new RegExp(`<table\\b[^>]*data-table="${name.replace('.', '\\.')}"[\\s\\S]*?</table>`));
  assert.ok(table, `table ${name} exists`);
  const body = table[0].slice(table[0].indexOf('<tbody'));
  return [...body.matchAll(/<tr\b[\s\S]*?<\/tr>/g)].map(([row]) =>
    [...row.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/g)].map(([, cell]) => cell.replace(/<[^>]+>/g, '').trim())
  );
}

await run('index.html — numbers in the static tables agree with the physics data', {
  'table 20.4 repeats RADIATIONS: composition, charge, range and ionisation'() {
    const rows = tableRows('20.4');
    const column = (key) => RADIATIONS.map((r) => r[key]);
    assert.deepEqual(rows[0].slice(1), column('compositionTh'));
    assert.deepEqual(rows[1].slice(1), column('chargeTh'));
    RADIATIONS.forEach((r, i) => {
      if (r.massU === 0) assert.equal(rows[2][i + 1], '0');
      else {
        assert.ok(rows[2][i + 1].includes(`${r.massU}\\ \\text{u}`), rows[2][i + 1]);
        const [mantissa, exponent] = r.massKg.toExponential(6).split('e');
        assert.ok(rows[2][i + 1].includes(`${mantissa} \\times 10^{${Number(exponent)}}\\ \\text{kg}`), rows[2][i + 1]);
      }
      assert.ok(rows[4][i + 1].startsWith(r.deflectionTh), r.id);
    });
    assert.deepEqual(rows[3].slice(1), column('rangeInAirTh'));
    assert.deepEqual(rows[5].slice(1), RADIATIONS.map((r) => `${r.ionisation} เท่า`));
  },
  'table 20.5 repeats HALF_LIVES: ten isotopes'() {
    const plain = (value) => (value < 1e5 ? String(value) : `\\(${value.toExponential(1).replace('e+', ' \\times 10^{')}}\\)`);
    assert.deepEqual(tableRows('20.5'), HALF_LIVES.map((h) => [h.nameTh, `${plain(h.halfLife)} ${h.unitTh}`]));
  },
  'the table of changes agrees with the decay rules of the physics layer'() {
    const word = (change) => (change === 0 ? 'เท่าเดิม' : `${change < 0 ? 'ลดลง' : 'เพิ่มขึ้น'} ${Math.abs(change)}`);
    const rows = tableRows('decay-changes');
    [DECAY_PARTICLES.alpha, DECAY_PARTICLES.betaMinus, DECAY_PARTICLES.betaPlus].forEach((particle, i) => {
      assert.deepEqual(rows[i].slice(1, 3), [word(-particle.A), word(-particle.Z)], rows[i][0]);
    });
    assert.deepEqual(rows[3].slice(1), ['เท่าเดิม', 'เท่าเดิม', 'ธาตุเดิม']);
  },
  'the table of halvings is N₀/2ⁿ'() {
    tableRows('halvings').forEach((row, i) => {
      const n = i + 1;
      assert.ok(row[0].startsWith(n === 1 ? '\\(T_' : `\\(${n}T_`), row[0]);
      assert.equal(row[1], `\\(\\frac{N_0}{${2 ** n}}\\)`);
      assert.equal(Number(row[2]), 100 / 2 ** n);
    });
  },
  'the initial readouts in the markup equal the default snapshots (no flash of other numbers)'() {
    const snapshots = {
      sim01: { text: Object.fromEntries(new DiceLab().getSnapshot().readouts.map((r) => [r.id, r.valueTh])) },
      sim02: new RadiationExplorer().getSnapshot(),
      info01: new DecayCurveExplorer().getSnapshot()
    };
    for (const [id, snapshot] of Object.entries(snapshots)) {
      const found = [...html.matchAll(new RegExp(`data-${id}-value="(\\w+)">([^<]*)<`, 'g'))];
      assert.ok(found.length >= 3, `${id} has readouts`);
      for (const [, key, shown] of found) {
        assert.equal(shown.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/ /g, ' '), snapshot.text[key], `${id} ${key}`);
      }
    }
  }
});

await run('index.html — practice and exam sections (P03)', {
  'Practice and Exam sections are available, announce nothing as coming soon and offer a way back'() {
    for (const id of ['practice', 'exam']) {
      const section = sectionMarkup(`sec-${id}`);
      assert.match(section, new RegExp(`^<section id="sec-${id}" data-availability="available"`));
      assert.match(section, /<h2\b[^>]*tabindex="-1"/, `${id} has a focusable heading`);
      assert.doesNotMatch(section, /data-availability="unavailable"|เร็ว ๆ นี้|ยังไม่เปิดให้ใช้งาน/);
      assert.doesNotMatch(section, /<canvas|<form|<select|<textarea|<script|innerHTML/i);
      assert.match(section, /showSection\('home'\)/, `${id} offers a way back to the home page`);
    }
    assert.match(sectionMarkup('sec-practice'), /showSection\('learn'\)/, 'practice links back to the lesson');
  },
  'home cards and mobile menu: all four destinations are available (no "coming soon")'() {
    const cards = [...html.matchAll(/<button[^>]*data-nav-card="(\w+)"[^>]*data-availability="(\w+)"[^>]*>([\s\S]*?)<\/button>/g)];
    assert.deepEqual(cards.map((c) => c[1]), ['learn', 'simulations', 'practice', 'exam']);
    assert.deepEqual(cards.map((c) => c[2]), ['available', 'available', 'available', 'available']);
    assert.doesNotMatch(html, /เร็ว ๆ นี้/, 'no coming-soon text is left anywhere on the page');
    const menu = html.slice(html.indexOf('<nav id="mobile-menu"'), html.indexOf('</nav>', html.indexOf('<nav id="mobile-menu"')));
    for (const target of ['learn', 'simulations', 'practice', 'exam']) {
      assert.match(menu, new RegExp(`data-nav-target="${target}"`), `mobile menu offers ${target}`);
    }
  },
  'every element the PRA01 and EXAM01 adapters look up exists in the page'() {
    const ids = new Set(idsIn(html));
    for (const file of ['practice-ui.js', 'timed-assessment-ui.js']) {
      const code = stripComments(read(join(SRC, 'adapters', 'ui', file)));
      const wanted = [...code.matchAll(/\bq\('#([\w-]+)'\)/g)].map((m) => m[1]);
      assert.ok(wanted.length >= 12, `${file} looks up its elements through q()`);
      for (const id of wanted) assert.ok(ids.has(id), `${file}: #${id} is missing from index.html`);
    }
    const practiceModes = [...sectionMarkup('sec-practice').matchAll(/<input type="radio" name="practice-mode" value="(\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(practiceModes, ['standard', 'random'], 'Standard Mode and Random Mode are both offered');
  },
  'the page ships no answers, names or scores: results are filled in by the adapters only'() {
    const practice = sectionMarkup('sec-practice');
    const exam = sectionMarkup('sec-exam');
    for (const id of ['practice-question', 'practice-navigator']) {
      assert.match(practice, new RegExp(`<div id="${id}"[^>]*></div>`), `#${id} is empty in the static page`);
    }
    for (const id of ['exam-question', 'exam-navigator', 'exam-result-summary']) {
      assert.match(exam, new RegExp(`<div id="${id}"[^>]*></div>`), `#${id} is empty in the static page`);
    }
    assert.match(exam, /<ol id="exam-result-review"[^>]*><\/ol>/);
    for (const field of ['exam-name', 'exam-class', 'exam-number', 'practice-number']) {
      const input = html.match(new RegExp(`<input id="${field}"[^>]*>`))[0];
      assert.doesNotMatch(input, /\svalue=/, `${field} is not pre-filled`);
      assert.match(input, /\bmaxlength="\d+"/, `${field} has a length limit`);
      assert.match(input, /autocomplete="off"/, `${field} is not auto-completed by the browser`);
    }
    assert.doesNotMatch(practice + exam, /4\.38|3\.53|0\.0313|4\.0 ×|คะแนนที่ได้/, 'no worked answers or scores in the static markup');
  },
  'EXAM01 start screen: warning panel, then identity fields, then back and start buttons; rules come from EXAM_RULES'() {
    const exam = sectionMarkup('sec-exam');
    const start = exam.slice(exam.indexOf('id="exam-start-view"'), exam.indexOf('id="exam-running-view"'));
    const order = [start.indexOf('อ่านก่อนเริ่มสอบ'), start.indexOf('id="exam-name"'), start.indexOf('id="exam-number"'), start.indexOf('id="exam-start"')];
    assert.ok(order.every((index) => index >= 0), 'warning panel, name, number and start button all exist');
    assert.deepEqual([...order].sort((a, b) => a - b), order, 'warning panel, identity fields, start button in that order');
    assert.ok(start.indexOf("showSection('home')") < start.indexOf('id="exam-start"'), 'the back button comes before the start button');
    for (const [, key] of start.matchAll(/data-exam-rule="(\w+)"/g)) {
      assert.match(start, new RegExp(`<strong data-exam-rule="${key}"></strong>`), `${key} is filled in by the adapter, not hard-coded`);
    }
    for (const key of ['questionCount', 'totalScore', 'durationMinutes', 'passingScore', 'tolerancePercent']) {
      assert.match(start, new RegExp(`data-exam-rule="${key}"`), `the start screen states ${key}`);
    }
    assert.match(start, /Local Storage/, 'the privacy note says results stay in this browser');
  },
  'the lesson links to SIM02 (PART B), SIM01A (PART D), SIM01B and INFO01 (PART E), and nothing is announced as coming soon'() {
    for (const [part, link] of [['b', 'sim02'], ['d', 'sim01a'], ['e', 'sim01b'], ['e', 'info01']]) {
      const panel = panelMarkup(`learn-tab-part-${part}`);
      const open = link.startsWith('sim01') ? `openSimulation\\('${link}'\\)` : "showSection\\('simulations'\\)";
      assert.match(panel, new RegExp(`data-link="${link}"[^]*?${open}`), `PART ${part.toUpperCase()} opens ${link}`);
      assert.doesNotMatch(panel, /data-availability="unavailable"|<canvas/);
    }
  },
  'the exam asks for the minimum identity only: name, class, student number (no student ID, email, phone or birth date)'() {
    const exam = sectionMarkup('sec-exam');
    const fields = [...exam.matchAll(/<input id="([\w-]+)"/g)].map((m) => m[1]);
    assert.deepEqual(fields, ['exam-name', 'exam-class', 'exam-number']);
    assert.doesNotMatch(html, /รหัสนักเรียน|เลขประจำตัว|อีเมล|เบอร์โทร|วันเกิด|type="email"|type="tel"|type="date"/);
  }
});

const NO_SIDE_EFFECTS = [
  /\binnerHTML\b/, /\binsertAdjacentHTML\b/, /\blocalStorage\b/, /\bsessionStorage\b/, /\bfetch\s*\(/,
  /\bXMLHttpRequest\b/, /\bsetInterval\b/, /\bsetTimeout\b/, /\brequestAnimationFrame\b/, /\beval\s*\(/, /\bMath\.random\b/
];

/** The card of one simulation: from its wrapper to the next card or the end of the section. */
function simMarkup(id, nextId) {
  const section = sectionMarkup('sec-simulations');
  const start = section.indexOf(`<div id="${id}"`);
  assert.ok(start >= 0, `${id} is on the page`);
  const end = nextId ? section.indexOf(`<div id="${nextId}"`) : section.length;
  return section.slice(start, end);
}

await run('index.html and adapters — Simulations section', {
  'the section is available, holds SIM01A, SIM01B, the free exploration, SIM02 and INFO01, and announces nothing as coming soon'() {
    const section = sectionMarkup('sec-simulations');
    assert.match(section, /^<section id="sec-simulations" data-availability="available"/);
    assert.match(section, /<h2\b[^>]*tabindex="-1"/);
    assert.match(section, /showSection\('home'\)/, 'a way back to the home page');
    assert.match(section, /openLearnPart\('part-d'\)/, 'a link to the theory (PART D)');
    const canvases = [...section.matchAll(/<canvas id="([\w-]+)"/g)].map((m) => m[1]);
    assert.deepEqual(canvases, ['sim01a-tray', 'sim01a-graph', 'sim01b-tray', 'sim01b-graph', 'sim01-canvas', 'sim02-canvas', 'info01-canvas']);
    assert.doesNotMatch(section, /data-availability="unavailable"|เร็ว ๆ นี้/);
  },
  'each adapter finds every element it looks up'() {
    const ids = new Set(idsIn(html));
    for (const file of ['dice-lab-ui.js', 'radiation-explorer-ui.js', 'decay-curve-ui.js']) {
      const code = stripComments(read(join(SRC, 'adapters', 'ui', file)));
      const wanted = [...code.matchAll(/['"`]#((?:sim01|sim02|info01)[\w-]*)['"`]/g)].map((m) => m[1]);
      assert.ok(wanted.length >= 4, `${file} looks up its elements by id`);
      for (const id of wanted) assert.ok(ids.has(id), `${file}: #${id} is missing from index.html`);
    }
  },
  'each canvas has a text alternative and a polite live summary'() {
    for (const [id, live] of [['sim01', 'sim01-summary'], ['sim02', 'sim02-description'], ['info01', 'info01-description']]) {
      const section = sectionMarkup('sec-simulations');
      assert.match(section, new RegExp(`<canvas id="${id}-canvas" role="img" aria-label="[^"]{10,}"`));
      assert.match(section, new RegExp(`id="${live}" role="status"`));
    }
  },
  'the adapters use no innerHTML, storage, network, timers, animation loop, randomness or eval'() {
    for (const file of [
      'adapters/ui/dice-activity-ui.js', 'adapters/canvas/dice-tray-plotter.js', 'adapters/canvas/half-life-graph-plotter.js',
      'adapters/ui/dice-lab-ui.js', 'adapters/ui/radiation-explorer-ui.js', 'adapters/ui/decay-curve-ui.js', 'adapters/ui/nuclide-picker.js',
      'adapters/canvas/dice-lab-plotter.js', 'adapters/canvas/radiation-plotter.js', 'adapters/canvas/decay-curve-plotter.js'
    ]) {
      const code = stripComments(read(join(SRC, file)));
      for (const pattern of NO_SIDE_EFFECTS) assert.doesNotMatch(code, pattern, `${file} must not use ${pattern}`);
    }
  },
  'the plotters only draw: they import nothing from the physics or application layers'() {
    for (const name of ['dice-tray', 'half-life-graph', 'dice-lab', 'radiation', 'decay-curve']) {
      assert.deepEqual(parseImports(read(join(SRC, `adapters/canvas/${name}-plotter.js`))), [], `${name}-plotter draws the snapshot it is given`);
    }
  }
});

await run('index.html and adapters — SIM01A and SIM01B activities', {
  'both cards have every part that the adapter looks up'() {
    const ids = new Set(idsIn(html));
    for (const prefix of ['sim01a', 'sim01b']) {
      for (const part of CARD_PARTS) assert.ok(ids.has(`${prefix}-${part}`), `#${prefix}-${part}`);
    }
  },
  'each card offers its own worksheet, and the file exists'() {
    for (const [id, next, file] of [['sim01a', 'sim01b', 'worksheet-20-1.docx'], ['sim01b', 'sim01', 'worksheet-20-2.docx']]) {
      const card = simMarkup(id, next);
      const link = card.match(/<a\b[^>]*\.docx[^>]*>/)?.[0] ?? '';
      assert.ok(link.includes(`href="./assets/worksheets/${file}"`), file);
      assert.match(link, /download="[^"]+\.docx"/);
      assert.match(card, /ดาวน์โหลดใบงานเปล่า \(\.docx\)/);
      assert.ok(existsSync(join(ROOT, 'assets/worksheets', file)), file);
    }
  },
  'room and student number have labels; the passcode field hides what is typed; nothing theoretical (R2-D02)'() {
    for (const [id, next] of [['sim01a', 'sim01b'], ['sim01b', 'sim01']]) {
      const card = simMarkup(id, next);
      for (const field of ['room', 'roll', 'teacher-pin']) assert.match(card, new RegExp(`<label[^>]*for="${id}-${field}"`), field);
      assert.match(card.match(new RegExp(`<input[^>]*id="${id}-teacher-pin"[^>]*>`))[0], /type="password"/);
      assert.doesNotMatch(card, /เส้นทฤษฎี|ค่าตามทฤษฎี|ค่าคาดหวัง|0\.693/);
    }
  }
});

await run('index.html and adapters — SIM01 free exploration', {
  'SIM01 offers both activities, the ten- and twenty-faced dice, one or two painted faces, a throw slider, throw again and reset'() {
    const sim = simMarkup('sim01', 'sim02');
    const values = (name) => [...sim.matchAll(new RegExp(`name="${name}" value="([^"]+)"`, 'g'))].map((m) => m[1]);
    assert.deepEqual(values('sim01-mode'), [...MODES]);
    assert.deepEqual(values('sim01-faces').map(Number), [...EXPLORE_FACES]);
    assert.doesNotMatch(sim.match(/<details id="sim01-details"[^>]*>/)[0], /\sopen/, 'closed until the learner opens it');
    assert.deepEqual(values('sim01-painted').map(Number), [...PAINTED_CHOICES]);
    for (const id of ['sim01-throw', 'sim01-throw-again', 'sim01-reset', 'sim01-set']) assert.match(sim, new RegExp(`id="${id}"`), id);
    assert.match(sim, /<label for="sim01-throw"/);
  },
  'the record table is filled from the snapshot, not hard-coded'() {
    assert.deepEqual(tableRows('sim01'), []);
    assert.match(simMarkup('sim01', 'sim02'), /<tbody id="sim01-table-body"[^>]*><\/tbody>/);
  },
  'SIM01 says that every value is thrown, and shows no theoretical line or value (R2-D02)'() {
    const sim = simMarkup('sim01', 'sim02');
    assert.match(sim, /ผลทุกค่าได้จากการทอดแบบสุ่ม/);
    assert.doesNotMatch(sim, /เส้นทฤษฎี|ค่าตามทฤษฎี|ค่าคาดหวัง/);
  }
});

await run('index.html and adapters — SIM02 alpha, beta and gamma rays', {
  'SIM02 has two views, the field switch, three barriers, three rays, reset and eight readouts'() {
    const sim = simMarkup('sim02', 'info01');
    assert.deepEqual([...sim.matchAll(/data-sim02-view="(\w+)"/g)].map((m) => m[1]), [...VIEWS]);
    assert.match(sim, /id="sim02-field"/);
    assert.deepEqual([...sim.matchAll(/name="sim02-barrier" value="(\w+)"/g)].map((m) => m[1]), [...BARRIERS]);
    assert.deepEqual([...sim.matchAll(/name="sim02-ray" value="(\w+)"/g)].map((m) => m[1]), RADIATIONS.map((r) => r.id));
    assert.match(sim.match(/<button type="button" id="sim02-reset"[^]*?<\/button>/)[0], /Reset/);
    const keys = [...sim.matchAll(/data-sim02-value="(\w+)"/g)].map((m) => m[1]).sort();
    assert.deepEqual(keys, Object.keys(new RadiationExplorer().getSnapshot().text).sort());
  },
  'the page says that the picture is not to scale'() {
    assert.match(simMarkup('sim02', 'info01'), /ไม่ตรงสเกล|ไม่ได้วาดตามสเกล|เชิงคุณภาพ/);
  }
});

await run('index.html and adapters — INFO01 decay curve', {
  'the isotope choices are filled from table 20.5; the sliders match the limits of the service'() {
    const info = simMarkup('info01');
    assert.match(info, /<div id="info01-isotopes" role="radiogroup" aria-labelledby="info01-isotopes-label"[^>]*><\/div>/);
    const time = info.match(/<input type="range" id="info01-time"[^>]*>/)[0];
    assert.match(time, new RegExp(`min="0" max="${MAX_HALF_LIVES * STEPS_PER_HALF_LIFE}" step="1" value="${STEPS_PER_HALF_LIFE}"`));
    const custom = info.match(/<input type="range" id="info01-half-life"[^>]*>/)[0];
    assert.match(custom, new RegExp(`min="${ELEMENT_X_HALF_LIFE.min}" max="${ELEMENT_X_HALF_LIFE.max}" step="1" value="${ELEMENT_X_HALF_LIFE.initial}"`));
    for (const id of ['info01-time', 'info01-half-life']) assert.match(info, new RegExp(`<label for="${id}"`));
  },
  'the vertical axis can show N, A or m'() {
    assert.deepEqual([...simMarkup('info01').matchAll(/data-info01-quantity="(\w)"/g)].map((m) => m[1]), Object.keys(QUANTITIES));
  }
});
