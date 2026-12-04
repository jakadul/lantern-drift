// Entry point: canvas set-up, the animation loop, audio hookup and the optional screenshot mode.
import { VIEW } from './config.js';
import { createInput, endFrame } from './input.js';
import { createAudio } from './audio.js';
import { newGame, tick, launch } from './game.js';
import { drawScene } from './scene.js';
import { drawHud } from './hud.js';
import { drawRadar, drawGalaxyMap } from './minimap.js';
import { drawTitle, drawDock, drawPause, drawEnd } from './screens.js';
import { prepareShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const input = createInput(canvas);
const audio = createAudio();
let state = newGame(7);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) prepareShot(state, shot);

function fit() {
  const s = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.style.width = `${VIEW.w * s}px`;
  canvas.style.height = `${VIEW.h * s}px`;
}
window.addEventListener('resize', fit);
fit();

function draw() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  if (state.mode === 'map') { drawGalaxyMap(ctx, state, input); return; }
  drawScene(ctx, state);
  if (state.mode === 'dock') { drawDock(ctx, state, input); return; }
  drawHud(ctx, state);
  drawRadar(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  else if (state.mode === 'pause') drawPause(ctx);
  else if (state.mode === 'end') drawEnd(ctx, state);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (input.pressed.size || input.clicked || input.mouseDown) audio.start();
  const result = tick(state, input, dt);
  if (result === 'restart') {
    // A new expedition draws a new galaxy: the seed moves on by one each run.
    state = newGame(state.seed + 1);
    launch(state);
  }
  for (const name of state.sfx) audio.play(name);
  state.sfx.length = 0;
  audio.setEngine(state.mode === 'play' ? state.ship.thrust * (state.ship.boost ? 1.3 : 1) : 0);
  draw();
  endFrame(input);
  requestAnimationFrame(frame);
}

if (shot) {
  // Screenshot mode: freeze time so the capture is exactly the prepared scene.
  draw();
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}

window.__lantern = { get state() { return state; } };
