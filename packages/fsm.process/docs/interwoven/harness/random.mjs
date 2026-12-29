/** The same numbers for the same seed. */
export function random(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (a, b) => a + Math.floor(next() * (b - a + 1));
  return {
    next,
    int,
    pick: (l) => l[Math.floor(next() * l.length)],
    chance: (p) => next() < p,
    /** Mixes a list. */
    mix: (l) =>
      l
        .map((x) => [next(), x])
        .sort((x, y) => x[0] - y[0])
        .map((x) => x[1]),
  };
}
