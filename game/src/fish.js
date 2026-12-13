// fish.js: the fish you can see. Ambient swimmers drift through the
// water as silhouettes, and the hooked fish is the one the player is
// fighting — its runs and turns are what the tension meter answers to.

import { VIEW_W, WATER_Y, VIEW_H } from './config.js';
import { range, pick } from './random.js';
import { SPECIES } from './species.js';

// A swimmer is a fish minding its own business under the surface.
export function makeSwimmer(rng, species) {
  const sp = species ?? pick(rng, SPECIES);
  const depth = range(rng, WATER_Y + 40, VIEW_H - 60);
  const dir = rng() < 0.5 ? 1 : -1;
  return {
    species: sp,
    x: range(rng, 60, VIEW_W - 60),
    y: depth,
    dir,
    speed: range(rng, 12, 34) * (sp.maxKg < 0.5 ? 1.4 : 0.8),
    wiggle: rng() * Math.PI * 2,
    size: 0.55 + (sp.maxKg / 6.5) * 0.9,
  };
}

export function updateSwimmers(swimmers, dt, rng) {
  for (const s of swimmers) {
    s.x += s.dir * s.speed * dt;
    s.wiggle += dt * 6;
    s.y += Math.sin(s.wiggle) * 6 * dt;
    if (s.x < -80) {
      s.x = -80;
      s.dir = 1;
    }
    if (s.x > VIEW_W + 80) {
      s.x = VIEW_W + 80;
      s.dir = -1;
    }
    // Now and then a swimmer turns around for no reason at all.
    if (rng() < dt * 0.08) s.dir *= -1;
  }
}

// The hooked fish: it does not swim in a straight line. It runs in
// bursts — a run pulls the line away and spikes the tension — then it
// rests, and that is when the angler gains line back.
export function makeHookedFish(species, spotFightBonus, rng) {
  return {
    species,
    // Distance from the angler in game units; 0 means landed.
    distance: 45 + species.maxKg * 6,
    runTimer: range(rng, 0.6, 1.6),
    running: false,
    runLeft: 0,
    pull: species.fight * spotFightBonus,
    depth: range(rng, WATER_Y + 50, VIEW_H - 90),
    x: 0,
    y: 0,
  };
}

export function updateHookedFish(fish, dt, rng) {
  fish.runTimer -= dt;
  if (fish.running) {
    fish.runLeft -= dt;
    if (fish.runLeft <= 0) {
      fish.running = false;
      fish.runTimer = range(rng, 0.9, 2.2) / fish.pull;
    }
  } else if (fish.runTimer <= 0) {
    fish.running = true;
    // A strong fish's runs are longer, but not in proportion to its
    // strength — a catfish that ran for three seconds would be unlandable.
    fish.runLeft = range(rng, 0.5, 0.9) * (0.7 + fish.pull * 0.3);
  }
  // The fish drifts up and down while it fights.
  fish.depth += Math.sin(fish.runTimer * 3) * 12 * dt;
  fish.depth = Math.max(WATER_Y + 40, Math.min(VIEW_H - 70, fish.depth));
}
