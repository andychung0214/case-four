import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatScore,
  formatTurnLabel,
  getStatusMessage,
  renderApp,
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
  assert.match(getStatusMessage({ state: { phase: 'setter', settings: { players: ['甲', '乙'] } } }), /甲|設定密碼/);
  assert.match(getStatusMessage({ state: { phase: 'handoff', settings: { players: ['甲', '乙'] }, currentPlayerIndex: 1 } }), /乙|交給/);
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

test('renderApp setup view exposes length options from 2 to 6 digits', () => {
  const root = { innerHTML: '' };

  renderApp(root, { view: 'setup', state: { phase: 'setup' } });

  for (const length of [2, 3, 4, 5, 6]) {
    assert.match(root.innerHTML, new RegExp(`name="length" value="${length}"`));
  }
});

test('renderApp shows a setter form with password masking and accessible validation hooks', () => {
  const root = { innerHTML: '' };

  renderApp(root, {
    view: 'game',
    state: {
      phase: 'setter',
      settings: {
        mode: 'versus',
        length: 2,
        players: ['甲', '乙'],
      },
      currentPlayerIndex: 0,
      guesses: [],
      winner: null,
      secret: null,
    },
    secretInput: '0a',
    error: '請輸入 2 位數字。',
  });

  assert.match(root.innerHTML, /id="setter-form"/);
  assert.match(root.innerHTML, /id="secret-input"[^>]*type="password"/);
  assert.match(root.innerHTML, /id="secret-input"[^>]*inputmode="numeric"/);
  assert.match(root.innerHTML, /id="secret-input"[^>]*maxlength="2"/);
  assert.match(root.innerHTML, /id="secret-input"[^>]*aria-describedby="secret-help secret-error"/);
  assert.match(root.innerHTML, /id="secret-error"[^>]*aria-live="polite"/);
  assert.match(root.innerHTML, /確認密碼/);
  assert.doesNotMatch(root.innerHTML, /id="guess-form"/);
});

test('renderApp setter describes whether duplicate digits are allowed', () => {
  const renderSetter = (allowDuplicates) => {
    const root = { innerHTML: '' };

    renderApp(root, {
      view: 'game',
      state: {
        phase: 'setter',
        settings: {
          mode: 'versus',
          length: 4,
          allowDuplicates,
          players: ['甲', '乙'],
        },
        currentPlayerIndex: 0,
        guesses: [],
        winner: null,
        secret: null,
      },
    });

    return root.innerHTML;
  };

  const duplicatesAllowed = renderSetter(true);
  const duplicatesDisallowed = renderSetter(false);

  assert.match(duplicatesAllowed, /id="secret-help"[^>]*>[^<]*允許重複數字。/);
  assert.doesNotMatch(duplicatesAllowed, /不可使用重複數字。/);
  assert.match(duplicatesDisallowed, /id="secret-help"[^>]*>[^<]*不可使用重複數字。/);
  assert.doesNotMatch(duplicatesDisallowed, /允許重複數字。/);
});

test('renderApp shows the latest A/B result beside the active guess form', () => {
  const root = { innerHTML: '' };

  renderApp(root, {
    view: 'game',
    state: {
      phase: 'playing',
      settings: {
        mode: 'solo',
        length: 4,
        allowDuplicates: false,
        players: ['玩家 1'],
      },
      currentPlayerIndex: 0,
      guesses: [{
        turn: 1,
        guess: '1234',
        exact: 1,
        misplaced: 2,
        playerName: '玩家 1',
        note: '',
      }],
      winner: null,
      secret: '5678',
    },
    input: '',
    note: '',
  });

  assert.match(root.innerHTML, /id="latest-result"/);
  assert.match(root.innerHTML, /最新結果/);
  assert.match(root.innerHTML, /1234/);
  assert.match(root.innerHTML, /1A/);
  assert.match(root.innerHTML, /2B/);
});

test('renderApp shows a handoff panel without exposing the secret value', () => {
  const root = { innerHTML: '' };

  renderApp(root, {
    view: 'game',
    state: {
      phase: 'handoff',
      settings: {
        mode: 'versus',
        length: 4,
        players: ['甲', '乙'],
      },
      currentPlayerIndex: 1,
      guesses: [],
      winner: null,
      secret: '2468',
    },
  });

  assert.match(root.innerHTML, /id="handoff-panel"/);
  assert.match(root.innerHTML, /乙/);
  assert.match(root.innerHTML, /id="begin-guessing-button"[^>]*data-action="begin-guessing"/);
  assert.doesNotMatch(root.innerHTML, /2468/);
  assert.doesNotMatch(root.innerHTML, /id="guess-form"/);
});
