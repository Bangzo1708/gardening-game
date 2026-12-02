// The seed shop, the market, jamu crafting and the daily order board:
// everything that turns seeds and harvests into coins.
import { CROPS, CROP_ORDER } from './crops.js';
import { setMessage, addFloat } from './garden.js';

export const JAMU_SELL_BASE = 45;

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.cost) {
    setMessage(state, `Koin kurang! Benih ${crop.name} harganya ${crop.cost} koin.`);
    return 'error';
  }
  state.coins -= crop.cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  setMessage(state, `Beli 1 benih ${crop.name} (${crop.cost} koin).`);
  return 'coin';
}

export function sellCrop(state, cropId, all) {
  const have = state.harvest[cropId] || 0;
  if (have <= 0) {
    setMessage(state, `Tidak ada ${CROPS[cropId].name} untuk dijual.`);
    return 'error';
  }
  const qty = all ? have : 1;
  const gain = state.prices[cropId] * qty;
  state.harvest[cropId] -= qty;
  state.coins += gain;
  state.stats.earned += gain;
  setMessage(state, `Jual ${qty} ${CROPS[cropId].name} — dapat ${gain} koin!`);
  return 'coin';
}

export function sellJamu(state) {
  if (state.jamu <= 0) {
    setMessage(state, 'Tidak ada jamu untuk dijual. Racik dulu dari kunyit + jahe.');
    return 'error';
  }
  const gain = state.prices.jamu * state.jamu;
  const qty = state.jamu;
  state.jamu = 0;
  state.coins += gain;
  state.stats.earned += gain;
  setMessage(state, `Jual ${qty} jamu — dapat ${gain} koin!`);
  return 'coin';
}

export function sellAllHarvest(state) {
  let gain = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const have = state.harvest[id] || 0;
    if (have > 0) {
      gain += state.prices[id] * have;
      count += have;
      state.harvest[id] = 0;
    }
  }
  if (state.jamu > 0) {
    gain += state.prices.jamu * state.jamu;
    count += state.jamu;
    state.jamu = 0;
  }
  if (count === 0) {
    setMessage(state, 'Keranjang panen kosong — belum ada yang bisa dijual.');
    return 'error';
  }
  state.coins += gain;
  state.stats.earned += gain;
  setMessage(state, `Jual semua panen (${count} item) — dapat ${gain} koin!`);
  return 'coin';
}

/** Jamu Kunyit Asam: 1 kunyit + 1 jahe from the harvest basket becomes 1 jamu. */
export function craftJamu(state) {
  if ((state.harvest.kunyit || 0) < 1 || (state.harvest.jahe || 0) < 1) {
    setMessage(state, 'Jamu butuh 1 kunyit + 1 jahe dari keranjang panen.');
    return 'error';
  }
  state.harvest.kunyit -= 1;
  state.harvest.jahe -= 1;
  state.jamu += 1;
  setMessage(state, `Jamu Kunyit Asam selesai diracik! Jual di pasar seharga ~${state.prices.jamu} koin.`);
  return 'craft';
}

export function fulfillOrder(state) {
  const order = state.order;
  if (order.done) {
    setMessage(state, 'Pesanan hari ini sudah dipenuhi.');
    return 'error';
  }
  if ((state.harvest[order.crop] || 0) < order.qty) {
    setMessage(state, `Pesanan butuh ${order.qty} ${CROPS[order.crop].name} — kamu punya ${state.harvest[order.crop] || 0}.`);
    return 'error';
  }
  state.harvest[order.crop] -= order.qty;
  state.coins += order.reward;
  state.stats.earned += order.reward;
  order.done = true;
  setMessage(state, `Pesanan dipenuhi! Bonus ${order.reward} koin.`);
  return 'coin';
}
