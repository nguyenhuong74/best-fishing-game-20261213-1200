// species.js: the fish of Stillwater Lake. Each species has its own look,
// size, value and habits — where it lives, when it feeds, and how hard it
// fights once hooked. All names, shapes and colours are original.

// shape: 'sunfish' (deep round body), 'perch' (oval with stripes),
// 'bass' (long torpedo), 'catfish' (long with whiskers), 'koi' (long, gold).
export const SPECIES = [
  {
    id: 'bluegill',
    name: 'Bluegill',
    shape: 'sunfish',
    body: '#5b8fd6',
    belly: '#e8c96a',
    fin: '#2f5a8f',
    stripe: null,
    minKg: 0.1,
    maxKg: 0.45,
    pricePerKg: 6,
    fight: 0.7,
    spots: ['shallows', 'reeds'],
    times: ['dawn', 'midday', 'dusk'],
    weight: 30,
    blurb: 'A sunny little panfish. Quick bite, gentle fight.',
  },
  {
    id: 'perch',
    name: 'Yellow Perch',
    shape: 'perch',
    body: '#d8b93a',
    belly: '#f2e3a0',
    fin: '#c98a2e',
    stripe: '#4a3f1d',
    minKg: 0.2,
    maxKg: 0.9,
    pricePerKg: 9,
    fight: 0.9,
    spots: ['shallows', 'deep', 'reeds'],
    times: ['dawn', 'midday', 'dusk'],
    weight: 26,
    blurb: 'Striped and stubborn for its size.',
  },
  {
    id: 'pumpkinseed',
    name: 'Pumpkinseed Sunfish',
    shape: 'sunfish',
    body: '#c96a2e',
    belly: '#e8a54a',
    fin: '#8f3a1d',
    stripe: '#2e5a3a',
    minKg: 0.1,
    maxKg: 0.35,
    pricePerKg: 7,
    fight: 0.6,
    spots: ['shallows', 'reeds'],
    times: ['dawn', 'dusk'],
    weight: 16,
    blurb: 'A jewel of the weed beds, out at first and last light.',
  },
  {
    id: 'bass',
    name: 'Largemouth Bass',
    shape: 'bass',
    body: '#5a7d3a',
    belly: '#d8e0b0',
    fin: '#3a5a26',
    stripe: '#2e4a1d',
    minKg: 0.8,
    maxKg: 3.2,
    pricePerKg: 14,
    fight: 1.5,
    spots: ['deep', 'reeds'],
    times: ['dawn', 'midday', 'dusk'],
    weight: 18,
    blurb: 'The lake’s hunter. Long runs, hard pulls.',
  },
  {
    id: 'catfish',
    name: 'Channel Catfish',
    shape: 'catfish',
    body: '#6b6f7d',
    belly: '#c9ccd4',
    fin: '#4a4d59',
    stripe: null,
    minKg: 1.5,
    maxKg: 6.5,
    pricePerKg: 11,
    fight: 1.9,
    spots: ['deep'],
    times: ['dusk', 'dawn'],
    weight: 8,
    blurb: 'A whiskered weight from the deep hole. Hold on tight.',
  },
  {
    id: 'koi',
    name: 'Golden Koi',
    shape: 'koi',
    body: '#f2a81d',
    belly: '#ffe9a8',
    fin: '#d88a10',
    stripe: '#fff3c9',
    minKg: 2.0,
    maxKg: 5.0,
    pricePerKg: 40,
    fight: 1.4,
    spots: ['reeds'],
    times: ['dusk'],
    weight: 2,
    blurb: 'The old gold of the reeds. Only at dusk, only for the patient.',
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) ?? SPECIES[0];
}

// Pick which species takes the bait. Spot and time filter the table;
// better bait shifts the odds toward the heavier fish; dusk in the
// reeds is the only way the Golden Koi ever shows up.
export function pickSpecies(spotId, timeId, baitLevel, rng) {
  const time = timeId;
  const pool = SPECIES.filter(
    (s) => s.spots.includes(spotId) && s.times.includes(time),
  );
  const weighted = pool.map((s) => {
    let w = s.weight;
    if (s.id === 'koi') w *= time === 'dusk' ? 1.8 : 0.2;
    if (s.maxKg >= 1.5) w *= 1 + baitLevel * 0.35;
    if (s.maxKg < 0.5) w *= Math.max(0.55, 1 - baitLevel * 0.18);
    return { species: s, weight: w };
  });
  const total = weighted.reduce((sum, e) => sum + e.weight, 0);
  let roll = rng() * total;
  for (const entry of weighted) {
    roll -= entry.weight;
    if (roll <= 0) return entry.species;
  }
  return weighted[weighted.length - 1].species;
}

// A catch's weight, in kilograms, drawn inside the species' range with
// a bias toward the middle — a record fish is rare, not routine.
export function rollWeight(species, rng) {
  const span = species.maxKg - species.minKg;
  const t = (rng() + rng() + rng()) / 3;
  return species.minKg + span * t;
}

export function catchValue(species, kg) {
  return Math.round(kg * species.pricePerKg * 10) / 10;
}
