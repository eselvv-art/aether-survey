// AETHER SURVEY — deterministic randomness.
// The starfield and asteroid drift use one seeded generator, so the same seed
// always draws the same sky. Screenshots stay reproducible.

export function makeRng(seed) {
  let s = seed >>> 0;
  return function next() {
    // mulberry32
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 260 background stars, fixed by the world seed.
export function makeStars(seed, width, height) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 260; i++) {
    stars.push({
      x: rng() * width,
      y: rng() * height,
      r: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
      warm: rng() > 0.75,
    });
  }
  return stars;
}
