// Docking and the station shop: refuel, repair, resupply, sell ore and buy upgrades with data.
import { RULES, PRICES, UPGRADES } from './config.js';
import { shipSpeed, pushLog, pushToast, playSound, chartedCount } from './state.js';
import { chartSite } from './exploration.js';

export function nearbyStation(state) {
  const ship = state.ship;
  for (const s of state.world.sites) {
    if (s.kind !== 'station') continue;
    if (Math.hypot(s.x - ship.x, s.y - ship.y) < s.ringR && shipSpeed(state) < RULES.dockSpeed) return s;
  }
  return null;
}

export function openDock(state, station) {
  state.mode = 'dock';
  state.dock = { site: station, note: '' };
  state.ship.vx = 0;
  state.ship.vy = 0;
  if (station.state !== 'charted') chartSite(state, station);
  playSound(state, 'dock');
}

export function dockOptions(state) {
  const r = state.res;
  const opts = [];
  const fuelNeed = Math.ceil(r.fuelMax - r.fuel);
  opts.push({ id: 'fuel', label: 'Refuel tank', detail: `${fuelNeed} fuel`, cost: fuelNeed * PRICES.fuel, ok: fuelNeed > 0 });
  const hullNeed = Math.ceil(100 - r.hull);
  opts.push({ id: 'hull', label: 'Repair hull', detail: `${hullNeed} plating`, cost: hullNeed * PRICES.hull, ok: hullNeed > 0 });
  const supNeed = Math.ceil(100 - r.supplies);
  opts.push({ id: 'supplies', label: 'Restock supplies', detail: `${supNeed} rations`, cost: supNeed * PRICES.supplies, ok: supNeed > 0 });
  opts.push({ id: 'ore', label: 'Sell ore', detail: `${r.ore} ore`, cost: -r.ore * PRICES.ore, ok: r.ore > 0 });
  for (const u of UPGRADES) {
    const lvl = state.upg[u.id];
    opts.push({ id: u.id, label: `${u.label} Mk${lvl + 1}`, detail: lvl >= u.max ? 'MAX' : u.note, cost: lvl >= u.max ? 0 : u.cost[lvl], ok: lvl < u.max, upgrade: true });
  }
  return opts;
}

export function applyDockOption(state, id) {
  const opt = dockOptions(state).find((o) => o.id === id);
  if (!opt || !opt.ok) return;
  const r = state.res;
  if (opt.cost > r.data) {
    state.dock.note = `Not enough data: need ${opt.cost}`;
    playSound(state, 'deny');
    return;
  }
  r.data -= opt.cost;
  if (id === 'fuel') r.fuel = r.fuelMax;
  else if (id === 'hull') r.hull = 100;
  else if (id === 'supplies') r.supplies = 100;
  else if (id === 'ore') { pushLog(state, 'trade', `Sold ${r.ore} ore for ${-opt.cost} data.`, -opt.cost); r.ore = 0; }
  else {
    state.upg[id]++;
    if (id === 'tank') { r.fuelMax += 30; r.fuel += 30; }
    pushLog(state, 'trade', `Fitted ${opt.label}.`, 0);
  }
  state.dock.note = `${opt.label}: done`;
  playSound(state, 'buy');
}

export function leaveDock(state) {
  state.mode = 'play';
  const s = state.dock.site;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.x = s.x + Math.cos(state.ship.a) * (s.radius + 60);
  state.ship.y = s.y + Math.sin(state.ship.a) * (s.radius + 60);
  state.dock = null;
  pushToast(state, 'UNDOCKED', `Charted ${chartedCount(state)}/${RULES.atlasGoal}`, '#7ad7ff');
}
