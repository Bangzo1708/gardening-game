// Boot and the game loop. In normal play the loop runs with requestAnimationFrame
// and advances particles, floating texts and plant sway; with ?shot=<name> the
// page stages one fixed scene and renders a single frozen frame, so a
// screenshot is always the same pixels.
import { createState } from './garden.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

let state;
let shotMode = false;

if (shotName) {
  state = stageShot(shotName);
  state.time = 1.6;
  shotMode = true;
} else {
  state = createState();
  state.time = 0;
  attachInput(state, canvas, () => {
    state = createState();
    state.screen = 'play';
    state.time = 0;
  });
}

function tickParticles(state, dt) {
  for (const p of state.particles) {
    p.t += dt;
    p.y += p.vy * dt;
    p.x += p.vx * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const f of state.floats) f.t += dt;
  state.floats = state.floats.filter((f) => f.t < 1.4);
  if (state.messageT > 0) state.messageT -= dt;
}

if (shotMode) {
  // One frozen frame: particles and floats are drawn at their staged offsets.
  drawGame(ctx, state);
} else {
  // One synchronous first frame, so the title screen is painted even where
  // requestAnimationFrame is throttled (headless screenshots included).
  drawGame(ctx, state);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;
    tickParticles(state, dt);
    drawGame(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
