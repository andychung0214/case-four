import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSecret,
  normalizeSettings,
  scoreGuess,
  validateGuess,
} from '../src/game-engine.js';

test('normalizeSettings preserves supported length and boolean duplicate setting', () => {
  assert.deepEqual(normalizeSettings({ length: 6, allowDuplicates: true }), {
    length: 6,
    allowDuplicates: true,
  });
});

test('normalizeSettings falls back to a four-digit game for unsupported settings', () => {
  assert.deepEqual(normalizeSettings({ length: 7, allowDuplicates: false }), {
    length: 4,
    allowDuplicates: false,
  });
  assert.deepEqual(normalizeSettings(), {
    length: 4,
    allowDuplicates: false,
  });
});

test('scoreGuess counts exact and misplaced digits', () => {
  assert.deepEqual(scoreGuess('4271', '1724'), { exact: 0, misplaced: 4 });
});

test('scoreGuess reports all digits in the same positions as exact', () => {
  assert.deepEqual(scoreGuess('0123', '0123'), { exact: 4, misplaced: 0 });
});

test('scoreGuess reports mixed exact and misplaced digits', () => {
  assert.deepEqual(scoreGuess('1234', '1243'), { exact: 2, misplaced: 2 });
});

test('scoreGuess counts repeated digits only by their available matches', () => {
  assert.deepEqual(scoreGuess('1122', '1211'), { exact: 1, misplaced: 2 });
  assert.deepEqual(scoreGuess('1122', '1111'), { exact: 2, misplaced: 0 });
});

test('validateGuess accepts a numeric string with the configured length', () => {
  assert.deepEqual(validateGuess('0123', { length: 4, allowDuplicates: false }), {
    valid: true,
  });
});

test('validateGuess rejects a guess with the wrong length', () => {
  assert.equal(validateGuess('123', { length: 4, allowDuplicates: false }).valid, false);
});

test('validateGuess rejects non-digit guesses', () => {
  assert.equal(validateGuess('12a3', { length: 4, allowDuplicates: false }).valid, false);
  assert.equal(validateGuess(1234, { length: 4, allowDuplicates: false }).valid, false);
});

test('validateGuess rejects repeated digits when duplicates are disabled', () => {
  assert.equal(validateGuess('1123', { length: 4, allowDuplicates: false }).valid, false);
});

test('validateGuess accepts repeated digits when duplicates are enabled', () => {
  assert.deepEqual(validateGuess('1123', { length: 4, allowDuplicates: true }), {
    valid: true,
  });
});

test('createSecret creates a unique secret with an injected random source', () => {
  const values = [0.01, 0.01, 0.12, 0.23, 0.34];
  const secret = createSecret(4, false, () => values.shift());

  assert.equal(secret, '0123');
  assert.equal(new Set(secret).size, 4);
});

test('createSecret preserves repeated digits when duplicates are enabled', () => {
  const values = [0.01, 0.01, 0.12];
  assert.equal(createSecret(3, true, () => values.shift()), '001');
});
