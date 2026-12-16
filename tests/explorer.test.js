/**
 * @file explorer.test.js
 * @description Tests for the application services and the pure plotter geometry of Unit 20.2,
 * without a browser:
 *  - worked examples: examples 20.4–20.9 give the answers of the textbook;
 *  - SIM01: the dice are really thrown (seeded), means, ratios and graph readings are recalculated
 *    here, and nothing theoretical is shown (decision R2-D02);
 *  - SIM02: directions, barriers and the texts of table 20.4;
 *  - INFO01: the isotopes of table 20.5, N₀/2ⁿ, element X;
 *  - plotters: coordinate mapping.
 * Run with: node tests/explorer.test.js
 */

import { run, assert, assertClose, assertThrows } from './helpers/harness.js';
import { buildWorkedExample, listWorkedExampleIds } from '../src/application/worked-examples.js';
import {
  DICE_COUNTS, DiceLab, FACE_CHOICES, HALF_LIFE_DICE, MAX_SET, PAINTED_CHOICES, ROUNDS, STOP_AT, THROWS_PER_COUNT,
  readThrowsAt, runConstantActivity, runHalfLifeActivity
} from '../src/application/dice-lab.js';
import { RadiationExplorer } from '../src/application/radiation-explorer.js';
import {
  DECAY_CHOICES, DecayCurveExplorer, ELEMENT_X_HALF_LIFE, ELEMENT_X_ID, MAX_HALF_LIVES, STEPS_PER_HALF_LIFE
} from '../src/application/decay-curve-explorer.js';
import { HALF_LIVES, RADIATIONS } from '../src/physics/radiation-data.js';
import * as dicePlot from '../src/adapters/canvas/dice-lab-plotter.js';
import { pathEnd } from '../src/adapters/canvas/radiation-plotter.js';
import * as decayPlot from '../src/adapters/canvas/decay-curve-plotter.js';

const SIZES = [{ width: 246, height: 420 }, { width: 316, height: 420 }, { width: 1070, height: 460 }];
/** Records what an explorer sends to its plotter and its listener. */
const recorder = () => {
  const drawn = [];
  const updates = [];
  return { drawn, updates, options: { plotter: { render: (s) => drawn.push(s) }, onUpdate: (s) => updates.push(s) } };
};
const latexOf = (id) => buildWorkedExample(id).steps.map((s) => s.latex).join(' ');

await run('Worked examples — answers of the textbook', {
  'the eight cards are listed in the order of the lesson'() {
    assert.deepEqual([...listWorkedExampleIds()], [
      'radium-226', 'polonium-215', 'iron-55', 'nickel-65', 'bismuth-210', 'lead-214', 'sodium-24', 'iodine-126'
    ]);
    assertThrows(() => buildWorkedExample('uranium-238'), RangeError, 'unknown example');
  },
  'the answers printed on the page are the answers of pages 142–158'() {
    const expected = {
      'radium-226': ['A = 222', 'Z = 86', 'Rn'], 'polonium-215': ['Z = 82', 'Pb'], 'iron-55': ['Z = 27', 'Co'], 'nickel-65': ['Z = 28', 'Ni}^{*}'],
      'bismuth-210': ['4.0 \\times 10^{3}', '0.11'], 'lead-214': ['4.38 \\times 10^{-4}'],
      'sodium-24': ['0.0462', '0.03'], 'iodine-126': ['26.6', '3.53']
    };
    for (const [id, parts] of Object.entries(expected)) {
      const { answer } = buildWorkedExample(id);
      for (const part of parts) assert.ok(answer.latex.includes(part), `${id}: "${answer.latex}" should contain ${part}`);
    }
  },
  'every example is complete: title, problem, given values, at least three steps'() {
    for (const id of listWorkedExampleIds()) {
      const example = buildWorkedExample(id);
      assert.equal(example.id, id);
      assert.ok(example.titleTh.length > 5 && example.problemTh.length > 10, id);
      assert.ok(example.given.length >= 1, `${id} given`);
      assert.ok(example.steps.length >= 3, `${id} steps`);
      for (const step of example.steps) assert.ok(step.labelTh && step.latex && !/NaN|undefined|Infinity/.test(step.latex), `${id}: ${step.labelTh}`);
    }
  },
  'intermediate values follow the textbook'() {
    assert.ok(latexOf('radium-226').includes('226 = A + 4') && latexOf('radium-226').includes('88 = Z + 2'));
    assert.ok(latexOf('bismuth-210').includes('4.0 \\times 10^{6}') && latexOf('bismuth-210').includes('1.08 \\times 10^{-4}'));
    assert.ok(latexOf('lead-214').includes('8.44 \\times 10^{10}'));
    assert.ok(latexOf('sodium-24').includes('0.0313') && latexOf('sodium-24').includes('0.03125'));
    assert.ok(latexOf('iodine-126').includes('0.0521'));
  },
  'example 20.9 shows the exponent that gives 3.53 g (the printed e^-1.0 would give 3.68 g, R2-M04)'() {
    assert.ok(latexOf('iodine-126').includes('-1.042'));
    assert.doesNotMatch(latexOf('iodine-126'), /e\^\{-1\.0\}/);
  }
});

await run('SIM01 — dice laboratory', {
  'the free exploration starts with activity 20.1, a ten-faced die with one painted face, set 1'() {
    const { drawn, updates, options } = recorder();
    const s = new DiceLab(options).getSnapshot();
    assert.deepEqual([s.mode, s.faces, s.painted, s.setNumber, s.throwIndex], ['constant', 10, 1, 1, 1]);
    assert.equal(drawn.length, 1);
    assert.equal(updates[0], s, 'plotter and page get the same snapshot');
  },
  'activity 20.1: 30, 40 and 50 dice, five throws, mean and ratio recalculated'() {
    for (const faces of FACE_CHOICES) for (const painted of PAINTED_CHOICES) for (let setNumber = 1; setNumber <= 40; setNumber += 1) {
      const series = runConstantActivity({ faces, painted, setNumber });
      assert.deepEqual(series.map((row) => row.dice), [30, 40, 50]);
      for (const row of series) {
        assert.equal(row.throws.length, THROWS_PER_COUNT);
        for (const n of row.throws) assert.ok(Number.isInteger(n) && n >= 0 && n <= row.dice, `${n} of ${row.dice}`);
        const mean = row.throws.reduce((a, b) => a + b, 0) / 5;
        assertClose(row.mean + 1, mean + 1, 1e-12);
        assertClose(row.ratio + 1, mean / row.dice + 1, 1e-12);
      }
    }
  },
  'over many sets the share of painted faces approaches painted ÷ faces (fair dice)'() {
    for (const faces of FACE_CHOICES) for (const painted of PAINTED_CHOICES) {
      let up = 0;
      let thrown = 0;
      for (let setNumber = 1; setNumber <= MAX_SET; setNumber += 1) {
        for (const row of runConstantActivity({ faces, painted, setNumber })) {
          up += row.throws.reduce((a, b) => a + b, 0);
          thrown += row.dice * row.throws.length;
        }
      }
      const p = painted / faces;
      const sigma = Math.sqrt((p * (1 - p)) / thrown);
      assert.ok(Math.abs(up / thrown - p) < 4 * sigma, `${painted}/${faces}: ${up / thrown}`);
    }
  },
  'activity 20.2: three rounds from 40 dice, never growing, all ending at 3 or fewer'() {
    for (const faces of FACE_CHOICES) for (const painted of PAINTED_CHOICES) for (let setNumber = 1; setNumber <= 100; setNumber += 1) {
      const { rounds, means, readings } = runHalfLifeActivity({ faces, painted, setNumber });
      assert.equal(rounds.length, ROUNDS);
      for (const round of rounds) {
        assert.equal(round[0], HALF_LIFE_DICE);
        assert.equal(round.length, means.length);
        assert.ok(round.at(-1) <= STOP_AT);
        for (let k = 1; k < round.length; k += 1) assert.ok(round[k] <= round[k - 1]);
      }
      means.forEach((value, k) => assertClose(value + 1, (rounds[0][k] + rounds[1][k] + rounds[2][k]) / 3 + 1, 1e-12));
      const times = readings.map((r) => r.throws);
      assert.ok(times.every((t) => t !== null) && times[0] < times[1] && times[1] < times[2], `set ${setNumber}: ${times}`);
    }
  },
  'two painted faces halve the dice in fewer throws than one, on average'() {
    const average = (painted) => {
      let sum = 0;
      for (let setNumber = 1; setNumber <= 200; setNumber += 1) sum += runHalfLifeActivity({ faces: 6, painted, setNumber }).readings[0].throws;
      return sum / 200;
    };
    const [one, two] = [average(1), average(2)];
    assert.ok(one > 3.3 && one < 4.3, `textbook: about 4 throws (${one})`);
    assert.ok(two > 1.4 && two < 2.2, `textbook: about 2 throws (${two})`);
  },
  'the graph is read on the straight line between two points'() {
    assert.equal(readThrowsAt([40, 30, 10], 20), 1.5);
    assert.equal(readThrowsAt([40, 20, 10], 20), 1);
    assert.equal(readThrowsAt([40, 30], 20), null);
    assert.equal(readThrowsAt([5, 4], 5), 0);
  },
  'the same set number always gives the same dice; throwing again gives the next set'() {
    const a = new DiceLab();
    const b = new DiceLab();
    a.throwAgain();
    assert.equal(a.getSnapshot().setNumber, 2);
    assert.notDeepEqual(a.getSnapshot().table.rows, b.getSnapshot().table.rows);
    b.throwAgain();
    assert.deepEqual(a.getSnapshot().table, b.getSnapshot().table);
    a.reset();
    assert.deepEqual(a.getSnapshot().table, new DiceLab().getSnapshot().table);
  },
  'after the last set the numbering starts again at 1'() {
    const lab = new DiceLab();
    for (let i = 0; i < MAX_SET; i += 1) lab.throwAgain();
    assert.equal(lab.getSnapshot().setNumber, 1);
  },
  'the table has one row per number of dice, or one per throw; the throw slider stays in range'() {
    const lab = new DiceLab();
    assert.equal(lab.getSnapshot().table.headers.length, 8);
    assert.deepEqual(lab.getSnapshot().table.rows.map((r) => r[0]), DICE_COUNTS.map(String));
    lab.selectThrow(99);
    assert.equal(lab.getSnapshot().throwIndex, 5);
    lab.selectThrow(0);
    assert.equal(lab.getSnapshot().throwIndex, 1);
    lab.setMode('half-life');
    const s = lab.getSnapshot();
    assert.equal(s.table.headers.length, 5);
    assert.equal(s.table.rows.length, s.maxThrow + 1);
    lab.selectThrow(0);
    assert.match(lab.getSnapshot().summaryTh, /หลังทอดครั้งที่ 0 เหลือเฉลี่ย 40\.0 ลูก/);
  },
  'no theoretical curve, expected value or 0.693 appears in any snapshot (R2-D02)'() {
    const lab = new DiceLab();
    for (const mode of ['constant', 'half-life']) {
      lab.setMode(mode);
      const s = lab.getSnapshot();
      assert.deepEqual(Object.keys(s).filter((key) => /theor|expect|ideal|curve/i.test(key)), []);
      assert.doesNotMatch(JSON.stringify(s), /ทฤษฎี|คาดหวัง|0\.693|NaN|undefined/);
    }
  },
  'unknown choices throw and change nothing'() {
    const lab = new DiceLab();
    const before = lab.getSnapshot();
    assertThrows(() => lab.setMode('theory'), RangeError);
    for (const bad of [0, 4, 7, '6', NaN]) assertThrows(() => lab.setFaces(bad), RangeError, String(bad));
    for (const bad of [0, 3, '1']) assertThrows(() => lab.setPainted(bad), RangeError, String(bad));
    assertThrows(() => lab.selectThrow(1.5), TypeError);
    assert.equal(lab.getSnapshot(), before);
  }
});

await run('SIM02 — alpha, beta and gamma rays', {
  'starts with the field into the page: α left, β right, γ straight (figure 20.7)'() {
    const s = new RadiationExplorer().getSnapshot();
    assert.deepEqual([s.view, s.field, s.selectedId], ['deflection', 'into', 'alpha']);
    assert.deepEqual(s.rays.map((r) => [r.id, r.side]), [['alpha', -1], ['beta', 1], ['gamma', 0]]);
    assert.equal(s.text.now, 'เบนไปทางซ้าย');
  },
  'turning the field round swaps α and β; γ stays straight; β always bends more'() {
    const explorer = new RadiationExplorer();
    explorer.toggleField();
    const s = explorer.getSnapshot();
    assert.deepEqual(s.rays.map((r) => r.side), [1, -1, 0]);
    const [alpha, beta, gamma] = s.rays;
    assert.ok(beta.bending > alpha.bending && alpha.bending > 0 && gamma.bending === 0);
    explorer.toggleField();
    assert.equal(explorer.getSnapshot().field, 'into');
  },
  'paper stops α, thin metal stops α and β, thick lead stops all three (figure 20.8)'() {
    const explorer = new RadiationExplorer();
    explorer.setView('penetration');
    const expected = { paper: [false, true, true], metal: [false, false, true], lead: [false, false, false] };
    for (const [barrier, passes] of Object.entries(expected)) {
      explorer.setBarrier(barrier);
      assert.deepEqual(explorer.getSnapshot().rays.map((r) => r.passes), passes, barrier);
    }
    assert.match(explorer.getSnapshot().summaryTh, /ทั้งหมด/);
  },
  'the texts are those of table 20.4'() {
    const explorer = new RadiationExplorer();
    for (const item of RADIATIONS) {
      explorer.selectRadiation(item.id);
      const { text } = explorer.getSnapshot();
      assert.equal(text.composition, item.compositionTh);
      assert.equal(text.charge, item.chargeTh);
      assert.equal(text.range, item.rangeInAirTh);
      assert.equal(text.ionisation, `${item.ionisation} เท่า`);
      assert.doesNotMatch(JSON.stringify(text), /NaN|undefined/);
    }
    explorer.selectRadiation('alpha');
    assert.equal(explorer.getSnapshot().text.mass, '4.001506 u = 6.644657 × 10⁻²⁷ kg');
  },
  'reset returns to the start; unknown choices throw and change nothing'() {
    const { drawn, options } = recorder();
    const explorer = new RadiationExplorer(options);
    explorer.setView('penetration');
    const before = explorer.getSnapshot();
    assertThrows(() => explorer.setView('energy'), RangeError);
    assertThrows(() => explorer.setBarrier('water'), RangeError);
    assertThrows(() => explorer.selectRadiation('neutron'), RangeError);
    assert.equal(explorer.getSnapshot(), before);
    explorer.reset();
    assert.equal(explorer.getSnapshot().view, 'deflection');
    assert.equal(drawn.length, 3);
  }
});

await run('INFO01 — decay curve and half-life', {
  'offers the ten isotopes of table 20.5 and element X'() {
    assert.deepEqual(DECAY_CHOICES.map((c) => c.id), [...HALF_LIVES.map((h) => h.id), ELEMENT_X_ID]);
  },
  'starts at iodine-131 after one half-life: 8 days, one half left'() {
    const s = new DecayCurveExplorer().getSnapshot();
    assert.deepEqual({ ...s.text }, { name: 'ไอโอดีน-131', halfLife: '8 วัน', lambda: '0.0866 ต่อวัน', time: '8 วัน', halfLives: '1 เท่า', ratio: '0.500' });
  },
  'at n half-lives N₀/2ⁿ is left, for every isotope'() {
    const explorer = new DecayCurveExplorer();
    for (const { id } of DECAY_CHOICES) {
      explorer.selectIsotope(id);
      for (let n = 0; n <= MAX_HALF_LIVES; n += 1) {
        explorer.setStep(n * STEPS_PER_HALF_LIFE);
        assert.equal(explorer.getSnapshot().ratio, 1 / 2 ** n, `${id} at ${n} T½`);
      }
    }
  },
  'between the marks the ratio is e^(−0.693 t/T½) and the curve never rises'() {
    const explorer = new DecayCurveExplorer();
    let last = 1.0001;
    for (let step = 0; step <= MAX_HALF_LIVES * STEPS_PER_HALF_LIFE; step += 1) {
      explorer.setStep(step);
      const { ratio } = explorer.getSnapshot();
      assert.ok(ratio < last, `step ${step}`);
      last = ratio;
      assert.ok(Math.abs(ratio - Math.exp(-0.693 * step / 10)) < 2e-4, `step ${step}`);
    }
    const { curve } = explorer.getSnapshot();
    for (let i = 1; i < curve.length; i += 1) assert.ok(curve[i].ratio < curve[i - 1].ratio);
  },
  'half-lives are printed as in table 20.5, very long ones as powers of ten'() {
    const explorer = new DecayCurveExplorer();
    const text = Object.fromEntries(HALF_LIVES.map(({ id }) => {
      explorer.selectIsotope(id);
      return [id, explorer.getSnapshot().text.halfLife];
    }));
    assert.deepEqual(text, {
      'Po-194': '0.392 วินาที', 'Rn-220': '55.6 วินาที', 'Na-24': '15 ชั่วโมง', 'I-131': '8 วัน', 'S-35': '87 วัน',
      'Co-60': '5.3 ปี', 'Cs-137': '30 ปี', 'C-14': '5730 ปี', 'U-235': '7.1 × 10⁸ ปี', 'K-40': '1.3 × 10⁹ ปี'
    });
  },
  'N, A and m share one curve; only the name of the axis changes'() {
    const explorer = new DecayCurveExplorer();
    const n = explorer.getSnapshot();
    for (const [id, ratio] of [['A', 'A/A₀'], ['m', 'm/m₀']]) {
      explorer.setQuantity(id);
      const s = explorer.getSnapshot();
      assert.equal(s.quantity.ratio, ratio);
      assert.equal(s.ratio, n.ratio);
      assert.equal(s.curve, n.curve);
    }
  },
  'element X takes a half-life of 1–20 hours and keeps the time in half-lives'() {
    const explorer = new DecayCurveExplorer();
    explorer.setCustomHalfLife(7);
    explorer.setStep(23);
    const s = explorer.getSnapshot();
    assert.equal(s.isotopeId, ELEMENT_X_ID);
    assert.deepEqual([s.text.time, s.text.halfLife], ['16.1 ชั่วโมง', '7 ชั่วโมง']);
    for (const bad of [0, 21, 2.5, '7', NaN]) assertThrows(() => explorer.setCustomHalfLife(bad), RangeError, String(bad));
    assert.equal(explorer.getSnapshot(), s);
    assert.deepEqual([ELEMENT_X_HALF_LIFE.min, ELEMENT_X_HALF_LIFE.max], [1, 20]);
  },
  'bad steps, isotopes and quantities throw and change nothing; reset returns to iodine-131'() {
    const explorer = new DecayCurveExplorer();
    explorer.selectIsotope('C-14');
    const before = explorer.getSnapshot();
    for (const bad of [-1, 51, 1.5, NaN, '3']) assertThrows(() => explorer.setStep(bad), RangeError, String(bad));
    assertThrows(() => explorer.selectIsotope('Tc-99'), RangeError);
    assertThrows(() => explorer.setQuantity('E'), RangeError);
    assert.equal(explorer.getSnapshot(), before);
    explorer.reset();
    assert.equal(explorer.getSnapshot().isotopeId, 'I-131');
  }
});

await run('Plotters — geometry (pure functions)', {
  'SIM01: the plot area is inside the canvas and ticks stay few'() {
    for (const { width, height } of SIZES) {
      const area = dicePlot.plotArea(width, height);
      assert.ok(area.left > 0 && area.right < width && area.top > 0 && area.bottom < height && area.right - area.left > 150);
    }
    for (let max = 1; max <= 200; max += 1) assert.ok(max / dicePlot.tickStep(max, 6) <= 6, String(max));
  },
  'SIM02: paths end left, right and straight ahead on the film'() {
    const frame = { centre: 200, reach: 100, top: 30 };
    assert.deepEqual(pathEnd({ side: -1, bending: 0.45 }, frame), { x: 155, y: 30 });
    assert.deepEqual(pathEnd({ side: 1, bending: 1 }, frame), { x: 300, y: 30 });
    assert.deepEqual(pathEnd({ side: 0, bending: 0 }, frame), { x: 200, y: 30 });
  },
  'INFO01: the curve lies inside the plot and a position reads back the same time'() {
    const { curve } = new DecayCurveExplorer().getSnapshot();
    for (const size of SIZES) {
      const area = decayPlot.plotArea(size.width, size.height);
      for (const point of curve) {
        const at = decayPlot.pointToCanvas(point, MAX_HALF_LIVES, area);
        assert.ok(at.x >= area.left && at.x <= area.right && at.y >= area.top && at.y <= area.bottom);
        assert.ok(Math.abs(decayPlot.halfLivesAt(size, MAX_HALF_LIVES, at.x) - point.halfLives) < 1e-9);
      }
      assert.equal(decayPlot.halfLivesAt(size, MAX_HALF_LIVES, -50), 0);
      assert.equal(decayPlot.halfLivesAt(size, MAX_HALF_LIVES, 5000), MAX_HALF_LIVES);
    }
  }
});
