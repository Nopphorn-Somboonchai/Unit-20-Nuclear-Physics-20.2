/**
 * @file activities.test.js
 * @description Tests for SIM01A (activity 20.1) and SIM01B (activity 20.2) without a browser: sets of
 * throws per learner, the six steps, checking of counts and calculations, and the teacher mode.
 * Every expected number is recalculated here from the thrown dice. The real teacher passcode is
 * written nowhere in the repository: these tests make a hash of their own.
 * Run with: node tests/activities.test.js
 */

import { createHash } from 'node:crypto';

import { run, assert, assertThrows } from './helpers/harness.js';
import { ACTIVITY_20_1, ACTIVITY_20_2, MIN_ANSWER_LENGTH } from '../src/application/activity-content.js';
import { ConstantActivity, RATIO_TOLERANCE } from '../src/application/constant-activity.js';
import { MAX_SET, runConstantActivity, runHalfLifeActivity } from '../src/application/dice-lab.js';
import { HalfLifeActivity } from '../src/application/half-life-activity.js';
import { DEMO_SETS, ROLLS, ROOMS, STUDENT_SETS, isTeacherPasscode, nextDemoSet, parseIdentity, setNumberFor } from '../src/application/lab-access.js';
import { APP_CONFIG } from '../src/shared/config.js';
import { sha256Hex } from '../src/utils/sha256.js';

const LEARNER = { room: 3, roll: 17 };
const SET = setNumberFor(LEARNER);
const ANSWER = 'ก'.repeat(MIN_ANSWER_LENGTH);
const done = (activity) => activity.getSnapshot().steps.map((step) => step.done);
const completed = (activity) => activity.getSnapshot().progress.completed;

function everyLearner(visit) {
  for (let room = ROOMS.min; room <= ROOMS.max; room += 1) {
    for (let roll = ROLLS.min; roll <= ROLLS.max; roll += 1) visit({ room, roll });
  }
}

/** Counted on the dice themselves, not taken from the service. */
const paintedIn = (faces, painted) => faces.filter((face) => face < painted).length;

function playRow(activity, index) {
  const row = runConstantActivity({ faces: 6, painted: 1, setNumber: SET })[index];
  activity.loadBox(String(row.dice));
  for (const faces of row.diceUp) {
    activity.throwDice();
    activity.record(String(paintedIn(faces, 1)));
  }
  const sum = row.diceUp.reduce((all, faces) => all + paintedIn(faces, 1), 0);
  return { mean: sum / 5, ratio: sum / 5 / row.dice };
}

/** Throws all rounds of a part and gives the means and readings, worked out here from the dice. */
function playPart(activity, painted) {
  const { diceUp } = runHalfLifeActivity({ faces: 6, painted, setNumber: SET });
  activity.loadBox(String(painted));
  let guard = 0;
  while (activity.getSnapshot().canThrow) {
    activity.throwDice();
    const { entryTh, tray } = activity.getSnapshot();
    if (entryTh) activity.record(String(tray.diceUp.length - paintedIn(tray.diceUp, painted)));
    guard += 1;
    assert.ok(guard < 100, 'the throws come to an end');
  }
  const { length } = activity.getSnapshot().table.rows;
  const rounds = diceUp.map((throws) => {
    const left = [40];
    for (const faces of throws) left.push(faces.length - paintedIn(faces, painted));
    while (left.length < length) left.push(0);
    return left;
  });
  const means = Array.from({ length }, (_, k) => (rounds[0][k] + rounds[1][k] + rounds[2][k]) / 3);
  const readAt = (level) => {
    const k = means.findIndex((value) => value <= level);
    return k - 1 + (means[k - 1] - level) / (means[k - 1] - means[k]);
  };
  return { means, readings: [20, 10, 5].map(readAt) };
}

await run('Who works on which set', {
  'the 800 learners get 800 different sets, none of them a demonstration set'() {
    const sets = new Set();
    everyLearner((who) => sets.add(setNumberFor(who)));
    assert.deepEqual([sets.size, Math.min(...sets), Math.max(...sets), STUDENT_SETS], [800, 1, 800, 800]);
    assert.ok(DEMO_SETS.min > 800 && DEMO_SETS.max === MAX_SET);
  },
  'the 800 learners really have different results in both activities'() {
    const [first, second] = [new Set(), new Set()];
    everyLearner((who) => {
      const setNumber = setNumberFor(who);
      first.add(JSON.stringify(runConstantActivity({ faces: 6, painted: 1, setNumber }).map((row) => row.throws)));
      second.add(JSON.stringify(runHalfLifeActivity({ faces: 6, painted: 1, setNumber }).rounds));
    });
    assert.deepEqual([first.size, second.size], [800, 800]);
  },
  'rooms and student numbers outside the range are refused'() {
    assert.deepEqual(parseIdentity('3', ' 17 '), { ok: true, ...LEARNER });
    const wrong = [['', '1', 'room'], ['21', '1', 'room'], ['0', '1', 'room'], ['1.5', '1', 'room'], ['1', '41', 'roll'], ['1', 'x', 'roll']];
    for (const [room, roll, field] of wrong) {
      const result = parseIdentity(room, roll);
      assert.deepEqual([result.ok, result.field], [false, field], `${room}|${roll}`);
      assert.ok(result.messageTh.length > 10);
    }
    assertThrows(() => setNumberFor({ room: 21, roll: 1 }), RangeError);
    assertThrows(() => setNumberFor({ room: 1, roll: 0 }), RangeError);
  },
  'demonstration sets go round from the first to the last'() {
    assert.equal(nextDemoSet(5), DEMO_SETS.min);
    assert.equal(nextDemoSet(DEMO_SETS.min), DEMO_SETS.min + 1);
    assert.equal(nextDemoSet(DEMO_SETS.max), DEMO_SETS.min);
  }
});

await run('Teacher passcode', {
  'sha256 agrees with Node for short, long and Thai text'() {
    for (const text of ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'ลูกบาศก์'.repeat(40)]) {
      assert.equal(sha256Hex(text), createHash('sha256').update(text).digest('hex'), `${text.length} characters`);
    }
  },
  'only the right passcode is accepted'() {
    const hash = createHash('sha256').update(`${APP_CONFIG.projectName}:for-tests`).digest('hex');
    assert.equal(isTeacherPasscode('for-tests', hash), true);
    for (const wrong of ['', 'For-tests', 'for-test', null, undefined, 5]) assert.equal(isTeacherPasscode(wrong, hash), false, String(wrong));
    assert.equal(isTeacherPasscode('for-tests'), false, 'the passcode of the tests does not open the page');
    assert.match(APP_CONFIG.diceLab.teacherPasscodeHash, /^[0-9a-f]{64}$/);
  }
});

await run('SIM01A — activity 20.1', {
  'nothing can be done before room and student number are given'() {
    const activity = new ConstantActivity();
    activity.loadBox('30');
    activity.throwDice();
    activity.record('5');
    const s = activity.getSnapshot();
    assert.deepEqual([s.started, s.progress.completed, s.canThrow, s.entryTh], [false, 0, false, null]);
    assert.ok(s.boxes.every((box) => !box.enabled));
  },
  'the six steps are finished one after the other, up to 100%'() {
    const activity = new ConstantActivity();
    activity.start(LEARNER);
    activity.loadBox('30');
    assert.deepEqual(done(activity), [true, false, false, false, false, false]);
    const first = playRow(activity, 0);
    assert.equal(completed(activity), 2);
    activity.submitForm('row', [String(first.mean), '']);
    assert.equal(completed(activity), 3, 'the mean alone finishes step 3');
    activity.submitForm('row', ['', first.ratio.toFixed(3)]);
    assert.equal(completed(activity), 4);
    for (const index of [1, 2]) {
      const { mean, ratio } = playRow(activity, index);
      activity.submitForm('row', [String(mean), ratio.toFixed(3)]);
    }
    assert.equal(completed(activity), 5);
    [0, 1, 2].forEach((i) => activity.setAnswer(i, ANSWER));
    assert.deepEqual({ ...activity.getSnapshot().progress }, { completed: 6, total: 6, percent: 100 });
    assert.ok(activity.getSnapshot().table.rows.every((row) => !row.includes('–')));
  },
  'the boxes open in the order 30, 40, 50'() {
    const activity = new ConstantActivity();
    activity.start(LEARNER);
    activity.loadBox('50');
    assert.equal(activity.getSnapshot().canThrow, false);
    assert.deepEqual(activity.getSnapshot().boxes.map((box) => box.enabled), [true, false, false]);
    assertThrows(() => activity.loadBox('60'), RangeError);
  },
  'a wrong count is not recorded; the second one marks the painted dice without telling the number'() {
    const activity = new ConstantActivity();
    activity.start(LEARNER);
    activity.loadBox('30');
    activity.throwDice();
    const right = paintedIn(activity.getSnapshot().tray.diceUp, 1);
    for (const [text, marked] of [['abc', false], ['-1', false], [String(right + 1), false], [String(right + 1), true]]) {
      activity.record(text);
      const s = activity.getSnapshot();
      assert.deepEqual([s.feedback.kind, s.tray.highlight, s.table.rows[0][1]], ['error', marked, '–'], text);
      assert.doesNotMatch(s.feedback.textTh, /\d/);
    }
    activity.throwDice();
    assert.ok(activity.getSnapshot().entryTh, 'the next throw waits for the record');
    activity.record(String(right));
    assert.equal(activity.getSnapshot().table.rows[0][1], String(right));
  },
  'the ratio may be rounded to two places, for every learner; a wrong mean or ratio is refused'() {
    everyLearner((who) => {
      for (const { ratio, mean } of runConstantActivity({ faces: 6, painted: 1, setNumber: setNumberFor(who) })) {
        assert.ok(Math.abs(Number(ratio.toFixed(2)) - ratio) <= RATIO_TOLERANCE + 1e-9);
        assert.ok(Math.abs(Number(mean.toFixed(1)) - mean) < 1e-9, 'a mean of five counts has one decimal place');
      }
    });
    const activity = new ConstantActivity();
    activity.start(LEARNER);
    const { mean, ratio } = playRow(activity, 0);
    activity.submitForm('row', [(mean + 0.1).toFixed(1), (ratio + 0.01).toFixed(3)]);
    assert.deepEqual([activity.getSnapshot().feedback.kind, completed(activity)], ['error', 2]);
    activity.submitForm('row', [String(mean), ratio.toFixed(2)]);
    assert.equal(completed(activity), 4);
  },
  'a model answer opens only after the experiment and an answer of at least 15 characters'() {
    const activity = new ConstantActivity();
    activity.start(LEARNER);
    activity.setAnswer(0, ANSWER);
    activity.toggleModelAnswer(0);
    assert.equal(activity.getSnapshot().answers[0].modelTh, null, 'before the experiment');
    for (const index of [0, 1, 2]) {
      const { mean, ratio } = playRow(activity, index);
      activity.submitForm('row', [String(mean), ratio.toFixed(3)]);
    }
    activity.setAnswer(0, `  ${ANSWER.slice(1)}  `);
    activity.toggleModelAnswer(0);
    assert.equal(activity.getSnapshot().answers[0].modelTh, null, '14 characters');
    activity.setAnswer(0, ANSWER);
    activity.toggleModelAnswer(0);
    assert.equal(activity.getSnapshot().answers[0].modelTh, ACTIVITY_20_1.questions[0].modelTh);
  },
  'there is no graph in activity 20.1'() {
    const activity = new ConstantActivity({ demo: true });
    activity.demoGoTo(6);
    assert.equal(activity.getSnapshot().graph, null);
    assert.doesNotMatch(JSON.stringify(ACTIVITY_20_1), /กราฟ/);
  }
});

await run('SIM01B — activity 20.2', {
  'the six steps are finished one after the other, up to 100%'() {
    const activity = new HalfLifeActivity();
    activity.start(LEARNER);
    activity.loadBox('2');
    assert.equal(completed(activity), 0, 'part 2 waits for part 1');
    const hasGraph = (painted) => (activity.getSnapshot().graph?.series ?? []).some((series) => series.id === String(painted));
    for (const [painted, stepsBefore, stepsAfter] of [[1, 2, 4], [2, 4, 5]]) {
      const { means, readings } = playPart(activity, painted);
      assert.equal(completed(activity), stepsBefore, `part ${painted} thrown`);
      activity.submitForm('means', [1, 2, 3].map((k) => means[k].toFixed(1)));
      assert.deepEqual(activity.getSnapshot().table.rows.map((row) => row[4]), means.map((mean) => mean.toFixed(1)));
      assert.equal(hasGraph(painted), false, 'no graph before the learner has read their own');
      activity.submitForm('readings', readings.map((t) => (t + 0.9).toFixed(2)));
      assert.equal(hasGraph(painted), true);
      assert.equal(completed(activity), stepsAfter, `part ${painted} read`);
    }
    [0, 1, 2].forEach((i) => activity.setAnswer(i, ANSWER));
    assert.equal(activity.getSnapshot().progress.percent, 100);
  },
  'the learner counts the dice that are left in round 1 only; every throw is made one at a time'() {
    const activity = new HalfLifeActivity();
    activity.start(LEARNER);
    activity.loadBox('1');
    activity.throwDice();
    const { tray, entryTh } = activity.getSnapshot();
    const out = paintedIn(tray.diceUp, 1);
    assert.ok(entryTh);
    activity.record(String(out));
    assert.match(activity.getSnapshot().feedback.textTh, /จำนวนลูกที่คัดออก/);
    activity.record(String(40 - out));
    assert.equal(activity.getSnapshot().table.rows[1][1], String(40 - out));
    while (activity.getSnapshot().table.rows.at(-1)[1] === '–') {
      activity.throwDice();
      const { diceUp } = activity.getSnapshot().tray;
      activity.record(String(diceUp.length - paintedIn(diceUp, 1)));
    }
    activity.throwDice();
    assert.equal(activity.getSnapshot().entryTh, null, 'round 2 is recorded by the page');
    assert.notEqual(activity.getSnapshot().table.rows[1][2], '–');
    assert.equal(activity.getSnapshot().table.rows[2][2], '–');
  },
  'means more than 0.05 and readings more than one throw away are refused'() {
    const activity = new HalfLifeActivity();
    activity.start(LEARNER);
    const { means, readings } = playPart(activity, 1);
    activity.submitForm('readings', readings.map(String));
    assert.equal(completed(activity), 2, 'readings wait for the means');
    activity.submitForm('means', [1, 2, 3].map((k) => String(means[k] + 0.06)));
    assert.equal(completed(activity), 2);
    activity.submitForm('means', [1, 2, 3].map((k) => means[k].toFixed(2)));
    assert.equal(completed(activity), 3);
    activity.submitForm('readings', [String(readings[0] + 1.01), String(readings[1]), String(readings[2])]);
    assert.equal(activity.getSnapshot().feedback.textTh, 'ค่าที่อ่านเมื่อเหลือ 20 ลูก ยังไม่ถูก ตรวจอีกครั้ง');
    activity.submitForm('readings', [String(readings[0] - 1), '', '']);
    assert.equal(completed(activity), 4, 'right readings are kept');
  },
  'every learner can read all three levels in both parts'() {
    everyLearner((who) => {
      for (const painted of [1, 2]) {
        const { readings } = runHalfLifeActivity({ faces: 6, painted, setNumber: setNumberFor(who) });
        assert.ok(readings.length === 3 && readings.every((reading) => Number.isFinite(reading.throws)), JSON.stringify(who));
      }
    });
  }
});

await run('Teacher mode', {
  'the demonstration methods refuse a learner'() {
    for (const activity of [new ConstantActivity(), new HalfLifeActivity()]) {
      activity.start(LEARNER);
      activity.loadBox(activity instanceof ConstantActivity ? '30' : '1');
      for (const call of ['demoShowCount', 'demoRecord', 'demoFinishThrows', 'demoNextLine']) assertThrows(() => activity[call](), Error, call);
      assertThrows(() => activity.demoGoTo(6), Error);
      assertThrows(() => activity.demoOpen(801, ''), Error);
      assert.equal(completed(activity), 1);
    }
  },
  'every step can be opened directly, forwards and backwards'() {
    for (const Activity of [ConstantActivity, HalfLifeActivity]) {
      const activity = new Activity({ demo: true });
      for (const step of [1, 2, 3, 4, 5, 6, 3, 1]) {
        activity.demoGoTo(step);
        assert.equal(activity.getSnapshot().steps.findIndex((s) => s.current) + 1, step, `${Activity.name} step ${step}`);
      }
      assertThrows(() => activity.demoGoTo(7), RangeError);
    }
  },
  'the calculation and the graph appear one line, one point and one reading at a time'() {
    const a = new ConstantActivity({ demo: true });
    a.demoOpen(SET, 'ห้อง 3 เลขที่ 17');
    a.loadBox('30');
    a.demoFinishThrows();
    const { throws, mean, ratio } = runConstantActivity({ faces: 6, painted: 1, setNumber: SET })[0];
    for (const expected of [throws.join(' + '), mean.toFixed(1), ratio.toFixed(3)]) {
      a.demoNextLine();
      assert.ok(a.getSnapshot().demoLines.at(-1).includes(expected), expected);
    }
    assert.equal(a.getSnapshot().demoNextTh, null);

    const b = new HalfLifeActivity({ demo: true });
    b.loadBox('1');
    for (let round = 0; round < 3; round += 1) b.demoFinishThrows();
    b.demoAllLines();
    assert.deepEqual([b.getSnapshot().demoLines.length, b.getSnapshot().graph], [3, null]);
    b.demoNextLine();
    b.demoNextLine();
    assert.equal(b.getSnapshot().graph.series[0].means.length, 2);
    b.demoAllLines();
    assert.equal(b.getSnapshot().graph.series[0].means.length, b.getSnapshot().table.rows.length);
    b.demoNextLine();
    assert.equal(b.getSnapshot().graph.series[0].readings.length, 1);
  },
  'the set of a learner shows that learner’s own results, and model answers open at once'() {
    const learner = new ConstantActivity();
    learner.start(LEARNER);
    const { mean, ratio } = playRow(learner, 0);
    learner.submitForm('row', [String(mean), ratio.toFixed(3)]);
    const teacher = new ConstantActivity({ demo: true });
    teacher.demoOpen(SET, 'ห้อง 3 เลขที่ 17');
    teacher.demoGoTo(6);
    assert.deepEqual(teacher.getSnapshot().table.rows[0], learner.getSnapshot().table.rows[0]);
    teacher.toggleModelAnswer(2);
    assert.equal(teacher.getSnapshot().answers[2].modelTh, ACTIVITY_20_1.questions[2].modelTh);
  },
  'nothing theoretical is shown, not even to the teacher (R2-D02)'() {
    for (const Activity of [ConstantActivity, HalfLifeActivity]) {
      const activity = new Activity({ demo: true });
      for (let step = 1; step <= 6; step += 1) {
        activity.demoGoTo(step);
        // The questions themselves are the textbook's and may ask about mathematical probability.
        const { answers, ...rest } = activity.getSnapshot();
        assert.equal(answers.length, 3);
        assert.doesNotMatch(JSON.stringify(rest), /ทฤษฎี|คาดหวัง|0\.693|1\/6|NaN|undefined/);
      }
    }
  },
  'both activities have six steps and three questions'() {
    for (const { steps, questions } of [ACTIVITY_20_1, ACTIVITY_20_2]) assert.deepEqual([steps.length, questions.length], [6, 3]);
  }
});
