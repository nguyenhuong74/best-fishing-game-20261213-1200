# Stillwater — a day on the lake

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/nguyenhuong74/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/nguyenhuong74/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Stillwater** is an original 2D fishing game: one angler, one wooden pier,
and a whole lake of fish. Pick a spot and a time of day, cast out, watch
the bobber, strike when it dips — then fight the fish on a line that can
snap. Every catch goes into the day's log with its weight and its worth,
and the coins you earn buy better rods, stronger line and tastier bait
for the next day.

## How it plays

- **Pick a spot and a time.** Sunny Shallows (small fish, quick bites),
  The Deep Hole (big fish, long fights), Lily Reeds (rare fish at dusk);
  Dawn, Midday or Dusk — the light, the bite rate and which fish are out
  all change. Click a card, or press `1`/`2`/`3` and `Q`/`W`/`E`.
- **Cast.** Move the mouse to aim, click or press `Space` to cast. A
  longer rod casts further; the far water holds bigger fish.
- **Read the bite.** The bobber floats, the fish swim below. When it dips
  and the `!` flashes, strike with `Space` or a click — inside the window.
  Strike early and you only startle the water; wait too long and the fish
  is gone after three nibbles.
- **Fight the fish, don't mash.** Hold `Space` or the mouse to reel; the
  tension climbs. Let go and it falls — but a resting fish slips line
  back out. When the fish **runs**, the line goes red: release, or it
  snaps. Land it when the distance hits zero.
- **Six casts a day.** The catch log (top right) lists every fish, its
  weight and its worth, with the day's total at the bottom. Press `E`
  (or run out of casts) to end the day and see what it was worth.
- **Spend the day's coins.** Press `B` for the tackle shop: longer rods,
  stronger line (a higher tension limit) and better bait (bigger fish
  take notice). Gear and coins carry over to the next day.
- **Six species, each with its own look and fight:** Bluegill,
  Pumpkinseed Sunfish, Yellow Perch, Largemouth Bass, Channel Catfish —
  and the Golden Koi, which only shows in the reeds at dusk.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no
network requests: `game/` is plain static files (HTML + ES modules +
canvas, sounds synthesised with WebAudio).

## Files

- `game/index.html` — the page, canvas only
- `game/src/main.js` — game loop, screens, input routing, event sounds
- `game/src/config.js` — every tunable number: spots, times, gear, tension
- `game/src/species.js` — the six fish: looks, sizes, values, habits
- `game/src/fish.js` — ambient swimmers and the hooked fish's runs
- `game/src/fishing.js` — the cast / wait / bite / fight state machine
- `game/src/shop.js` — the day's ledger, the catch log, the tackle shop
- `game/src/render.js` — all drawing: sky, water, pier, angler, fish, HUD
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesised sound effects (WebAudio, no files)
- `game/src/random.js` — seeded random numbers for replayable states
- `game/src/shots.js` — the four deterministic screenshot states
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/`
  to `/output`, writes `dossier.json` via `vendor/makefun-game.ts`)
- `screenshots/` — 4 real renders of the game running in headless Chrome

## Screenshots

The cover (`1-cover.png`) shows the game at its best: a bass running on
the line at dusk, tension high, the day's catch log full on the right.
`2-bite.png` is the strike moment — bobber dipped, `!` flashing.
`3-catch.png` is the Golden Koi landed. `4-shop.png` is the tackle shop
open over the lake.
