import { spawnSync } from 'node:child_process';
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

test('normalizeSettings preserves the supported two-digit length', () => {
  assert.deepEqual(normalizeSettings({ length: 2, allowDuplicates: false }), {
    length: 2,
    allowDuplicates: false,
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

test('scoreGuess counts misplaced digits for two-digit reversed guesses', () => {
  assert.deepEqual(scoreGuess('01', '10'), { exact: 0, misplaced: 2 });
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

test('validateGuess accepts a two-digit numeric string with the configured length', () => {
  assert.deepEqual(validateGuess('01', { length: 2, allowDuplicates: false }), {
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

test('createSecret creates a unique two-digit secret with an injected random source', () => {
  const values = [0.01, 0.12];
  const secret = createSecret(2, false, () => values.shift());

  assert.equal(secret, '01');
  assert.equal(new Set(secret).size, 2);
});

test('createSecret preserves repeated digits when duplicates are enabled', () => {
  const values = [0.01, 0.01, 0.12];
  assert.equal(createSecret(3, true, () => values.shift()), '001');
});

test('createSecret fails instead of looping when a non-duplicate source cannot provide enough digits', () => {
  const moduleUrl = new URL('../src/game-engine.js', import.meta.url).href;
  const script = [
    `import { createSecret } from ${JSON.stringify(moduleUrl)};`,
    'createSecret(4, false, () => 0);',
  ].join('\n');
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    encoding: 'utf8',
    timeout: 1000,
  });

  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /無法建立不重複密碼/);
});

test('createSecret rejects invalid raw random values before converting them to digits', () => {
  const invalidValues = ['0.1', null, false, Number.NaN, Infinity, 1, -0.1];

  for (const value of invalidValues) {
    assert.throws(
      () => createSecret(3, true, () => value),
      {
        name: 'RangeError',
        message: '亂數來源必須回傳 0 至 1 之間的有限數值',
      },
      `亂數來源 ${String(value)} 應被拒絕`,
    );
  }
});
