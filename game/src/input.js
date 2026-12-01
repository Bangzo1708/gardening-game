// Sunny Allotment — input: mouse and keyboard.
// Clicks land on beds, the toolbar, the seed list, the shop buttons and the
// day button; keys mirror them (1-5 tools, Q W E R T seeds, Space next day,
// S sell, M mute, H help). Coordinates are scaled from the canvas element
// to the 1280x720 game view, so the game plays at any window size.
import { CROPS, CROP_KEYS, CROP_KEY_FOR_SEED, TOOLS, TOOLBAR, VIEW } from './config.js';
import { buySeed, compostAt, fertilizeAt, harvestAt, makeFertilizer, nextDay, plantAt, sellAll, waterAt } from './world.js';
import { toggleMute } from './audio.js';
import { bedAtPoint } from './render.js';

function scalePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}

function inside(point, x, y, w, h) {
  return point.x >= x && point.x <= x + w && point.y >= y && point.y <= y + h;
}

/**
 * Handle one click. `hooks` carries the live screen state from main.js:
 * { world, screen, setScreen, showHelp, setShowHelp }.
 */
export function handleClick(canvas, event, hooks) {
  const world = hooks.world;
  const point = scalePoint(canvas, event);
  if (hooks.showHelp) {
    hooks.setShowHelp(false);
    return;
  }
  if (hooks.screen === 'title') {
    hooks.setScreen('play');
    return;
  }
  // toolbar tools
  for (let i = 0; i < TOOLS.length; i++) {
    const x = TOOLBAR.x + i * (TOOLBAR.width + TOOLBAR.gap);
    if (inside(point, x, TOOLBAR.y, TOOLBAR.width, TOOLBAR.height)) {
      world.tool = TOOLS[i].id;
      world.message = 'Tool: ' + TOOLS[i].label + '. Click a bed to use it.';
      return;
    }
  }
  // seed list: pick a seed (or brew nothing here — seeds are for planting)
  for (let i = 0; i < CROP_KEYS.length; i++) {
    const y = 218 + i * 54;
    if (inside(point, 30, y, 228, 48)) {
      world.selectedSeed = CROP_KEYS[i];
      world.tool = 'plant';
      world.message = 'Selected ' + CROPS[CROP_KEYS[i]].name + ' seeds. Click a bed to plant.';
      return;
    }
  }
  // shop BUY buttons in the harvest panel
  for (let i = 0; i < CROP_KEYS.length; i++) {
    const y = 222 + i * 56;
    if (inside(point, 1196, y + 10, 48, 28)) {
      buySeed(world, CROP_KEYS[i]);
      return;
    }
  }
  // right-side buttons
  if (inside(point, 1020, 512, 236, 40)) { sellAll(world); return; }
  if (inside(point, 1020, 560, 236, 40)) { makeFertilizer(world); return; }
  if (inside(point, 1020, 632, 236, 56)) { nextDay(world); return; }
  // a bed
  const bed = bedAtPoint(point.x, point.y);
  if (bed >= 0) {
    if (world.tool === 'plant') plantAt(world, bed);
    else if (world.tool === 'water') waterAt(world, bed);
    else if (world.tool === 'harvest') harvestAt(world, bed);
    else if (world.tool === 'compost') compostAt(world, bed);
    else if (world.tool === 'fertilize') fertilizeAt(world, bed);
    return;
  }
}

/** Handle one key press. Returns nothing; mutates world and screen hooks. */
export function handleKey(event, hooks) {
  const world = hooks.world;
  const key = event.key.toLowerCase();
  if (key === 'h') {
    hooks.setShowHelp(!hooks.showHelp);
    return;
  }
  if (hooks.showHelp) {
    hooks.setShowHelp(false);
    return;
  }
  if (hooks.screen === 'title') {
    hooks.setScreen('play');
    return;
  }
  if (key === ' ') {
    event.preventDefault();
    nextDay(world);
    return;
  }
  if (key === 's') { sellAll(world); return; }
  if (key === 'm') {
    const muted = toggleMute();
    world.message = muted ? 'Sound off. Press M to turn it back on.' : 'Sound on!';
    return;
  }
  const toolIndex = ['1', '2', '3', '4', '5'].indexOf(key);
  if (toolIndex >= 0) {
    world.tool = TOOLS[toolIndex].id;
    world.message = 'Tool: ' + TOOLS[toolIndex].label + '. Click a bed to use it.';
    return;
  }
  if (CROP_KEY_FOR_SEED[key]) {
    world.selectedSeed = CROP_KEY_FOR_SEED[key];
    world.tool = 'plant';
    world.message = 'Selected ' + CROPS[CROP_KEY_FOR_SEED[key]].name + ' seeds. Click a bed to plant.';
  }
}
