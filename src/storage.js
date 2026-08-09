const PREFERENCES_KEY = 'case-four.preferences';
const BEST_SCORE_KEY = 'case-four.best-score';
const DEFAULT_PREFERENCES = {
  length: 4,
  allowDuplicates: false,
  mode: 'solo',
  players: ['玩家 1'],
};
const SUPPORTED_LENGTHS = [2, 3, 4, 5, 6];

function defaultPreferences() {
  return {
    ...DEFAULT_PREFERENCES,
    players: [...DEFAULT_PREFERENCES.players],
  };
}

function getItem(storage, key) {
  try {
    return storage && typeof storage.getItem === 'function'
      ? storage.getItem(key)
      : null;
  } catch {
    return null;
  }
}

function setItem(storage, key, value) {
  try {
    if (storage && typeof storage.setItem === 'function') {
      storage.setItem(key, value);
    }
  } catch {
    // 儲存空間不可用時維持遊戲可玩。
  }
}

function normalizePlayerName(name, index) {
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  return trimmedName || `玩家 ${index + 1}`;
}

function isPreferenceShape(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  if (
    !SUPPORTED_LENGTHS.includes(value.length)
    || typeof value.allowDuplicates !== 'boolean'
    || (value.mode !== 'solo' && value.mode !== 'versus')
    || !Array.isArray(value.players)
    || value.players.some((player) => typeof player !== 'string')
  ) {
    return false;
  }

  const expectedPlayerCount = value.mode === 'solo'
    ? value.players.length === 1
    : value.players.length >= 2 && value.players.length <= 4;

  return expectedPlayerCount && value.players.every((player) => player.trim().length > 0);
}

function sanitizePreferences(preferences) {
  if (!preferences || typeof preferences !== 'object' || Array.isArray(preferences)) {
    return defaultPreferences();
  }

  const source = preferences;
  if (!isPreferenceShape(source)) {
    return defaultPreferences();
  }

  return {
    length: source.length,
    allowDuplicates: source.allowDuplicates,
    mode: source.mode,
    players: source.players.map(normalizePlayerName),
  };
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

export function loadPreferences(storage) {
  const raw = getItem(storage, PREFERENCES_KEY);

  try {
    const parsed = JSON.parse(raw);
    return isPreferenceShape(parsed) ? sanitizePreferences(parsed) : defaultPreferences();
  } catch {
    return defaultPreferences();
  }
}

export function savePreferences(storage, preferences) {
  const safePreferences = sanitizePreferences(preferences);
  setItem(storage, PREFERENCES_KEY, JSON.stringify(safePreferences));
}

export function loadBestScore(storage) {
  const raw = getItem(storage, BEST_SCORE_KEY);

  try {
    const parsed = JSON.parse(raw);
    return isPositiveInteger(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveBestScore(storage, score) {
  if (!isPositiveInteger(score)) {
    return;
  }

  const currentBest = loadBestScore(storage);
  if (currentBest !== null && currentBest <= score) {
    return;
  }

  setItem(storage, BEST_SCORE_KEY, JSON.stringify(score));
}
