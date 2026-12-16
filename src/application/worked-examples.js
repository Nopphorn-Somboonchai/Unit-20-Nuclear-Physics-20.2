/**
 * @file worked-examples.js
 * @description Application Service for the worked examples of Unit 20.2 (decay equations, activity
 * and half-life). It calls the Physics Domain and returns structured, render-ready data. No DOM,
 * Canvas, storage or rendering-engine code lives here (Architecture-Enforcement.md): every result
 * shown to the learner is computed from `src/physics/`, never hard-coded.
 *
 * Provenance (IPST Physics Book 6, chapter 20)
 *   - radium-226     = example 20.4, pp.142–143
 *   - polonium-215, iron-55, nickel-65 = example 20.5 ก, ข, ค, pp.143–144
 *   - bismuth-210    = example 20.6, p.148      - lead-214    = example 20.7, p.149
 *   - sodium-24      = example 20.8, pp.156–157 - iodine-126  = example 20.9, pp.157–158
 * The published answers are asserted in tests/physics.test.js and tests/explorer.test.js.
 */

import { AVOGADRO_EXAMPLE, CURIE_BQ, LN2 } from '../shared/constants.js';
import {
  DECAY_PARTICLES,
  activity,
  bqToCurie,
  curieToBq,
  decayConstantFromActivity,
  lambdaFromHalfLife,
  nucleiFromMass,
  remainingExp,
  remainingHalvings,
  solveUnknownInDecay,
  timeForFraction
} from '../physics/decay.js';
import { elementOf } from '../physics/element-symbols.js';
import { getHalfLife } from '../physics/radiation-data.js';
import { decayEquationLatex, nucleusLatex, quantityLatex } from './nuclide-format.js';

const X_LATEX = '{}^{A}_{Z}\\text{X}';
const signed = (value) => (value < 0 ? `(${value})` : String(value));

/** Example 20.4: alpha decay of radium-226, A, Z and the element. */
function buildRadium() {
  const parent = { A: 226, Z: 88 };
  const daughter = solveUnknownInDecay('alpha', { parent });
  const found = elementOf(daughter.Z);
  return {
    titleTh: 'การสลายให้แอลฟาของเรเดียม-226',
    problemTh: 'เรเดียม-226 สลายให้แอลฟาแล้วกลายเป็นนิวเคลียส X ตามสมการที่กำหนด ก. A และ Z มีค่าเท่าใด ข. X คือธาตุอะไร',
    given: [decayEquationLatex('alpha', nucleusLatex(parent), X_LATEX)],
    steps: [
      { labelTh: 'ผลรวมของเลขมวลก่อนและหลังการสลายเท่ากัน', latex: `${parent.A} = A + ${DECAY_PARTICLES.alpha.A} \\quad\\Rightarrow\\quad A = ${daughter.A}` },
      { labelTh: 'ผลรวมของเลขอะตอมก่อนและหลังการสลายเท่ากัน', latex: `${parent.Z} = Z + ${DECAY_PARTICLES.alpha.Z} \\quad\\Rightarrow\\quad Z = ${daughter.Z}` },
      { labelTh: `ธาตุที่มีเลขอะตอม ${daughter.Z} คือ${found.nameTh}`, latex: decayEquationLatex('alpha', nucleusLatex(parent), nucleusLatex(daughter)) }
    ],
    answer: { ...daughter, latex: `A = ${daughter.A},\\quad Z = ${daughter.Z},\\quad \\text{X} = \\text{${found.symbol}}` },
    notes: []
  };
}

/** Example 20.5: which element is X? One builder for the three decays. */
function buildWhichElement({ kind, parent, daughter, titleTh, noteTh }) {
  const isParentUnknown = parent === undefined;
  const unknown = solveUnknownInDecay(kind, isParentUnknown ? { daughter } : { parent });
  const found = elementOf(unknown.Z);
  const particle = DECAY_PARTICLES[kind];
  const excited = kind === 'gamma';
  const known = parent ?? daughter;
  const equation = isParentUnknown
    ? (x) => decayEquationLatex(kind, x, nucleusLatex(daughter))
    : (x) => decayEquationLatex(kind, nucleusLatex(parent), x);
  const balance = (letter) => (isParentUnknown
    ? `${letter} = ${known[letter]} + ${signed(particle[letter])}`
    : `${known[letter]} = ${letter} + ${signed(particle[letter])}`);
  const symbol = `\\text{${found.symbol}}${excited ? '^{*}' : ''}`;
  return {
    titleTh,
    problemTh: 'จากการสลายต่อไปนี้ X คือธาตุอะไร',
    given: [equation('\\text{X}')],
    steps: [
      { labelTh: 'เขียนสมการการสลายโดยระบุเลขมวล A และเลขอะตอม Z ของ X', latex: equation(`${X_LATEX}`) },
      { labelTh: 'ผลรวมของเลขอะตอมก่อนและหลังการสลายเท่ากัน', latex: `${balance('Z')} \\quad\\Rightarrow\\quad Z = ${unknown.Z}` },
      { labelTh: 'ผลรวมของเลขมวลก่อนและหลังการสลายเท่ากัน', latex: `${balance('A')} \\quad\\Rightarrow\\quad A = ${unknown.A}` }
    ],
    answer: { ...unknown, latex: `Z = ${unknown.Z} \\quad\\Rightarrow\\quad \\text{X} = ${symbol}` },
    notes: [{ kind: 'info', textTh: noteTh }]
  };
}

/** Example 20.6: activity of bismuth-210 in kBq and mCi. */
function buildBismuth() {
  const lambda = 1.6e-6;
  const nuclei = 2.5e12;
  const becquerels = activity(lambda, nuclei);
  const curies = bqToCurie(becquerels);
  return {
    titleTh: 'กัมมันตภาพของบิสมัท-210',
    problemTh:
      'บิสมัท-210 มีค่าคงตัวการสลาย 1.6 × 10⁻⁶ ต่อวินาที และสลายให้บีตาลบ ถ้าในขณะหนึ่งมีบิสมัท-210 จำนวน 2.5 × 10¹² นิวเคลียส ' +
      'จงหากัมมันตภาพ ณ เวลานั้น ในหน่วยกิโลเบ็กเคอเรลและมิลลิคูรี',
    given: [
      `\\lambda = ${quantityLatex(lambda, 2, '\\text{s}^{-1}')}`,
      `N = ${quantityLatex(nuclei, 2)}`,
      `1\\ \\text{Ci} = ${quantityLatex(CURIE_BQ, 2, '\\text{Bq}')}`
    ],
    steps: [
      {
        labelTh: 'หากัมมันตภาพจากสมการ (20.8)',
        latex: `A = \\lambda N = (${quantityLatex(lambda, 2, '\\text{s}^{-1}')})(${quantityLatex(nuclei, 2)}) = ${quantityLatex(becquerels, 2, '\\text{Bq}')}`
      },
      { labelTh: 'เปลี่ยนเป็นกิโลเบ็กเคอเรล', latex: `A = ${(becquerels / 1e6).toFixed(1)} \\times 10^{3}\\ \\text{kBq}` },
      {
        labelTh: 'เปลี่ยนเป็นคูรี แล้วเปลี่ยนเป็นมิลลิคูรี',
        latex:
          `A = \\dfrac{${quantityLatex(becquerels, 2, '\\text{Bq}')}}{${quantityLatex(CURIE_BQ, 2, '\\text{Bq/Ci}')}} = ` +
          `${quantityLatex(curies, 3, '\\text{Ci}')} \\approx ${quantityLatex(curies * 1000, 2, '\\text{mCi}')}`
      }
    ],
    answer: {
      becquerels,
      millicuries: curies * 1000,
      latex: `A = ${(becquerels / 1e6).toFixed(1)} \\times 10^{3}\\ \\text{kBq} \\approx ${quantityLatex(curies * 1000, 2, '\\text{mCi}')}`
    },
    notes: []
  };
}

/** Example 20.7: decay constant of lead-214 from its mass and activity. */
function buildLead() {
  const massKg = 3e-14;
  const molarMassKg = 214e-3;
  const nuclei = nucleiFromMass(massKg, molarMassKg, AVOGADRO_EXAMPLE);
  const becquerels = curieToBq(1e-3);
  const lambda = decayConstantFromActivity(becquerels, nuclei);
  return {
    titleTh: 'ค่าคงตัวการสลายของตะกั่ว-214',
    problemTh: 'ตะกั่ว-214 ปริมาณ 3 × 10⁻¹⁴ กิโลกรัม มีกัมมันตภาพ 1 มิลลิคูรี จงหาค่าคงตัวการสลาย กำหนดให้ตะกั่ว-214 1 โมล มีมวล 214 กรัม',
    given: [
      `m = ${quantityLatex(massKg, 1, '\\text{kg}')}`,
      'A = 1\\ \\text{mCi}',
      'M = 214\\ \\text{g/mol}',
      `N_{\\text{A}} = ${quantityLatex(AVOGADRO_EXAMPLE, 5, '\\text{mol}^{-1}')}`
    ],
    steps: [
      {
        labelTh: 'หาจำนวนนิวเคลียสจากมวล',
        latex: `N = \\dfrac{(${quantityLatex(AVOGADRO_EXAMPLE, 5)})(${quantityLatex(massKg, 1, '\\text{kg}')})}{214 \\times 10^{-3}\\ \\text{kg}} = ${quantityLatex(nuclei, 3)}`
      },
      { labelTh: 'เปลี่ยนหน่วยกัมมันตภาพเป็นเบ็กเคอเรล', latex: `A = 1\\ \\text{mCi} = ${quantityLatex(becquerels, 2, '\\text{Bq}')}` },
      {
        labelTh: 'หาค่าคงตัวการสลายจากสมการ (20.8)',
        latex: `\\lambda = \\dfrac{A}{N} = \\dfrac{${quantityLatex(becquerels, 2, '\\text{s}^{-1}')}}{${quantityLatex(nuclei, 3)}} = ${quantityLatex(lambda, 3, '\\text{s}^{-1}')}`
      }
    ],
    answer: { nuclei, lambda, latex: `\\lambda = ${quantityLatex(lambda, 3, '\\text{s}^{-1}')}` },
    notes: []
  };
}

/** Example 20.8: sodium-24, decay constant and the amount left after 75 hours. */
function buildSodium() {
  const item = getHalfLife('Na-24');
  const time = 75;
  const lambda = lambdaFromHalfLife(item.halfLife);
  const ratio = remainingExp(1, lambda, time);
  const halvings = time / item.halfLife;
  const ratioHalvings = remainingHalvings(1, halvings);
  return {
    titleTh: 'ปริมาณโซเดียม-24 ที่เหลือเมื่อเวลาผ่านไป 75 ชั่วโมง',
    problemTh:
      'จากตาราง 20.5 ก. ค่าคงตัวการสลายของโซเดียม-24 เท่ากับเท่าใด ข. เมื่อเวลาผ่านไป 75 ชั่วโมง จะเหลือโซเดียม-24 เป็นกี่เท่าของค่าเริ่มต้น',
    given: [`T_{\\frac{1}{2}} = ${item.halfLife}\\ \\text{h}`, `t = ${time}\\ \\text{h}`, 'e^{3.465} = 31.98'],
    steps: [
      {
        labelTh: 'ก. หาค่าคงตัวการสลายจากสมการ (20.10b)',
        latex: `\\lambda = \\dfrac{${LN2}}{T_{\\frac{1}{2}}} = \\dfrac{${LN2}}{${item.halfLife}\\ \\text{h}} = ${quantityLatex(lambda, 3, '\\text{h}^{-1}')}`
      },
      {
        labelTh: 'ข. หาจำนวนนิวเคลียสที่เหลือจากสมการ (20.9a)',
        latex:
          `\\begin{aligned} N &= N_0 e^{-\\lambda t} = N_0 e^{-(${quantityLatex(lambda, 3, '\\text{h}^{-1}')})(${time}\\ \\text{h})} \\\\ ` +
          `&= N_0\\left(\\dfrac{1}{e^{3.465}}\\right) = (${quantityLatex(ratio, 3)})N_0 \\end{aligned}`
      },
      { labelTh: 'อีกวิธี: 75 ชั่วโมงเป็นจำนวนเต็มเท่าของครึ่งชีวิต', latex: `${time}\\ \\text{h} = n(${item.halfLife}\\ \\text{h}) \\quad\\Rightarrow\\quad n = ${halvings}` },
      { labelTh: 'แทนค่าในสมการของจำนวนเต็มเท่าของครึ่งชีวิต', latex: `N = \\dfrac{N_0}{2^n} = \\dfrac{N_0}{2^{${halvings}}} = (${ratioHalvings})N_0` }
    ],
    answer: {
      lambda,
      ratio,
      ratioHalvings,
      latex: `\\lambda = ${quantityLatex(lambda, 3, '\\text{h}^{-1}')},\\quad N \\approx ${ratioHalvings.toFixed(2)}\\,N_0`
    },
    notes: [
      { kind: 'info', textTh: 'หนังสือเรียนเขียนค่าคงตัวการสลายในบรรทัดคำตอบเป็น 0.05 ต่อชั่วโมง ซึ่งเป็นค่าที่ปัดจาก 0.0462 ต่อชั่วโมง' },
      { kind: 'info', textTh: 'สองวิธีให้ผลตรงกัน: 0.03125 เมื่อปัดเป็นเลขนัยสำคัญ 3 ตัวได้ 0.0313' }
    ]
  };
}

/** Example 20.9: iodine-126, time and remaining mass. */
function buildIodine() {
  const halfLife = 13.3;
  const initial = 10;
  const left = 2.5;
  const time = 20;
  const { halvings, time: needed } = timeForFraction(halfLife, left / initial);
  const lambda = lambdaFromHalfLife(halfLife);
  const exponent = lambda * time;
  const mass = remainingExp(initial, lambda, time);
  return {
    titleTh: 'เวลาและมวลที่เหลือของไอโอดีน-126',
    problemTh:
      'ไอโอดีน-126 มีครึ่งชีวิต 13.3 วัน ถ้าในขณะหนึ่งมีมวล 10 กรัม จงหาว่า ก. ต้องใช้เวลานานเท่าใด จึงจะเหลือ 2.5 กรัม ' +
      'ข. ถ้าเวลาผ่านไป 20 วัน จะเหลืออยู่กี่กรัม',
    given: [`T_{\\frac{1}{2}} = ${halfLife}\\ \\text{day}`, `m_0 = ${initial}\\ \\text{g}`],
    steps: [
      { labelTh: 'ก. เขียนมวลที่เหลือในรูป m₀/2ⁿ', latex: `${left}\\ \\text{g} = \\dfrac{${initial}\\ \\text{g}}{${initial / left}} = \\dfrac{${initial}\\ \\text{g}}{2^{${halvings}}} \\quad\\Rightarrow\\quad n = ${halvings}` },
      { labelTh: 'เวลาที่ใช้เท่ากับ n เท่าของครึ่งชีวิต', latex: `t = nT_{\\frac{1}{2}} = ${halvings}(${halfLife}\\ \\text{day}) = ${quantityLatex(needed, 3, '\\text{day}')}` },
      { labelTh: 'ข. หาค่าคงตัวการสลายจากสมการ (20.10b)', latex: `\\lambda = \\dfrac{${LN2}}{${halfLife}\\ \\text{day}} = ${quantityLatex(lambda, 3, '\\text{day}^{-1}')}` },
      {
        labelTh: 'หามวลที่เหลือจากสมการ (20.9c)',
        latex:
          `\\begin{aligned} m &= m_0 e^{-\\lambda t} = (${initial}\\ \\text{g})e^{-(${quantityLatex(lambda, 3, '\\text{day}^{-1}')})(${time}\\ \\text{day})} \\\\ ` +
          `&= (${initial}\\ \\text{g})e^{-${exponent.toFixed(3)}} = ${quantityLatex(mass, 3, '\\text{g}')} \\end{aligned}`
      }
    ],
    answer: {
      time: needed,
      lambda,
      mass,
      latex: `t = ${quantityLatex(needed, 3, '\\text{day}')},\\quad m \\approx ${quantityLatex(mass, 3, '\\text{g}')}`
    },
    notes: [
      {
        kind: 'info',
        textTh:
          'หนังสือเรียนเขียนขั้นกลางเป็น e⁻¹·⁰ และ 10/e ซึ่งให้ค่า 3.68 กรัม แต่คำตอบ 3.53 กรัมในหนังสือถูกต้อง ' +
          'ที่นี่จึงแสดงเลขชี้กำลัง 1.042 โดยไม่ปัด'
      }
    ]
  };
}

const EXAMPLES = new Map([
  ['radium-226', buildRadium],
  ['polonium-215', () => buildWhichElement({
    kind: 'alpha', parent: { A: 215, Z: 84 }, titleTh: 'นิวเคลียสลูกของพอโลเนียม-215',
    noteTh: 'ธาตุที่มีเลขอะตอม 82 คือตะกั่ว'
  })],
  ['iron-55', () => buildWhichElement({
    kind: 'betaPlus', daughter: { A: 55, Z: 26 }, titleTh: 'นิวเคลียสแม่ของเหล็ก-55',
    noteTh: 'ธาตุที่มีเลขอะตอม 27 คือโคบอลต์'
  })],
  ['nickel-65', () => buildWhichElement({
    kind: 'gamma', daughter: { A: 65, Z: 28 }, titleTh: 'นิวเคลียสแม่ของนิกเกิล-65',
    noteTh: 'X คือนิกเกิลที่นิวเคลียสอยู่ในสถานะกระตุ้น จึงเขียนเครื่องหมาย * กำกับ'
  })],
  ['bismuth-210', buildBismuth],
  ['lead-214', buildLead],
  ['sodium-24', buildSodium],
  ['iodine-126', buildIodine]
]);

/** @returns {string[]} The ids of the registered examples, in lesson order. */
export function listWorkedExampleIds() {
  return [...EXAMPLES.keys()];
}

/**
 * Build one worked example.
 * @param {string} id - One of `listWorkedExampleIds()`.
 * @returns {{ id: string, titleTh: string, problemTh: string, given: string[],
 *             steps: { labelTh: string, latex: string }[],
 *             answer: { latex: string }, notes: { kind: string, textTh: string }[] }}
 * @throws {RangeError} For an unknown id.
 */
export function buildWorkedExample(id) {
  const build = EXAMPLES.get(id);
  if (!build) throw new RangeError(`Unknown worked example: "${id}"`);
  return { id, ...build() };
}
