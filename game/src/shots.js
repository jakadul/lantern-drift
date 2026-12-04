// Screenshot mode (?shot=play|map|dock|title): builds a fixed mid-expedition scene from the real game code.
import { chartSite, startScan, stepScan } from './exploration.js';
import { updateWorld } from './galaxy.js';
import { openDock } from './station.js';
import { pushLog, pushToast } from './state.js';
import { launch } from './game.js';

function site(state, id) {
  return state.world.sites.find((s) => s.id === id);
}

function history(state) {
  const steps = [
    ['Ember-0', 'chart'], ['Ember-wreck-0', 'detect'], ['Ember-2', 'chart'], ['Ember-dock', 'chart'], ['Ember-3', 'detect'],
  ];
  state.t = 40;
  updateWorld(state.world, state.t);
  for (const [id, how] of steps) {
    const s = site(state, id);
    if (how === 'chart') chartSite(state, s);
    else { s.state = 'detected'; pushLog(state, 'scan', `Contact: ${s.name}, ${s.kind} detected. Survey it to chart it.`, 0); }
    state.t += 12;
  }
  state.flash = 0;
  state.particles.length = 0;
  state.toasts.length = 0;
  state.res.data = 286; state.res.ore = 3; state.res.fuel = 71; state.res.supplies = 88; state.res.hull = 94;
  state.stats.rocks = 4; state.stats.scans = 3;
}

function place(state, near, dist, angle, aim) {
  updateWorld(state.world, state.t);
  const s = site(state, near);
  state.ship.x = s.x + Math.cos(angle) * dist;
  state.ship.y = s.y + Math.sin(angle) * dist;
  state.ship.a = aim;
  state.cam.x = state.ship.x; state.cam.y = state.ship.y;
}

export function prepareShot(state, name) {
  launch(state);
  history(state);
  state.mode = 'play';
  if (name === 'title') { state.mode = 'title'; return; }
  const world = site(state, 'Ember-1');
  if (name === 'play') {
    place(state, 'Ember-1', world.ringR * 0.8, 1.0, 2.6);
    state.cam.zoom = 0.72; state.cam.y -= 130; state.cam.x += 90;
    state.ship.vx = 55; state.ship.vy = 20; state.ship.thrust = 1;
    world.state = 'detected'; world.progress = 0.62; state.surveying = world;
    startScan(state);
    stepScan(state, 0.7);
    pushToast(state, `CHARTED: ${site(state, 'Ember-0').name}`, `${site(state, 'Ember-0').ptype.toUpperCase()} WORLD  +${site(state, 'Ember-0').value} DATA   (3/16)`, '#ffd76a');
    state.toasts[0].age = 0.6;
    return;
  }
  if (name === 'map') {
    for (const id of ['Vesper-0', 'Vesper-dock', 'Vesper-anomaly-0', 'Ember-4']) { const s = site(state, id); s.state = s.kind === 'planet' ? 'charted' : 'detected'; }
    state.waypoint = { x: -800, y: -4500 };
    place(state, 'Ember-3', 600, 0.5, 2);
    state.mode = 'map';
    return;
  }
  if (name === 'dock') {
    const dock = site(state, 'Ember-dock');
    place(state, 'Ember-dock', 100, 0.4, 1);
    state.res.fuel = 38; state.res.hull = 72;
    openDock(state, dock);
    state.dock.note = 'Ore sold: +18 DATA';
    return;
  }
  if (name === 'mine') {
    const belt = state.world.asteroids.find((a) => a.sys === 0);
    updateWorld(state.world, state.t);
    state.ship.x = belt.x - 190; state.ship.y = belt.y + 40; state.ship.a = Math.atan2(belt.y - state.ship.y, belt.x - state.ship.x);
    state.cam.x = state.ship.x; state.cam.y = state.ship.y; state.cam.zoom = 0.9;
    state.mine.target = belt; state.mine.on = true; belt.hp *= 0.5;
    return;
  }
}
