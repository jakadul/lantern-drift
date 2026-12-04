// The one mutable game state object and the small helpers every system shares.
import { START, RANKS, RULES } from './config.js';
import { buildGalaxy } from './galaxy.js';

export function createState(seed = 7) {
  const world = buildGalaxy(seed);
  const home = world.sites.find((s) => s.kind === 'station');
  return {
    seed,
    world,
    mode: 'title',          // title | play | dock | map | pause | end
    t: 0,
    ship: { x: home.x + 190, y: home.y + 40, vx: 0, vy: 0, a: -1.2, thrust: 0, retro: 0, boost: false, hitCool: 0, heat: 0 },
    res: { ...START, fuelMax: 100 },
    upg: { tank: 0, scanner: 0, engine: 0 },
    log: [],
    toasts: [],
    particles: [],
    scan: { on: false, t: 0, r: 0, cool: 0 },
    waypoint: null,
    mine: { target: null, on: false },
    dock: null,
    flash: 0,
    shake: 0,
    stats: { charted: 0, scans: 0, rocks: 0, distance: 0, crashes: 0 },
    ending: null,
    sfx: [],                // sound events queued for audio.js to play
  };
}

export function chartedCount(state) {
  let n = 0;
  for (const s of state.world.sites) if (s.state === 'charted') n++;
  return n;
}

export function rankFor(state) {
  const score = state.res.data + chartedCount(state) * 40;
  let name = RANKS[0].name;
  for (const r of RANKS) if (score >= r.at) name = r.name;
  return name;
}

export function scanRange(state) {
  return RULES.baseScanRange + state.upg.scanner * 450;
}

export function shipSpeed(state) {
  return Math.hypot(state.ship.vx, state.ship.vy);
}

export function pushLog(state, kind, text, value = 0) {
  state.log.unshift({ t: state.t, kind, text, value });
  if (state.log.length > 40) state.log.pop();
}

export function pushToast(state, title, sub, color) {
  state.toasts.push({ title, sub, color, age: 0 });
  if (state.toasts.length > 3) state.toasts.shift();
}

export function playSound(state, name) {
  state.sfx.push(name);
}

export function spawnBurst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + state.t * 3.1;
    const v = speed * (0.35 + ((i * 37) % 10) / 10);
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.9, max: 0.9, color, size: 2.6 });
  }
}
