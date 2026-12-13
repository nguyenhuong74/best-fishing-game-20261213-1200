// main.js: Stillwater's game loop. It owns the screens (title, play,
// caught card, shop, day end), routes input to the fishing state
// machine, and turns its events into sounds, log entries and screens.

import { VIEW_W, VIEW_H, WATER_Y, SPOTS, TIMES, spotById, timeById, DAY_CASTS } from './config.js';
import { mulberry32, freshSeed } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { makeSwimmer, updateSwimmers } from './fish.js';
import {
  createFishing,
  aimCast,
  startCast,
  strike,
  updateFishing,
  drainEvents,
} from './fishing.js';
import { createLedger, gearStats, recordCatch, buyGear, shopRows, startNextDay } from './shop.js';
import { speciesById } from './species.js';
import {
  drawSky,
  drawWater,
  drawPier,
  drawAngler,
  drawFish,
  drawLine,
  drawBobber,
  drawHud,
  drawTension,
  drawBiteAlert,
  drawLog,
  drawTitle,
  drawShop,
  drawCaught,
  drawDayEnd,
  drawHints,
} from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const audio = createAudio();

function createGame() {
  const seed = freshSeed();
  const rng = mulberry32(seed);
  return {
    screen: 'title',
    spot: SPOTS[0],
    time: TIMES[1],
    spots: SPOTS,
    times: TIMES,
    rng,
    seed,
    fishing: createFishing(),
    ledger: createLedger(),
    swimmers: [],
    lastCatch: null,
    shopOpen: false,
    shopRowsData: [],
    t: 0,
    reelSoundTimer: 0,
    shotName: null,
  };
}

const game = createGame();
for (let i = 0; i < 8; i++) game.swimmers.push(makeSwimmer(game.rng));

function inside(box, x, y) {
  return box && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

// Fishing events become sounds and ledger entries here, never inside
// the state machine — the machine stays pure and testable.
function handleEvents() {
  for (const event of drainEvents(game.fishing)) {
    if (event.type === 'cast') {
      audio.cast();
      game.ledger.castsLeft = Math.max(0, game.ledger.castsLeft - 1);
    } else if (event.type === 'bite') {
      audio.bite();
    } else if (event.type === 'hooked') {
      audio.splash();
    } else if (event.type === 'caught') {
      const entry = recordCatch(game.ledger, event.species, event.kg, event.value);
      game.lastCatch = { species: speciesById(event.species), kg: event.kg, value: event.value };
      game.screen = 'caught';
      audio.catchJingle();
      audio.coin();
    } else if (event.type === 'lineSnapped') {
      audio.snap();
    } else if (event.type === 'escaped') {
      audio.escape();
    } else if (event.type === 'fishGone') {
      audio.escape();
    } else if (event.type === 'falseStrike') {
      audio.plip();
    }
  }
}

function updatePlay(dt) {
  const fishing = game.fishing;
  const gear = gearStats(game.ledger);
  updateSwimmers(game.swimmers, dt, game.rng);

  if (input.wasPressed('KeyB')) {
    game.shopOpen = !game.shopOpen;
    if (game.shopOpen) game.shopRowsData = shopRows(game.ledger);
    audio.click();
  }
  if (input.wasPressed('KeyM')) audio.toggleMute();
  if (input.wasPressed('KeyE') && fishing.phase === 'aim') {
    endDay();
    return;
  }

  if (game.shopOpen) {
    if (input.wasPressed('Digit1') || input.wasPressed('Digit2') || input.wasPressed('Digit3')) {
      const idx = input.wasPressed('Digit1') ? 0 : input.wasPressed('Digit2') ? 1 : 2;
      const kinds = ['rod', 'line', 'bait'];
      if (buyGear(game.ledger, kinds[idx])) {
        audio.coin();
        game.shopRowsData = shopRows(game.ledger);
      }
    }
    if (input.consumeClick()) {
      const m = input.mouse;
      const row = (game.shopRows ?? []).find((r) => inside(r, m.x, m.y));
      if (row) {
        if (buyGear(game.ledger, row.kind)) {
          audio.coin();
          game.shopRowsData = shopRows(game.ledger);
        }
      } else {
        game.shopOpen = false;
      }
    }
    return;
  }

  if (fishing.phase === 'aim') {
    aimCast(fishing, input.mouse.x, gear.castBonus + game.spot.castBonus);
    if (input.wasPressed('Space') || input.consumeClick()) {
      startCast(fishing, game.spot, game.time, gear);
    }
  } else if (fishing.phase === 'bite') {
    if (input.wasPressed('Space') || input.consumeClick()) {
      strike(fishing, game.spot, game.time, gear, game.rng);
    }
  } else if (fishing.phase === 'fight') {
    game.reelSoundTimer -= dt;
    if (input.isReeling() && game.reelSoundTimer <= 0) {
      audio.reelTick();
      game.reelSoundTimer = 0.12;
    }
  }

  updateFishing(fishing, dt, input, game.spot, game.time, gear, game.rng);
  handleEvents();

  // The day ends when the casts run out and the water is quiet again.
  if (game.ledger.castsLeft === 0 && fishing.phase === 'aim' && game.screen === 'play') {
    endDay();
  }
}

function endDay() {
  game.screen = 'dayend';
  game.shopOpen = false;
  audio.dayEnd();
}

function updateTitle() {
  updateSwimmers(game.swimmers, 0.016, game.rng);
  if (input.wasPressed('Enter')) {
    startDay();
    return;
  }
  if (input.consumeClick()) {
    const m = input.mouse;
    const spot = (game.spotCards ?? []).find((c) => inside(c, m.x, m.y));
    if (spot) {
      game.spot = spotById(spot.id);
      audio.click();
      return;
    }
    const time = (game.timeCards ?? []).find((c) => inside(c, m.x, m.y));
    if (time) {
      game.time = timeById(time.id);
      audio.click();
      return;
    }
    if (inside(game.startButton, m.x, m.y)) startDay();
  }
  if (input.wasPressed('Digit1')) game.spot = SPOTS[0];
  if (input.wasPressed('Digit2')) game.spot = SPOTS[1];
  if (input.wasPressed('Digit3')) game.spot = SPOTS[2];
  if (input.wasPressed('KeyQ')) game.time = TIMES[0];
  if (input.wasPressed('KeyW')) game.time = TIMES[1];
  if (input.wasPressed('KeyE')) game.time = TIMES[2];
}

function startDay() {
  game.screen = 'play';
  game.fishing = createFishing();
  game.swimmers = [];
  for (let i = 0; i < 8; i++) game.swimmers.push(makeSwimmer(game.rng));
  audio.click();
}

function update(dt) {
  game.t += dt;
  if (game.screen === 'title') {
    updateTitle();
  } else if (game.screen === 'play') {
    updatePlay(dt);
  } else if (game.screen === 'caught') {
    if (input.wasPressed('Space') || input.wasPressed('Enter') || input.consumeClick()) {
      game.screen = 'play';
      game.fishing.phase = 'aim';
      audio.click();
    }
  } else if (game.screen === 'dayend') {
    if (input.wasPressed('Enter') || input.consumeClick()) {
      const m = input.mouse;
      if (input.wasPressed('Enter') || inside(game.nextDayButton, m.x, m.y)) {
        startNextDay(game.ledger);
        startDay();
      }
    }
  }
}

function render() {
  const t = game.t;
  if (game.screen === 'title') {
    drawTitle(ctx, game, t);
    return;
  }
  drawSky(ctx, game.time, t);
  drawWater(ctx, game.time, t, game.fishing);
  // Fish under the water, dimmed by depth; the hooked one bright.
  for (const s of game.swimmers) {
    drawFish(ctx, s.species, s.x, s.y, s.size, s.dir, 0.5, s.wiggle);
  }
  drawPier(ctx);
  const tip = drawAngler(ctx, game.fishing);
  const fishing = game.fishing;
  if (fishing.phase === 'fight' && fishing.hooked) {
    const f = fishing.hooked;
    drawFish(ctx, f.species, Math.min(VIEW_W - 80, Math.max(80, f.x)), f.y, 1.1 + f.species.maxKg / 6, f.running ? -1 : 1, 0.95, t * 8);
  }
  drawLine(ctx, tip, fishing);
  if (fishing.phase !== 'aim') drawBobber(ctx, fishing, t);
  if (fishing.phase === 'aim') {
    // The cast preview: where the bobber will land.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(fishing.bobber.x, fishing.bobber.y + 4, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawHud(ctx, game);
  drawLog(ctx, game.ledger);
  drawBiteAlert(ctx, fishing, t);
  drawTension(ctx, fishing);
  drawHints(ctx, game);
  if (game.shopOpen) drawShop(ctx, game);
  if (game.screen === 'caught') drawCaught(ctx, game);
  if (game.screen === 'dayend') drawDayEnd(ctx, game);
}

// Screenshot states come from the URL (?shot=cover&seed=7) and freeze
// the game before the first frame, so the shot is identical every run.
function applyUrlShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;
  const seed = Number(params.get('seed') ?? 7) || 7;
  game.shotName = shot;
  applyShot(game, shot, seed);
}

applyUrlShot();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // A frozen screenshot state must not tick forward: the bite window,
  // the tension and the fish all stay exactly as shots.js set them.
  if (!game.shotName) update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A hook for headless play-tests: drive the game from the console.
window.__stillwater = { game, input, startDay };
