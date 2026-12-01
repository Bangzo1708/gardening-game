// Sunny Allotment — main: the game's front door.
// Reads ?seed= (default 7) and ?shot= (cover, harvest, rain, winter) from
// the URL: a shot stages a real garden by playing the rules forward, so a
// screenshot is always a frame the game itself grew. Otherwise a fresh
// garden opens on the title screen. The loop draws every animation frame;
// the world only changes when the player acts or a day ends, so the garden
// is deterministic from its seed.
import { VIEW } from './config.js';
import { freshWorld } from './world.js';
import { drawGame } from './render.js';
import { handleClick, handleKey } from './input.js';
import { stageShot } from './shots.js';
import { unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot') || '';

let world;
let screen = 'title';
let showHelp = false;
if (shot) {
  const staged = stageShot(shot, seed);
  world = staged.world;
  screen = staged.screen;
} else {
  world = freshWorld(seed);
}

const hooks = {
  get world() { return world; },
  get screen() { return screen; },
  setScreen(next) { screen = next; },
  get showHelp() { return showHelp; },
  setShowHelp(next) { showHelp = next; },
};

canvas.addEventListener('click', (event) => handleClick(canvas, event, hooks));
canvas.addEventListener('pointerdown', () => unlockAudio());
window.addEventListener('keydown', (event) => { unlockAudio(); handleKey(event, hooks); });

let tick = 0;
function frame() {
  tick += 1;
  drawGame(ctx, world, screen, tick, showHelp);
  requestAnimationFrame(frame);
}

// Keep the canvas at the game's 1280x720 view; CSS scales it to the window.
canvas.width = VIEW.width;
canvas.height = VIEW.height;
requestAnimationFrame(frame);
