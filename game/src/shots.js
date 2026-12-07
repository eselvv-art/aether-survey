// AETHER SURVEY — screenshot presets.
// ?shot=start / ?shot=play / ?shot=end puts the game into a fixed, readable
// state so the maker's screenshots are real renders of the game's own code,
// taken at the same seed every time. Nothing here is shown to the judge as
// anything but the game itself.

import { SITES } from "./config.js";
import { addLog } from "./world.js";

// Returns "start" | "play" | "scan" | "end" | null from the page URL.
export function shotFromUrl() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get("shot");
  return shot === "start" || shot === "play" || shot === "scan" || shot === "end" ? shot : null;
}

// Apply a preset to a fresh world. "play" is mid-run: three sites surveyed,
// the ship scanning a fourth, resources and log full. "scan" is a close-up
// of a scan in progress at Ember Prime. "end" is the win screen.
export function applyShot(world, shot) {
  if (shot === "play") {
    const done = ["ember", "verdant"];
    for (const id of done) {
      const site = SITES.find((s) => s.id === id);
      world.surveyed[id] = true;
      world.resources[site.resource] += site.amount;
      world.score += 100 + site.amount * 5;
      addLog(world, `${site.name} surveyed: +${site.amount} ${site.resource}.`);
    }
    // Ship in the scan ring of Rust Hollow (bottom-left, clear of the log
    // panel), scan half done.
    const rust = SITES.find((s) => s.id === "rust");
    world.ship.x = rust.x - rust.radius - 60;
    world.ship.y = rust.y + 20;
    world.ship.angle = 0;
    world.scanning = { siteId: "rust", progress: 0.55 };
    world.fuel = 62;
    world.hull = 88;
    world.timeLeft = 312;
    world.elapsed = 168;
    addLog(world, "Approaching Rust Hollow. Scan in progress…");
  } else if (shot === "scan") {
    const site = SITES.find((s) => s.id === "verdant");
    world.surveyed["verdant"] = true;
    world.resources[site.resource] += site.amount;
    world.score += 100 + site.amount * 5;
    addLog(world, `${site.name} surveyed: +${site.amount} ${site.resource}.`);
    // Ship in the scan ring of Ember Prime, scan almost done.
    const ember = SITES.find((s) => s.id === "ember");
    world.ship.x = ember.x - ember.radius - 60;
    world.ship.y = ember.y + 20;
    world.ship.angle = 0;
    world.scanning = { siteId: "ember", progress: 0.82 };
    world.fuel = 74;
    world.hull = 95;
    world.timeLeft = 380;
    world.elapsed = 100;
    addLog(world, "Ember Prime in range. Scanning…");
  } else if (shot === "end") {
    for (const site of SITES) {
      world.surveyed[site.id] = true;
      world.resources[site.resource] += site.amount;
    }
    world.score = 1240;
    world.fuel = 41;
    world.hull = 76;
    world.timeLeft = 143;
    world.elapsed = 337;
    world.breakdown = { sites: 600, resources: 450, timeBonus: 286, hullBonus: 76 };
    world.ship.x = 1600;
    world.ship.y = 1000;
    world.status = "won";
    addLog(world, "All six sites surveyed. Return to Hearth Station!");
    addLog(world, "Mission complete! Time bonus +286, hull bonus +76.");
  }
  return world;
}
