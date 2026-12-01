// Sunny Allotment — config: every constant the garden runs on.
// Crops, seasons, weather, prices and the layout of the 1280x720 canvas.
// Nothing here reads the clock or the network: the garden is deterministic
// from the seed in the URL (?seed=7 by default).
export const VIEW = { width: 1280, height: 720 };
export const GRID = { cols: 6, rows: 4, x: 268, y: 148, cell: 104, gap: 10 };
export const GOAL_COINS = 200;
export const GOAL_DAYS = 28;
export const START_COINS = 42;

// A crop pays off on its own schedule: fast lettuce for quick coins, slow
// pumpkin for the big payout, and every crop has a favourite season in
// which it grows one step faster — the choice is what to plant now.
export const CROPS = {
  lettuce: {
    name: 'Lettuce', emoji: '🥬', color: '#7dc383', leaf: '#3f9e4d',
    days: 2, sell: 4, seedCost: 1, favourite: 0, // Spring
  },
  carrot: {
    name: 'Carrot', emoji: '🥕', color: '#e8710a', leaf: '#3f9e4d',
    days: 3, sell: 6, seedCost: 2, favourite: 0, // Spring
  },
  tomato: {
    name: 'Tomato', emoji: '🍅', color: '#d9382b', leaf: '#2f7d32',
    days: 4, sell: 10, seedCost: 4, favourite: 1, // Summer
  },
  sunflower: {
    name: 'Sunflower', emoji: '🌻', color: '#f5c518', leaf: '#3d8b40',
    days: 5, sell: 14, seedCost: 5, favourite: 1, // Summer
  },
  pumpkin: {
    name: 'Pumpkin', emoji: '🎃', color: '#ef7d1a', leaf: '#2e7d32',
    days: 6, sell: 18, seedCost: 7, favourite: 2, // Autumn
  },
};
export const CROP_KEYS = ['lettuce', 'carrot', 'tomato', 'sunflower', 'pumpkin'];
export const CROP_KEY_FOR_SEED = { q: 'lettuce', w: 'carrot', e: 'tomato', r: 'sunflower', t: 'pumpkin' };

export const SEASONS = [
  { name: 'Spring', sky: '#aee7ff', grass: '#7cc46a', soil: '#8a6a42', short: 'SPR' },
  { name: 'Summer', sky: '#8fd8ff', grass: '#5fb84e', soil: '#8a6a42', short: 'SUM' },
  { name: 'Autumn', sky: '#ffd9a0', grass: '#a8a04e', soil: '#7d5c33', short: 'AUT' },
  { name: 'Winter', sky: '#dfe9f5', grass: '#c9d6c2', soil: '#6b5138', short: 'WIN' },
];
export const DAYS_PER_SEASON = 7;
export const SEASON_HEART = ['🌷', '☀️', '🍂', '❄️'];

export const WEATHER = {
  sunny: { label: 'sunny', rain: false },
  cloudy: { label: 'cloudy', rain: false },
  // Rain does not speed growth by itself: it soaks every bed for free,
  // which is what makes a watered bed grow.
  rainy: { label: 'rainy', rain: true },
};
export const WEATHER_KEYS = ['sunny', 'cloudy', 'rainy'];

export const TOOLS = [
  { id: 'plant', label: '🌱 Plant', key: '1' },
  { id: 'water', label: '💧 Water', key: '2' },
  { id: 'harvest', label: '🧺 Harvest', key: '3' },
  { id: 'compost', label: '🍂 Compost', key: '4' },
  { id: 'fertilize', label: '✨ Fertilize', key: '5' },
];
export const TOOLBAR = { x: 268, y: 610, width: 108, height: 40, gap: 8 };
export const CAN_MAX = 10;
export const COMPOST_PER_FERTILIZER = 3;
export const STAGE_COUNT = 4; // sprout, leaves, bush, ripe
export const MAX_WATER = 2;
