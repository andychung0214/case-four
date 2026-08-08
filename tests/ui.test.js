import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatScore,
  formatTurnLabel,
  getStatusMessage,
} from '../src/ui.js';
import { copyForm } from '../src/main.js';

test('formatScore formats exact and misplaced digits as A/B evidence', () => {
  assert.equal(formatScore({ exact: 2, misplaced: 1 }), '2A 1B');
  assert.equal(formatScore({ exact: 0, misplaced: 0 }), '0A 0B');
});

test('formatTurnLabel distinguishes solo and versus turns', () => {
  assert.equal(
    formatTurnLabel({
      settings: { mode: 'solo', players: ['玩家 1'] },
      guesses: [{ id: 1 }],
      currentPlayerIndex: 0,
    }),
    '第 2 回合',
  );

  assert.equal(
    formatTurnLabel({
      settings: { mode: 'versus', players: ['甲', '乙'] },
      guesses: [],
      currentPlayerIndex: 1,
    }),
    '第 1 回合 · 乙',
  );
});

test('getStatusMessage provides readable setup, playing, finished, and error copy', () => {
  assert.match(getStatusMessage({ state: { phase: 'setup' } }), /建立案件/);
  assert.match(getStatusMessage({ state: { phase: 'playing' } }), /猜測|線索/);
  assert.match(getStatusMessage({ state: { phase: 'finished', winner: '甲' } }), /完成|甲/);
  assert.equal(
    getStatusMessage({ state: { phase: 'error' }, error: '位數不足' }),
    '位數不足',
  );
});

test('copyForm keeps safe player defaults distinct when switching from solo to versus', () => {
  const form = copyForm({ mode: 'versus', players: ['玩家 1'] });

  assert.deepEqual(form.players.slice(0, 2), ['玩家 1', '玩家 2']);
  assert.equal(copyForm({ mode: 'versus', players: ['甲', '乙'] }).playerCount, 2);
});
