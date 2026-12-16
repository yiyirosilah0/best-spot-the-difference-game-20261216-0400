# Kitewind Terraces — Spot the Difference

![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)
![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/yiyirosilah0/best-spot-the-difference-game-20261216-0400/rank.svg)
![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/yiyirosilah0/best-spot-the-difference-game-20261216-0400/reward.svg)

Entry for the make.fun bounty **"Make the best spot the difference game"**:
<https://make.fun/bounty/best-spot-the-difference-game-20261216-0400>

Four hand-drawn-by-code scenes, each shown as an ORIGINAL / CHANGED pair.
Somewhere between the two pictures, 8–10 small things quietly changed —
a kite turned teal, a cat left its boat, the workshop clock jumped,
a flamingo wandered off. Find them all.

## Scenes

1. **Kite Festival Terraces** — 10 differences over flooded rice terraces
2. **Floating Market Dawn** — 8 differences among lanterns and fruit boats
3. **Toy Rocket Workshop** — 10 differences around a very serious rocket
4. **Paper Zoo Twilight** — 10 differences with a giraffe in a scarf

## How to play

- **Click / tap** either picture to mark a difference. A green ring and
  check appear on both sides; a wrong click costs 25 points and adds 5
  seconds to the clock.
- **Keyboard:** Arrow keys / WASD move the reticle, **Space** marks,
  **Q / E** switch picture, **H** spends a hint (gold pulse, −50 points,
  3 per scene), **1–4** jump to a scene, **N** next scene, **R** restart,
  **P** pause, **M** mute.
- Streaks pay bonus points; finishing a scene earns a time bonus and
  1–3 stars. Clear all four scenes for the final score.
- The big counter up top always shows how many differences remain.

Everything is procedural: canvas art drawn from code, WebAudio synth
sound effects, no external assets, no network. Works offline.

## Run it

```sh
node serve.ts          # http://127.0.0.1:8137/   (?shot=1..4 for screenshot poses)
node main.ts           # hand-in: copies game/ + screenshots/ to $MAKEFUN_OUTPUT_DIR (default /output) and writes dossier.json
```

## Layout

- `game/index.html` — page shell (1280×720 canvas, scales to fit)
- `game/art.js` — the four procedural scenes and their difference lists
- `game/game.js` — game state, input, HUD, sound, screenshot poses
- `screenshots/` — four 1280×720 renders of the game itself
- `main.ts` — make.fun hand-in program; `vendor/makefun-game.ts` — kit library (unchanged)
- `serve.ts` — tiny static server for local play; `shots.json` — screenshot list

## License

MIT — see [LICENSE](LICENSE).
