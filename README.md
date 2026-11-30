# FROSTLINE: survive 7 arctic nights — gather, craft, keep the fire alive

[![bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Nadanese93/best-survival-game-frostline/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Nadanese93/best-survival-game-frostline/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original top-down arctic survival game, built for the Make.fun "Make the best survival game" bounty. You are a hooded trapper with a lantern, dropped on a snowfield with a pine forest, a frozen lake and distant mountains. Gather by day, craft before dark, survive the night — seven nights, to dawn of Day 8.

## How it plays

- **Three meters, all visible:** Health, Hunger and Warmth. Warmth drains at night and fast in blizzards; fire and shelter restore it. Hunger drains steadily; starving or freezing costs Health.
- **Gather:** driftwood and pine branches (wood), stone, berries, and fish from the ice hole on the frozen lake. Six-slot inventory with icons and counts.
- **Craft (C), each answering a danger:** Campfire (4 wood + 2 stone — restores Warmth, scares wolves), Igloo (6 wood + 4 stone — shelter that blocks blizzards), Torch (2 wood + 1 fish — light radius at night), Spear (3 wood + 1 stone — drive off a wolf with a click).
- **Threats:** wolves spawn at night and hunt you — a howl and a red edge-arrow warn you before they arrive; blizzards cut visibility and drain Warmth. Day is for gathering; night is dangerous.
- **Trade-offs:** wood spent on a fire cannot become a spear; a fish eaten for Hunger cannot become torch oil; staying out gathering at dusk risks wolves.
- **Win / lose:** survive to dawn of Day 8 to win; Health 0 ends the run with final stats. Both screens have a working restart.

## Controls

WASD / arrows — move · E or click — gather / fish / interact · Q — eat · C — craft menu (click a recipe or press 1–4) · M — mute · Enter — start / restart

## Tech

- Canvas 2D, vanilla ES modules, no libraries, no external assets, no network requests — everything is drawn in code.
- WebAudio-synthesised sound effects only (pickup blip, craft thunk, wolf howl, day/night chime). No audio files.
- Day/night cycle (90 s day / 60 s night) with a sun/moon dial, snowfall, blizzards and aurora.
- Deterministic screenshot staging via `?shot=cover|title|night|end` for the hand-in screenshots.

## Run it

Serve `game/` with any static server and open `index.html`, e.g. `node serve.ts` then open http://localhost:8080. No build step.

## Layout

- `game/index.html`, `game/style.css` — page and chrome
- `game/src/main.js` — game loop, states, input, camera
- `game/src/world.js` — terrain, lake, pines, weather, day/night
- `game/src/player.js` — movement and the three meters
- `game/src/gather.js` — resource nodes, fishing, pickups
- `game/src/craft.js` — recipes and the craft menu
- `game/src/threats.js` — wolves and blizzards
- `game/src/hud.js` — bars, inventory, clock, title and end screens
- `game/src/audio.js` — synthesised sound effects
- `game/src/shots.js` — deterministic screenshot staging

MIT licensed. All art, names and code are original.
