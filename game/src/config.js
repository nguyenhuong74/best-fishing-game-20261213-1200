// Stillwater — a day on the lake.
// config.js: every tunable number in one place, so the rest of the game
// reads its rules from here instead of hiding magic numbers in the code.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The horizon: sky above, water below. The angler stands on the pier.
export const WATER_Y = 336;
export const PIER_TOP = 300;
export const ANGLER_X = 176;
export const ROD_TIP = { x: 236, y: 196 };

// One in-game day: six casts, then the day is scored.
export const DAY_CASTS = 6;

// The line snaps when tension reaches the line's limit (see GEAR).
export const TENSION_MAX = 100;

// A fish that gets this far from the angler shakes free.
export const ESCAPE_DISTANCE = 130;

// Casting: how far the bobber can fly, in pixels from the rod tip.
export const CAST_MIN = 120;
export const CAST_BASE = 260;
export const CAST_PER_ROD = 110;
export const CAST_MAX = 700;

// The bite window: how long the angler has to strike after the bobber dips.
export const BITE_WINDOW = 1.5;

// Reeling: metres of line (in game units) reclaimed per second while holding.
export const REEL_RATE = 34;
export const REEL_TENSION_RATE = 20;
export const TENSION_RELIEF_RATE = 42;

// Where you fish matters: each spot favours different fish and casts
// differently, so the player picks a spot before every day.
export const SPOTS = [
  {
    id: 'shallows',
    name: 'Sunny Shallows',
    blurb: 'Warm weed beds. Small fish, quick bites, easy fights.',
    depth: 'shallow',
    biteBonus: 0.75,
    fightBonus: 0.8,
    castBonus: 0,
  },
  {
    id: 'deep',
    name: 'The Deep Hole',
    blurb: 'Cold dark water under the old jetty. Big fish, long fights.',
    depth: 'deep',
    biteBonus: 1.25,
    fightBonus: 1.3,
    castBonus: 40,
  },
  {
    id: 'reeds',
    name: 'Lily Reeds',
    blurb: 'Quiet water between the reeds. Rare fish at dusk.',
    depth: 'reedy',
    biteBonus: 1.0,
    fightBonus: 1.0,
    castBonus: -20,
  },
];

// When you fish matters too: the light, the bite rate and which fish are
// out all change with the time of day.
export const TIMES = [
  {
    id: 'dawn',
    name: 'Dawn',
    blurb: 'Mist on the water, fish waking up hungry.',
    skyTop: '#2e4a6b',
    skyMid: '#e8a56b',
    skyLow: '#f7d9a0',
    sun: { x: 1080, y: 150, r: 34, color: '#ffd98a' },
    water: '#3d6f8e',
    waterDeep: '#22455f',
    biteRate: 1.15,
    rareBonus: 1.0,
  },
  {
    id: 'midday',
    name: 'Midday',
    blurb: 'Bright sun, clear water, steady fishing.',
    skyTop: '#7ec3ee',
    skyMid: '#bfe6f7',
    skyLow: '#eef9ff',
    sun: { x: 640, y: 96, r: 42, color: '#fff3b0' },
    water: '#2f7fa8',
    waterDeep: '#175a7d',
    biteRate: 1.0,
    rareBonus: 0.7,
  },
  {
    id: 'dusk',
    name: 'Dusk',
    blurb: 'Low gold light. The rare ones come out to feed.',
    skyTop: '#3a2d5e',
    skyMid: '#c65f6e',
    skyLow: '#f2a35e',
    sun: { x: 180, y: 210, r: 40, color: '#ff9e5e' },
    water: '#33506e',
    waterDeep: '#1d3249',
    biteRate: 0.95,
    rareBonus: 1.8,
  },
];

// Gear sold in the tackle shop. Each level is bought once; rod lengthens
// the cast, line raises the tension limit, bait draws bigger fish.
export const GEAR = {
  rod: {
    name: 'Longer Rod',
    levels: [
      { cost: 15, castBonus: 90, blurb: 'Bamboo +1: casts further out.' },
      { cost: 30, castBonus: 90, blurb: 'Fibreglass: casts further still.' },
      { cost: 55, castBonus: 110, blurb: 'Carbon pro rod: the far bank.' },
    ],
  },
  line: {
    name: 'Stronger Line',
    levels: [
      { cost: 15, tensionBonus: 22, blurb: 'Braided line: holds 22 more tension.' },
      { cost: 35, tensionBonus: 26, blurb: 'Fluorocarbon: holds 26 more tension.' },
    ],
  },
  bait: {
    name: 'Better Bait',
    levels: [
      { cost: 10, bigBonus: 0.12, blurb: 'Worms: bigger fish take notice.' },
      { cost: 25, bigBonus: 0.16, blurb: 'Minnows: the hunters come in.' },
      { cost: 45, bigBonus: 0.22, blurb: 'Golden corn: the old ones bite.' },
    ],
  },
};

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) ?? SPOTS[0];
}

export function timeById(id) {
  return TIMES.find((t) => t.id === id) ?? TIMES[1];
}

export function gearBonus(gear, kind) {
  const def = GEAR[kind];
  let bonus = 0;
  for (let i = 0; i < gear[kind]; i++) bonus += def.levels[i][kind === 'rod' ? 'castBonus' : kind === 'line' ? 'tensionBonus' : 'bigBonus'];
  return bonus;
}
