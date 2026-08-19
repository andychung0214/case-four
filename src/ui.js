const DEFAULT_FORM = {
  length: 4,
  allowDuplicates: false,
  mode: 'solo',
  players: ['玩家 1', '玩家 2', '玩家 3', '玩家 4'],
  playerCount: 2,
};
const LENGTH_OPTIONS = [2, 3, 4, 5, 6];

function numberOrZero(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.floor(number) : 0;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

function getState(model) {
  return model?.state || model || { phase: 'setup' };
}

function getPlayers(settings = {}) {
  return Array.isArray(settings.players) && settings.players.length
    ? settings.players
    : ['玩家 1'];
}

export function formatScore(record = {}) {
  return `${numberOrZero(record.exact)}A ${numberOrZero(record.misplaced)}B`;
}

export function formatTurnLabel(state = {}) {
  const turn = Array.isArray(state.guesses) ? state.guesses.length + 1 : 1;
  const settings = state.settings || {};

  if (settings.mode !== 'versus') {
    return `第 ${turn} 回合`;
  }

  const players = getPlayers(settings);
  const index = Number.isInteger(state.currentPlayerIndex) ? state.currentPlayerIndex : 0;
  const player = players[index] || `玩家 ${index + 1}`;
  return `第 ${turn} 回合 · ${player}`;
}

export function getStatusMessage(model = {}) {
  const state = getState(model);
  const phase = state.phase || 'setup';
  const settings = state.settings || {};
  const players = getPlayers(settings);
  const currentPlayer = players[state.currentPlayerIndex] || players[0] || '玩家 1';

  if (phase === 'error') {
    return model.error || state.error || '案件操作發生錯誤，請再試一次。';
  }

  if (phase === 'setter') {
    return `${currentPlayer} 請先設定密碼，再交給下一位玩家開始猜測。`;
  }

  if (phase === 'handoff') {
    return `請將裝置交給 ${currentPlayer}，確認後再開始第 1 回合猜測。`;
  }

  if (phase === 'playing') {
    return Array.isArray(state.guesses) && state.guesses.length
      ? `${formatTurnLabel(state)}：整理這份結果，再提交下一個猜測。`
      : `${formatTurnLabel(state)}：還沒有留下線索，先提交第一個猜測。`;
  }

  if (phase === 'finished') {
    return state.winner
      ? `案件已完成，${state.winner} 找到了秘密數字。`
      : '案件已完成，可以檢視最後一份證據。';
  }

  return '準備建立案件，設定密碼位數與推理規則。';
}

function renderPlayerFields(form) {
  const players = Array.isArray(form.players) ? form.players : DEFAULT_FORM.players;
  const count = Math.min(4, Math.max(2, Number(form.playerCount) || players.length || 2));

  return [0, 1, 2, 3].map((index) => `
    <label class="compact-field player-field" data-player-index="${index}" for="player-${index + 1}"${index >= count ? ' hidden' : ''}>
      玩家 ${index + 1} 姓名
      <input id="player-${index + 1}" name="player" type="text" maxlength="24" value="${escapeHtml(players[index] || `玩家 ${index + 1}`)}" autocomplete="off">
    </label>
  `).join('');
}

function renderSetup(model) {
  const source = { ...DEFAULT_FORM, ...(model.form || model.preferences || {}) };
  const players = Array.isArray(source.players) && source.players.length
    ? source.players
    : DEFAULT_FORM.players;
  const form = { ...source, players };
  const mode = form.mode === 'versus' ? 'versus' : 'solo';
  const playerCount = Math.min(4, Math.max(2, Number(form.playerCount) || (players.length >= 2 ? players.length : 2)));

  return `
    <section id="setup-view" class="view-panel setup-view" aria-labelledby="page-title">
      <div class="intro-copy">
        <p class="eyebrow">推理案件紀錄簿 · 004</p>
        <h1 id="page-title">把每次猜錯，都變成下一個線索。</h1>
        <p class="lead-copy">每一筆猜測，都是一份證據。建立案件，開始整理你的 A／B 線索。</p>
      </div>
      <form id="setup-form" class="case-form" novalidate>
        <fieldset class="form-section">
          <legend>案件模式</legend>
          <div class="choice-grid choice-grid--two">
            <label class="choice-card">
              <input type="radio" name="mode" value="solo"${mode === 'solo' ? ' checked' : ''}>
              <span class="choice-card__body"><strong>單人調查</strong><small>專注整理自己的推理</small></span>
            </label>
            <label class="choice-card">
              <input type="radio" name="mode" value="versus"${mode === 'versus' ? ' checked' : ''}>
              <span class="choice-card__body"><strong>輪流對戰</strong><small>同一台裝置交替留下證據</small></span>
            </label>
          </div>
        </fieldset>
        <fieldset class="form-section">
          <legend>案件規則</legend>
          <div class="form-row form-row--rules">
            <div>
              <span class="field-label">密碼長度</span>
              <div class="length-picker" role="group" aria-label="密碼長度">
                ${LENGTH_OPTIONS.map((length) => `<label class="length-choice"><input type="radio" name="length" value="${length}"${Number(form.length) === length ? ' checked' : ''}><span>${length} 位</span></label>`).join('')}
              </div>
            </div>
            <label class="toggle-row">
              <input type="checkbox" name="allowDuplicates"${form.allowDuplicates ? ' checked' : ''}>
              <span class="toggle-row__track" aria-hidden="true"><span></span></span>
              <span><strong>允許重複數字</strong><small>同一個數字可以再次出現</small></span>
            </label>
          </div>
        </fieldset>
        <fieldset id="players-fields" class="form-section"${mode === 'solo' ? ' hidden' : ''}>
          <legend>玩家名單</legend>
          <label class="compact-field" for="player-count">參與人數</label>
          <select id="player-count" name="playerCount">
            ${[2, 3, 4].map((count) => `<option value="${count}"${playerCount === count ? ' selected' : ''}>${count} 位玩家</option>`).join('')}
          </select>
          <div class="players-grid">${renderPlayerFields({ ...form, playerCount })}</div>
        </fieldset>
        <p id="setup-error" class="form-error" tabindex="-1" aria-live="polite">${escapeHtml(model.error || '')}</p>
        <button class="primary-button" type="submit">建立案件 <span aria-hidden="true">↗</span></button>
      </form>
    </section>
  `;
}

function renderDigitSlots(input, length) {
  const digits = String(input || '').split('');
  return Array.from({ length }, (_, index) => `<span class="digit-slot" data-digit-slot="${index}" aria-hidden="true">${escapeHtml(digits[index] || '·')}</span>`).join('');
}

function renderKeypad() {
  return `
    <div class="keypad" role="group" aria-label="畫面數字鍵盤">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => `<button class="key-button" type="button" data-digit="${digit}" aria-label="輸入數字 ${digit}">${digit}</button>`).join('')}
      <button class="key-button key-button--wide" type="button" data-action="clear-input">清除</button>
      <button class="key-button" type="button" data-digit="0" aria-label="輸入數字 0">0</button>
      <button class="key-button" type="button" data-action="backspace" aria-label="刪除最後一個數字">退格</button>
    </div>
  `;
}

function renderRecord(record, mode) {
  const player = mode === 'versus'
    ? `<span class="record-player">${escapeHtml(record.playerName || '')}</span>`
    : '';
  const note = record.note
    ? `<p class="record-note">備註：${escapeHtml(record.note)}</p>`
    : '';

  return `
    <article class="case-record" aria-label="第 ${record.turn} 回合，猜測 ${escapeHtml(record.guess)}，${formatScore(record)}">
      <div class="record-top">
        <span class="record-label">EVIDENCE ${String(record.turn).padStart(2, '0')}</span>
        <span class="record-guess">${escapeHtml(record.guess)}</span>
      </div>
      <div class="record-bottom">
        <div class="score-stamps" aria-label="猜測結果">
          <span class="score-stamp" aria-label="A：${numberOrZero(record.exact)}">${numberOrZero(record.exact)}A</span>
          <span class="score-stamp score-stamp--b" aria-label="B：${numberOrZero(record.misplaced)}">${numberOrZero(record.misplaced)}B</span>
        </div>
        ${player}
      </div>
      ${note}
    </article>
  `;
}

function renderLatestResult(state) {
  const guesses = Array.isArray(state.guesses) ? state.guesses : [];
  const latest = guesses[guesses.length - 1];

  if (!latest) {
    return '';
  }

  return `
    <section id="latest-result" class="latest-result" aria-label="最新猜測結果" aria-live="polite">
      <div>
        <p class="eyebrow">LATEST EVIDENCE</p>
        <p class="latest-result__label">最新結果 · 第 ${numberOrZero(latest.turn)} 回合</p>
        <p class="latest-result__guess">猜測 ${escapeHtml(latest.guess)}</p>
      </div>
      <div class="latest-result__score" aria-label="最新結果 ${escapeHtml(formatScore(latest))}">
        <span class="score-stamp">${numberOrZero(latest.exact)}A</span>
        <span class="score-stamp score-stamp--b">${numberOrZero(latest.misplaced)}B</span>
      </div>
    </section>
  `;
}

function renderFinishCard(state, bestScore) {
  const guesses = Array.isArray(state.guesses) ? state.guesses : [];
  const mode = state.settings?.mode || 'solo';
  const winner = mode === 'versus' ? (state.winner || '—') : `${guesses.length} 次`;
  const best = mode === 'solo' && bestScore !== null && bestScore !== undefined
    ? `<p class="finish-copy">目前最佳紀錄：${numberOrZero(bestScore)} 次猜測。</p>`
    : '';

  return `
    <section class="finish-card" aria-labelledby="finish-title">
      <p class="eyebrow">CASE CLOSED / 案件結案</p>
      <h2 id="finish-title">這份案件已經找到答案。</h2>
      <div class="finish-facts">
        <div class="finish-fact"><span class="secret-label">秘密數字</span><span class="secret-value">${escapeHtml(state.secret)}</span></div>
        <div class="finish-fact"><span class="secret-label">${mode === 'versus' ? '勝者' : '猜測數'}</span><span class="secret-value">${escapeHtml(winner)}</span></div>
        <div class="finish-fact"><span class="secret-label">紀錄份數</span><span class="secret-value">${guesses.length}</span></div>
      </div>
      ${best}
      <button id="new-game-button" class="primary-button" type="button" data-action="new-game">再開一局</button>
    </section>
  `;
}

function renderSetterPanel(model, state, currentPlayer, length) {
  const duplicateRule = state.settings?.allowDuplicates
    ? '允許重複數字。'
    : '不可使用重複數字。';

  return `
    <p class="eyebrow">SECRET SETTER</p>
    <h2 id="guess-title">${escapeHtml(currentPlayer)} 設定密碼</h2>
    <p class="turn-label">請輸入 ${length} 位數字，交接前不會顯示密碼內容。</p>
    <form id="setter-form" class="setter-form phase-panel" novalidate>
      <label for="secret-input">秘密數字</label>
      <input
        id="secret-input"
        class="guess-input secret-input"
        name="secret"
        type="password"
        inputmode="numeric"
        pattern="[0-9]*"
        maxlength="${length}"
        autocomplete="off"
        value="${escapeHtml(model.secretInput || '')}"
        aria-describedby="secret-help secret-error"
        aria-invalid="${model.error ? 'true' : 'false'}"
      >
      <p id="secret-help" class="entry-help">${length} 位數字，可保留前導 0。${duplicateRule}會保留原始輸入內容交給核心規則驗證。</p>
      <p id="secret-error" class="form-error" aria-live="polite">${escapeHtml(model.error || '')}</p>
      <button class="submit-button" type="submit">確認密碼 <span aria-hidden="true">↗</span></button>
    </form>
  `;
}

function renderHandoffPanel(state, currentPlayer) {
  return `
    <p class="eyebrow">DEVICE HANDOFF</p>
    <h2 id="guess-title">交給 ${escapeHtml(currentPlayer)}</h2>
    <div id="handoff-panel" class="phase-panel handoff-panel">
      <p class="handoff-copy">密碼已經設定完成。請確認上一位玩家離開畫面後，再由 ${escapeHtml(currentPlayer)} 開始猜測。</p>
      <button id="begin-guessing-button" class="primary-button" type="button" data-action="begin-guessing">開始猜測 <span aria-hidden="true">↗</span></button>
    </div>
  `;
}

function renderGame(model) {
  const state = getState(model);
  const settings = state.settings || {};
  const length = Number(settings.length) || 4;
  const players = getPlayers(settings);
  const currentPlayer = players[state.currentPlayerIndex] || players[0];
  const guesses = Array.isArray(state.guesses) ? state.guesses : [];
  const isSetter = state.phase === 'setter';
  const isHandoff = state.phase === 'handoff';
  const isPlaying = state.phase === 'playing';
  const isFinished = state.phase === 'finished';
  const errorMessage = model.error || '';
  const logContent = guesses.length
    ? guesses.map((record) => renderRecord(record, settings.mode)).join('')
    : '<p class="empty-log">還沒有留下線索，先提交第一個猜測。</p>';
  const activePanel = isSetter
    ? renderSetterPanel(model, state, currentPlayer, length)
    : isHandoff
      ? renderHandoffPanel(state, currentPlayer)
      : isFinished
        ? ''
        : `
            <div class="digit-slots" style="--slot-count: ${length}" aria-label="目前已輸入 ${model.input?.length || 0} 位，共 ${length} 位">
              ${renderDigitSlots(model.input, length)}
            </div>
            <form id="guess-form" class="guess-form" novalidate>
              <label for="guess-input">輸入猜測</label>
              <input id="guess-input" class="guess-input" name="guess" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="${length}" autocomplete="off" value="${escapeHtml(model.input || '')}" aria-describedby="entry-help guess-error">
              <p id="entry-help" class="entry-help">${length} 位數字，可保留前導 0。A 同數字同位置 · B 同數字不同位置。</p>
              <label class="note-label" for="note-input">案件備註 <span class="form-note">最多 80 字</span></label>
              <textarea id="note-input" class="note-input" name="note" maxlength="80" placeholder="例如：先排除 2 與 7……">${escapeHtml(model.note || '')}</textarea>
              ${renderKeypad()}
              <p id="guess-error" class="form-error" aria-live="polite">${escapeHtml(errorMessage)}</p>
              <button class="submit-button" type="submit">提交這份證據 <span aria-hidden="true">↗</span></button>
            </form>
          `;

  return `
    <section id="game-view" class="view-panel game-view" aria-labelledby="game-title">
      <div class="game-toolbar">
        <div><p class="eyebrow">案件進行中 · ${settings.mode === 'versus' ? '輪流對戰' : '單人調查'}</p><h1 id="game-title">每一筆猜測，都是一份證據。</h1></div>
        <button class="text-button" type="button" data-action="restart">回到設定</button>
      </div>
      <div class="game-layout">
        <section class="workbench" aria-labelledby="guess-title">
          ${isPlaying || isFinished ? '<p class="eyebrow">CURRENT INVESTIGATOR</p>' : ''}
          ${(isPlaying || isFinished) ? `<h2 id="guess-title">${escapeHtml(currentPlayer)}</h2>` : ''}
          ${(isPlaying || isFinished) ? `<p class="turn-label">${escapeHtml(formatTurnLabel(state))}</p>` : ''}
          ${(isPlaying || isFinished) ? renderLatestResult(state) : ''}
          ${activePanel}
          <p id="game-status" class="status-line" aria-live="polite">${escapeHtml(getStatusMessage(model))}</p>
        </section>
        <aside class="case-log" aria-labelledby="log-title">
          <div class="log-header"><div><p class="eyebrow">FIELD NOTES</p><h2 id="log-title">案件紀錄簿</h2></div><span class="log-count">${guesses.length} 份證據</span></div>
          <div class="record-list">${logContent}</div>
        </aside>
      </div>
      ${isFinished ? renderFinishCard(state, model.bestScore) : ''}
    </section>
  `;
}

export function renderApp(root, model = {}) {
  if (!root) {
    return;
  }

  root.innerHTML = model.view === 'game' ? renderGame(model) : renderSetup(model);
}
