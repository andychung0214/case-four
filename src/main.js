import {
  createGame,
  setSecret,
  beginGuessing,
  submitGuess,
} from './game-state.js';
import {
  loadBestScore,
  loadPreferences,
  saveBestScore,
  savePreferences,
} from './storage.js';
import { playTone } from './audio.js';
import { renderApp } from './ui.js';

const DEFAULT_FORM = {
  length: 4,
  allowDuplicates: false,
  mode: 'solo',
  players: ['玩家 1', '玩家 2', '玩家 3', '玩家 4'],
  playerCount: 2,
};

function getStorage() {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function copyForm(preferences = {}) {
  const sourcePlayers = Array.isArray(preferences.players) && preferences.players.length
    ? [...preferences.players]
    : [...DEFAULT_FORM.players];
  const players = DEFAULT_FORM.players.map((defaultName, index) => sourcePlayers[index] || defaultName);

  return {
    ...DEFAULT_FORM,
    ...preferences,
    players: [...players, ...DEFAULT_FORM.players].slice(0, 4),
    playerCount: preferences.mode === 'versus' ? Math.min(4, Math.max(2, sourcePlayers.length)) : 2,
  };
}

function normalizePlayerName(value, index) {
  const name = typeof value === 'string' ? value.trim() : '';
  return name || `玩家 ${index + 1}`;
}

function readSetupForm(form) {
  const values = new FormData(form);
  const mode = values.get('mode') === 'versus' ? 'versus' : 'solo';
  const rawPlayers = values.getAll('player').map((player) => String(player));
  const requestedCount = Number(values.get('playerCount'));
  const playerCount = Math.min(4, Math.max(2, Number.isInteger(requestedCount) ? requestedCount : 2));
  const players = mode === 'versus'
    ? rawPlayers.slice(0, playerCount).map(normalizePlayerName)
    : [normalizePlayerName(rawPlayers[0], 0)];

  return {
    length: Number(values.get('length')) || 4,
    allowDuplicates: values.get('allowDuplicates') === 'on',
    mode,
    players,
    playerCount,
  };
}

function updatePlayerFields(form) {
  const playersSection = form.querySelector('#players-fields');
  if (!playersSection) {
    return;
  }

  const isVersus = form.querySelector('input[name="mode"]:checked')?.value === 'versus';
  playersSection.hidden = !isVersus;
  const count = Number(form.querySelector('#player-count')?.value) || 2;
  form.querySelectorAll('.player-field').forEach((field, index) => {
    field.hidden = !isVersus || index >= count;
    const input = field.querySelector('input');
    if (input) {
      input.required = isVersus && index < count;
    }
  });
}

function createSetupModel(preferences, bestScore) {
  return {
    view: 'setup',
    state: { phase: 'setup' },
    preferences,
    form: copyForm(preferences),
    bestScore,
    input: '',
    secretInput: '',
    note: '',
    error: '',
  };
}

function messageFromError(error) {
  return error instanceof Error && error.message
    ? error.message
    : '案件操作發生錯誤，請再試一次。';
}

function focusElement(root, selector) {
  const element = root.querySelector(selector);
  if (element && typeof element.focus === 'function') {
    element.focus();
  }
}

function startApplication() {
  const root = document.getElementById('app');
  if (!root) {
    return;
  }

  const storage = getStorage();
  const preferences = loadPreferences(storage);
  let model = createSetupModel(preferences, loadBestScore(storage));

  function render(focusSelector = '') {
    renderApp(root, model);
    const setupForm = root.querySelector('#setup-form');
    if (setupForm) {
      updatePlayerFields(setupForm);
    }
    if (focusSelector) {
      focusElement(root, focusSelector);
    }
  }

  function resetToSetup() {
    model = createSetupModel(model.preferences || model.form, model.bestScore);
    render();
  }

  function syncInputDisplay() {
    const input = root.querySelector('#guess-input');
    if (input) {
      input.value = model.input;
    }
    root.querySelectorAll('[data-digit-slot]').forEach((slot, index) => {
      slot.textContent = model.input[index] || '·';
    });
    const slots = root.querySelector('.digit-slots');
    if (slots) {
      slots.setAttribute('aria-label', `目前已輸入 ${model.input.length} 位，共 ${model.state.settings.length} 位`);
    }
  }

  function appendDigit(digit) {
    if (model.view !== 'game' || model.state.phase !== 'playing') {
      return;
    }
    const limit = Number(model.state.settings.length) || 4;
    if (model.input.length >= limit) {
      return;
    }
    model.input += String(digit);
    syncInputDisplay();
  }

  function removeDigit() {
    model.input = model.input.slice(0, -1);
    syncInputDisplay();
  }

  function submitSetup(form) {
    const settings = readSetupForm(form);
    try {
      savePreferences(storage, settings);
      model = {
        view: 'game',
        state: createGame(settings),
        preferences: settings,
        form: copyForm(settings),
        bestScore: loadBestScore(storage),
        input: '',
        secretInput: '',
        note: '',
        error: '',
      };
      playTone('success');
      render(model.state.phase === 'setter' ? '#secret-input' : '#guess-input');
    } catch (error) {
      model.form = copyForm(settings);
      model.error = messageFromError(error);
      model.state = { phase: 'error' };
      render('#setup-error');
    }
  }

  function submitSecret(form) {
    const secret = String(new FormData(form).get('secret') || '');
    model.secretInput = secret;

    try {
      model = {
        ...model,
        state: setSecret(model.state, secret),
        secretInput: '',
        error: '',
      };
      playTone('submit');
      render('#begin-guessing-button');
    } catch (error) {
      model.error = messageFromError(error);
      playTone('error');
      render('#secret-input');
    }
  }

  function startGuessingPhase() {
    try {
      model = {
        ...model,
        state: beginGuessing(model.state),
        error: '',
      };
      playTone('submit');
      render('#guess-input');
    } catch (error) {
      model.error = messageFromError(error);
      playTone('error');
      render('#begin-guessing-button');
    }
  }

  function submitEvidence(form) {
    const guess = String(new FormData(form).get('guess') || '');
    const note = String(new FormData(form).get('note') || '');
    model.input = guess.slice(0, model.state.settings.length);
    model.note = note.slice(0, 80);

    try {
      if (!model.input) {
        throw new Error('請先輸入猜測。');
      }
      if (model.input.length !== model.state.settings.length) {
        throw new Error(`請輸入 ${model.state.settings.length} 位數字。`);
      }

      const result = submitGuess(model.state, model.input, model.note);
      model.state = result.state;
      model.error = '';
      model.input = '';
      model.note = '';

      if (result.state.phase === 'finished' && result.state.settings.mode === 'solo') {
        saveBestScore(storage, result.state.guesses.length);
        model.bestScore = loadBestScore(storage);
        playTone('success');
      } else {
        playTone('submit');
      }

      render(result.state.phase === 'playing' ? '#guess-input' : '#new-game-button');
    } catch (error) {
      model.error = messageFromError(error);
      playTone('error');
      render('#guess-input');
    }
  }

  root.addEventListener('submit', (event) => {
    event.preventDefault();
    if (event.target.id === 'setup-form') {
      submitSetup(event.target);
    } else if (event.target.id === 'setter-form') {
      submitSecret(event.target);
    } else if (event.target.id === 'guess-form') {
      submitEvidence(event.target);
    }
  });

  root.addEventListener('change', (event) => {
    if (event.target.closest('#setup-form')) {
      updatePlayerFields(event.target.form);
    }
  });

  root.addEventListener('input', (event) => {
    if (event.target.id === 'secret-input') {
      model.secretInput = event.target.value;
    }
    if (event.target.id === 'guess-input') {
      const limit = Number(model.state.settings.length) || 4;
      model.input = event.target.value.slice(0, limit);
      syncInputDisplay();
    }
    if (event.target.id === 'note-input') {
      model.note = event.target.value.slice(0, 80);
    }
  });

  root.addEventListener('keydown', (event) => {
    if (event.target.id !== 'guess-input') {
      return;
    }
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      appendDigit(event.key);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      removeDigit();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      event.target.form?.requestSubmit();
    }
  });

  root.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (!target) {
      return;
    }

    if (target.dataset.digit) {
      appendDigit(target.dataset.digit);
      focusElement(root, '#guess-input');
      playTone('tap');
      return;
    }

    if (target.dataset.action === 'backspace') {
      removeDigit();
      focusElement(root, '#guess-input');
      playTone('tap');
      return;
    }

    if (target.dataset.action === 'clear-input') {
      model.input = '';
      syncInputDisplay();
      focusElement(root, '#guess-input');
      playTone('tap');
      return;
    }

    if (target.dataset.action === 'begin-guessing') {
      startGuessingPhase();
      return;
    }

    if (target.dataset.action === 'restart' || target.dataset.action === 'new-game') {
      resetToSetup();
    }
  });

  render();
}

if (typeof document !== 'undefined') {
  startApplication();
}
