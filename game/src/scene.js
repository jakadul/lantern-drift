// Draws the flight view: starfield, suns, worlds, rocks, scan pulse, survey rings, trajectory and the ship.
import { VIEW, RULES, COLORS } from './config.js';
import { drawPlanet, drawStation, drawCuriosity, drawStar } from './planets.js';
import { drawShip, drawMiningBeam } from './shipart.js';
import { isVisible, kindLabel } from './exploration.js';
import { gravityAt } from './galaxy.js';
import { scanRange } from './state.js';

const DUST_COLORS = ['#ffffff', '#cfe3ff', '#ffe9c4', '#c4d2ff', '#ffd0e8'];

export function worldToScreen(cam, x, y) {
  return { x: (x - cam.x) * cam.zoom + VIEW.w / 2, y: (y - cam.y) * cam.zoom + VIEW.h / 2 };
}

export function screenToWorld(cam, sx, sy) {
  return { x: (sx - VIEW.w / 2) / cam.zoom + cam.x, y: (sy - VIEW.h / 2) / cam.zoom + cam.y };
}

export function drawScene(ctx, state) {
  const cam = state.cam;
  const t = state.t;
  const shake = state.shake * 6;
  ctx.save();
  if (shake > 0.05) ctx.translate((Math.sin(t * 90) * shake), (Math.cos(t * 77) * shake));
  drawBackdrop(ctx, state, cam);
  const view = { l: cam.x - VIEW.w / 2 / cam.zoom - 400, r: cam.x + VIEW.w / 2 / cam.zoom + 400, t: cam.y - VIEW.h / 2 / cam.zoom - 400, b: cam.y + VIEW.h / 2 / cam.zoom + 400 };
  const on = (x, y, pad) => x > view.l - pad && x < view.r + pad && y > view.t - pad && y < view.b + pad;

  for (const st of state.world.stars) {
    if (!on(st.x, st.y, st.radius * 4)) continue;
    const p = worldToScreen(cam, st.x, st.y);
    drawStar(ctx, st, p.x, p.y, cam.zoom, t);
    drawLabel(ctx, st.name.toUpperCase() + ' STAR', p.x, p.y - st.radius * cam.zoom * 1.55, COLORS.dim, 14);
  }
  for (const a of state.world.asteroids) {
    if (!a.alive || !on(a.x, a.y, 40)) continue;
    drawAsteroid(ctx, a, worldToScreen(cam, a.x, a.y), cam.zoom, state.mine.target === a);
  }
  for (const s of state.world.sites) {
    if (!isVisible(s) || !on(s.x, s.y, s.radius * 3 + 300)) continue;
    const p = worldToScreen(cam, s.x, s.y);
    if (s.kind === 'planet') drawPlanet(ctx, s, p.x, p.y, cam.zoom, state.world.stars[s.sys], t);
    else if (s.kind === 'station') drawStation(ctx, s, p.x, p.y, cam.zoom, t);
    else drawCuriosity(ctx, s, p.x, p.y, cam.zoom, t);
    drawSiteRing(ctx, s, p, cam.zoom, t);
    drawSiteLabel(ctx, s, p, cam.zoom);
  }
  drawScanPulse(ctx, state, cam);
  if (state.mode === 'play') drawTrajectory(ctx, state, cam);
  drawParticles(ctx, state, cam);
  if (state.mine.on && state.mine.target) drawMiningBeam(ctx, state, cam, worldToScreen);
  const sp = worldToScreen(cam, state.ship.x, state.ship.y);
  drawShip(ctx, state, sp.x, sp.y, cam.zoom);
  ctx.restore();
  if (state.waypoint) drawWaypointArrow(ctx, state, cam);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,236,170,${Math.min(0.5, state.flash * 0.5)})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  if (state.ship.heat > 0.05) {
    ctx.fillStyle = `rgba(255,70,30,${state.ship.heat * 0.35})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}

function drawBackdrop(ctx, state, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#050816'); g.addColorStop(1, '#0a0e22');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // nebula clouds drift slowly against the camera
  const blobs = [[0.12, '#3a2b7a', 900, 0.18], [0.2, '#0d4f6a', 1200, 0.15], [0.3, '#6a2457', 800, 0.12]];
  blobs.forEach(([par, col, size, alpha], i) => {
    const px = ((i * 1731 - cam.x * par) % 2600 + 2600) % 2600 - 600;
    const py = ((i * 977 - cam.y * par) % 1700 + 1700) % 1700 - 400;
    const rg = ctx.createRadialGradient(px, py, 0, px, py, size * 0.6);
    rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha; ctx.fillStyle = rg; ctx.fillRect(0, 0, VIEW.w, VIEW.h); ctx.globalAlpha = 1;
  });
  for (const d of state.world.dust) {
    const par = d.z * 0.35;
    const x = (((d.x * 1600 - cam.x * par * cam.zoom) % 1600) + 1600) % 1600 - 160;
    const y = (((d.y * 1000 - cam.y * par * cam.zoom) % 1000) + 1000) % 1000 - 140;
    ctx.globalAlpha = 0.35 + d.z * 0.65;
    ctx.fillStyle = DUST_COLORS[d.c];
    const s = d.s * (0.6 + d.z);
    ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;
}

function drawAsteroid(ctx, a, p, zoom, targeted) {
  const r = a.radius * zoom;
  ctx.save();
  ctx.translate(p.x, p.y); ctx.rotate(a.seed);
  ctx.fillStyle = '#6f6860'; ctx.strokeStyle = targeted ? '#d8c3ff' : '#9d958a'; ctx.lineWidth = targeted ? 2.5 : 1.5;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const k = 0.75 + (((a.seed * (i + 3)) % 7) / 7) * 0.45;
    ctx.lineTo(Math.cos(ang) * r * k, Math.sin(ang) * r * k);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(20,18,16,0.35)';
  ctx.beginPath(); ctx.arc(r * 0.2, -r * 0.1, r * 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSiteRing(ctx, s, p, zoom, t) {
  if (s.state === 'charted' || s.kind === 'station') {
    if (s.kind === 'station') {
      ctx.strokeStyle = 'rgba(122,215,255,0.3)'; ctx.setLineDash([4, 8]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, s.ringR * zoom, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    return;
  }
  const r = s.ringR * zoom;
  ctx.strokeStyle = s.progress > 0 ? 'rgba(255,215,106,0.8)' : 'rgba(122,215,255,0.35)';
  ctx.lineWidth = 1.5; ctx.setLineDash([3, 9]);
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  if (s.progress > 0) {
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, s.progress)); ctx.stroke();
  }
}

function drawSiteLabel(ctx, s, p, zoom) {
  const charted = s.state === 'charted';
  const known = s.state !== 'unknown';
  const y = p.y - (s.radius * (s.ring ? 1.4 : 1)) * zoom - 22;
  if (charted) drawLabel(ctx, `${s.name}  ✓`, p.x, y, COLORS.gold, 16);
  else if (known) drawLabel(ctx, s.name, p.x, y, '#bfe9ff', 16);
  else drawLabel(ctx, 'UNCHARTED', p.x, y, COLORS.dim, 13);
  if (known) drawLabel(ctx, `${kindLabel(s)}${charted ? '' : '  +' + s.value}`, p.x, y + 18, charted ? '#9aa9bd' : COLORS.data, 12);
}

export function drawLabel(ctx, text, x, y, color, size) {
  ctx.font = `bold ${size}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(2,6,16,0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}

function drawScanPulse(ctx, state, cam) {
  const sc = state.scan;
  if (!sc.on) return;
  const p = worldToScreen(cam, state.ship.x, state.ship.y);
  const fade = 1 - sc.r / scanRange(state) * 0.6;
  const rr = sc.r * cam.zoom;
  ctx.strokeStyle = `rgba(122,215,255,${0.85 * fade})`; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = `rgba(122,215,255,${0.3 * fade})`; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0, rr - 10), 0, Math.PI * 2); ctx.stroke();
  const g = ctx.createRadialGradient(p.x, p.y, rr * 0.7, p.x, p.y, rr);
  g.addColorStop(0, 'rgba(122,215,255,0)'); g.addColorStop(1, `rgba(122,215,255,${0.14 * fade})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.fill();
}

// Dotted line of where gravity and current speed will carry the ship, so every burn is a decision.
function drawTrajectory(ctx, state, cam) {
  const ship = state.ship;
  let x = ship.x; let y = ship.y; let vx = ship.vx; let vy = ship.vy;
  const pull = { x: 0, y: 0 };
  const dt = 0.25;
  ctx.fillStyle = 'rgba(160,230,255,0.75)';
  for (let i = 0; i < 26; i++) {
    gravityAt(state.world, x, y, pull);
    vx += pull.x * dt; vy += pull.y * dt;
    x += vx * dt; y += vy * dt;
    const p = worldToScreen(cam, x, y);
    ctx.globalAlpha = 0.85 - i / 34;
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, state, cam) {
  for (const q of state.particles) {
    const p = worldToScreen(cam, q.x, q.y);
    ctx.globalAlpha = Math.max(0, q.life / q.max);
    ctx.fillStyle = q.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, q.size * Math.max(0.4, cam.zoom), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWaypointArrow(ctx, state, cam) {
  const wp = state.waypoint;
  const p = worldToScreen(cam, wp.x, wp.y);
  const inside = p.x > 40 && p.x < VIEW.w - 40 && p.y > 40 && p.y < VIEW.h - 40;
  const dist = Math.hypot(wp.x - state.ship.x, wp.y - state.ship.y);
  if (inside) {
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 22); ctx.lineTo(p.x + 14, p.y); ctx.lineTo(p.x, p.y + 22); ctx.lineTo(p.x - 14, p.y); ctx.closePath(); ctx.stroke();
    drawLabel(ctx, `${Math.round(dist)} u`, p.x, p.y + 40, COLORS.gold, 14);
    return;
  }
  const a = Math.atan2(p.y - VIEW.h / 2, p.x - VIEW.w / 2);
  const ex = VIEW.w / 2 + Math.cos(a) * 300;
  const ey = VIEW.h / 2 + Math.sin(a) * 250;
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
  ctx.fillStyle = COLORS.gold; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -11); ctx.lineTo(-4, 0); ctx.lineTo(-10, 11); ctx.closePath(); ctx.fill();
  ctx.restore();
  drawLabel(ctx, `WAYPOINT ${Math.round(dist)} u`, ex - Math.cos(a) * 52, ey - Math.sin(a) * 42 + 5, COLORS.gold, 13);
}

export const SURVEY_HINT = `Hold below ${RULES.surveySpeed} u/s inside the ring to chart`;
