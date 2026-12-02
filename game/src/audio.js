// Tiny synthesized sound effects with WebAudio — no audio files, no network.
// Every sound is a few oscillators; the context is created on the first
// user gesture so browsers never block it.
let ctx = null;

function audioCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, when, slideTo) {
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + (when || 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, when) {
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + (when || 0);
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol || 0.08, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1800;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start(t0);
}

/** Play one named effect: plant, water, harvest, coin, till, error, craft, day, click. */
export function playSound(name) {
  if (name === 'plant') { tone(520, 0.09, 'triangle', 0.14); tone(780, 0.12, 'triangle', 0.1, 0.07); return; }
  if (name === 'water') { noiseBurst(0.28, 0.1); tone(300, 0.2, 'sine', 0.05, 0, 180); return; }
  if (name === 'harvest') { tone(660, 0.1, 'triangle', 0.13); tone(880, 0.12, 'triangle', 0.12, 0.08); tone(1320, 0.16, 'sine', 0.08, 0.16); return; }
  if (name === 'coin') { tone(988, 0.09, 'square', 0.06); tone(1319, 0.16, 'square', 0.06, 0.08); return; }
  if (name === 'till') { noiseBurst(0.12, 0.12); tone(180, 0.1, 'sine', 0.08, 0, 120); return; }
  if (name === 'craft') { tone(440, 0.1, 'sine', 0.1); tone(554, 0.1, 'sine', 0.1, 0.09); tone(659, 0.18, 'sine', 0.1, 0.18); return; }
  if (name === 'day') { tone(523, 0.12, 'triangle', 0.1); tone(659, 0.12, 'triangle', 0.1, 0.1); tone(784, 0.22, 'triangle', 0.1, 0.2); return; }
  if (name === 'error') { tone(160, 0.16, 'sawtooth', 0.06, 0, 110); return; }
  tone(700, 0.05, 'sine', 0.07);
}

/** Warm the audio context up on first pointer interaction. */
export function unlockAudio() {
  audioCtx();
}
