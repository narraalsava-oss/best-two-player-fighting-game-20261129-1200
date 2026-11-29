# Ember vs Tide — a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/narraalsava-oss/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/narraalsava-oss/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun best two-player fighting game bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). Two elemental spirits — Ember (fire) and Tide (water) — duel on a floating arena at dusk. Best of 3 rounds, 60 seconds a round.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step.

| | Player 1 — Ember | Player 2 — Tide |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch & block | S | ↓ |
| Jab (fast, short reach) | F | , |
| Heavy kick (slow, long reach) | G | . |
| Special | H — Cinder Dash | / — Surge Wave |

Hold away from your rival to block. Blocking stops most damage (1 chip). The special recharges over 2.5 seconds. Press Enter for two players, or C to fight the CPU as Ember. P pauses.

## Moves and depth

- **Jab** — 4-frame startup, short reach, 5 damage. Safe, fast, keeps pressure on.
- **Heavy kick** — 11-frame startup, long reach, 11 damage, big knockback. Punishes whiffs, but a blocked or missed kick is very punishable.
- **Cinder Dash (Ember)** — a lunging dash strike, 12 damage, closes distance fast; a long recovery if it misses.
- **Surge Wave (Tide)** — a slow wave projectile that crosses the whole arena; block it or jump it.
- **Feel** — hit-stop freezes the action on every clean hit, hit sparks, screen shake, knockback, and synthesised WebAudio sounds (no audio files).

## Layout

- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`).
- `game/index.html` — the page; `game/src/` holds the source, one job per file:
  - `config.js` — tuning, palette, controls; `random.js` — seeded RNG;
  - `input.js` — two-player keyboard; `moves.js` — move data;
  - `fighter.js` — fighter state machine and attacks;
  - `match.js` — match flow, collisions, projectiles, timer, rounds;
  - `particles.js` — sparks, dust, embers, droplets; `audio.js` — synth SFX;
  - `ai.js` — the optional CPU opponent; `render.js` — stage, fighters, HUD;
  - `shots.js` — the staged screenshot scenes; `main.js` — boot and loop.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
- `screenshots/` — 4 real renders of the game's own code (cover: the heavy kick landing).
