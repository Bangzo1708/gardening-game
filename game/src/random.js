// Sunny Allotment — random: the garden's only source of chance.
// A small seeded generator (mulberry32). The game never calls Math.random
// or Date.now for its rules, so the same seed always grows the same garden:
// weather rolls, bee visits and aphid arrivals all come from here.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A roll of `chance` (0..1) from the garden's generator. */
export function roll(rng, chance) {
  return rng() < chance;
}

/** One of `items`, picked by the garden's generator. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
