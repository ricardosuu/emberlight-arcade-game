# Emberlight

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ricardosuu/emberlight-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ricardosuu/emberlight-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the make.fun "Make the best arcade game"
bounty. You are a lantern wisp keeping the night garden lit: gather
drifting embers, chain them into combos, and dodge the shadow moths that
want to snuff your light out. Each wave asks for more embers and fields
more moths; a golden ember is worth five times the points, but it always
blooms near danger.

## How to play

- **Move** — WASD / arrow keys, or the mouse (the wisp glides toward it)
- **Dash** — SPACE or click: a burst of speed with a moment of safety
  (2.5 s cooldown, green ring means ready)
- **Pause** — P or Esc · **Mute** — M
- **Goal** — collect the wave's ember quota to clear the wave; each wave
  is faster and more crowded than the last
- **Lives** — 3 lanterns; a moth's touch costs one and breaks your combo

Scoring pays for risk: chained embers raise the multiplier up to x5,
golden embers pay 50 x multiplier, and clearing a wave pays
100 x the wave number.

## Run it

The game is plain static files under `game/` — no build step, no network
request. Serve the folder with any static server and open `index.html`
in desktop Chrome:

```sh
node serve.ts   # or: python3 -m http.server -d game
```

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json`
- `game/index.html` — the page, a full-window canvas
- `game/src/config.js` — tuning constants and the wave table
- `game/src/random.js` — seeded random source
- `game/src/input.js` — keyboard, mouse and pointer state
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/world.js` — the simulation: wisp, embers, moths, waves,
  combos, dashes and lives
- `game/src/render.js` — canvas drawing and the HUD
- `game/src/shots.js` — staged scenes (`?shot=start|play|end`) used
  for the screenshots
- `game/src/main.js` — the frame loop and state machine
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — 3 real renders of the game running in Chrome

## License

MIT — see `LICENSE`.
