// The corner radar and the full galaxy chart (M): sites, systems, the ship and your waypoint.
import { VIEW, COLORS } from './config.js';
import { isVisible, kindLabel } from './exploration.js';
import { panel, text } from './hud.js';
import { chartedCount } from './state.js';

const SIZE = 210;
const RADAR_RANGE = 2600;
const KIND_COLOR = { planet: '#7ad7ff', station: '#7de0a6', wreck: '#b8c2d0', anomaly: '#ff78d2', signal: '#ffd76a', gate: '#d6b8ff' };

function siteColor(s) {
  return s.state === 'charted' ? COLORS.gold : KIND_COLOR[s.kind];
}

export function drawRadar(ctx, state) {
  const x = VIEW.w - SIZE - 14;
  const y = VIEW.h - SIZE - 14;
  panel(ctx, x, y, SIZE, SIZE);
  const cx = x + SIZE / 2;
  const cy = y + SIZE / 2;
  const k = (SIZE / 2 - 8) / RADAR_RANGE;
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 2, y + 2, SIZE - 4, SIZE - 4); ctx.clip();
  ctx.strokeStyle = 'rgba(122,215,255,0.2)'; ctx.lineWidth = 1;
  for (const f of [0.33, 0.66, 1]) { ctx.beginPath(); ctx.arc(cx, cy, (SIZE / 2 - 8) * f, 0, Math.PI * 2); ctx.stroke(); }
  const px = (wx) => cx + (wx - state.ship.x) * k;
  const py = (wy) => cy + (wy - state.ship.y) * k;
  for (const st of state.world.stars) {
    ctx.fillStyle = st.color; ctx.beginPath(); ctx.arc(px(st.x), py(st.y), 7, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of state.world.sites) {
    if (!isVisible(s)) continue;
    ctx.fillStyle = siteColor(s);
    ctx.globalAlpha = s.state === 'unknown' ? 0.45 : 1;
    ctx.beginPath(); ctx.arc(px(s.x), py(s.y), s.state === 'detected' ? 4 : 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (state.waypoint) {
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2;
    ctx.strokeRect(px(state.waypoint.x) - 4, py(state.waypoint.y) - 4, 8, 8);
  }
  ctx.restore();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(state.ship.a);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -5); ctx.lineTo(-6, 5); ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, 'RADAR', x + 8, y + 16, 12, COLORS.dim);
}

// The whole galaxy on one sheet; a click sets the waypoint.
export function drawGalaxyMap(ctx, state, input) {
  ctx.fillStyle = '#03060f'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const mx = 70; const my = 80; const mw = VIEW.w - 140; const mh = VIEW.h - 150;
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.strokeRect(mx, my, mw, mh);
  const bounds = { x0: -5200, x1: 7400, y0: -7400, y1: 5200 };
  const sx = (wx) => mx + ((wx - bounds.x0) / (bounds.x1 - bounds.x0)) * mw;
  const sy = (wy) => my + ((wy - bounds.y0) / (bounds.y1 - bounds.y0)) * mh;
  state.mapToWorld = (px, py) => ({
    x: bounds.x0 + ((px - mx) / mw) * (bounds.x1 - bounds.x0),
    y: bounds.y0 + ((py - my) / mh) * (bounds.y1 - bounds.y0),
  });
  text(ctx, `GALAXY CHART  ·  ${chartedCount(state)} sites charted  ·  click to set a waypoint  ·  M to close`, VIEW.w / 2, 50, 20, COLORS.gold, 'center');
  ctx.strokeStyle = 'rgba(122,215,255,0.1)'; ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) {
    ctx.beginPath(); ctx.moveTo(mx + (mw / 10) * i, my); ctx.lineTo(mx + (mw / 10) * i, my + mh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, my + (mh / 10) * i); ctx.lineTo(mx + mw, my + (mh / 10) * i); ctx.stroke();
  }
  for (const st of state.world.stars) {
    const g = ctx.createRadialGradient(sx(st.x), sy(st.y), 0, sx(st.x), sy(st.y), 34);
    g.addColorStop(0, st.glow + 'aa'); g.addColorStop(1, st.glow + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx(st.x), sy(st.y), 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = st.color; ctx.beginPath(); ctx.arc(sx(st.x), sy(st.y), 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, st.name.toUpperCase(), sx(st.x), sy(st.y) - 40, 17, COLORS.ink, 'center');
  }
  for (const s of state.world.sites) {
    if (!isVisible(s)) continue;
    const x = sx(s.x); const y = sy(s.y);
    ctx.fillStyle = siteColor(s);
    ctx.globalAlpha = s.state === 'unknown' ? 0.5 : 1;
    ctx.beginPath(); ctx.arc(x, y, s.state === 'charted' ? 6 : 5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    if (s.state !== 'unknown') text(ctx, `${s.name}${s.state === 'charted' ? ' ✓' : ' ?'}`, x + 9, y + 4, 12, s.state === 'charted' ? COLORS.gold : '#bfe9ff');
  }
  const wp = state.waypoint;
  if (wp) {
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2; ctx.strokeRect(sx(wp.x) - 7, sy(wp.y) - 7, 14, 14);
  }
  ctx.save(); ctx.translate(sx(state.ship.x), sy(state.ship.y)); ctx.rotate(state.ship.a);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -7); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, 'YOU', sx(state.ship.x) + 14, sy(state.ship.y) - 10, 13, '#fff');
  let lx = mx; const ly = my + mh + 28;
  for (const [kind, color] of Object.entries(KIND_COLOR)) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(lx + 6, ly - 5, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, kind, lx + 18, ly, 14, COLORS.dim);
    lx += 130;
  }
  text(ctx, 'unscanned hidden sites are not drawn: press SPACE near them', mx + mw, ly, 13, COLORS.dim, 'right');
  if (input.clicked && input.mouseX > mx && input.mouseX < mx + mw && input.mouseY > my && input.mouseY < my + mh) {
    state.waypoint = state.mapToWorld(input.mouseX, input.mouseY);
  }
  void kindLabel;
}
