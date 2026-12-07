// AETHER SURVEY — world state.
// Holds the ship, the survey sites, the log and the resources. Pure state:
// no drawing and no input here, so the rules can be read on their own.

import { WORLD, HOME, SITES, ASTEROIDS, DEPOTS, SCORE } from "./config.js";

export function newWorld() {
  return {
    // Ship starts docked at Hearth Station, at rest, full tanks.
    ship: { x: HOME.x, y: HOME.y + 90, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    fuel: WORLD.fuelMax,
    hull: WORLD.hullMax,
    timeLeft: WORLD.timeLimit,
    resources: { "Helium-3": 0, "Bio-samples": 0, "Ice cores": 0, Alloys: 0, Relics: 0, "Survey Data": 0 },
    surveyed: {}, // site id -> true once its scan finished
    scanning: null, // { siteId, progress } while a scan is running
    log: ["Survey launch from Hearth Station. Six sites await."],
    score: 0,
    status: "playing", // playing | won | lost | out-of-time
    elapsed: 0,
    asteroids: ASTEROIDS.map((a) => ({ ...a, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, spin: 0 })),
    depots: DEPOTS.filter((d) => d.r > 0).map((d) => ({ ...d, taken: false })),
    message: "",
    messageUntil: 0,
    particles: [], // {x,y,vx,vy,life,maxLife,color,size} burst effects
    shake: 0, // screen-shake timer, seconds remaining
    breakdown: null, // {sites, resources, timeBonus, hullBonus} set on win
    lowFuelWarned: false,
  };
}

export function surveyedCount(world) {
  return SITES.filter((s) => world.surveyed[s.id]).length;
}

// Nearest site the player still has to survey — the game's compass target.
export function nearestSite(world) {
  let best = null;
  let bestD = Infinity;
  for (const s of SITES) {
    if (world.surveyed[s.id]) continue;
    const d = Math.hypot(world.ship.x - s.x, world.ship.y - s.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best ? { site: best, dist: bestD } : null;
}

// What the compass and HUD should point at: the nearest unsurveyed site —
// unless fuel is low, when the nearest refuel (home or an untaken depot)
// matters more than the next planet.
export function guideTarget(world) {
  const next = nearestSite(world);
  if (world.fuel >= 25 || !next) return next ? { name: next.site.name, x: next.site.x, y: next.site.y, dist: next.dist, kind: "site" } : null;
  let best = { name: HOME.name, x: HOME.x, y: HOME.y, dist: Math.hypot(world.ship.x - HOME.x, world.ship.y - HOME.y), kind: "refuel" };
  for (const d of world.depots) {
    if (d.taken) continue;
    const dist = Math.hypot(world.ship.x - d.x, world.ship.y - d.y);
    if (dist < best.dist) best = { name: "Fuel depot", x: d.x, y: d.y, dist, kind: "refuel" };
  }
  return best;
}

export function spawnParticles(world, x, y, color, count, speed = 160) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.6, maxLife: 1.1,
      color, size: 2 + Math.random() * 3,
    });
  }
  if (world.particles.length > 220) world.particles.splice(0, world.particles.length - 220);
}

export function totalResources(world) {
  return Object.values(world.resources).reduce((a, b) => a + b, 0);
}

export function addLog(world, line) {
  world.log.push(line);
  if (world.log.length > 6) world.log.shift();
}

export function flashMessage(world, text) {
  world.message = text;
  world.messageUntil = world.elapsed + 2.5;
}

// One physics + rules step. dt is seconds. input: {up,left,right,down,brake,scan}
export function stepWorld(world, input, dt) {
  if (world.status !== "playing") return;
  world.elapsed += dt;
  world.timeLeft -= dt;
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    world.status = "out-of-time";
    addLog(world, "Mission clock ran out. The Reach keeps its secrets.");
    return;
  }

  // Particles and screen shake decay every step, win or lose.
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 1.5 * dt;
    p.vy *= 1 - 1.5 * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  // Low-fuel warning, once per run, while there is still time to act.
  if (world.fuel < 25 && !world.lowFuelWarned) {
    world.lowFuelWarned = true;
    addLog(world, "Fuel low! Find a green depot or return home.");
    flashMessage(world, "LOW FUEL");
  }
  if (world.fuel > 40) world.lowFuelWarned = false;

  const ship = world.ship;
  // Thrust: forward along the nose, with a little sideways drift control.
  if (input.up && world.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * WORLD.thrust * dt;
    ship.vy += Math.sin(ship.angle) * WORLD.thrust * dt;
    world.fuel = Math.max(0, world.fuel - WORLD.fuelPerSecond * dt);
    ship.thrusting = true;
  } else {
    ship.thrusting = false;
    // Solar trickle: coasting slowly regains a little fuel, so an empty
    // tank is never a dead end — the ship can always limp to a depot.
    world.fuel = Math.min(WORLD.fuelMax, world.fuel + 0.6 * dt);
  }
  if (input.left) ship.angle -= 2.6 * dt;
  if (input.right) ship.angle += 2.6 * dt;
  if (input.down) { ship.vx *= 1 - 1.6 * dt; ship.vy *= 1 - 1.6 * dt; }
  if (input.brake) { ship.vx *= 1 - 3 * dt; ship.vy *= 1 - 3 * dt; }

  // Drag caps the speed; the ship always drifts a little.
  ship.vx *= 1 - WORLD.drag * dt;
  ship.vy *= 1 - WORLD.drag * dt;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > WORLD.maxSpeed) {
    ship.vx = (ship.vx / speed) * WORLD.maxSpeed;
    ship.vy = (ship.vy / speed) * WORLD.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The Reach has edges: bounce softly off them.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 20) { ship.x = WORLD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 20) { ship.y = WORLD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Asteroids drift and hurt on impact (with a short grace after a hit).
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.spin += dt;
    if (a.x < 0 || a.x > WORLD.width) a.vx *= -1;
    if (a.y < 0 || a.y > WORLD.height) a.vy *= -1;
    const d = Math.hypot(ship.x - a.x, ship.y - a.y);
    if (d < a.r + 14 && world.elapsed > (world.lastHitAt ?? -10) + 1) {
      world.lastHitAt = world.elapsed;
      world.hull -= 12;
      world.shake = 0.45;
      spawnParticles(world, ship.x, ship.y, "#ef476f", 14, 200);
      ship.vx += ((ship.x - a.x) / (d || 1)) * 120;
      ship.vy += ((ship.y - a.y) / (d || 1)) * 120;
      addLog(world, `Hull hit by an asteroid! Hull ${Math.max(0, Math.round(world.hull))}%.`);
      if (world.hull <= 0) {
        world.hull = 0;
        world.status = "lost";
        addLog(world, "Hull breached. The survey ends here.");
        return;
      }
    }
  }

  // Refuel at home or at a depot (depots are one-use).
  const homeD = Math.hypot(ship.x - HOME.x, ship.y - HOME.y);
  if (homeD < HOME.radius + 26) {
    world.fuel = Math.min(WORLD.fuelMax, world.fuel + 30 * dt);
  }
  for (const depot of world.depots) {
    if (!depot.taken && Math.hypot(ship.x - depot.x, ship.y - depot.y) < depot.r + 16) {
      depot.taken = true;
      world.fuel = WORLD.fuelMax;
      addLog(world, "Fuel depot docked. Tanks full.");
      flashMessage(world, "TANKS FULL");
    }
  }

  // Scanning: hold E (or click a site) inside its ring to survey it.
  const near = SITES.find((s) => !world.surveyed[s.id] && Math.hypot(ship.x - s.x, ship.y - s.y) < s.radius + WORLD.scanRange);
  if (near && input.scan) {
    if (!world.scanning || world.scanning.siteId !== near.id) {
      world.scanning = { siteId: near.id, progress: 0 };
    }
    world.scanning.progress += dt / WORLD.scanTime;
    if (world.scanning.progress >= 1) {
      world.surveyed[near.id] = true;
      world.resources[near.resource] += near.amount;
      world.score += SCORE.perSite + near.amount * SCORE.perResource;
      spawnParticles(world, near.x, near.y, "#06d6a0", 26, 180);
      spawnParticles(world, near.x, near.y, "#ffd166", 10, 120);
      addLog(world, `${near.name} surveyed: +${near.amount} ${near.resource}.`);
      flashMessage(world, `${near.name.toUpperCase()} SURVEYED`);
      world.scanning = null;
      if (surveyedCount(world) === SITES.length) {
        addLog(world, "All six sites surveyed. Return to Hearth Station!");
      }
    }
  } else {
    world.scanning = null;
  }

  // Win: all sites surveyed and back home.
  if (surveyedCount(world) === SITES.length && homeD < HOME.radius + 26) {
    world.status = "won";
    const timeBonus = Math.round(world.timeLeft * SCORE.timeBonusPerSecond);
    const hullBonus = Math.round(world.hull * SCORE.hullBonusPerPoint);
    world.score += timeBonus + hullBonus;
    world.breakdown = {
      sites: SITES.length * SCORE.perSite,
      resources: totalResources(world) * SCORE.perResource,
      timeBonus, hullBonus,
    };
    spawnParticles(world, ship.x, ship.y, "#ffd166", 40, 260);
    spawnParticles(world, ship.x, ship.y, "#06d6a0", 24, 200);
    addLog(world, `Mission complete! Time bonus +${timeBonus}, hull bonus +${hullBonus}.`);
  }
}
