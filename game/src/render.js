// AETHER SURVEY — rendering.
// One canvas, one camera that follows the ship. The HUD is drawn on the same
// canvas so a screenshot always shows the whole game: ship, planets, the
// resource figures and the discovery log.

import { WORLD, HOME, SITES } from "./config.js";
import { surveyedCount, totalResources, nearestSite, guideTarget } from "./world.js";

export function drawGame(ctx, world, stars, view, time) {
  const W = 1280, H = 720;
  // Deep-space background.
  ctx.fillStyle = "#050814";
  ctx.fillRect(0, 0, W, H);

  // Camera: keep the ship near the centre, clamped to the world edges.
  // Screen shake (after an asteroid hit) offsets it briefly.
  const shakeMag = world.shake > 0 ? world.shake * 18 : 0;
  const shX = shakeMag ? (Math.random() - 0.5) * shakeMag : 0;
  const shY = shakeMag ? (Math.random() - 0.5) * shakeMag : 0;
  const camX = Math.max(0, Math.min(WORLD.width - W / view.zoom, world.ship.x - W / (2 * view.zoom))) + shX;
  const camY = Math.max(0, Math.min(WORLD.height - H / view.zoom, world.ship.y - H / (2 * view.zoom))) + shY;
  ctx.save();
  ctx.scale(view.zoom, view.zoom);
  ctx.translate(-camX, -camY);

  // Stars, twinkling gently.
  for (const s of stars) {
    const a = 0.45 + 0.35 * Math.sin(time * 1.5 + s.twinkle);
    ctx.globalAlpha = a;
    ctx.fillStyle = s.warm ? "#ffe9c4" : "#cfe4ff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The sun at the centre of the Reach.
  const sunGlow = ctx.createRadialGradient(1600, 1000, 10, 1600, 1000, 190);
  sunGlow.addColorStop(0, "rgba(255, 214, 102, 0.9)");
  sunGlow.addColorStop(0.25, "rgba(255, 170, 60, 0.35)");
  sunGlow.addColorStop(1, "rgba(255, 170, 60, 0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(1600, 1000, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(1600, 1000, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.arc(1600, 1000, 30, 0, Math.PI * 2);
  ctx.fill();

  // Hearth Station, home base.
  drawStation(ctx, HOME.x, HOME.y, HOME.radius, HOME.color, "HEARTH STATION");
  drawRing(ctx, HOME.x, HOME.y, HOME.radius + 26, "rgba(255, 209, 102, 0.5)", "REFUEL");

  // Survey sites: planets, the derelict ark, the anomaly.
  const next = nearestSite(world);
  for (const site of SITES) {
    const done = world.surveyed[site.id];
    drawSite(ctx, site, done, time);
    if (!done) {
      drawRing(ctx, site.x, site.y, site.radius + 150, "rgba(144, 224, 239, 0.35)", "SCAN RANGE");
    }
    if (next && next.site.id === site.id && !world.scanning) {
      // Pulsing gold beacon on the nearest unsurveyed site: follow it.
      const pulse = 0.5 + 0.5 * Math.sin(time * 4);
      ctx.strokeStyle = `rgba(255, 209, 102, ${0.35 + 0.45 * pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(site.x, site.y, site.radius + 28 + pulse * 8, 0, Math.PI * 2);
      ctx.stroke();
      label(ctx, site.x, site.y - site.radius - 34, "NEXT ▸", "#ffd166");
    }
    if (world.scanning && world.scanning.siteId === site.id) {
      drawScanProgress(ctx, site, world.scanning.progress);
    }
  }

  // Asteroids.
  for (const a of world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.spin * 0.4);
    ctx.fillStyle = "#8d99ae";
    ctx.strokeStyle = "#5c677d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rr = a.r * (0.8 + 0.25 * Math.sin(i * 2.7));
      const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Fuel depots.
  for (const depot of world.depots) {
    if (depot.taken) continue;
    ctx.fillStyle = "#06d6a0";
    ctx.fillRect(depot.x - 10, depot.y - 10, 20, 20);
    ctx.fillStyle = "#050814";
    ctx.font = "bold 14px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("F", depot.x, depot.y + 1);
    label(ctx, depot.x, depot.y - 26, "FUEL", "#06d6a0");
  }

  // The survey ship: a small white dart with a glowing engine flame.
  drawShip(ctx, world.ship, time);

  // Particle bursts (survey discoveries, asteroid hits, the win).
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.restore();

  // ---- HUD (screen space) ----
  drawHud(ctx, world, time, view.guides !== false);
  if (view.guides !== false) {
    drawCompass(ctx, world, camX, camY, view.zoom);
    drawMinimap(ctx, world);
  }
}

function label(ctx, x, y, text, color) {
  ctx.font = "bold 13px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawRing(ctx, x, y, r, color, text) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (text) {
    ctx.font = "11px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.fillText(text, x, y - r - 10);
  }
}

function drawStation(ctx, x, y, r, color, name) {
  ctx.fillStyle = "#2b2d42";
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - r - 18, y);
  ctx.lineTo(x + r + 18, y);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, x, y + r + 22, name, color);
}

function drawSite(ctx, site, done, time) {
  // Planet body with a soft atmosphere rim.
  const glow = ctx.createRadialGradient(site.x, site.y, site.radius * 0.5, site.x, site.y, site.radius * 1.6);
  glow.addColorStop(0, site.color + "55");
  glow.addColorStop(1, site.color + "00");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = site.color;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface markings, different per kind.
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  if (site.kind === "planet") {
    ctx.beginPath();
    ctx.ellipse(site.x - site.radius * 0.3, site.y - site.radius * 0.2, site.radius * 0.45, site.radius * 0.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(site.x + site.radius * 0.25, site.y + site.radius * 0.3, site.radius * 0.35, site.radius * 0.16, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === "station") {
    ctx.fillStyle = "#2b2d42";
    ctx.fillRect(site.x - 26, site.y - 8, 52, 16);
    ctx.fillStyle = site.color;
    ctx.fillRect(site.x - 8, site.y - 20, 16, 40);
  } else {
    // The Anomaly pulses.
    const pulse = 0.6 + 0.4 * Math.sin(time * 3);
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  label(ctx, site.x, site.y + site.radius + 22, site.name.toUpperCase(), done ? "#06d6a0" : "#ffffff");
  if (done) {
    ctx.font = "bold 15px monospace";
    ctx.fillStyle = "#06d6a0";
    ctx.textAlign = "center";
    ctx.fillText("✓ SURVEYED", site.x, site.y + site.radius + 42);
  } else {
    ctx.font = "13px monospace";
    ctx.fillStyle = "#ffd166";
    ctx.textAlign = "center";
    ctx.fillText(`+${site.amount} ${site.resource}`, site.x, site.y + site.radius + 42);
  }
}

function drawScanProgress(ctx, site, progress) {
  ctx.strokeStyle = "#06d6a0";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius + 12, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  ctx.font = "bold 16px monospace";
  ctx.fillStyle = "#06d6a0";
  ctx.textAlign = "center";
  ctx.fillText(`SCANNING ${Math.round(progress * 100)}%`, site.x, site.y - site.radius - 34);
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.scale(1.5, 1.5);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 6;
    ctx.fillStyle = "#ff9f1c";
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#f8f9fa";
  ctx.strokeStyle = "#4361ee";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#4361ee";
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCompass(ctx, world, camX, camY, zoom) {
  // Gold arrow at the screen edge pointing at the current guide target
  // (next site — or the nearest refuel when fuel is low), so the player
  // always knows where to fly next, even off-screen.
  const target = guideTarget(world);
  if (!target || world.status !== "playing") return;
  const sx = (target.x - camX) * zoom;
  const sy = (target.y - camY) * zoom;
  if (sx > 60 && sx < 1220 && sy > 90 && sy < 660) return; // already visible
  const cx = 640, cy = 360;
  const ang = Math.atan2(sy - cy, sx - cx);
  const ex = cx + Math.cos(ang) * 300;
  const ey = cy + Math.sin(ang) * 220;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.fillStyle = target.kind === "refuel" ? "#06d6a0" : "#ffd166";
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = "bold 13px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = target.kind === "refuel" ? "#06d6a0" : "#ffd166";
  ctx.fillText(`${target.name.toUpperCase()} ${Math.round(target.dist)}m`, ex, ey + 28);
}

function drawMinimap(ctx, world) {
  // Compact chart of the whole Reach, top-right under the top bar.
  const mx = 1092, my = 76, mw = 170, mh = 106;
  const sx = mw / 3200, sy = mh / 2000;
  ctx.fillStyle = "rgba(5, 8, 20, 0.72)";
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = "rgba(207, 228, 255, 0.35)";
  ctx.strokeRect(mx, my, mw, mh);
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 10px monospace";
  ctx.textAlign = "left";
  ctx.fillText("CHART", mx + 6, my + 13);
  // Sun + home.
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(mx + 1600 * sx, my + 1000 * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffd166";
  ctx.strokeRect(mx + 1600 * sx - 5, my + 1000 * sy - 5, 10, 10);
  for (const site of SITES) {
    ctx.fillStyle = world.surveyed[site.id] ? "#06d6a0" : site.color;
    ctx.beginPath();
    ctx.arc(mx + site.x * sx, my + site.y * sy, world.surveyed[site.id] ? 3 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ship.
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(mx + world.ship.x * sx, my + world.ship.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(mx + world.ship.x * sx, my + world.ship.y * sy, 5, 0, Math.PI * 2);
  ctx.stroke();
}

function drawHud(ctx, world, time, guides = true) {
  const W = 1280;
  // Top bar: title, resources, score.
  ctx.fillStyle = "rgba(5, 8, 20, 0.72)";
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 22px monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("AETHER SURVEY", 18, 24);
  ctx.font = "13px monospace";
  ctx.fillStyle = "#cfe4ff";
  ctx.fillText("Chart the Ember Reach  ·  survey all 6 sites, then dock home", 18, 48);

  const res = totalResources(world);
  ctx.textAlign = "right";
  ctx.font = "bold 16px monospace";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`SITES ${surveyedCount(world)}/6   RESOURCES ${res}   SCORE ${world.score}`, W - 18, 24);
  ctx.font = "13px monospace";
  ctx.fillStyle = "#ffd166";
  const parts = Object.entries(world.resources).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`);
  ctx.fillText(parts.length ? parts.join("  ·  ") : "No resources yet — fly to a planet and scan it", W - 18, 48);

  // Objective line: the next site (or nearest refuel when fuel is low)
  // and how far away it is.
  const next = guideTarget(world);
  if (guides && world.status === "playing") {
    ctx.textAlign = "left";
    ctx.font = "bold 15px monospace";
    ctx.fillStyle = next && next.kind === "refuel" ? "#06d6a0" : "#ffd166";
    if (next) {
      const verb = next.kind === "refuel" ? "refuel at" : "hold E (or click) in its ring to scan";
      ctx.fillText(`NEXT ▸ ${next.name} — ${Math.round(next.dist)}m   ·   ${verb}`, 18, 84);
    } else {
      ctx.fillText("ALL SITES SURVEYED ▸ dock at Hearth Station to finish!", 18, 84);
    }
  }

  // Bottom-left: fuel + hull + time bars. Fuel flashes when low.
  const fuelFlash = world.fuel < 25 && Math.sin(time * 6) > 0;
  drawBar(ctx, 18, 640, 220, 14, world.fuel / 100, fuelFlash ? "#ef476f" : "#06d6a0", `FUEL ${Math.round(world.fuel)}%${world.fuel < 25 ? " — LOW!" : ""}`);
  drawBar(ctx, 18, 662, 220, 14, world.hull / 100, "#ef476f", `HULL ${Math.round(world.hull)}%`);
  drawBar(ctx, 18, 684, 220, 14, world.timeLeft / 480, "#90e0ef", `TIME ${Math.floor(world.timeLeft / 60)}:${String(Math.floor(world.timeLeft % 60)).padStart(2, "0")}`);

  // Bottom-right: discovery log.
  ctx.fillStyle = "rgba(5, 8, 20, 0.72)";
  ctx.fillRect(W - 430, 560, 412, 142);
  ctx.strokeStyle = "rgba(207, 228, 255, 0.35)";
  ctx.strokeRect(W - 430, 560, 412, 142);
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 13px monospace";
  ctx.textAlign = "left";
  ctx.fillText("SHIP'S LOG", W - 416, 578);
  ctx.font = "13px monospace";
  ctx.fillStyle = "#e8f0ff";
  world.log.slice(-5).forEach((line, i) => {
    ctx.fillText(`› ${line}`, W - 416, 600 + i * 19, 390);
  });

  // Controls hint.
  ctx.fillStyle = "rgba(207, 228, 255, 0.75)";
  ctx.font = "12px monospace";
  ctx.textAlign = "left";
  ctx.fillText("WASD / arrows: thrust & turn   ·   E or click: scan   ·   SPACE: brake   ·   R: restart", 260, 712);

  // "Hold E" prompt while inside a scan ring and not yet scanning.
  if (world.status === "playing" && !world.scanning) {
    const near = SITES.find((s) => !world.surveyed[s.id] && Math.hypot(world.ship.x - s.x, world.ship.y - s.y) < s.radius + 150);
    if (near) {
      ctx.font = "bold 20px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#06d6a0";
      ctx.strokeStyle = "rgba(0,0,0,0.7)";
      ctx.lineWidth = 4;
      ctx.strokeText(`HOLD E TO SCAN ${near.name.toUpperCase()}`, W / 2, 620);
      ctx.fillText(`HOLD E TO SCAN ${near.name.toUpperCase()}`, W / 2, 620);
    }
  }

  // Flash message, centre screen.
  if (world.message && time < world.messageUntil) {
    ctx.font = "bold 30px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#06d6a0";
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.lineWidth = 5;
    ctx.strokeText(world.message, W / 2, 130);
    ctx.fillText(world.message, W / 2, 130);
  }

  // End screens.
  if (world.status !== "playing") {
    ctx.fillStyle = "rgba(5, 8, 20, 0.78)";
    ctx.fillRect(0, 0, W, 720);
    ctx.textAlign = "center";
    if (world.status === "won") {
      ctx.fillStyle = "#06d6a0";
      ctx.font = "bold 52px monospace";
      ctx.fillText("MISSION COMPLETE", W / 2, 280);
      ctx.fillStyle = "#ffffff";
      ctx.font = "22px monospace";
      ctx.fillText(`All six sites surveyed. Final score: ${world.score}`, W / 2, 330);
      ctx.fillText(`Resources gathered: ${totalResources(world)}   ·   Time left: ${Math.round(world.timeLeft)}s`, W / 2, 365);
      if (world.breakdown) {
        ctx.fillStyle = "#cfe4ff";
        ctx.font = "18px monospace";
        ctx.fillText(`Sites ${world.breakdown.sites}  +  Resources ${world.breakdown.resources}  +  Time bonus ${world.breakdown.timeBonus}  +  Hull bonus ${world.breakdown.hullBonus}`, W / 2, 400);
      }
    } else if (world.status === "lost") {
      ctx.fillStyle = "#ef476f";
      ctx.font = "bold 52px monospace";
      ctx.fillText("SHIP LOST", W / 2, 300);
      ctx.fillStyle = "#ffffff";
      ctx.font = "22px monospace";
      ctx.fillText(`Score: ${world.score}   ·   Sites surveyed: ${surveyedCount(world)}/6`, W / 2, 350);
    } else {
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 52px monospace";
      ctx.fillText("TIME'S UP", W / 2, 300);
      ctx.fillStyle = "#ffffff";
      ctx.font = "22px monospace";
      ctx.fillText(`Score: ${world.score}   ·   Sites surveyed: ${surveyedCount(world)}/6`, W / 2, 350);
    }
    ctx.fillStyle = "#cfe4ff";
    ctx.font = "16px monospace";
    ctx.fillText("Press R to fly again", W / 2, 440);
  }
}

function drawBar(ctx, x, y, w, h, frac, color, text) {
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 11px monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + w + 10, y + h / 2);
}

// Title screen, drawn instead of the HUD while the run has not started.
export function drawTitle(ctx, time) {
  const W = 1280, H = 720;
  ctx.fillStyle = "rgba(5, 8, 20, 0.82)";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 64px monospace";
  ctx.fillText("AETHER SURVEY", W / 2, 220);
  ctx.fillStyle = "#e8f0ff";
  ctx.font = "22px monospace";
  ctx.fillText("Chart the Ember Reach — six sites, one ship, one tank of fuel.", W / 2, 270);
  ctx.font = "18px monospace";
  ctx.fillStyle = "#90e0ef";
  ctx.fillText("Survey every planet, station and anomaly, then dock at Hearth Station.", W / 2, 305);
  ctx.fillStyle = "#ffffff";
  ctx.font = "17px monospace";
  ctx.fillText("WASD / arrows — fly      E or click — scan      SPACE — brake", W / 2, 380);
  ctx.fillText("Fuel runs out. Asteroids hurt. The clock runs for 8 minutes.", W / 2, 412);
  ctx.fillStyle = "#ffd166";
  ctx.fillText("Follow the gold arrow and the chart (top-right) to your next site.", W / 2, 444);
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#06d6a0";
  ctx.font = "bold 26px monospace";
  ctx.fillText("CLICK OR PRESS ANY KEY TO LAUNCH", W / 2, 500);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#cfe4ff";
  ctx.font = "14px monospace";
  ctx.fillText("An original game — art, names and sounds made for this bounty.", W / 2, 640);
}
