import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadBestScore,
  loadPreferences,
  saveBestScore,
  savePreferences,
} from '../src/storage.js';

const DEFAULT_PREFERENCES = {
  length: 4,
  allowDuplicates: false,
  mode: 'solo',
  players: ['玩家 1'],
};

class FakeStorage {
  constructor(initial = {}) {
    this.values = new Map(Object.entries(initial));
  }

  getItem(key) {
    return this.values.has(key) ? this.values.get(key) : null;
  }

  setItem(key, value) {
    this.values.set(key, value);
  }
}

test('loadPreferences returns safe defaults when storage is empty', () => {
  assert.deepEqual(loadPreferences(new FakeStorage()), DEFAULT_PREFERENCES);
});

test('loadPreferences recovers from bad JSON and invalid shapes', () => {
  const badJson = new FakeStorage({ 'case-four.preferences': '{not-json' });
  const wrongShape = new FakeStorage({
    'case-four.preferences': JSON.stringify({
      length: 7,
      allowDuplicates: 'yes',
      mode: 'network',
      players: '甲',
    }),
  });

  assert.deepEqual(loadPreferences(badJson), DEFAULT_PREFERENCES);
  assert.deepEqual(loadPreferences(wrongShape), DEFAULT_PREFERENCES);
});

test('loadPreferences returns defaults when getItem throws', () => {
  const storage = {
    getItem() {
      throw new Error('讀取失敗');
    },
    setItem() {},
  };

  assert.deepEqual(loadPreferences(storage), DEFAULT_PREFERENCES);
});

test('savePreferences writes a fixed key and preserves supported preferences', () => {
  const storage = new FakeStorage();
  const preferences = {
    length: 5,
    allowDuplicates: true,
    mode: 'versus',
    players: ['  甲 ', '乙'],
  };

  savePreferences(storage, preferences);

  assert.deepEqual(loadPreferences(storage), {
    length: 5,
    allowDuplicates: true,
    mode: 'versus',
    players: ['甲', '乙'],
  });
  assert.deepEqual([...storage.values.keys()], ['case-four.preferences']);
});

test('savePreferences preserves a 2-digit preference across save and load', () => {
  const storage = new FakeStorage();
  const preferences = {
    length: 2,
    allowDuplicates: false,
    mode: 'versus',
    players: ['甲', '乙'],
  };

  savePreferences(storage, preferences);

  assert.deepEqual(loadPreferences(storage), preferences);
});

test('savePreferences ignores setItem errors', () => {
  const storage = {
    getItem() {
      return null;
    },
    setItem() {
      throw new Error('寫入失敗');
    },
  };

  assert.doesNotThrow(() => savePreferences(storage, DEFAULT_PREFERENCES));
});

test('loadBestScore returns null unless the stored value is a positive integer', () => {
  const storage = new FakeStorage();

  assert.equal(loadBestScore(storage), null);

  for (const value of [0, -1, 1.5, '3', null, {}, 'bad']) {
    storage.setItem('case-four.best-score', JSON.stringify(value));
    assert.equal(loadBestScore(storage), null, `無效最佳成績 ${String(value)} 應被忽略`);
  }

  storage.setItem('case-four.best-score', JSON.stringify(3));
  assert.equal(loadBestScore(storage), 3);
});

test('loadBestScore returns null when getItem or JSON parsing throws', () => {
  const readErrorStorage = {
    getItem() {
      throw new Error('讀取失敗');
    },
  };
  const parseErrorStorage = new FakeStorage({ 'case-four.best-score': '{bad-json' });

  assert.equal(loadBestScore(readErrorStorage), null);
  assert.equal(loadBestScore(parseErrorStorage), null);
});

test('saveBestScore keeps the smaller positive score and ignores invalid values', () => {
  const storage = new FakeStorage();

  saveBestScore(storage, 8);
  saveBestScore(storage, 5);
  saveBestScore(storage, 7);
  saveBestScore(storage, 0);
  saveBestScore(storage, -1);
  saveBestScore(storage, 1.5);
  saveBestScore(storage, '2');

  assert.equal(loadBestScore(storage), 5);
});

test('saveBestScore ignores setItem errors', () => {
  const storage = {
    getItem() {
      return null;
    },
    setItem() {
      throw new Error('寫入失敗');
    },
  };

  assert.doesNotThrow(() => saveBestScore(storage, 1));
});
