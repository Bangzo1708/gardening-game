// The six spice-garden crops. Every crop has four visible growth stages
// (0 benih, 1 tunas, 2 tumbuh, 3 siap panen), a number of days to mature, a seed
// price, a base sell price, and the seasons that make it grow half as fast again.
export const CROP_ORDER = ['cabai', 'tomat', 'wortel', 'jagung', 'kunyit', 'jahe'];

export const CROPS = {
  cabai: {
    name: 'Cabai', days: 3, cost: 4, sell: 9,
    seasons: ['kemarau', 'panen'],
    blurb: 'Pedas, cepat panen',
    leaf: '#2e7d32', stem: '#3e7a2e', fruit: '#e53935', fruit2: '#ff7043',
  },
  tomat: {
    name: 'Tomat', days: 4, cost: 5, sell: 12,
    seasons: ['pancaroba'],
    blurb: 'Buah bulat merah',
    leaf: '#388e3c', stem: '#4a7c2f', fruit: '#e53935', fruit2: '#c62828',
  },
  wortel: {
    name: 'Wortel', days: 2, cost: 3, sell: 7,
    seasons: ['panen', 'semi'],
    blurb: 'Paling cepat panen',
    leaf: '#43a047', stem: '#558b2f', fruit: '#ef6c00', fruit2: '#fb8c00',
  },
  jagung: {
    name: 'Jagung', days: 5, cost: 6, sell: 15,
    seasons: ['kemarau'],
    blurb: 'Tinggi menjulang',
    leaf: '#689f38', stem: '#7cb342', fruit: '#fdd835', fruit2: '#ffee58',
  },
  kunyit: {
    name: 'Kunyit', days: 6, cost: 8, sell: 22,
    seasons: ['hujan'],
    blurb: 'Rimpang emas',
    leaf: '#558b2f', stem: '#689f38', fruit: '#ffb300', fruit2: '#ff8f00',
  },
  jahe: {
    name: 'Jahe', days: 5, cost: 7, sell: 18,
    seasons: ['hujan'],
    blurb: 'Hangat untuk jamu',
    leaf: '#7cb342', stem: '#9ccc65', fruit: '#fff176', fruit2: '#ffee58',
  },
};

/** Growth stage 0..3 from growth 0..1. */
export function stageOf(growth) {
  if (growth >= 1) return 3;
  if (growth >= 0.66) return 2;
  if (growth >= 0.33) return 1;
  return 0;
}

export const STAGE_NAMES = ['Benih', 'Tunas', 'Tumbuh', 'Siap panen'];
