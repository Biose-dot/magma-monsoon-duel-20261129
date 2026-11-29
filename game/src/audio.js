// Synthesised sound effects: every sound is built with WebAudio oscillators and
// filtered noise, so the game ships no audio files and makes no network request.

let ctx = null;
let master = null;

function ensureContext() {
  if (ctx) return ctx;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Call from the first key press or click: browsers only allow audio after a gesture. */
export function unlockAudio() {
  const c = ensureContext();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function tone(freqFrom, freqTo, duration, type, volume, when = 0) {
  const c = ensureContext();
  if (!c || !master) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freqFrom), t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + duration);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function noise(duration, filterFreq, volume, when = 0) {
  const c = ensureContext();
  if (!c || !master) return;
  const t0 = c.currentTime + when;
  const length = Math.max(1, Math.floor(c.sampleRate * duration));
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = c.createBufferSource();
  source.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = c.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(t0);
}

export function playSwing() { tone(320, 140, 0.08, 'triangle', 0.25); }
export function playHit(heavy) {
  noise(0.12, heavy ? 900 : 1600, heavy ? 0.9 : 0.6);
  tone(heavy ? 160 : 220, 55, 0.14, 'square', heavy ? 0.5 : 0.35);
}
export function playBlock() {
  tone(520, 380, 0.07, 'square', 0.22);
  noise(0.06, 3200, 0.25);
}
export function playJump() { tone(240, 520, 0.12, 'sine', 0.2); }
export function playSpecial() {
  tone(180, 900, 0.28, 'sawtooth', 0.3);
  noise(0.25, 2400, 0.3, 0.05);
}
export function playKo() {
  tone(320, 40, 0.7, 'sawtooth', 0.55);
  noise(0.6, 700, 0.7);
  tone(90, 30, 0.8, 'sine', 0.5, 0.05);
}
export function playRoundStart() {
  tone(392, 392, 0.09, 'square', 0.3);
  tone(523, 523, 0.09, 'square', 0.3, 0.1);
  tone(659, 659, 0.18, 'square', 0.35, 0.2);
}
export function playWin() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((n, i) => tone(n, n, 0.22, 'triangle', 0.3, i * 0.13));
}
