// Sunny Allotment — shots: the screenshot scenes behind ?shot=.
// Each scene plays the real rules forward from a fresh world: it plants a
// pattern of crops, tends the beds every morning (watering anything thirsty)
// and steps through days, so the frame is what a real garden looks like at
// that point — and the same seed always grows the same frame. The cover
// shows every feature at once: beds at all four growth stages, Mira with
// her watering can, the seed and harvest inventories, and the season
// calendar. The other scenes each show something different: a big harvest,
// a rainy autumn day, and the first snow of winter.
import { CROP_KEYS, CROPS, GRID, STAGE_COUNT } from './config.js';
import {
  emptyBed, freshWorld, harvestAt, nextDay, plantAt, sellAll, waterAt,
} from './world.js';

const PATTERN = [
  'lettuce', 'carrot', 'tomato', 'sunflower', 'pumpkin', 'carrot',
  'tomato', 'pumpkin', 'lettuce', 'carrot', 'sunflower', 'tomato',
  'carrot', 'tomato', 'pumpkin', 'lettuce', 'sunflower', 'carrot',
  'pumpkin', 'lettuce', 'carrot', 'tomato', 'pumpkin', 'sunflower',
];

function plantPattern(world) {
  for (let i = 0; i < GRID.cols * GRID.rows; i++) {
    world.selectedSeed = PATTERN[i];
    plantAt(world, i);
  }
}

function tendMorning(world) {
  // Water every planted bed that is thirsty, then end the day.
  for (let i = 0; i < world.beds.length; i++) {
    const bed = world.beds[i];
    if (bed.crop && bed.water < 2 && world.water > 0) waterAt(world, i);
  }
  nextDay(world);
}

function playDays(world, days) {
  for (let d = 0; d < days; d++) tendMorning(world);
}

function harvestRipe(world, limit) {
  let done = 0;
  for (let i = 0; i < world.beds.length && done < limit; i++) {
    const bed = world.beds[i];
    if (bed.crop && bed.stage === STAGE_COUNT - 1) {
      harvestAt(world, i);
      done += 1;
    }
  }
  return done;
}

function replantEmpty(world) {
  for (let i = 0; i < world.beds.length; i++) {
    if (!world.beds[i].crop) {
      world.selectedSeed = PATTERN[i];
      if (world.seeds[PATTERN[i]] > 0) plantAt(world, i);
    }
  }
}

function stageCover(world) {
  plantPattern(world);
  playDays(world, 4);
  harvestRipe(world, 4);
  sellAll(world);
  replantEmpty(world);
  playDays(world, 2);
  harvestRipe(world, 5); // a full basket to show, without selling it
  replantEmpty(world); // the harvested beds show fresh sprouts
  world.tool = 'water';
  world.selectedSeed = 'tomato';
  world.message = 'Water the tomatoes — the pumpkins are almost ripe!';
}

function stageHarvest(world) {
  plantPattern(world);
  playDays(world, 9);
  harvestRipe(world, 3);
  replantEmpty(world);
  world.tool = 'harvest';
  world.selectedSeed = 'pumpkin';
  world.message = 'A big harvest morning — the baskets are overflowing!';
}

function stageRain(world) {
  plantPattern(world);
  playDays(world, 14); // into Autumn
  world.weather = 'rainy';
  world.bees = 0; // the rain keeps the bees home today
  world.water = 10;
  for (const bed of world.beds) {
    if (bed.crop) bed.water = 2;
  }
  world.tool = 'water';
  world.selectedSeed = 'pumpkin';
  world.message = 'Autumn rain — every bed waters itself today. Free water!';
}

function stageWinter(world) {
  plantPattern(world);
  playDays(world, 21); // into Winter
  harvestRipe(world, 4);
  sellAll(world);
  replantEmpty(world);
  harvestRipe(world, 2); // a little basket left to show, unsold
  world.tool = 'plant';
  world.selectedSeed = 'carrot';
  world.message = 'First snow of Winter — hardy carrots still grow under it.';
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * Unknown names stage the cover.
 */
export function stageShot(name, seed) {
  const world = freshWorld(seed);
  // The staged garden starts with a full seed box, as a gardener who has
  // been playing for a while would: the scenes show a garden in full swing.
  for (const key of CROP_KEYS) world.seeds[key] = 12;
  world.coins = 60;
  if (name === 'harvest') stageHarvest(world);
  else if (name === 'rain') stageRain(world);
  else if (name === 'winter') stageWinter(world);
  else stageCover(world);
  return { world, screen: 'play' };
}

export { CROPS, CROP_KEYS, emptyBed };
