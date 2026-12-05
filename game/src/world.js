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
  };
}

export function surveyedCount(world) {
  return SITES.filter((s) => world.surveyed[s.id]).length;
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

  const ship = world.ship;
  // Thrust: forward along the nose, with a little sideways drift control.
  if (input.up && world.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * WORLD.thrust * dt;
    ship.vy += Math.sin(ship.angle) * WORLD.thrust * dt;
    world.fuel = Math.max(0, world.fuel - WORLD.fuelPerSecond * dt);
    ship.thrusting = true;
  } else {
    ship.thrusting = false;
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
    addLog(world, `Mission complete! Time bonus +${timeBonus}, hull bonus +${hullBonus}.`);
  }
}
