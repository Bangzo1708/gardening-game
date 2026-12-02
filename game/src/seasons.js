// The season calendar: a 28-day year, four seasons of seven days each, with
// deterministic weather and market prices per day, plus the daily order board.
import { rngForDay, pick, intRange } from './rng.js';
import { CROP_ORDER, CROPS } from './crops.js';

export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = 28;

export const SEASONS = [
  { id: 'hujan', name: 'Musim Hujan', short: 'HUJAN', color: '#4fc3f7', sky: '#b3e5fc',
    boost: ['kunyit', 'jahe'], tip: 'Kunyit & jahe ×1,5' },
  { id: 'pancaroba', name: 'Pancaroba', short: 'PANCAROBA', color: '#ffb74d', sky: '#ffe0b2',
    boost: ['tomat'], tip: 'Tomat ×1,5' },
  { id: 'kemarau', name: 'Musim Kemarau', short: 'KEMARAU', color: '#ff8a65', sky: '#ffccbc',
    boost: ['cabai', 'jagung'], tip: 'Cabai & jagung ×1,5' },
  { id: 'panen', name: 'Musim Panen', short: 'PANEN', color: '#aed581', sky: '#dcedc8',
    boost: ['wortel'], tip: 'Wortel ×1,5 · jual +20%' },
];

export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { ...SEASONS[index], index, dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1 };
}

/** Deterministic weather for a day: rain is common in Musim Hujan, rare in Kemarau. */
export function weatherForDay(day) {
  const rng = rngForDay(day + 101);
  const season = seasonForDay(day);
  const rainChance = season.id === 'hujan' ? 0.55 : season.id === 'kemarau' ? 0.08 : 0.22;
  const roll = rng();
  if (roll < rainChance) return 'rain';
  if (roll < rainChance + 0.25) return 'cloud';
  return 'sunny';
}

export const WEATHER_LABEL = { sunny: 'Cerah', cloud: 'Berawan', rain: 'Hujan' };

/** Daily market prices: base sell price wobbling by +-30%, +20% in Musim Panen. */
export function pricesForDay(day) {
  const rng = rngForDay(day + 505);
  const season = seasonForDay(day);
  const out = {};
  for (const id of CROP_ORDER) {
    const wobble = 0.7 + rng() * 0.6;
    let price = Math.max(1, Math.round(CROPS[id].sell * wobble));
    if (season.id === 'panen') price = Math.round(price * 1.2);
    out[id] = price;
  }
  out.jamu = 40 + intRange(rng, 0, 12);
  return out;
}

/** The daily order: a crop, a quantity and a bonus reward for filling it. */
export function orderForDay(day) {
  const rng = rngForDay(day + 909);
  const crop = pick(rng, CROP_ORDER);
  const qty = intRange(rng, 2, 4);
  const reward = Math.round(CROPS[crop].sell * qty * 1.5);
  return { crop, qty, reward, done: false };
}
