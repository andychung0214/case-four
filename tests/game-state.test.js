import test from 'node:test';
import assert from 'node:assert/strict';
import {
  beginGuessing,
  createGame,
  setSecret,
  submitGuess,
} from '../src/game-state.js';

const secretRandom = () => 0.01;

function createUniqueSecretRandom() {
  const values = [0.01, 0.12, 0.23, 0.34, 0.45, 0.56];
  return () => values.shift();
}

test('createGame normalizes player names and initializes a solo game', () => {
  const state = createGame({
    length: 3,
    allowDuplicates: false,
    mode: 'solo',
    players: ['  ', '不應出現'],
  }, createUniqueSecretRandom());

  assert.deepEqual(state.settings, {
    length: 3,
    allowDuplicates: false,
    mode: 'solo',
    players: ['玩家 1'],
  });
  assert.equal(state.phase, 'playing');
  assert.equal(state.currentPlayerIndex, 0);
  assert.deepEqual(state.guesses, []);
  assert.equal(state.winner, null);
  assert.equal(state.secret, '012');
});

test('createGame accepts two to four trimmed versus players', () => {
  const state = createGame({
    length: 3,
    allowDuplicates: false,
    mode: 'versus',
    players: ['  甲 ', ' ', '乙', '丙'],
  }, createUniqueSecretRandom());

  assert.deepEqual(state.settings.players, ['甲', '玩家 2', '乙', '丙']);
  assert.equal(state.settings.mode, 'versus');
  assert.equal(state.phase, 'setter');
  assert.equal(state.secret, null);
  assert.equal(state.currentPlayerIndex, 0);
});

test('createGame rejects a versus game without two to four players', () => {
  assert.throws(
    () => createGame({
      length: 3,
      allowDuplicates: false,
      mode: 'versus',
      players: ['甲'],
    }, createUniqueSecretRandom()),
    Error,
  );
});

test('setSecret and beginGuessing move a versus game from setter to handoff to playing', () => {
  const state = createGame({
    length: 2,
    allowDuplicates: false,
    mode: 'versus',
    players: ['甲', '乙', '丙'],
  }, createUniqueSecretRandom());

  const handoff = setSecret(state, '01');
  const playing = beginGuessing(handoff);

  assert.equal(state.phase, 'setter');
  assert.equal(state.secret, null);
  assert.equal(handoff.phase, 'handoff');
  assert.equal(handoff.secret, '01');
  assert.equal(handoff.currentPlayerIndex, 1);
  assert.equal(playing.phase, 'playing');
  assert.equal(playing.secret, '01');
  assert.equal(playing.currentPlayerIndex, 1);
});

test('setSecret rejects invalid setter input without changing the original state', () => {
  const state = createGame({
    length: 2,
    allowDuplicates: false,
    mode: 'versus',
    players: ['甲', '乙'],
  }, createUniqueSecretRandom());

  assert.throws(() => setSecret(state, '00'), /不允許重複數字/);
  assert.equal(state.phase, 'setter');
  assert.equal(state.secret, null);
  assert.equal(state.currentPlayerIndex, 0);
  assert.deepEqual(state.guesses, []);
});

test('setter and handoff phase guards reject the wrong actions', () => {
  const versus = createGame({
    length: 2,
    allowDuplicates: false,
    mode: 'versus',
    players: ['甲', '乙'],
  }, createUniqueSecretRandom());
  const handoff = setSecret(versus, '01');
  const playing = beginGuessing(handoff);
  const solo = createGame({
    length: 2,
    allowDuplicates: false,
    mode: 'solo',
    players: ['我'],
  }, createUniqueSecretRandom());

  assert.throws(() => submitGuess(versus, '12'), /目前局面不接受猜測/);
  assert.throws(() => submitGuess(handoff, '12'), /目前局面不接受猜測/);
  assert.throws(() => beginGuessing(versus), /目前局面不能開始猜測/);
  assert.throws(() => beginGuessing(playing), /目前局面不能開始猜測/);
  assert.throws(() => setSecret(solo, '01'), /目前局面不能設定密碼/);
  assert.throws(() => setSecret(handoff, '01'), /目前局面不能設定密碼/);
});

test('submitGuess rotates only among guessing players in versus mode', () => {
  const setter = createGame({
    length: 2,
    allowDuplicates: false,
    mode: 'versus',
    players: ['甲', '乙', '丙'],
  }, createUniqueSecretRandom());
  const playing = beginGuessing(setSecret(setter, '01'));

  const first = submitGuess(playing, '23', ' 排除 2 ');
  const second = submitGuess(first.state, '34');

  assert.equal(first.result.exact, 0);
  assert.equal(first.result.misplaced, 0);
  assert.equal(first.result.turn, 1);
  assert.equal(first.result.playerIndex, 1);
  assert.equal(first.result.playerName, '乙');
  assert.equal(first.result.note, '排除 2');
  assert.equal(first.state.currentPlayerIndex, 2);
  assert.equal(second.result.turn, 2);
  assert.equal(second.result.playerIndex, 2);
  assert.equal(second.result.playerName, '丙');
  assert.equal(second.state.currentPlayerIndex, 1);
  assert.equal(setter.guesses.length, 0);
});

test('submitGuess isolates the returned result from the stored guess record', () => {
  const state = createGame({
    length: 3,
    allowDuplicates: false,
    mode: 'solo',
    players: ['我'],
  }, createUniqueSecretRandom());
  const submitted = submitGuess(state, '234', '原始');

  submitted.result.note = '外部修改';
  assert.equal(submitted.state.guesses[0].note, '原始');
  submitted.result.guess = '999';
  assert.equal(submitted.state.guesses[0].guess, '234');
  assert.notEqual(submitted.result, submitted.state.guesses[0]);
});

test('submitGuess keeps the solo player active after a non-winning guess', () => {
  const state = createGame({
    length: 3,
    allowDuplicates: false,
    mode: 'solo',
    players: ['我'],
  }, createUniqueSecretRandom());

  const result = submitGuess(state, '345');

  assert.equal(result.state.currentPlayerIndex, 0);
  assert.equal(result.result.playerName, '我');
  assert.equal(result.state.phase, 'playing');
});

test('submitGuess finishes on an all-exact guess and records the winner', () => {
  const state = createGame({
    length: 3,
    allowDuplicates: false,
    mode: 'solo',
    players: ['我'],
  }, createUniqueSecretRandom());

  const result = submitGuess(state, '012');

  assert.equal(result.result.exact, 3);
  assert.equal(result.result.misplaced, 0);
  assert.equal(result.state.phase, 'finished');
  assert.equal(result.state.winner, '我');
  assert.equal(result.state.currentPlayerIndex, 0);
  assert.throws(() => submitGuess(result.state, '012'), Error);
  assert.equal(result.state.guesses.length, 1);
});

test('submitGuess rejects an invalid guess without changing the original state', () => {
  const state = createGame({
    length: 3,
    allowDuplicates: false,
    mode: 'solo',
    players: ['我'],
  }, createUniqueSecretRandom());

  assert.throws(() => submitGuess(state, '001'), Error);
  assert.equal(state.phase, 'playing');
  assert.equal(state.currentPlayerIndex, 0);
  assert.deepEqual(state.guesses, []);
});

test('submitGuess trims and limits notes to 80 characters', () => {
  const state = createGame({
    length: 3,
    allowDuplicates: false,
    mode: 'solo',
    players: ['我'],
  }, createUniqueSecretRandom());

  const result = submitGuess(state, '345', `   ${'線索'.repeat(60)}   `);

  assert.equal(result.result.note, '線索'.repeat(40));
  assert.equal([...result.result.note].length, 80);
});

test('submitGuess counts surrogate-pair characters as one note character', () => {
  const state = createGame({
    length: 3,
    allowDuplicates: false,
    mode: 'solo',
    players: ['我'],
  }, createUniqueSecretRandom());

  const result = submitGuess(state, '345', ` ${'🧭'.repeat(81)} `);

  assert.equal(result.result.note, '🧭'.repeat(80));
});

test('submitGuess does not share previous guess records between state objects', () => {
  const state = createGame({
    length: 3,
    allowDuplicates: false,
    mode: 'solo',
    players: ['我'],
  }, createUniqueSecretRandom());
  const first = submitGuess(state, '345');
  const second = submitGuess(first.state, '456');

  assert.notEqual(second.state.guesses[0], first.state.guesses[0]);
  assert.deepEqual(first.state.guesses[0], second.state.guesses[0]);
});

test('submitGuess returns a new state, guesses array, and settings object', () => {
  const state = createGame({
    length: 3,
    allowDuplicates: false,
    mode: 'solo',
    players: ['我'],
  }, createUniqueSecretRandom());

  const result = submitGuess(state, '345');

  assert.notEqual(result.state, state);
  assert.notEqual(result.state.guesses, state.guesses);
  assert.notEqual(result.state.settings, state.settings);
  assert.deepEqual(state.guesses, []);
  assert.equal(result.state.guesses.length, 1);
  assert.deepEqual(result.result, result.state.guesses[0]);
});

test('createGame secret is kept out of preference-shaped serialized data', async () => {
  const { savePreferences } = await import('../src/storage.js');
  const state = createGame({
    length: 3,
    allowDuplicates: false,
    mode: 'solo',
    players: ['我'],
  }, createUniqueSecretRandom());
  const writes = [];
  const storage = {
    getItem() {
      return null;
    },
    setItem(key, value) {
      writes.push({ key, value });
    },
  };

  savePreferences(storage, { ...state.settings, secret: state.secret });

  assert.equal(writes.length, 1);
  assert.equal(writes[0].value.includes('secret'), false);
  assert.equal(writes[0].value.includes(state.secret), false);
});
