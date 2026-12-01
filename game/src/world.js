// Sunny Allotment — world: the garden's state and rules.
// One bed holds one crop. A crop grows one step a day when its bed is
// watered, faster in rain, faster still in its favourite season, faster
// again with fertilizer — and not at all while aphids sit on it. Bees visit
// each morning and pollinate a bed: it grows faster and yields one extra
// crop. Compost turns a pulled plant into fertilizer. The harvest sells at
// the market; the coins buy more seeds. Reach 200 coins by day 28 and the
// garden earns its Golden Trowel.
import {
  CAN_MAX, COMPOST_PER_FERTILIZER, CROPS, CROP_KEYS, DAYS_PER_SEASON,
  GOAL_COINS, GOAL_DAYS, GRID, MAX_WATER, SEASONS, START_COINS, STAGE_COUNT,
} from './config.js';
import { mulberry32, pick, roll } from './random.js';
import {
  soundBee, soundCoin, soundDay, soundError, soundHarvest, soundPlant, soundWater,
} from './audio.js';

export function emptyBed() {
  return { crop: null, stage: 0, water: 0, grown: 0, fertilized: false, aphids: false, pollinated: false };
}

export function freshWorld(seed) {
  const beds = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i++) beds.push(emptyBed());
  return {
    rng: mulberry32(seed),
    seed,
    day: 1,
    coins: START_COINS,
    earned: 0,
    tool: 'plant',
    selectedSeed: 'carrot',
    seeds: { lettuce: 4, carrot: 6, tomato: 4, sunflower: 3, pumpkin: 2 },
    harvest: { lettuce: 3, carrot: 5, tomato: 3, sunflower: 2, pumpkin: 1 },
    compost: 2,
    fertilizer: 1,
    water: CAN_MAX,
    beds,
    weather: 'sunny',
    bees: 0,
    goalMet: false,
    message: 'Welcome to Sunny Allotment! Click a bed to plant a carrot seed.',
    log: ['Day 1: the allotment opens. Plant something!'],
    events: [],
  };
}

export function seasonOf(day) {
  return Math.floor(((day - 1) % (DAYS_PER_SEASON * SEASONS.length)) / DAYS_PER_SEASON);
}

export function seasonDay(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}

function stageFor(crop, grown) {
  const perStage = Math.max(1, crop.days / (STAGE_COUNT - 1));
  return Math.min(STAGE_COUNT - 1, Math.floor(grown / perStage));
}

function plantedBeds(world) {
  const out = [];
  for (let i = 0; i < world.beds.length; i++) {
    if (world.beds[i].crop) out.push(i);
  }
  return out;
}

function note(world, text) {
  world.message = text;
  world.log.unshift('Day ' + world.day + ': ' + text);
  if (world.log.length > 6) world.log.length = 6;
}

/** Plant the selected seed in bed `index`. Returns true when it worked. */
export function plantAt(world, index) {
  const bed = world.beds[index];
  if (bed.crop) {
    note(world, 'That bed is already planted.');
    soundError();
    return false;
  }
  const kind = world.selectedSeed;
  if (world.seeds[kind] <= 0) {
    note(world, 'No ' + CROPS[kind].name + ' seeds left — buy more in the shop!');
    soundError();
    return false;
  }
  world.seeds[kind] -= 1;
  world.beds[index] = { ...emptyBed(), crop: kind };
  note(world, 'Planted ' + CROPS[kind].name + '! Water it to help it grow.');
  soundPlant();
  return true;
}

/** Water bed `index` with the can in hand. Washing also clears aphids. */
export function waterAt(world, index) {
  const bed = world.beds[index];
  if (!bed.crop) {
    note(world, 'Nothing planted here yet — plant a seed first.');
    soundError();
    return false;
  }
  if (world.water <= 0) {
    note(world, 'The watering can is empty! It refills every morning.');
    soundError();
    return false;
  }
  if (bed.water >= MAX_WATER && !bed.aphids) {
    note(world, 'This bed is soaked already.');
    soundError();
    return false;
  }
  world.water -= 1;
  if (bed.aphids) {
    bed.aphids = false;
    bed.water = Math.min(MAX_WATER, bed.water + 1);
    note(world, 'Washed the aphids off the ' + CROPS[bed.crop].name + ' — it can grow again!');
  } else {
    bed.water += 1;
    note(world, 'Splish! Watered the ' + CROPS[bed.crop].name + '.');
  }
  soundWater();
  return true;
}

/** Harvest a ripe crop from bed `index`. */
export function harvestAt(world, index) {
  const bed = world.beds[index];
  if (!bed.crop) return false;
  const crop = CROPS[bed.crop];
  if (bed.stage < STAGE_COUNT - 1) {
    note(world, 'Not ripe yet — stage ' + (bed.stage + 1) + ' of ' + STAGE_COUNT + '. Keep watering!');
    soundError();
    return false;
  }
  const yieldCount = bed.pollinated ? 2 : 1;
  world.harvest[bed.crop] = (world.harvest[bed.crop] || 0) + yieldCount;
  world.beds[index] = emptyBed();
  note(world, 'Harvested ' + yieldCount + ' ' + crop.name + (yieldCount > 1 ? 's — the bees did their work!' : '! Sell it at the market.'));
  soundHarvest();
  return true;
}

/** Pull a plant out and turn it into compost. */
export function compostAt(world, index) {
  const bed = world.beds[index];
  if (!bed.crop) {
    note(world, 'Nothing to compost in this bed.');
    soundError();
    return false;
  }
  const name = CROPS[bed.crop].name;
  world.compost += 1;
  world.beds[index] = emptyBed();
  note(world, 'Composted the ' + name + '. Compost: ' + world.compost + ' (3 makes fertilizer).');
  soundPlant();
  return true;
}

/** Spread fertilizer on bed `index`: it grows one step faster every day. */
export function fertilizeAt(world, index) {
  const bed = world.beds[index];
  if (!bed.crop) {
    note(world, 'Plant something first, then fertilize it.');
    soundError();
    return false;
  }
  if (bed.fertilized) {
    note(world, 'This bed is already fertilized.');
    soundError();
    return false;
  }
  if (world.fertilizer <= 0) {
    note(world, 'No fertilizer — compost 3 scraps to make 1.');
    soundError();
    return false;
  }
  world.fertilizer -= 1;
  bed.fertilized = true;
  bed.grown += 1;
  bed.stage = stageFor(CROPS[bed.crop], bed.grown);
  note(world, 'Fertilizer! This ' + CROPS[bed.crop].name + ' grows faster now.');
  soundPlant();
  return true;
}

/** Sell the whole harvest basket at the market. */
export function sellAll(world) {
  let earned = 0;
  let count = 0;
  for (const key of CROP_KEYS) {
    earned += world.harvest[key] * CROPS[key].sell;
    count += world.harvest[key];
    world.harvest[key] = 0;
  }
  if (count === 0) {
    note(world, 'The harvest basket is empty — nothing to sell yet.');
    soundError();
    return false;
  }
  world.coins += earned;
  world.earned += earned;
  note(world, 'Sold ' + count + ' crops at the market for ' + earned + ' coins!');
  soundCoin();
  checkGoal(world);
  return true;
}

/** Buy one seed of `kind` from the shop. */
export function buySeed(world, kind) {
  const crop = CROPS[kind];
  if (world.coins < crop.seedCost) {
    note(world, 'Not enough coins for ' + crop.name + ' seeds (' + crop.seedCost + ' coins).');
    soundError();
    return false;
  }
  world.coins -= crop.seedCost;
  world.seeds[kind] += 1;
  note(world, 'Bought 1 ' + crop.name + ' seed for ' + crop.seedCost + ' coins.');
  soundCoin();
  return true;
}

/** Turn 3 compost into 1 fertilizer. */
export function makeFertilizer(world) {
  if (world.compost < COMPOST_PER_FERTILIZER) {
    note(world, 'Need ' + COMPOST_PER_FERTILIZER + ' compost to make fertilizer (have ' + world.compost + ').');
    soundError();
    return false;
  }
  world.compost -= COMPOST_PER_FERTILIZER;
  world.fertilizer += 1;
  note(world, 'Made 1 fertilizer from compost!');
  soundPlant();
  return true;
}

function checkGoal(world) {
  if (!world.goalMet && world.earned >= GOAL_COINS) {
    world.goalMet = true;
    world.log.unshift('🏆 Golden Trowel! Earned ' + GOAL_COINS + ' coins by day ' + world.day + '.');
  }
}

/** End the day: weather rolls, beds grow, bees and aphids visit, can refills. */
export function nextDay(world) {
  world.day += 1;
  world.water = CAN_MAX;
  world.events = [];
  const season = seasonOf(world.day);
  const r = world.rng();
  world.weather = r < 0.25 ? 'rainy' : r < 0.45 ? 'cloudy' : 'sunny';
  if (world.weather === 'rainy') world.events.push('Rain waters every bed.');
  const planted = plantedBeds(world);
  for (const index of planted) {
    const bed = world.beds[index];
    const crop = CROPS[bed.crop];
    let grow = 0;
    if (bed.aphids) {
      bed.water = Math.max(0, bed.water - 1);
      continue; // aphids stop all growth until washed off
    }
    if (bed.water > 0) grow += 1;
    if (crop.favourite === season) grow += 1;
    if (bed.fertilized) grow += 1;
    if (bed.pollinated) grow += 1;
    bed.grown += grow;
    bed.water = Math.max(0, bed.water - 1);
    if (world.weather === 'rainy') bed.water = Math.min(MAX_WATER, bed.water + 1);
    bed.stage = stageFor(crop, bed.grown);
  }
  // Bees visit one or two beds on a dry morning and pollinate them.
  world.bees = 0;
  if (planted.length > 0 && world.weather !== 'rainy' && roll(world.rng, 0.75)) {
    const visits = 1 + Math.floor(world.rng() * 2);
    for (let v = 0; v < visits; v++) {
      const target = pick(world.rng, planted);
      world.beds[target].pollinated = true;
      world.bees += 1;
    }
    world.events.push('🐝 ' + world.bees + (world.bees === 1 ? ' bee' : ' bees') + ' pollinated a bed!');
    soundBee();
  }
  // Aphids arrive on a random planted bed, some mornings.
  if (planted.length > 0 && roll(world.rng, 0.2)) {
    const target = pick(world.rng, planted);
    if (!world.beds[target].aphids) {
      world.beds[target].aphids = true;
      world.events.push('🐛 Aphids on a ' + CROPS[world.beds[target].crop].name + ' — wash them off with water!');
    }
  }
  if (seasonDay(world.day) === 1 && world.day > 1) {
    world.events.push(SEASONS[season].name + ' has begun!');
  }
  const summary = 'Day ' + world.day + ' — ' + SEASONS[season].name + ', ' + world.weather + '.';
  world.message = world.events.length > 0 ? summary + ' ' + world.events.join(' ') : summary;
  world.log.unshift(world.message);
  if (world.log.length > 6) world.log.length = 6;
  soundDay();
  return world;
}

/** Count ripe beds, for the HUD and the screenshots. */
export function ripeCount(world) {
  return world.beds.filter((b) => b.crop && b.stage === STAGE_COUNT - 1).length;
}

export function plantedCount(world) {
  return world.beds.filter((b) => b.crop).length;
}
