// A tiny seeded random generator (mulberry32). Every random choice the game
// makes — clouds, debris scatter, the demo scene — draws from one of these,
// so the same seed always stages the same yard.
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

/** A random float between `lo` and `hi` from `rand`. */
export function range(rand, lo, hi) {
  return lo + rand() * (hi - lo);
}

/** One of `items`, picked by `rand`. */
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}
