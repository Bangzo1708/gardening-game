// Sunny Allotment — audio: every sound is synthesized with WebAudio.
// No audio files, no network: short blips for planting and watering, a
// rising arpeggio for a harvest, a little four-note jingle when the day
// turns, and a coin sparkle when the harvest sells. M toggles mute.
let context = null;
let muted = false;
let unlocked = false;

/** Call once the player first presses a key or clicks: browsers only let
 * sound start after a gesture, and headless runs have no audio at all. */
export function unlockAudio() {
  unlocked = true;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audio() {
  if (context === null) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      context = new Ctor();
    } catch (err) {
      return null;
    }
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
  return context;
}

function tone(freq, at, dur, type, volume) {
  if (!unlocked || muted) return;
  const ctx = audio();
  if (ctx === null || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = freq;
  osc.type = type;
  gain.gain.setValueAtTime(volume, ctx.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + at);
  osc.stop(ctx.currentTime + at + dur + 0.02);
}

export function soundPlant() {
  tone(340, 0, 0.1, 'sine', 0.12);
  tone(510, 0.06, 0.12, 'sine', 0.1);
}

export function soundWater() {
  tone(620, 0, 0.08, 'sine', 0.09);
  tone(480, 0.07, 0.1, 'sine', 0.09);
  tone(760, 0.14, 0.08, 'sine', 0.07);
}

export function soundHarvest() {
  tone(523, 0, 0.12, 'triangle', 0.12);
  tone(659, 0.09, 0.12, 'triangle', 0.12);
  tone(784, 0.18, 0.18, 'triangle', 0.12);
}

export function soundCoin() {
  tone(988, 0, 0.1, 'square', 0.05);
  tone(1319, 0.08, 0.16, 'square', 0.05);
}

export function soundError() {
  tone(180, 0, 0.14, 'sawtooth', 0.06);
}

export function soundDay() {
  tone(392, 0, 0.12, 'sine', 0.1);
  tone(494, 0.1, 0.12, 'sine', 0.1);
  tone(587, 0.2, 0.12, 'sine', 0.1);
  tone(784, 0.3, 0.2, 'sine', 0.1);
}

export function soundBee() {
  tone(880, 0, 0.07, 'sine', 0.06);
  tone(1175, 0.06, 0.1, 'sine', 0.06);
}
