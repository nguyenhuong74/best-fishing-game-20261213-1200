// shop.js: the day's ledger and the tackle shop. Every catch is written
// into the log with its weight and its worth, so the player can always
// see what the day was worth — and spend it on gear that changes the
// next casts.

import { GEAR, DAY_CASTS, gearBonus } from './config.js';
import { speciesById } from './species.js';

export function createLedger() {
  return {
    day: 1,
    coins: 0,
    castsLeft: DAY_CASTS,
    gear: { rod: 0, line: 0, bait: 0 },
    log: [],
    dayValue: 0,
    dayCaught: 0,
    totalCaught: 0,
    totalValue: 0,
    bestCatch: null,
  };
}

// Gear levels as plain numbers the fishing code can read.
export function gearStats(ledger) {
  return {
    rod: ledger.gear.rod,
    line: ledger.gear.line,
    bait: ledger.gear.bait,
    castBonus: gearBonus(ledger.gear, 'rod'),
    tensionBonus: gearBonus(ledger.gear, 'line'),
    bigBonus: gearBonus(ledger.gear, 'bait'),
  };
}

export function recordCatch(ledger, speciesId, kg, value) {
  const species = speciesById(speciesId);
  const entry = {
    day: ledger.day,
    species: species.name,
    kg,
    value,
  };
  ledger.log.unshift(entry);
  if (ledger.log.length > 8) ledger.log.length = 8;
  ledger.dayValue = Math.round((ledger.dayValue + value) * 10) / 10;
  ledger.dayCaught += 1;
  ledger.totalCaught += 1;
  ledger.totalValue = Math.round((ledger.totalValue + value) * 10) / 10;
  ledger.coins = Math.round((ledger.coins + value) * 10) / 10;
  if (!ledger.bestCatch || kg > ledger.bestCatch.kg) {
    ledger.bestCatch = { species: species.name, kg, value, day: ledger.day };
  }
  return entry;
}

// The shop's rows, in display order: each kind's next level, its cost
// and what it does. A row is sold out once its last level is bought.
export function shopRows(ledger) {
  return ['rod', 'line', 'bait'].map((kind) => {
    const def = GEAR[kind];
    const level = ledger.gear[kind];
    const next = def.levels[level];
    return {
      kind,
      name: def.name,
      level,
      maxLevel: def.levels.length,
      cost: next ? next.cost : null,
      blurb: next ? next.blurb : 'Fully upgraded.',
      affordable: next ? ledger.coins >= next.cost : false,
    };
  });
}

export function buyGear(ledger, kind) {
  const def = GEAR[kind];
  const level = ledger.gear[kind];
  const next = def.levels[level];
  if (!next || ledger.coins < next.cost) return false;
  ledger.coins = Math.round((ledger.coins - next.cost) * 10) / 10;
  ledger.gear[kind] = level + 1;
  return true;
}

export function startNextDay(ledger) {
  ledger.day += 1;
  ledger.castsLeft = DAY_CASTS;
  ledger.dayValue = 0;
  ledger.dayCaught = 0;
}
