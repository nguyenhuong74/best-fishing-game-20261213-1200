// shots.js: the four screenshot states, built from the game's own
// state — nothing here is drawn by hand, so every screenshot is a real
// render of the game running.
//
//   ?shot=cover — mid-fight with a big bass on the line, tension high,
//                 log full of the day's catches (the cover)
//   ?shot=bite  — the bobber dipped, "!" flashing, strike window open
//   ?shot=catch — the landed Golden Koi card over the lake
//   ?shot=shop  — the tackle shop open over the lake, log visible
//
// A fixed seed keeps the fish and the light identical every time.

import { mulberry32 } from './random.js';
import { speciesById } from './species.js';
import { makeHookedFish } from './fish.js';
import { recordCatch, shopRows } from './shop.js';
import { spotById, timeById } from './config.js';

function seedDay(game, seed) {
  const rng = mulberry32(seed);
  game.rng = rng;
  game.swimmers = [];
  for (let i = 0; i < 7; i++) {
    const sp = speciesById(['bluegill', 'perch', 'bass', 'pumpkinseed'][i % 4]);
    game.swimmers.push({
      species: sp,
      x: 320 + i * 110,
      y: 420 + (i % 3) * 70,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 18 + i * 3,
      wiggle: i,
      size: 0.8,
    });
  }
  return rng;
}

function fillLog(game) {
  const catches = [
    ['bluegill', 0.32, 1.9],
    ['perch', 0.64, 5.8],
    ['bass', 1.85, 25.9],
    ['pumpkinseed', 0.28, 2.0],
    ['perch', 0.81, 7.3],
  ];
  for (const [id, kg, value] of catches) recordCatch(game.ledger, id, kg, value);
  game.ledger.castsLeft = 2;
}

export function applyShot(game, name, seed) {
  const rng = seedDay(game, seed);
  game.screen = 'play';
  game.spot = spotById('deep');
  game.time = timeById('dusk');
  fillLog(game);
  // The cover and the shop keep the log panel visible; the catch card
  // draws its own panel, so the log stays behind it.

  if (name === 'cover') {
    game.fishing.phase = 'fight';
    game.fishing.bobber.x = 560;
    game.fishing.bobber.y = 350;
    game.fishing.tension = 74;
    game.fishing.tensionLimit = 100;
    const hooked = makeHookedFish(speciesById('bass'), 1.3, rng);
    hooked.distance = 34;
    hooked.running = true;
    hooked.runLeft = 0.7;
    hooked.x = 760;
    hooked.y = 470;
    game.fishing.hooked = hooked;
    return;
  }

  if (name === 'bite') {
    game.fishing.phase = 'bite';
    game.fishing.bobber.x = 620;
    game.fishing.bobber.y = 350;
    game.fishing.bobber.dip = 1;
    game.fishing.biteTimer = 1.1;
    return;
  }

  if (name === 'catch') {
    const species = speciesById('koi');
    game.lastCatch = { species, kg: 3.42, value: 136.8 };
    recordCatch(game.ledger, 'koi', 3.42, 136.8);
    game.fishing.phase = 'caught';
    game.screen = 'caught';
    return;
  }

  if (name === 'shop') {
    game.ledger.coins = 62.4;
    game.shopOpen = true;
    game.shopRowsData = shopRows(game.ledger);
    game.fishing.phase = 'wait';
    game.fishing.bobber.x = 600;
    game.fishing.bobber.y = 350;
    return;
  }

  // Unknown shot name: plain waiting state.
  game.fishing.phase = 'wait';
  game.fishing.bobber.x = 600;
  game.fishing.bobber.y = 350;
}
