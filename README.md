# Stellar Drift — Surveyor of the Veil

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ghalydongdong/stellar-drift-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ghalydongdong/stellar-drift-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original 2D space exploration game that plays offline in a desktop browser from its own files. Pilot the survey ship **AURORA** through a charted sector: scan all 5 planets, collect ore and data, dodge drifting asteroids, and dock at the relay station to refuel and repair. Surveying a whole sector opens the next, denser one.

Local measurement: `MAKEFUN_OUTPUT_DIR=out node main.ts` runs clean, dossier.json 451,005 bytes (< 1.5 MiB); 4 real rendered screenshots 1280x800, 69-82 KB each. Fee $0 (no_entry_fee).

## How to play

- **WASD / arrow keys** — thrust the ship (fuel burns while thrusting)
- **Hold mouse** — steer toward the cursor
- **P** — pause
- Sit inside a planet's dashed survey ring until the scan completes (+150 pts, ore and data)
- Fly over cyan crystals to collect ore (+25 pts each)
- Dock near the relay station to refuel and repair hull
- Game over when the hull hits 0% or the ship runs out of fuel far from the station

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots are staged deterministically: `?shot=start|play|survey|end&seed=1`.

## Layout

- `main.ts` — entrypoint: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `game/index.html` — the page; `game/src/` — the game, one file per job (`config`, `random`, `world`, `input`, `render`, `shots`, `main`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of this game's own code

Built for the [make.fun best space exploration game bounty](https://make.fun/c/best-space-exploration-game-20261204-1200).
