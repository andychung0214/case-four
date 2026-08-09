import {
  createSecret,
  normalizeSettings,
  scoreGuess,
  validateGuess,
} from './game-engine.js';

const DEFAULT_PLAYER_NAME = '玩家';
const MAX_NOTE_LENGTH = 80;

function normalizePlayerName(name, index) {
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  return trimmedName || `${DEFAULT_PLAYER_NAME} ${index + 1}`;
}

function normalizeGameSettings(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const baseSettings = normalizeSettings(source);
  const mode = source.mode === 'versus' ? 'versus' : 'solo';
  const requestedPlayers = Array.isArray(source.players) ? source.players : [];

  if (mode === 'versus' && (requestedPlayers.length < 2 || requestedPlayers.length > 4)) {
    throw new RangeError('輪流模式需要 2 至 4 名玩家');
  }

  const players = mode === 'versus'
    ? requestedPlayers.map(normalizePlayerName)
    : [normalizePlayerName(requestedPlayers[0], 0)];

  return {
    ...baseSettings,
    mode,
    players,
  };
}

function cloneSettings(settings) {
  return {
    ...settings,
    players: [...settings.players],
  };
}

function cloneGuesses(guesses) {
  return guesses.map((guessRecord) => ({ ...guessRecord }));
}

function normalizeNote(note) {
  return typeof note === 'string'
    ? Array.from(note.trim()).slice(0, MAX_NOTE_LENGTH).join('')
    : '';
}

export function createGame(settings, random = Math.random) {
  const normalizedSettings = normalizeGameSettings(settings);
  const isVersus = normalizedSettings.mode === 'versus';

  return {
    settings: normalizedSettings,
    secret: isVersus
      ? null
      : createSecret(
        normalizedSettings.length,
        normalizedSettings.allowDuplicates,
        random,
      ),
    phase: isVersus ? 'setter' : 'playing',
    currentPlayerIndex: 0,
    guesses: [],
    winner: null,
  };
}

export function setSecret(state, secret) {
  if (!state || state.phase !== 'setter' || state.settings?.mode !== 'versus') {
    throw new Error('目前局面不能設定密碼');
  }

  const validation = validateGuess(secret, state.settings);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  return {
    ...state,
    settings: cloneSettings(state.settings),
    secret,
    phase: 'handoff',
    currentPlayerIndex: 1,
    guesses: cloneGuesses(state.guesses),
  };
}

export function beginGuessing(state) {
  if (!state || state.phase !== 'handoff') {
    throw new Error('目前局面不能開始猜測');
  }

  return {
    ...state,
    settings: cloneSettings(state.settings),
    guesses: cloneGuesses(state.guesses),
    phase: 'playing',
  };
}

export function submitGuess(state, guess, note = '') {
  if (!state || state.phase !== 'playing') {
    throw new Error('目前局面不接受猜測');
  }

  const validation = validateGuess(guess, state.settings);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { exact, misplaced } = scoreGuess(state.secret, guess);
  const playerIndex = state.currentPlayerIndex;
  const playerName = state.settings.players[playerIndex];
  const turn = state.guesses.length + 1;
  const result = {
    id: turn,
    turn,
    playerIndex,
    playerName,
    guess,
    exact,
    misplaced,
    note: normalizeNote(note),
  };
  const guesses = [...cloneGuesses(state.guesses), { ...result }];
  const won = exact === state.settings.length;
  const nextPlayerIndex = won || state.settings.mode === 'solo'
    ? playerIndex
    : (playerIndex >= state.settings.players.length - 1 ? 1 : playerIndex + 1);

  return {
    state: {
      ...state,
      settings: cloneSettings(state.settings),
      currentPlayerIndex: nextPlayerIndex,
      phase: won ? 'finished' : 'playing',
      guesses,
      winner: won ? playerName : null,
    },
    result,
  };
}
