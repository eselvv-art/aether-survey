# AETHER SURVEY

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/OWNER/aether-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/OWNER/aether-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Chart the Ember Reach — six sites, one ship, one tank of fuel. A complete
space exploration game: fly a survey ship with inertia and drift, scan six
planets, stations and anomalies, gather Helium-3, bio-samples, ice cores,
alloys, relics and survey data, dodge asteroids, refuel at depots, and dock
back at Hearth Station before the 8-minute clock runs out.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. No build step, no network:
every file the game loads sits under `game/`. Controls: WASD / arrows to fly,
E or click to scan, SPACE to brake, R to restart.

## How it is built

- `game/src/config.js` — the Ember Reach: sites, asteroids, fuel depots, tuning
- `game/src/world.js` — physics, scanning, resources, win/lose rules
- `game/src/render.js` — canvas drawing: ship, planets, HUD, log, end screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files
- `game/src/random.js` — seeded starfield, same sky every run
- `game/src/shots.js` — fixed screenshot states (`?shot=start|play|end`)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the kit's vendored library

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
