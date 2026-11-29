// Seeded randomness for Cinder Clash. The fight itself never needs luck,
// but particles, idle sway, the CPU's choices and the screenshot poses do —
// and a seeded source keeps every one of those reproducible.

export function makeRng(seed) {
  let a = seed >>> 0;
  if (a === 0) a = 0x9e3779b9;
  return {
    // Next float in [0, 1).
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    // Float in [min, max).
    range(min, max) {
      return min + this.next() * (max - min);
    },
    // Integer in [min, max] inclusive.
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    // One element of an array.
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
    // True with probability p.
    chance(p) {
      return this.next() < p;
    },
  };
}

// A tiny deterministic hash so a word can seed its own stream.
export function hashSeed(word) {
  let h = 2166136261;
  for (let i = 0; i < word.length; i++) {
    h ^= word.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
