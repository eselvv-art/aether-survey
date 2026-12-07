// AETHER SURVEY — world configuration.
// One star system, "the Ember Reach", with six survey sites. Every value here
// is tuned so a full survey run takes about 3-4 minutes and every decision
// (which planet next, when to refuel) costs fuel or time.

export const WORLD = {
  width: 3200,
  height: 2000,
  seed: 7,
  // Physics: thrust is gentle, drift is real — routes are decisions.
  thrust: 260,
  maxSpeed: 340,
  drag: 0.12,
  fuelMax: 100,
  fuelPerSecond: 2.0,
  hullMax: 100,
  // A scan takes 2.5 seconds inside a planet's scan ring; leaving breaks it.
  scanRange: 150,
  scanTime: 2.5,
  // Mission clock: 8 minutes. Running out of time ends the run (score kept).
  timeLimit: 480,
};

export const HOME = {
  name: "Hearth Station",
  x: 1600,
  y: 1000,
  radius: 46,
  color: "#ffd166",
};

// Planets and sites worth reaching. Each one yields a different resource and
// a different log line, so the log panel tells a story as the run goes on.
export const SITES = [
  { id: "ember", name: "Ember Prime", kind: "planet", x: 560, y: 520, radius: 64, color: "#e4572e", resource: "Helium-3", amount: 18, blurb: "Storms of helium-3 above a lava sea." },
  { id: "verdant", name: "Verdant", kind: "planet", x: 2650, y: 480, radius: 58, color: "#43aa8b", resource: "Bio-samples", amount: 14, blurb: "A green world humming with spores." },
  { id: "pale", name: "Pale Choir", kind: "planet", x: 2680, y: 1560, radius: 52, color: "#b8c0ff", resource: "Ice cores", amount: 12, blurb: "Frozen choirs sing under the ice." },
  { id: "rust", name: "Rust Hollow", kind: "planet", x: 520, y: 1520, radius: 48, color: "#bc6c25", resource: "Alloys", amount: 16, blurb: "A hollowed world, rich in old metal." },
  { id: "derelict", name: "Derelict Ark", kind: "station", x: 1600, y: 330, radius: 40, color: "#90e0ef", resource: "Relics", amount: 10, blurb: "An ark ship, dark for a hundred years." },
  { id: "anomaly", name: "The Anomaly", kind: "anomaly", x: 1600, y: 1740, radius: 44, color: "#c77dff", resource: "Survey Data", amount: 20, blurb: "Something here bends the starlight." },
];

// Asteroid belt: drifting rocks between the inner planets. A hit costs hull.
export const ASTEROIDS = [
  { x: 1100, y: 700, r: 22 }, { x: 1300, y: 900, r: 16 }, { x: 1050, y: 1150, r: 26 },
  { x: 1900, y: 700, r: 18 }, { x: 2100, y: 950, r: 24 }, { x: 1950, y: 1250, r: 15 },
  { x: 1450, y: 600, r: 14 }, { x: 1750, y: 1400, r: 20 }, { x: 1250, y: 1450, r: 17 },
  { x: 2200, y: 1350, r: 21 }, { x: 950, y: 950, r: 13 }, { x: 2300, y: 750, r: 16 },
];

// Fuel depots: small tanks drifting in the void. Docking (touching) refuels.
export const DEPOTS = [
  { x: 1050, y: 400, r: 18 },
  { x: 2150, y: 1650, r: 18 },
  { x: 1600, y: 1000, r: 0 }, // home station itself refuels (radius handled in code)
];

export const SCORE = {
  perSite: 100,
  perResource: 5,
  timeBonusPerSecond: 2,
  hullBonusPerPoint: 1,
};
