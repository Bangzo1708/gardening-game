// Screenshot scenes behind ?shot=cover|plant|harvest|market. Each scene builds a
// real game state through the same state factory the game itself uses, then
// sets beds, inventory and weather to a fixed, hand-chosen moment, so the
// frame is exactly what a player sees at that point in a real game —
// and the same shot always renders the same frame.
import { createState, addDroplets, addFloat } from './garden.js';
import { weatherForDay, pricesForDay, orderForDay } from './seasons.js';

/** Put a bed into a fixed state: crop, growth 0..1 and moisture. */
function setBed(state, index, crop, growth, water) {
  const bed = state.beds[index];
  bed.tilled = true;
  bed.crop = crop;
  bed.growth = growth;
  bed.water = water;
  bed.dryDays = 0;
}

function baseForDay(state, day) {
  state.day = day;
  state.weather = weatherForDay(day);
  state.prices = pricesForDay(day);
  state.order = orderForDay(day);
  state.screen = 'play';
  state.messageT = 0;
  state.message = '';
}

/**
 * Stage one named scene and return the state to render. Any other name is
 * the cover. Scenes are chosen so each screenshot shows something different
 * while the cover shows everything at once.
 */
export function stageShot(name) {
  const state = createState();
  if (name === 'plant') {
    baseForDay(state, 4);
    state.coins = 82;
    state.tool = 'plant';
    state.selectedSeed = 'tomat';
    state.shopOpen = true;
    state.seeds = { cabai: 2, tomat: 1, wortel: 4, jagung: 1, kunyit: 0, jahe: 1 };
    setBed(state, 0, 'cabai', 0.45, 0.8);
    setBed(state, 1, 'wortel', 0.8, 0.6);
    setBed(state, 2, 'tomat', 0.2, 0.9);
    setBed(state, 4, 'kunyit', 0.1, 0.5);
    state.beds[3].tilled = true;
    state.beds[5].tilled = true;
    state.beds[6].tilled = true;
    state.mouse = { x: 330, y: 320, down: false };
    state.hoverBed = 3;
    return state;
  }
  if (name === 'harvest') {
    baseForDay(state, 20);
    state.coins = 236;
    state.tool = 'harvest';
    state.seeds = { cabai: 1, tomat: 2, wortel: 2, jagung: 0, kunyit: 1, jahe: 0 };
    state.harvest = { cabai: 8, tomat: 5, wortel: 6, jagung: 3, kunyit: 2, jahe: 2 };
    state.jamu = 2;
    state.order = { crop: 'jagung', qty: 3, reward: 68, done: false };
    setBed(state, 0, 'cabai', 1, 0.7);
    setBed(state, 1, 'tomat', 1, 0.6);
    setBed(state, 2, 'wortel', 1, 0.8);
    setBed(state, 3, 'jagung', 1, 0.5);
    setBed(state, 4, 'kunyit', 0.7, 0.9);
    setBed(state, 5, 'jahe', 1, 0.6);
    setBed(state, 6, 'cabai', 0.5, 0.7);
    setBed(state, 8, 'wortel', 0.3, 0.4);
    state.beds[7].tilled = true;
    state.stats = { planted: 34, harvested: 58, earned: 312, watered: 41 };
    addFloat(state, 330, 200, '+3 Jagung', '#aeea00');
    addFloat(state, 130, 300, '+2 Cabai', '#aeea00');
    state.mouse = { x: 750, y: 200, down: false };
    state.hoverBed = 3;
    return state;
  }
  if (name === 'market') {
    baseForDay(state, 8);
    state.weather = 'rain';
    state.coins = 174;
    state.tool = 'water';
    state.marketOpen = true;
    state.seeds = { cabai: 3, tomat: 1, wortel: 2, jagung: 2, kunyit: 1, jahe: 1 };
    state.harvest = { cabai: 6, tomat: 4, wortel: 7, jagung: 2, kunyit: 3, jahe: 2 };
    state.jamu = 1;
    state.order = { crop: 'wortel', qty: 4, reward: 42, done: false };
    setBed(state, 0, 'cabai', 0.9, 1);
    setBed(state, 1, 'tomat', 0.6, 1);
    setBed(state, 2, 'wortel', 1, 1);
    setBed(state, 4, 'kunyit', 0.4, 1);
    setBed(state, 5, 'jahe', 0.55, 1);
    setBed(state, 6, 'jagung', 0.75, 1);
    state.stats = { planted: 18, harvested: 26, earned: 148, watered: 22 };
    state.mouse = { x: 640, y: 360, down: false };
    return state;
  }
  // Cover: the whole game at a glance — beds at every growth stage, the
  // watering can in hand over a bed, seed and harvest inventory full,
  // the season calendar on screen, a live order and plenty of coins.
  baseForDay(state, 16);
  state.coins = 148;
  state.tool = 'water';
  state.seeds = { cabai: 4, tomat: 2, wortel: 5, jagung: 1, kunyit: 2, jahe: 1 };
  state.harvest = { cabai: 6, tomat: 3, wortel: 4, jagung: 0, kunyit: 1, jahe: 0 };
  state.jamu = 1;
  state.order = { crop: 'tomat', qty: 3, reward: 54, done: false };
  setBed(state, 0, 'cabai', 1, 0.7);
  setBed(state, 1, 'tomat', 0.7, 0.8);
  setBed(state, 2, 'wortel', 1, 0.6);
  setBed(state, 3, 'jagung', 0.6, 0.9);
  setBed(state, 4, 'kunyit', 0.15, 0.5);
  setBed(state, 5, 'jahe', 0.55, 0.7);
  setBed(state, 6, 'cabai', 0.05, 0.4);
  setBed(state, 7, 'tomat', 1, 0.6);
  setBed(state, 8, 'wortel', 0.35, 0.8);
  setBed(state, 9, 'jagung', 1, 0.5);
  setBed(state, 10, 'kunyit', 0.05, 0.6);
  state.beds[11].tilled = true;
  state.stats = { planted: 27, harvested: 41, earned: 203, watered: 33 };
  state.mouse = { x: 540, y: 330, down: true };
  state.hoverBed = 6;
  addDroplets(state, 540, 330);
  return state;
}
