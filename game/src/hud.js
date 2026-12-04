// Heads-up display: resource bars, atlas objective, flight readouts, discovery log and toasts.
import { VIEW, COLORS, RULES } from './config.js';
import { chartedCount, rankFor, shipSpeed, scanRange } from './state.js';
import { describeLocation } from './ship.js';
import { nearbyStation } from './station.js';
import { drawLabel } from './scene.js';

const FONT = 'ui-monospace, Menlo, Consolas, monospace';

export function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
}

export function text(ctx, str, x, y, size, color, align = 'left') {
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, label, value, max, color, unit) {
  text(ctx, label, x, y, 16, color);
  text(ctx, `${Math.round(value)}${unit || ''}`, x + w, y, 18, COLORS.ink, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, y + 6, w, 11);
  const frac = Math.max(0, Math.min(1, value / max));
  ctx.fillStyle = frac < 0.2 ? COLORS.warn : color; ctx.fillRect(x, y + 6, w * frac, 11);
}

export function drawHud(ctx, state) {
  const r = state.res;
  panel(ctx, 14, 14, 270, 196);
  bar(ctx, 28, 38, 242, 'FUEL', r.fuel, r.fuelMax, COLORS.fuel, ` / ${r.fuelMax}`);
  bar(ctx, 28, 76, 242, 'HULL', r.hull, 100, COLORS.hull, '%');
  bar(ctx, 28, 114, 242, 'SUPPLIES', r.supplies, 100, COLORS.supplies, '%');
  text(ctx, 'DATA', 28, 160, 16, COLORS.data);
  text(ctx, String(r.data), 108, 162, 26, COLORS.data);
  text(ctx, 'ORE', 28, 194, 16, COLORS.ore);
  text(ctx, String(r.ore), 108, 196, 22, COLORS.ore);

  const charted = chartedCount(state);
  panel(ctx, VIEW.w / 2 - 190, 14, 380, 62);
  text(ctx, `ATLAS ${charted} / ${RULES.atlasGoal} SITES`, VIEW.w / 2, 42, 22, COLORS.gold, 'center');
  text(ctx, `RANK ${rankFor(state).toUpperCase()}  ·  ${describeLocation(state).toUpperCase()}`, VIEW.w / 2, 66, 14, COLORS.dim, 'center');

  panel(ctx, VIEW.w - 244, 14, 230, 96);
  text(ctx, `SPEED ${Math.round(shipSpeed(state))}`, VIEW.w - 230, 40, 18, COLORS.ink);
  const deg = (((state.ship.a * 180) / Math.PI) % 360 + 360) % 360;
  text(ctx, `HEADING ${Math.round(deg)}°`, VIEW.w - 230, 64, 15, COLORS.dim);
  text(ctx, `SCAN RANGE ${scanRange(state)}`, VIEW.w - 230, 88, 15, COLORS.dim);
  if (state.waypoint) text(ctx, `WP ${Math.round(Math.hypot(state.waypoint.x - state.ship.x, state.waypoint.y - state.ship.y))}`, VIEW.w - 40, 88, 15, COLORS.gold, 'right');

  drawLog(ctx, state);
  drawPrompts(ctx, state);
  drawToasts(ctx, state);
}

function drawLog(ctx, state) {
  const x = 14; const w = 610; const lines = 6; const h = 30 + lines * 24;
  const y = VIEW.h - h - 14;
  panel(ctx, x, y, w, h);
  text(ctx, 'DISCOVERY LOG', x + 12, y + 20, 15, COLORS.data);
  text(ctx, `${state.log.length} entries`, x + w - 12, y + 20, 13, COLORS.dim, 'right');
  const icon = { chart: '◆', scan: '◇', mine: '●', trade: '$', story: '★', warn: '!' };
  const col = { chart: COLORS.gold, scan: COLORS.data, mine: COLORS.ore, trade: COLORS.supplies, story: '#d6b8ff', warn: COLORS.warn };
  state.log.slice(0, lines).forEach((e, i) => {
    const yy = y + 46 + i * 24;
    ctx.globalAlpha = 1 - i * 0.1;
    text(ctx, icon[e.kind] || '·', x + 12, yy, 15, col[e.kind] || COLORS.ink);
    const msg = clip(ctx, e.text, 14, w - 100);
    text(ctx, msg, x + 32, yy, 14, COLORS.ink);
    if (e.value) text(ctx, `${e.value > 0 ? '+' : ''}${e.value}`, x + w - 12, yy, 15, e.value > 0 ? COLORS.gold : COLORS.supplies, 'right');
  });
  ctx.globalAlpha = 1;
}

function clip(ctx, str, size, maxW) {
  ctx.font = `bold ${size}px ${FONT}`;
  if (ctx.measureText(str).width <= maxW) return str;
  let s = str;
  while (s.length > 4 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
  return s + '…';
}

function drawPrompts(ctx, state) {
  const lines = [];
  const st = nearbyStation(state);
  if (st) lines.push([`[E] DOCK AT ${st.name.toUpperCase()}`, COLORS.gold]);
  else if (state.surveying) {
    const s = state.surveying;
    lines.push([shipSpeed(state) < RULES.surveySpeed ? `SURVEYING ${s.name.toUpperCase()}…` : `SLOW DOWN TO SURVEY ${s.name.toUpperCase()}  (below ${RULES.surveySpeed})`, COLORS.gold]);
  }
  if (state.mine.target) lines.push(['HOLD MOUSE: MINING BEAM', COLORS.ore]);
  if (state.res.fuel <= 0) lines.push(['OUT OF FUEL: drift or crack rocks for fuel', COLORS.warn]);
  else if (state.res.fuel < 20) lines.push(['FUEL LOW', COLORS.warn]);
  if (state.res.hull < 30) lines.push(['HULL CRITICAL', COLORS.warn]);
  lines.forEach(([str, color], i) => drawLabel(ctx, str, 830, VIEW.h - 150 - i * 28, color, 20));
  const hint = 'W thrust · mouse aim · SPACE scan · CLICK mine · E dock · M map';
  drawLabel(ctx, hint, 830, VIEW.h - 14, COLORS.dim, 13);
}

function drawToasts(ctx, state) {
  state.toasts.forEach((t, i) => {
    const a = Math.min(1, t.age * 4, (3.2 - t.age) * 2);
    if (a <= 0) return;
    const y = 104 + i * 62;
    ctx.globalAlpha = a;
    panel(ctx, VIEW.w / 2 - 260, y, 520, 54);
    text(ctx, t.title, VIEW.w / 2, y + 25, 22, t.color, 'center');
    text(ctx, t.sub, VIEW.w / 2, y + 45, 14, COLORS.ink, 'center');
    ctx.globalAlpha = 1;
  });
}
