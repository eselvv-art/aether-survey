// AETHER SURVEY — game loop.
// Boots the canvas, runs the world at a fixed step, and draws every frame.
// A title screen waits for the first key or click; R restarts any time.

import { WORLD, SITES } from "./config.js";
import { makeStars } from "./random.js";
import { newWorld, stepWorld, surveyedCount } from "./world.js";
import { makeInput, bindInput } from "./input.js";
import { drawGame, drawTitle } from "./render.js";
import { makeAudio } from "./audio.js";
import { shotFromUrl, applyShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const stars = makeStars(WORLD.seed, WORLD.width, WORLD.height);
const audio = makeAudio();
const input = makeInput();

let world = newWorld();
let started = false;
let lastScanTick = 0;
let scanTarget = null; // site id the player clicked to scan

const shot = shotFromUrl();
if (shot) {
  // Screenshot mode: no title screen, fixed state, no interaction needed.
  started = true;
  if (shot !== "start") applyShot(world, shot);
}

bindInput(input, canvas, restart);

function restart() {
  world = newWorld();
  scanTarget = null;
  started = true;
  prevStatus = "playing";
  prevSurveyed = 0;
  prevDepotsTaken = 0;
  audio.unlock();
}

canvas.addEventListener("mousedown", () => {
  audio.unlock();
  if (!started) started = true;
});
window.addEventListener("keydown", () => {
  audio.unlock();
  if (!started) started = true;
});

// Clicking a site scans it: remember it as the scan target, and hold the
// scan key while the ship stays inside its ring (handled in frame()).
// Clicking empty space turns the ship toward it.
function handleClick() {
  if (!input.clicked) return;
  const click = input.clicked;
  input.clicked = null;
  // Convert the click from screen pixels to world coordinates (zoom 0.4,
  // camera centred on the ship — the same math render.js uses).
  const zoom = 0.55;
  const camX = Math.max(0, Math.min(WORLD.width - 1280 / zoom, world.ship.x - 1280 / (2 * zoom)));
  const camY = Math.max(0, Math.min(WORLD.height - 720 / zoom, world.ship.y - 720 / (2 * zoom)));
  const wx = camX + click.x / zoom;
  const wy = camY + click.y / zoom;
  const site = SITES.find((s) => Math.hypot(wx - s.x, wy - s.y) < s.radius + 150);
  if (site && !world.surveyed[site.id]) {
    scanTarget = site.id;
  } else {
    scanTarget = null;
    world.ship.angle = Math.atan2(wy - world.ship.y, wx - world.ship.x);
  }
}

let last = performance.now();
let prevStatus = "playing";
let prevSurveyed = 0;
let prevDepotsTaken = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const time = now / 1000;

  if (started && world.status === "playing" && !shot) {
    // In screenshot mode the world is frozen: the preset state (scan
    // progress, fuel, log) must not tick away before the capture.
    handleClick();
    // A clicked scan target holds the scan key while the ship is in range.
    if (scanTarget) {
      const site = SITES.find((s) => s.id === scanTarget);
      input.scan = !!site && !world.surveyed[site.id]
        && Math.hypot(world.ship.x - site.x, world.ship.y - site.y) < site.radius + 150;
      if (!input.scan && world.surveyed[site?.id]) scanTarget = null;
    }
    stepWorld(world, input, dt);
    // Sound cues on the events the loop can see.
    if (world.scanning && time - lastScanTick > 0.5) {
      lastScanTick = time;
      audio.scanTick();
    }
    if (surveyedCount(world) > prevSurveyed) {
      prevSurveyed = surveyedCount(world);
      audio.discovered();
    }
    const depotsTaken = world.depots.filter((d) => d.taken).length;
    if (depotsTaken > prevDepotsTaken) {
      prevDepotsTaken = depotsTaken;
      audio.refuel();
    }
    if (world.status === "won" && prevStatus === "playing") audio.win();
    if (world.status === "lost" && prevStatus === "playing") audio.hit();
    prevStatus = world.status;
  }

  drawGame(ctx, world, stars, { zoom: 0.55, guides: started && shot !== "start" }, time);
  if (!started || shot === "start") drawTitle(ctx, time);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
