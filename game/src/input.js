// Mouse and keyboard input: tools, beds, the side panel, modals, and the
// title / game-over screens. All hit-testing comes from render.js LAYOUT.
import { TOOLS, bedIndexAt, toolIndexAt, seedRowAt, harvestCellAt, panelButtonAt, modalButtonAt, LAYOUT } from './render.js';
import { useToolOnBed, endDay, setMessage } from './garden.js';
import { buySeed, sellCrop, sellAllHarvest, sellJamu, craftJamu, fulfillOrder } from './shop.js';
import { playSound, unlockAudio } from './audio.js';

function canvasPos(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

function soundFor(result) {
  if (result === 'error') return 'error';
  if (result === 'till') return 'till';
  if (result === 'plant') return 'plant';
  if (result === 'water') return 'water';
  if (result === 'harvest') return 'harvest';
  if (result === 'coin') return 'coin';
  if (result === 'craft') return 'craft';
  return 'click';
}

export function attachInput(state, canvas, onRestart) {
  canvas.addEventListener('pointermove', (event) => {
    const pos = canvasPos(event, canvas);
    state.mouse.x = pos.x;
    state.mouse.y = pos.y;
    state.hoverBed = state.screen === 'play' ? bedIndexAt(pos.x, pos.y) : -1;
  });
  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    const pos = canvasPos(event, canvas);
    state.mouse.x = pos.x;
    state.mouse.y = pos.y;
    state.mouse.down = true;
    handleClick(state, pos.x, pos.y, onRestart);
  });
  window.addEventListener('pointerup', () => {
    state.mouse.down = false;
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    unlockAudio();
    handleKey(state, event, onRestart);
  });
}

function handleClick(state, x, y, onRestart) {
  if (state.screen === 'title') {
    const b = LAYOUT.titleButton;
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) {
      state.screen = 'play';
      playSound('day');
    }
    return;
  }
  if (state.screen === 'over') {
    const b = LAYOUT.overButton;
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) onRestart();
    return;
  }
  if (state.helpOpen) {
    state.helpOpen = false;
    return;
  }
  if (state.shopOpen || state.marketOpen) {
    const hit = modalButtonAt(state, x, y);
    if (hit) {
      if (hit.action === 'close') {
        state.shopOpen = false;
        state.marketOpen = false;
        playSound('click');
      } else if (hit.action === 'buy') playSound(soundFor(buySeed(state, hit.crop)));
      else if (hit.action === 'sell') playSound(soundFor(sellCrop(state, hit.crop, false)));
      else if (hit.action === 'sellall') playSound(soundFor(sellAllHarvest(state)));
      else if (hit.action === 'selljamu') playSound(soundFor(sellJamu(state)));
    }
    return;
  }
  const toolIndex = toolIndexAt(x, y);
  if (toolIndex >= 0) {
    state.tool = TOOLS[toolIndex].id;
    playSound('click');
    return;
  }
  const seed = seedRowAt(x, y);
  if (seed) {
    state.selectedSeed = seed;
    state.tool = 'plant';
    playSound('click');
    return;
  }
  const harvest = harvestCellAt(x, y);
  if (harvest) {
    playSound(soundFor(sellCrop(state, harvest, false)));
    return;
  }
  const button = panelButtonAt(x, y);
  if (button === 'shop') { state.shopOpen = true; playSound('click'); return; }
  if (button === 'market') { state.marketOpen = true; playSound('click'); return; }
  if (button === 'endday') { endDay(state); playSound('day'); return; }
  if (button === 'order') { playSound(soundFor(fulfillOrder(state))); return; }
  if (button === 'jamu') { playSound(soundFor(craftJamu(state))); return; }
  if (button === 'help') { state.helpOpen = true; playSound('click'); return; }
  const bed = bedIndexAt(x, y);
  if (bed >= 0) {
    playSound(soundFor(useToolOnBed(state, bed, x, y)));
  }
}

function handleKey(state, event, onRestart) {
  const key = event.key.toLowerCase();
  if (state.screen === 'title') {
    if (key === 'enter' || key === ' ') { state.screen = 'play'; playSound('day'); }
    return;
  }
  if (state.screen === 'over') {
    if (key === 'enter' || key === ' ') onRestart();
    return;
  }
  if (key === 'escape') {
    if (state.helpOpen) state.helpOpen = false;
    else if (state.shopOpen || state.marketOpen) { state.shopOpen = false; state.marketOpen = false; }
    return;
  }
  if (state.helpOpen) { state.helpOpen = false; return; }
  if (state.shopOpen || state.marketOpen) {
    if (key === 'b' || key === 'm') { state.shopOpen = false; state.marketOpen = false; }
    return;
  }
  if (key >= '1' && key <= '4') {
    state.tool = TOOLS[Number(key) - 1].id;
    playSound('click');
    return;
  }
  if (key === 'b') { state.shopOpen = true; playSound('click'); return; }
  if (key === 'm') { state.marketOpen = true; playSound('click'); return; }
  if (key === 'h') { state.helpOpen = true; playSound('click'); return; }
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    endDay(state);
    playSound('day');
  }
}
