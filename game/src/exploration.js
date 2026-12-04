// Discovery rules: scan pulses that reveal hidden sites, orbit surveys that chart them, and rock mining.
import { RULES } from './config.js';
import { clamp, angleDiff } from './rng.js';
import { scanRange, shipSpeed, pushLog, pushToast, playSound, spawnBurst, chartedCount, rankFor } from './state.js';
import { PLANET_TYPES } from './galaxy.js';

const KIND_LABEL = { planet: 'World', station: 'Dock', wreck: 'Wreck', anomaly: 'Anomaly', signal: 'Signal', gate: 'Gate' };

export function kindLabel(site) {
  return site.kind === 'planet' ? PLANET_TYPES[site.ptype].word : KIND_LABEL[site.kind];
}

export function isVisible(site) {
  return !site.hidden || site.state !== 'unknown';
}

export function startScan(state) {
  const sc = state.scan;
  if (sc.on || sc.cool > 0) return false;
  if (state.res.fuel < RULES.scanFuelCost) {
    pushToast(state, 'NOT ENOUGH FUEL', 'A scan pulse burns 1.5 fuel', '#ff5a5a');
    return false;
  }
  state.res.fuel -= RULES.scanFuelCost;
  sc.on = true; sc.t = 0; sc.r = 0; sc.found = 0;
  state.stats.scans++;
  playSound(state, 'scan');
  return true;
}

export function stepScan(state, dt) {
  const sc = state.scan;
  sc.cool = Math.max(0, sc.cool - dt);
  if (!sc.on) return;
  sc.t += dt;
  const range = scanRange(state);
  sc.r = range * clamp(sc.t / RULES.scanDuration, 0, 1);
  for (const s of state.world.sites) {
    if (s.state !== 'unknown') continue;
    if (Math.hypot(s.x - state.ship.x, s.y - state.ship.y) <= sc.r) detect(state, s);
  }
  if (sc.t >= RULES.scanDuration + 0.25) {
    sc.on = false;
    sc.cool = RULES.scanCooldown;
    if (sc.found === 0) pushLog(state, 'scan', 'Scan pulse returned nothing new in range.', 0);
  }
}

function detect(state, site) {
  site.state = 'detected';
  state.scan.found = (state.scan.found || 0) + 1;
  playSound(state, 'ping');
  state.flash = Math.max(state.flash, 0.25);
  pushLog(state, 'scan', `Contact: ${site.name}, ${kindLabel(site)} detected. Survey it to chart it.`, 0);
  pushToast(state, `CONTACT: ${site.name}`, kindLabel(site).toUpperCase(), '#7ad7ff');
}

// A site is charted when the ship hangs in its survey ring slowly enough for long enough.
export function stepSurvey(state, dt) {
  const ship = state.ship;
  const speed = shipSpeed(state);
  state.surveying = null;
  for (const s of state.world.sites) {
    if (s.state === 'charted' || s.kind === 'station') continue;
    if (s.hidden && s.state === 'unknown') continue;
    const d = Math.hypot(s.x - ship.x, s.y - ship.y);
    if (d > s.ringR) { s.progress = Math.max(0, s.progress - dt * 0.8); continue; }
    state.surveying = s;
    if (speed < RULES.surveySpeed) {
      s.progress += dt / RULES.surveyTime;
      if (s.progress >= 1) chartSite(state, s);
    } else {
      s.progress = Math.max(0, s.progress - dt * 0.4);
    }
  }
}

export function chartSite(state, site) {
  site.state = 'charted';
  site.progress = 1;
  state.res.data += site.value;
  state.stats.charted = chartedCount(state);
  state.flash = 0.55;
  playSound(state, 'discover');
  spawnBurst(state, site.x, site.y, '#ffd76a', 28, 220);
  pushLog(state, 'chart', site.note, site.value);
  pushToast(state, `CHARTED: ${site.name}`, `${kindLabel(site)}  +${site.value} DATA   (${state.stats.charted}/${RULES.atlasGoal})`, '#ffd76a');
  if (site.kind === 'gate') pushLog(state, 'story', 'The Gate answers: a road of light home. The atlas is nearly whole.', 0);
  if (state.stats.charted >= RULES.atlasGoal && !state.ending) {
    state.ending = { win: true, why: `Atlas complete: ${state.stats.charted} sites charted. Rank ${rankFor(state)}.` };
  }
}

// Hold the mouse button with a rock under the nose and in range: the beam cracks it for ore and fuel.
export function stepMining(state, input, dt) {
  const ship = state.ship;
  const m = state.mine;
  m.target = null;
  let best = Infinity;
  for (const a of state.world.asteroids) {
    if (!a.alive) continue;
    const dx = a.x - ship.x;
    const dy = a.y - ship.y;
    if (Math.abs(dx) > RULES.mineRange || Math.abs(dy) > RULES.mineRange) continue;
    const d = Math.hypot(dx, dy);
    if (d > RULES.mineRange) continue;
    const off = Math.abs(angleDiff(ship.a, Math.atan2(dy, dx)));
    if (off > 0.32) continue;
    if (d < best) { best = d; m.target = a; }
  }
  m.on = input.mouseDown && !!m.target;
  if (!m.on) return;
  const a = m.target;
  a.hp -= RULES.mineRate * dt;
  if (Math.random() < 0.5) state.particles.push({ x: a.x, y: a.y, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 80, life: 0.4, max: 0.4, color: '#d8c3ff', size: 2 });
  if (a.hp <= 0) {
    a.alive = false;
    const ore = a.radius > 17 ? 2 : 1;
    state.res.ore += ore;
    state.res.fuel = Math.min(state.res.fuelMax, state.res.fuel + RULES.oreFuel * ore);
    state.stats.rocks++;
    spawnBurst(state, a.x, a.y, '#c9a5ff', 14, 120);
    playSound(state, 'mine');
    if (state.stats.rocks === 1) pushLog(state, 'mine', 'First rock cracked: ore stowed, a little fuel recovered.', 0);
  }
}

export function stepSupplies(state, dt) {
  state.res.supplies = Math.max(0, state.res.supplies - RULES.suppliesPerSecond * dt);
  if (state.res.supplies <= 0 && !state.ending) state.ending = { win: false, why: 'The crew ran out of supplies.' };
  if (state.res.fuel <= 0 && shipSpeed(state) < 8 && !state.ending && state.res.ore === 0) {
    state.strandedFor = (state.strandedFor || 0) + dt;
    if (state.strandedFor > 4) state.ending = { win: false, why: 'Out of fuel and adrift.' };
  } else state.strandedFor = 0;
}
