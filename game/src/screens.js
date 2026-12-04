// Full-screen overlays: the title card, the station shop, pause and the end-of-run summary.
import { VIEW, COLORS, UPGRADES } from './config.js';
import { panel, text } from './hud.js';
import { dockOptions } from './station.js';
import { chartedCount, rankFor } from './state.js';
import { RULES } from './config.js';

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(2,5,14,0.62)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const cx = VIEW.w / 2;
  text(ctx, 'LANTERN DRIFT', cx, 190, 84, COLORS.gold, 'center');
  text(ctx, 'A SPACE EXPLORATION GAME', cx, 232, 22, COLORS.data, 'center');
  panel(ctx, cx - 430, 270, 860, 250);
  const rows = [
    ['W / S', 'main engine / retro thrust (burns fuel, drift costs nothing)'],
    ['MOUSE', 'aim the nose; hold CLICK to fire the mining beam at rocks'],
    ['SPACE', 'scan pulse: reveals hidden wrecks, anomalies and signals'],
    ['SLOW IN RING', 'hang inside a world\'s dotted ring below 120 u/s to chart it'],
    ['E  /  M', 'dock at a station  /  open the galaxy chart, click to set a waypoint'],
    ['A D · X · SHIFT', 'strafe · brake · afterburner (3x fuel)'],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, cx - 400, 306 + i * 36, 18, COLORS.gold);
    text(ctx, v, cx - 190, 306 + i * 36, 16, COLORS.ink);
  });
  text(ctx, `GOAL: CHART ${RULES.atlasGoal} SITES ACROSS 4 STAR SYSTEMS BEFORE FUEL, HULL OR SUPPLIES RUN OUT`, cx, 556, 18, COLORS.ink, 'center');
  const blink = Math.sin(state.t * 4) > -0.3;
  if (blink) text(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', cx, 620, 28, COLORS.data, 'center');
}

export function drawDock(ctx, state, input) {
  ctx.fillStyle = 'rgba(2,5,14,0.8)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const site = state.dock.site;
  const x = 240; const y = 70; const w = 800;
  panel(ctx, x, y, w, 580);
  text(ctx, site.name.toUpperCase(), VIEW.w / 2, y + 48, 34, COLORS.gold, 'center');
  text(ctx, 'STATION SERVICES · spend DATA, press the number or click', VIEW.w / 2, y + 76, 16, COLORS.dim, 'center');
  text(ctx, `DATA ${state.res.data}`, x + 30, y + 118, 26, COLORS.data);
  text(ctx, `FUEL ${Math.round(state.res.fuel)}/${state.res.fuelMax}   HULL ${Math.round(state.res.hull)}%   SUPPLIES ${Math.round(state.res.supplies)}%`, x + w - 30, y + 118, 17, COLORS.ink, 'right');
  const opts = dockOptions(state);
  state.dockRects = [];
  opts.forEach((o, i) => {
    const oy = y + 150 + i * 56;
    const hot = input.mouseX > x + 20 && input.mouseX < x + w - 20 && input.mouseY > oy && input.mouseY < oy + 48;
    ctx.fillStyle = hot ? 'rgba(122,215,255,0.22)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(x + 20, oy, w - 40, 48);
    const color = !o.ok ? '#5d6a7d' : o.cost > state.res.data ? COLORS.warn : COLORS.ink;
    text(ctx, String(i + 1), x + 40, oy + 31, 24, COLORS.gold);
    text(ctx, o.label, x + 80, oy + 31, 21, color);
    text(ctx, o.detail, x + 420, oy + 31, 16, COLORS.dim);
    const price = o.cost < 0 ? `+${-o.cost}` : o.ok && o.cost > 0 ? `${o.cost} DATA` : o.ok ? 'FREE' : '';
    text(ctx, price, x + w - 40, oy + 31, 20, o.cost < 0 ? COLORS.supplies : color, 'right');
    state.dockRects.push({ id: o.id, x: x + 20, y: oy, w: w - 40, h: 48 });
  });
  text(ctx, state.dock.note || 'Upgrades: ' + UPGRADES.map((u) => `${u.label} ${state.upg[u.id]}/${u.max}`).join(' · '), VIEW.w / 2, y + 548, 16, COLORS.gold, 'center');
  text(ctx, 'ENTER or ESC: undock', VIEW.w / 2, y + 572, 15, COLORS.dim, 'center');
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(2,5,14,0.6)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, 'PAUSED', VIEW.w / 2, VIEW.h / 2, 64, COLORS.ink, 'center');
  text(ctx, 'press P to continue', VIEW.w / 2, VIEW.h / 2 + 40, 20, COLORS.dim, 'center');
}

export function drawEnd(ctx, state) {
  const e = state.ending;
  ctx.fillStyle = 'rgba(2,5,14,0.85)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const cx = VIEW.w / 2;
  text(ctx, e.win ? 'ATLAS COMPLETE' : 'EXPEDITION LOST', cx, 170, 70, e.win ? COLORS.gold : COLORS.warn, 'center');
  text(ctx, e.why, cx, 214, 22, COLORS.ink, 'center');
  panel(ctx, cx - 300, 250, 600, 260);
  const rows = [
    ['Rank', rankFor(state)],
    ['Sites charted', `${chartedCount(state)} / ${RULES.atlasGoal}`],
    ['Data earned', String(state.res.data)],
    ['Scan pulses', String(state.stats.scans)],
    ['Rocks cracked', String(state.stats.rocks)],
    ['Distance flown', `${Math.round(state.stats.distance)} u`],
    ['Hard knocks', String(state.stats.crashes)],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, cx - 270, 288 + i * 32, 20, COLORS.dim);
    text(ctx, v, cx + 270, 288 + i * 32, 22, COLORS.gold, 'right');
  });
  text(ctx, 'PRESS ENTER TO LAUNCH A NEW EXPEDITION', cx, 580, 26, COLORS.data, 'center');
}
