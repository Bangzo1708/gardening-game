// The garden beds: tilling, planting, watering, harvesting, and what a day
// passing does to soil moisture, growth and the season.
import { CROPS, stageOf } from './crops.js';
import { seasonForDay, weatherForDay, pricesForDay, orderForDay } from './seasons.js';

export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;

export function emptyBed() {
  return { tilled: false, crop: null, growth: 0, water: 0, dryDays: 0, justWatered: 0 };
}

export function createState() {
  const state = {
    screen: 'title',
    day: 1,
    coins: 60,
    tool: 'water',
    selectedSeed: 'cabai',
    seeds: { cabai: 3, tomat: 2, wortel: 3, jagung: 1, kunyit: 1, jahe: 1 },
    harvest: { cabai: 0, tomat: 0, wortel: 0, jagung: 0, kunyit: 0, jahe: 0 },
    jamu: 0,
    beds: Array.from({ length: BED_COUNT }, () => emptyBed()),
    weather: weatherForDay(1),
    prices: pricesForDay(1),
    order: orderForDay(1),
    message: 'Selamat datang di kebun! Cangkul bedeng, tanam benih, siram tiap hari.',
    messageT: 0,
    particles: [],
    floats: [],
    stats: { planted: 0, harvested: 0, earned: 0, watered: 0 },
    shopOpen: false,
    marketOpen: false,
    helpOpen: false,
    hoverBed: -1,
    mouse: { x: 640, y: 360, down: false },
    yearOver: false,
    time: 0,
  };
  return state;
}

export function setMessage(state, text) {
  state.message = text;
  state.messageT = 5;
}

export function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || '#fff59d', t: 0 });
}

export function addDroplets(state, x, y) {
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      x: x - 14 + i * 3, y: y - 6, vy: 90 + i * 8, vx: -6 + i * 1.2,
      t: 0, life: 0.5 + (i % 3) * 0.12, kind: 'drop',
    });
  }
}

/** A crop grows only when its soil is wet; its season makes it grow half as fast again. */
export function growthPerDay(state, bed) {
  const crop = CROPS[bed.crop];
  const season = seasonForDay(state.day);
  const wet = bed.water > 0;
  let rate = (wet ? 1 : 0.25) / crop.days;
  if (season.boost.includes(bed.crop)) rate *= 1.5;
  return rate;
}

export function tillBed(state, index) {
  const bed = state.beds[index];
  if (bed.crop) { setMessage(state, 'Bedeng ini sudah ada tanamannya!'); return 'error'; }
  if (bed.tilled) { setMessage(state, 'Bedeng ini sudah dicangkul.'); return 'error'; }
  bed.tilled = true;
  setMessage(state, 'Bedeng siap ditanami. Pilih benih, lalu klik bedeng.');
  return 'till';
}

export function plantBed(state, index) {
  const bed = state.beds[index];
  if (!bed.tilled) { setMessage(state, 'Cangkul dulu bedengnya (alat 1) sebelum menanam.'); return 'error'; }
  if (bed.crop) { setMessage(state, 'Bedeng ini sudah ada tanamannya!'); return 'error'; }
  const seed = state.selectedSeed;
  if ((state.seeds[seed] || 0) <= 0) {
    setMessage(state, `Benih ${CROPS[seed].name} habis — beli di Toko Benih (B).`);
    return 'error';
  }
  state.seeds[seed] -= 1;
  bed.crop = seed;
  bed.growth = 0;
  bed.water = Math.max(bed.water, 0.4);
  bed.dryDays = 0;
  state.stats.planted += 1;
  setMessage(state, `${CROPS[seed].name} ditanam. Siram supaya cepat tumbuh!`);
  return 'plant';
}

export function waterBed(state, index, x, y) {
  const bed = state.beds[index];
  if (!bed.crop) {
    if (!bed.tilled) { setMessage(state, 'Tidak ada yang disiram di sini.'); return 'error'; }
    bed.water = 1;
    if (x !== undefined) addDroplets(state, x, y);
    return 'water';
  }
  bed.water = 1;
  bed.dryDays = 0;
  bed.justWatered = 1;
  state.stats.watered += 1;
  if (x !== undefined) addDroplets(state, x, y);
  return 'water';
}

export function harvestBed(state, index, x, y) {
  const bed = state.beds[index];
  if (!bed.crop) { setMessage(state, 'Tidak ada yang bisa dipanen di sini.'); return 'error'; }
  if (stageOf(bed.growth) < 3) {
    setMessage(state, `${CROPS[bed.crop].name} belum matang — tunggu sampai tahap "Siap panen".`);
    return 'error';
  }
  const crop = bed.crop;
  const season = seasonForDay(state.day);
  let qty = 2;
  if (season.boost.includes(crop)) qty = 3;
  state.harvest[crop] = (state.harvest[crop] || 0) + qty;
  state.stats.harvested += qty;
  if (x !== undefined) addFloat(state, x, y - 10, `+${qty} ${CROPS[crop].name}`, '#aeea00');
  bed.crop = null;
  bed.growth = 0;
  bed.water = 0.4;
  setMessage(state, `Panen ${qty} ${CROPS[crop].name}! Jual di Pasar (M) atau penuhi pesanan.`);
  return 'harvest';
}

/** Use the selected tool on a bed; returns the sound to play. */
export function useToolOnBed(state, index, x, y) {
  if (state.tool === 'till') return tillBed(state, index);
  if (state.tool === 'plant') return plantBed(state, index);
  if (state.tool === 'water') return waterBed(state, index, x, y);
  if (state.tool === 'harvest') return harvestBed(state, index, x, y);
  return 'error';
}

/** Advance one day: crops grow, soil dries, rain waters everything, new prices and order. */
export function endDay(state) {
  if (state.yearOver) return;
  const rain = state.weather === 'rain';
  for (const bed of state.beds) {
    if (bed.crop) {
      bed.growth = Math.min(1, bed.growth + growthPerDay(state, bed));
      if (bed.water > 0) bed.dryDays = 0;
      else bed.dryDays += 1;
    }
    if (rain) bed.water = 1;
    else bed.water = Math.max(0, bed.water - 0.5);
    bed.justWatered = 0;
  }
  state.day += 1;
  if (state.day > 28) {
    state.yearOver = true;
    state.screen = 'over';
    return;
  }
  state.weather = weatherForDay(state.day);
  state.prices = pricesForDay(state.day);
  state.order = orderForDay(state.day);
  const season = seasonForDay(state.day);
  const rainNote = state.weather === 'rain' ? ' Hujan membasahi semua bedeng!' : '';
  setMessage(state, `Hari ${state.day} — ${season.name} hari ke-${season.dayInSeason}.${rainNote}`);
}
