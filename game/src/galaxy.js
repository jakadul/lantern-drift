// Builds the galaxy: four star systems, their worlds, stations, wrecks, anomalies and asteroid belts.
// Everything is generated from one seed, so the same seed always makes the same map.
import { makeRng } from './rng.js';

const SYLLABLES = ['ma', 'ren', 'to', 'vik', 'sol', 'ar', 'el', 'is', 'ko', 'dra', 'ny', 'lu', 'be', 'cor', 'ha', 'qui', 'ze', 'ph', 'or', 'an', 'ul', 'te', 'ri', 'va'];
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export const PLANET_TYPES = {
  rocky: { colors: ['#c49a6c', '#7d5a43'], word: 'basalt world', facts: ['iron ridges glitter under a thin haze', 'canyons run pole to pole', 'a crater field older than the star'] },
  ocean: { colors: ['#2f7fd0', '#3fb6a8'], word: 'ocean world', facts: ['tides pulled by two small moons', 'storm fronts wider than continents', 'warm shallows with floating mats of algae'] },
  ice: { colors: ['#dff1fb', '#8fb7d6'], word: 'ice world', facts: ['blue glaciers over a buried sea', 'geysers throw crystals into orbit', 'a frozen ammonia plain'] },
  gas: { colors: ['#e0a96d', '#b8603f'], word: 'gas giant', facts: ['banded storms with a red eye', 'lightning in the lower decks', 'a faint ring of ice dust'] },
  lava: { colors: ['#35161a', '#ff6a2a'], word: 'magma world', facts: ['rivers of molten rock under black crust', 'tidal heating keeps it glowing', 'a night side lit orange'] },
  jungle: { colors: ['#3f9a4d', '#1f5f45'], word: 'living world', facts: ['canopy visible from orbit', 'radio chatter from something that is not us', 'floating spore clouds over wet plains'] },
};

const SYSTEMS = [
  { name: 'Ember', x: 0, y: 0, star: '#ffd27a', glow: '#ff9a3c', radius: 210, planets: 5, station: 'Kestrel Dock', extra: ['wreck'] },
  { name: 'Vesper', x: 4600, y: -2300, star: '#bfe3ff', glow: '#6aa8ff', radius: 180, planets: 4, station: 'Vesper Anchor', extra: ['anomaly'] },
  { name: 'Orrin', x: -3900, y: 3300, star: '#ff8a68', glow: '#d13f2a', radius: 150, planets: 4, station: null, extra: ['signal', 'wreck'] },
  { name: 'Hollow', x: -800, y: -5400, star: '#e0c8ff', glow: '#8a4bff', radius: 170, planets: 3, station: 'Hollow Relay', extra: ['anomaly', 'anomaly', 'gate'] },
];

const DEEP_SPACE = [
  { kind: 'anomaly', x: 2300, y: -3400 },
  { kind: 'signal', x: -2600, y: -1200 },
];

function makeName(rng) {
  const n = rng.int(2, 3);
  let s = '';
  for (let i = 0; i < n; i++) s += rng.pick(SYLLABLES);
  return s[0].toUpperCase() + s.slice(1);
}

function surveyNote(site, rng) {
  if (site.kind === 'planet') {
    const t = PLANET_TYPES[site.ptype];
    return `${site.name}: ${t.word}, ${rng.pick(t.facts)}.`;
  }
  const notes = {
    wreck: ['a dead survey hull with a sealed data core', 'a cargo drifter, holds picked clean but the log is intact'],
    anomaly: ['space folds in a slow spiral, instruments disagree', 'a lattice of light that hums at 40 hertz'],
    signal: ['a repeating pulse from a buried beacon', 'a looping voice in a dead language'],
    gate: ['a ring of black glass, the old road home', 'the Hollow Gate: it answers a lantern pulse'],
    station: ['a friendly dock with a fuel line and a bell', 'a trading post lit like a lantern'],
  };
  return `${site.name}: ${rng.pick(notes[site.kind])}.`;
}

function addPlanets(world, sys, starIndex, rng) {
  const types = ['rocky', 'ocean', 'ice', 'gas', 'lava', 'jungle'];
  const count = sys.planets;
  for (let i = 0; i < count; i++) {
    const orbit = 760 + i * 450 + rng.range(-60, 60);
    let ptype = rng.pick(types);
    if (sys.name === 'Orrin' && i === 0) ptype = 'lava';
    if (sys.name === 'Ember' && i === 1) ptype = 'ocean';
    if (sys.name === 'Ember' && i === 3) ptype = 'gas';
    const gas = ptype === 'gas';
    const radius = gas ? rng.range(150, 200) : rng.range(80, 125);
    const site = {
      id: `${sys.name}-${i}`,
      kind: 'planet',
      name: `${makeName(rng)} ${NUMERALS[i]}`,
      sys: starIndex,
      ptype,
      radius,
      gm: 55000 * radius,
      ringR: radius + 130,
      ring: gas && rng.chance(0.7) || (!gas && rng.chance(0.12)),
      value: Math.round(70 + radius * 0.5 + (ptype === 'jungle' ? 60 : 0) + (ptype === 'ocean' ? 40 : 0)),
      orbit: { r: orbit, a0: rng.range(0, Math.PI * 2), w: (22 / orbit) * (rng.chance(0.5) ? 1 : -1) },
      moons: rng.int(0, 2),
      seed: rng.int(1, 99999),
      state: 'unknown',
      progress: 0,
    };
    site.note = surveyNote(site, rng);
    world.sites.push(site);
  }
}

function addExtras(world, sys, starIndex, rng) {
  const far = 760 + sys.planets * 450 + 150;
  if (sys.station) {
    const site = {
      id: `${sys.name}-dock`, kind: 'station', name: sys.station, sys: starIndex, radius: 34, gm: 0,
      ringR: 120, value: 60, orbit: { r: 980 + rng.range(0, 60), a0: rng.range(0, 6.28), w: 26 / 1000 },
      state: 'unknown', progress: 0, seed: rng.int(1, 9999),
    };
    site.note = surveyNote(site, rng);
    world.sites.push(site);
  }
  sys.extra.forEach((kind, i) => {
    const r = far + i * 260 + rng.range(0, 120);
    const site = {
      id: `${sys.name}-${kind}-${i}`, kind, name: kind === 'gate' ? 'Hollow Gate' : `${makeName(rng)} ${kind === 'wreck' ? 'Hulk' : kind === 'signal' ? 'Beacon' : 'Rift'}`,
      sys: starIndex, radius: kind === 'gate' ? 70 : 28, gm: 0, ringR: kind === 'gate' ? 220 : 150,
      value: kind === 'gate' ? 420 : kind === 'anomaly' ? 190 : 130,
      orbit: { r, a0: rng.range(0, 6.28), w: (14 / r) * (i % 2 ? -1 : 1) },
      hidden: true, state: 'unknown', progress: 0, seed: rng.int(1, 9999),
    };
    site.note = surveyNote(site, rng);
    world.sites.push(site);
  });
}

function addBelt(world, sys, starIndex, rng) {
  const inner = 760 + Math.floor(sys.planets / 2) * 450 + 225;
  for (let i = 0; i < 38; i++) {
    const r = inner + rng.range(-70, 70);
    const radius = rng.range(9, 26);
    world.asteroids.push({
      sys: starIndex, radius, hp: radius / 7, maxHp: radius / 7, seed: rng.int(1, 9999),
      orbit: { r, a0: rng.range(0, 6.2832), w: 20 / r }, x: 0, y: 0, alive: true,
    });
  }
}

export function buildGalaxy(seed) {
  const rng = makeRng(seed);
  const world = { seed, stars: [], sites: [], asteroids: [], dust: [] };
  SYSTEMS.forEach((sys, index) => {
    world.stars.push({ name: sys.name, x: sys.x, y: sys.y, radius: sys.radius, gm: 24000000, color: sys.star, glow: sys.glow, heatR: sys.radius * 2.0 });
    addPlanets(world, sys, index, rng);
    addExtras(world, sys, index, rng);
    addBelt(world, sys, index, rng);
  });
  DEEP_SPACE.forEach((d, i) => {
    const site = {
      id: `deep-${i}`, kind: d.kind, name: `${makeName(rng)} ${d.kind === 'signal' ? 'Whisper' : 'Fold'}`, sys: -1,
      radius: 26, gm: 0, ringR: 160, value: 160, fixed: { x: d.x, y: d.y }, hidden: true, state: 'unknown', progress: 0, seed: i,
    };
    site.note = surveyNote(site, rng);
    world.sites.push(site);
  });
  for (let i = 0; i < 260; i++) world.dust.push({ x: rng.range(-1, 1), y: rng.range(-1, 1), z: rng.range(0.15, 1), s: rng.range(0.6, 2.2), c: rng.int(0, 4) });
  updateWorld(world, 0);
  return world;
}

export function orbitPoint(star, orbit, t) {
  const a = orbit.a0 + orbit.w * t;
  return { x: star.x + Math.cos(a) * orbit.r, y: star.y + Math.sin(a) * orbit.r };
}

export function updateWorld(world, t) {
  for (const s of world.sites) {
    if (s.fixed) { s.x = s.fixed.x; s.y = s.fixed.y; continue; }
    const p = orbitPoint(world.stars[s.sys], s.orbit, t);
    s.x = p.x; s.y = p.y;
  }
  for (const a of world.asteroids) {
    if (!a.alive) continue;
    const p = orbitPoint(world.stars[a.sys], a.orbit, t);
    a.x = p.x; a.y = p.y;
  }
}

// Pull of every star and planet on a point in space; the heart of drift and slingshots.
export function gravityAt(world, x, y, out) {
  let ax = 0;
  let ay = 0;
  for (const st of world.stars) {
    const dx = st.x - x;
    const dy = st.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 > 6000 * 6000) continue;
    const d = Math.sqrt(d2) + 1e-3;
    const a = Math.min(st.gm / (d2 + 40000), 260);
    ax += (dx / d) * a;
    ay += (dy / d) * a;
  }
  for (const s of world.sites) {
    if (!s.gm) continue;
    const dx = s.x - x;
    const dy = s.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 > 1500 * 1500) continue;
    const d = Math.sqrt(d2) + 1e-3;
    const a = Math.min(s.gm / (d2 + 6000), 200);
    ax += (dx / d) * a;
    ay += (dy / d) * a;
  }
  out.x = ax;
  out.y = ay;
  return out;
}

export function systemNameAt(world, x, y) {
  let best = -1;
  let bd = Infinity;
  world.stars.forEach((st, i) => {
    const d = Math.hypot(st.x - x, st.y - y);
    if (d < bd) { bd = d; best = i; }
  });
  return bd < 3000 ? world.stars[best].name : 'Deep space';
}
