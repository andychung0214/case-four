let audioContext = null;

const TONES = {
  tap: { frequency: 330, duration: 0.045, type: 'square' },
  submit: { frequency: 440, duration: 0.08, type: 'triangle' },
  success: { frequency: 660, duration: 0.16, type: 'sine' },
  error: { frequency: 180, duration: 0.09, type: 'sawtooth' },
};

export function playTone(kind = 'tap') {
  try {
    const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }

    if (!audioContext || audioContext.state === 'closed') {
      audioContext = new AudioContextClass();
    }

    const tone = TONES[kind] || TONES.tap;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const start = audioContext.currentTime;
    const end = start + tone.duration;

    oscillator.type = tone.type;
    oscillator.frequency.setValueAtTime(tone.frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.07, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(end);

    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(() => {});
    }
  } catch {
    // 音效不可用時維持主要遊戲流程。
  }
}
