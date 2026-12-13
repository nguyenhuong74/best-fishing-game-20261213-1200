// fishing.js: the heart of the game — the cast, the wait, the bite and
// the fight. One state machine, five phases, and every outcome reported
// as an event the game loop turns into a catch, a snap or an escape.
//
//   aim    — pick where the bobber lands (mouse), click or Space to cast
//   wait   — the bobber floats; fish swim; a bite is coming
//   bite   — the bobber dips: strike (Space / click) inside the window
//   fight  — hold to reel, release to rest the line; watch the tension
//   caught — the fish is landed; the ledger records it, then back to aim
//
// Reeling is a reading game, not a mashing game: holding the line down
// builds tension fast, and a running fish builds it faster. Let go and
// the tension falls — but a resting fish also slips line back out.

import {
  CAST_MIN,
  CAST_BASE,
  CAST_PER_ROD,
  CAST_MAX,
  BITE_WINDOW,
  REEL_RATE,
  REEL_TENSION_RATE,
  TENSION_RELIEF_RATE,
  TENSION_MAX,
  ESCAPE_DISTANCE,
  ROD_TIP,
  WATER_Y,
  VIEW_W,
  VIEW_H,
} from './config.js';
import { range } from './random.js';
import { pickSpecies, rollWeight, catchValue } from './species.js';
import { makeHookedFish, updateHookedFish } from './fish.js';

export function createFishing() {
  return {
    phase: 'aim',
    castPower: 0.5,
    bobber: { x: ROD_TIP.x + 200, y: WATER_Y + 14, dip: 0 },
    waitTimer: 0,
    nibblesLeft: 3,
    biteTimer: 0,
    hooked: null,
    tension: 0,
    tensionLimit: TENSION_MAX,
    lineSlack: 0,
    events: [],
    splash: 0,
  };
}

function pushEvent(fishing, event) {
  fishing.events.push(event);
}

export function drainEvents(fishing) {
  const out = fishing.events;
  fishing.events = [];
  return out;
}

// Aim the cast: the mouse sets the distance, clamped to what the rod
// and the spot allow. The bobber preview shows where it will land.
export function aimCast(fishing, mouseX, castBonus) {
  const maxReach = Math.min(CAST_MAX, CAST_BASE + castBonus);
  const dist = Math.max(CAST_MIN, Math.min(maxReach, mouseX - ROD_TIP.x));
  fishing.castPower = dist / CAST_MAX;
  fishing.bobber.x = ROD_TIP.x + dist;
  fishing.bobber.y = WATER_Y + 14;
  return dist;
}

export function startCast(fishing, spot, time, gear) {
  const maxReach = Math.min(CAST_MAX, CAST_BASE + gear.castBonus + spot.castBonus);
  const dist = CAST_MIN + fishing.castPower * (maxReach - CAST_MIN);
  fishing.bobber.x = Math.min(VIEW_W - 60, ROD_TIP.x + dist);
  fishing.bobber.y = WATER_Y + 14;
  fishing.bobber.dip = 0;
  fishing.phase = 'wait';
  fishing.nibblesLeft = 3;
  fishing.splash = 1;
  // The first bite comes sooner at a hungry time of day, later when
  // the water is quiet — never instant, never endless.
  fishing.waitTimer = range(Math.random, 1.6, 4.2) / (time.biteRate * spot.biteBonus);
  pushEvent(fishing, { type: 'cast', x: fishing.bobber.x });
}

// Strike while the bobber is down. A strike in the window hooks the
// fish; a strike at any other time just startles the water.
export function strike(fishing, spot, time, gear, rng) {
  if (fishing.phase !== 'bite') {
    if (fishing.phase === 'wait') pushEvent(fishing, { type: 'falseStrike' });
    return false;
  }
  const species = pickSpecies(spot.id, time.id, gear.bait, rng);
  fishing.hooked = makeHookedFish(species, spot.fightBonus, rng);
  fishing.tension = 12;
  fishing.tensionLimit = TENSION_MAX + gear.tensionBonus;
  fishing.phase = 'fight';
  pushEvent(fishing, { type: 'hooked', species: species.id });
  return true;
}

export function updateFishing(fishing, dt, input, spot, time, gear, rng) {
  if (fishing.splash > 0) fishing.splash = Math.max(0, fishing.splash - dt * 2.2);

  if (fishing.phase === 'wait') {
    fishing.waitTimer -= dt;
    fishing.bobber.dip = Math.max(0, fishing.bobber.dip - dt * 3);
    if (fishing.waitTimer <= 0) {
      fishing.phase = 'bite';
      fishing.biteTimer = BITE_WINDOW;
      fishing.bobber.dip = 1;
      pushEvent(fishing, { type: 'bite' });
    }
    return;
  }

  if (fishing.phase === 'bite') {
    fishing.biteTimer -= dt;
    // The bobber bobs hard while the fish mouths the bait.
    fishing.bobber.dip = 0.7 + Math.sin(fishing.biteTimer * 22) * 0.3;
    if (fishing.biteTimer <= 0) {
      fishing.nibblesLeft -= 1;
      if (fishing.nibblesLeft <= 0) {
        fishing.phase = 'aim';
        pushEvent(fishing, { type: 'fishGone' });
      } else {
        fishing.phase = 'wait';
        fishing.bobber.dip = 0;
        fishing.waitTimer = range(rng, 1.2, 3.0) / (time.biteRate * spot.biteBonus);
        pushEvent(fishing, { type: 'nibbleMissed' });
      }
    }
    return;
  }

  if (fishing.phase === 'fight' && fishing.hooked) {
    const fish = fishing.hooked;
    updateHookedFish(fish, dt, rng);
    const reeling = input.isReeling();
    if (reeling) {
      fish.distance -= REEL_RATE * dt;
      fishing.tension += REEL_TENSION_RATE * dt * (0.7 + fish.pull * 0.2);
    } else {
      fishing.tension -= TENSION_RELIEF_RATE * dt;
    }
    if (fish.running) {
      // A running fish tears line out and loads the rod — and reeling
      // while it runs loads it half as much again. That is the mistake
      // the game teaches: release, let it run, reel in the rests.
      fish.distance += 7 * fish.pull * dt;
      fishing.tension += 12 * fish.pull * dt * (reeling ? 2.0 : 1);
    } else if (!reeling) {
      // A resting fish drifts away slowly if you give it slack.
      fish.distance += 2.5 * dt;
    }
    fishing.tension = Math.max(0, fishing.tension);
    // Where the fish is on screen: between the bobber and the deep.
    fish.x = fishing.bobber.x + fish.distance * 3.2;
    fish.y = fish.depth;

    if (fishing.tension >= fishing.tensionLimit) {
      fishing.phase = 'aim';
      pushEvent(fishing, { type: 'lineSnapped', species: fish.species.id });
      fishing.hooked = null;
      fishing.tension = 0;
      return;
    }
    if (fish.distance >= ESCAPE_DISTANCE) {
      fishing.phase = 'aim';
      pushEvent(fishing, { type: 'escaped', species: fish.species.id });
      fishing.hooked = null;
      fishing.tension = 0;
      return;
    }
    if (fish.distance <= 0) {
      const kg = rollWeight(fish.species, rng);
      const value = catchValue(fish.species, kg);
      fishing.phase = 'caught';
      pushEvent(fishing, {
        type: 'caught',
        species: fish.species.id,
        kg: Math.round(kg * 100) / 100,
        value,
      });
      fishing.hooked = null;
      fishing.tension = 0;
    }
  }
}
