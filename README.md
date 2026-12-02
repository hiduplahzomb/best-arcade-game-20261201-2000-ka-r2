[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?ref=2wgaefze)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/hiduplahzomb/best-arcade-game-20261201-2000-ka-r2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?ref=2wgaefze)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/hiduplahzomb/best-arcade-game-20261201-2000-ka-r2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?ref=2wgaefze)

# KRAKEN HARBOR: Salvage Rush

A one-screen arcade game: steer the rescue skiff **GULL-7** through a neon night harbour,
catch falling cargo crates, dodge the mines, and graze a mine for a near-miss bonus. Chain
crates to raise the combo multiplier to **x8**, survive 12 escalating waves — spiral, rain,
crossfire — and face **OLD MAW**, the kraken-crane boss, in the final wave. One round lasts
99 seconds; three lives; instant restart with R.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Arrows / WASD or hold the mouse to steer, Space to start, P to pause, M to mute, R to
restart. No build step, no network: everything the game loads is a file under `game/`,
and all sounds are synthesised with WebAudio.

## Layout

- `game/` — the playable game (`index.html` + ES modules under `src/`, one job per file)
- `screenshots/` — 4 screenshots, the first by name is the cover
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged
