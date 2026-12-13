# Last Light Lagoon

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/archerxyzv1/best-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/archerxyzv1/best-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**One dock, one rod, and every fish in the lagoon before dark.**

A complete fishing game that plays offline in a desktop browser from its own
static files — no build step, no network requests, no libraries. Every scene
is painted with canvas shapes and every sound is synthesized with WebAudio.

![Last Light Lagoon — reeling in a Golden Koi at golden hour](screenshots/2-play.jpg)

## How to play

Each day lasts 100 seconds and carries a coin quota. Meet it and you choose
one of three upgrades before tomorrow; miss it and the run ends with your
logbook. The sky changes every day — dawn, bright noon, golden hour, dusk,
then starlight with fireflies and a sweeping lighthouse beam.

1. **Cast** — hold `Space`, mouse or touch to charge the power meter, release
   to throw. The golden zone casts deep, where the rare fish live.
2. **Hook** — watch the bobber. Nibbles telegraph the bite; press the instant
   it dives. A fast press is a *Perfect Hook* and pays bonus coins.
3. **Reel** — hold to pull the fish in, but ease off when it fights: the line
   tension meter tells you when it's about to snap, and a slack line lets the
   fish slip away.

Twelve species wait below the surface, from the humble Pond Perch and the
occasional Old Boot to the epic King Salmon and the legendary Starlight
Sturgeon. Consecutive catches build a combo multiplier, and the logbook
(`L`) records every species, its best weight and what it has earned you.

| Key | Action |
| --- | --- |
| `Space` / mouse / touch (hold & release) | Charge, cast, hook, reel |
| `1` `2` `3` | Pick an upgrade between days |
| `L` | Logbook |
| `P` / `Esc` | Pause |
| `M` | Mute |
| `R` | Restart after a failed day |

## Run it

Play in the browser (any static server works):

```sh
node serve.ts        # then open http://localhost:8080
```

Hand the entry in exactly as the grader runs it (Node 22+, standard library
only — copies `game/` and `screenshots/` to the output directory and writes
the judge's `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; `game/src/` holds the ES modules:
  `config.js` (palettes, species, upgrades), `world.js` (the simulation),
  `render.js` (all canvas art), `audio.js` (synthesized sound),
  `input.js` (keyboard/mouse/touch), `shots.js` (the `?shot=` scenes behind
  the screenshots), `main.js` (boot and loop), `random.js` (seeded RNG).
- `screenshots/` — four real renders of the game: title, mid-reel fight,
  catch card, and the day-complete log with the upgrade shop.
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts` — the entry program, a
  local static server, and the vendored make.fun dossier library.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
