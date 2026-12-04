// One simulation tick and the mode switches (title, play, dock, map, pause, end).
import { VIEW } from './config.js';
import { clamp } from './rng.js';
import { updateWorld } from './galaxy.js';
import { stepShip } from './ship.js';
import { startScan, stepScan, stepSurvey, stepMining, stepSupplies } from './exploration.js';
import { nearbyStation, openDock, leaveDock, applyDockOption, dockOptions } from './station.js';
import { createState, pushLog, pushToast, playSound } from './state.js';
import { screenToWorld } from './scene.js';

export function newGame(seed) {
  const state = createState(seed);
  state.cam = { x: state.ship.x, y: state.ship.y, zoom: 0.8 };
  return state;
}

export function launch(state) {
  state.mode = 'play';
  playSound(state, 'start');
  pushLog(state, 'story', 'Lantern lit. Ember system ahead: scan, survey, and mind the fuel.', 0);
  pushToast(state, 'LANTERN LIT', 'Press SPACE to scan, fly slowly into a world\'s ring to chart it', '#ffd76a');
}

export function tick(state, input, dt) {
  state.t += dt;
  state.flash = Math.max(0, state.flash - dt * 1.6);
  state.shake = Math.max(0, state.shake - dt * 2.4);
  for (const q of state.particles) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
  state.particles = state.particles.filter((q) => q.life > 0);
  for (const toast of state.toasts) toast.age += dt;
  state.toasts = state.toasts.filter((toast) => toast.age < 3.2);
  state.cam.zoom = clamp(state.cam.zoom * (1 - input.wheel * 0.08), 0.4, 1.3);

  if (state.mode === 'title') {
    updateWorld(state.world, state.t);
    if (input.pressed.has('Enter') || input.clicked) launch(state);
    return;
  }
  if (state.mode === 'end') {
    if (input.pressed.has('Enter')) return 'restart';
    return;
  }
  if (state.mode === 'pause') {
    if (input.pressed.has('KeyP') || input.pressed.has('Escape')) state.mode = 'play';
    return;
  }
  if (state.mode === 'dock') { tickDock(state, input); return; }
  if (state.mode === 'map') {
    if (input.pressed.has('KeyM') || input.pressed.has('Escape')) state.mode = 'play';
    return;
  }

  if (input.pressed.has('KeyP')) { state.mode = 'pause'; return; }
  if (input.pressed.has('KeyM')) { state.mode = 'map'; return; }
  if (input.pressed.has('Space')) startScan(state);
  if (input.pressed.has('KeyE')) {
    const st = nearbyStation(state);
    if (st) { openDock(state, st); return; }
  }

  updateWorld(state.world, state.t);
  const aim = screenToWorld(state.cam, input.mouseX, input.mouseY);
  input.aimX = aim.x; input.aimY = aim.y;
  stepShip(state, input, dt);
  stepScan(state, dt);
  stepSurvey(state, dt);
  stepMining(state, input, dt);
  stepSupplies(state, dt);
  followCamera(state, dt);
  if (state.ending) state.mode = 'end';
}

function followCamera(state, dt) {
  const k = 1 - Math.pow(0.001, dt);
  state.cam.x += (state.ship.x + state.ship.vx * 0.25 - state.cam.x) * k;
  state.cam.y += (state.ship.y + state.ship.vy * 0.25 - state.cam.y) * k;
}

function tickDock(state, input) {
  const opts = dockOptions(state);
  for (let i = 0; i < opts.length; i++) {
    if (input.pressed.has(`Digit${i + 1}`)) applyDockOption(state, opts[i].id);
  }
  if (input.clicked && state.dockRects) {
    for (const r of state.dockRects) {
      if (input.mouseX > r.x && input.mouseX < r.x + r.w && input.mouseY > r.y && input.mouseY < r.y + r.h) applyDockOption(state, r.id);
    }
  }
  if (input.pressed.has('Escape') || input.pressed.has('Enter')) leaveDock(state);
}

export function viewCenter() {
  return { x: VIEW.w / 2, y: VIEW.h / 2 };
}
