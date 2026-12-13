// seeded-random.js — deterministic randomness for Tideledger. A ?seed= in the URL
// makes casts, bites, species and weights reproducible; screenshot staging relies
// on it, and players can share a seed to replay the same day on the estuary.

export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text ?? 'tideledger');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRandom(seedText) {
  let state = hashSeed(seedText) || 1;
  const next = () => {
    // mulberry32: small, fast, good enough for fish.
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    // Weighted choice: entries are [item, weight] pairs.
    weighted(pairs) {
      let total = 0;
      for (const [, w] of pairs) total += Math.max(0, w);
      if (total <= 0) return pairs[0][0];
      let roll = next() * total;
      for (const [item, w] of pairs) {
        roll -= Math.max(0, w);
        if (roll <= 0) return item;
      }
      return pairs[pairs.length - 1][0];
    },
  };
}

export function readUrlOptions() {
  const params = new URLSearchParams(location.search);
  return {
    seed: params.get('seed') || String(Math.floor(Math.random() * 1e9)),
    shot: params.get('shot') || '',
  };
}
