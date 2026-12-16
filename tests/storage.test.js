/**
 * @file storage.test.js
 * @description Tests for the localStorage adapter and its namespace isolation. Uses an in-memory
 * fake of `localStorage`; the fake throws if `clear()` is ever called, because the adapter must
 * never wipe unrelated data (Units 20.1 and 19.3 share the same origin on GitHub Pages).
 */

import { run, assert } from './helpers/harness.js';
import { APP_CONFIG, STORAGE_NAMESPACE } from '../src/shared/config.js';
import { LocalStorageAdapter } from '../src/adapters/storage/local-storage.js';

class FakeLocalStorage {
  constructor() {
    this.map = new Map();
    this.failWrites = false;
    this.calls = [];
  }
  getItem(key) {
    this.calls.push(['getItem', key]);
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    this.calls.push(['setItem', key]);
    if (this.failWrites) throw new Error('QuotaExceededError');
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.calls.push(['removeItem', key]);
    this.map.delete(key);
  }
  clear() {
    throw new Error('localStorage.clear() must never be called by the adapter');
  }
}

const UNRELATED = Object.freeze({
  u20_1_exam_latest_result: '{"score":7,"from":"unit-20.1"}',
  u20_1_exam_active_session: '{"session":"unit-20.1"}',
  u20_1_user_prefs: '{"theme":"y"}',
  u19_3_exam_latest_result: '{"score":9,"from":"unit-19.3"}',
  u19_3_exam_active_session: '{"session":"other"}',
  u19_3_user_prefs: '{"theme":"x"}',
  'some.other.app': 'keep-me'
});

function install({ seedUnrelated = true } = {}) {
  const fake = new FakeLocalStorage();
  if (seedUnrelated) {
    for (const [key, value] of Object.entries(UNRELATED)) fake.map.set(key, value);
  }
  globalThis.localStorage = fake;
  return fake;
}

function assertUnrelatedIntact(fake) {
  for (const [key, value] of Object.entries(UNRELATED)) {
    assert.equal(fake.map.get(key), value, `unrelated key "${key}" must be untouched`);
  }
}

const originalWarn = console.warn;
function silenceWarnings() {
  console.warn = () => {};
}
function restoreWarnings() {
  console.warn = originalWarn;
}

await run('Storage — namespace isolation (u20_2_)', {
  'namespace is u20_2_ and differs from the namespaces of Units 20.1 and 19.3'() {
    assert.equal(STORAGE_NAMESPACE, 'u20_2_');
  },
  'every storage key starts with the namespace and keys are unique'() {
    const keys = Object.values(APP_CONFIG.storageKeys);
    assert.equal(keys.length, 3);
    for (const key of keys) {
      assert.ok(key.startsWith(STORAGE_NAMESPACE), `${key} must be namespaced`);
      assert.ok(!/u20_1_|u19_/.test(key), `${key} must not reference another unit`);
    }
    assert.equal(new Set(keys).size, keys.length, 'keys must be unique');
  },
  'saving and clearing touch only u20_2_ keys and leave 20.1 / 19.3 / other data intact'() {
    const fake = install();
    LocalStorageAdapter.saveExamResult({ score: 8 });
    LocalStorageAdapter.saveExamSession({ q: 1 });
    LocalStorageAdapter.saveUserPreferences({ a: 1 });
    LocalStorageAdapter.clearExamResult();
    LocalStorageAdapter.clearExamSession();

    const touched = fake.calls.filter(([op]) => op !== 'getItem').map(([, key]) => key);
    assert.ok(touched.length > 0);
    for (const key of touched) {
      assert.ok(key.startsWith('u20_2_'), `adapter wrote/removed "${key}" outside its namespace`);
    }
    assertUnrelatedIntact(fake);
  },
  'adapter never calls localStorage.clear()'() {
    install();
    // clear() on the fake throws; every adapter method must complete without invoking it.
    assert.equal(LocalStorageAdapter.clearExamResult(), true);
    assert.equal(LocalStorageAdapter.clearExamSession(), true);
  }
});

await run('Storage — behaviour', {
  'exam result round trip stores the record unchanged (no added fields such as timestamp)'() {
    install();
    assert.equal(LocalStorageAdapter.saveExamResult({ score: 8, total: 10 }), true);
    const loaded = LocalStorageAdapter.loadExamResult();
    assert.deepEqual(loaded, { score: 8, total: 10 });
    assert.ok(!('timestamp' in loaded));
  },
  'session and preferences round trip'() {
    install();
    LocalStorageAdapter.saveExamSession({ answered: [1, 2] });
    LocalStorageAdapter.saveUserPreferences({ fontScale: 1.1 });
    assert.deepEqual(LocalStorageAdapter.loadExamSession(), { answered: [1, 2] });
    assert.deepEqual(LocalStorageAdapter.loadUserPreferences(), { fontScale: 1.1 });
  },
  'missing keys load as null'() {
    install({ seedUnrelated: false });
    assert.equal(LocalStorageAdapter.loadExamResult(), null);
    assert.equal(LocalStorageAdapter.loadExamSession(), null);
    assert.equal(LocalStorageAdapter.loadUserPreferences(), null);
  },
  'results of 20.1 or 19.3 are never read by 20.2'() {
    const fake = install();
    assert.ok(fake.map.has('u20_1_exam_latest_result') && fake.map.has('u19_3_exam_latest_result'));
    assert.equal(LocalStorageAdapter.loadExamResult(), null);
    assert.equal(LocalStorageAdapter.loadExamSession(), null);
  },
  'clear removes only the 20.2 key'() {
    const fake = install();
    LocalStorageAdapter.saveExamResult({ score: 5 });
    assert.equal(LocalStorageAdapter.clearExamResult(), true);
    assert.equal(LocalStorageAdapter.loadExamResult(), null);
    assertUnrelatedIntact(fake);
  },
  'corrupt JSON loads as null instead of throwing'() {
    const fake = install();
    fake.map.set(APP_CONFIG.storageKeys.examResult, '{not json');
    fake.map.set(APP_CONFIG.storageKeys.examSession, '<<<');
    fake.map.set(APP_CONFIG.storageKeys.userPreferences, 'undefined');
    silenceWarnings();
    try {
      assert.equal(LocalStorageAdapter.loadExamResult(), null);
      assert.equal(LocalStorageAdapter.loadExamSession(), null);
      assert.equal(LocalStorageAdapter.loadUserPreferences(), null);
    } finally {
      restoreWarnings();
    }
  },
  'a failing write (quota/private mode) returns false and does not throw'() {
    const fake = install();
    fake.failWrites = true;
    silenceWarnings();
    try {
      assert.equal(LocalStorageAdapter.saveExamResult({ score: 1 }), false);
      assert.equal(LocalStorageAdapter.saveExamSession({}), false);
      assert.equal(LocalStorageAdapter.saveUserPreferences({}), false);
    } finally {
      restoreWarnings();
    }
    assertUnrelatedIntact(fake);
  },
  'unavailable localStorage degrades gracefully'() {
    delete globalThis.localStorage;
    silenceWarnings();
    try {
      assert.equal(LocalStorageAdapter.saveExamResult({}), false);
      assert.equal(LocalStorageAdapter.loadExamResult(), null);
      assert.equal(LocalStorageAdapter.clearExamResult(), false);
    } finally {
      restoreWarnings();
    }
  }
});
