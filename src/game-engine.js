const DEFAULT_LENGTH = 4;
const MAX_SECRET_ATTEMPTS = 100;
const SUPPORTED_LENGTHS = [2, 3, 4, 5, 6];

export function normalizeSettings(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const requestedLength = Number(source.length);
  const length = SUPPORTED_LENGTHS.includes(requestedLength)
    ? requestedLength
    : DEFAULT_LENGTH;

  return {
    length,
    allowDuplicates: Boolean(source.allowDuplicates),
  };
}

export function createSecret(length, allowDuplicates, random = Math.random) {
  if (typeof random !== 'function') {
    throw new TypeError('亂數來源必須是函式');
  }

  const settings = normalizeSettings({ length, allowDuplicates });
  const digits = [];
  let attempts = 0;

  while (digits.length < settings.length) {
    if (attempts >= MAX_SECRET_ATTEMPTS) {
      throw new RangeError('無法建立不重複密碼');
    }

    attempts += 1;
    const randomValue = random();

    if (
      typeof randomValue !== 'number'
      || !Number.isFinite(randomValue)
      || randomValue < 0
      || randomValue >= 1
    ) {
      throw new RangeError('亂數來源必須回傳 0 至 1 之間的有限數值');
    }

    const digit = Math.floor(randomValue * 10);
    if (settings.allowDuplicates || !digits.includes(digit)) {
      digits.push(digit);
    }
  }

  return digits.join('');
}

export function validateGuess(guess, settings) {
  const normalizedSettings = normalizeSettings(settings);

  if (typeof guess !== 'string' || !/^[0-9]+$/.test(guess)) {
    return { valid: false, error: '猜測必須是數字字串' };
  }

  if (guess.length !== normalizedSettings.length) {
    return { valid: false, error: '猜測長度不符合設定' };
  }

  if (!normalizedSettings.allowDuplicates && new Set(guess).size !== guess.length) {
    return { valid: false, error: '不允許重複數字' };
  }

  return { valid: true };
}

export function scoreGuess(secret, guess) {
  if (typeof secret !== 'string' || typeof guess !== 'string') {
    throw new TypeError('密碼與猜測必須是字串');
  }

  if (secret.length !== guess.length) {
    throw new RangeError('密碼與猜測長度必須相同');
  }

  if (!/^[0-9]+$/.test(secret) || !/^[0-9]+$/.test(guess)) {
    throw new TypeError('密碼與猜測必須只包含數字');
  }

  let exact = 0;
  const secretCounts = Array(10).fill(0);
  const guessCounts = Array(10).fill(0);

  for (let index = 0; index < secret.length; index += 1) {
    if (secret[index] === guess[index]) {
      exact += 1;
      continue;
    }

    secretCounts[Number(secret[index])] += 1;
    guessCounts[Number(guess[index])] += 1;
  }

  let misplaced = 0;
  for (let digit = 0; digit < secretCounts.length; digit += 1) {
    misplaced += Math.min(secretCounts[digit], guessCounts[digit]);
  }

  return { exact, misplaced };
}
