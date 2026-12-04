// Planet, station and anomaly art: textures are painted once into small offscreen canvases, then reused every frame.
import { makeRng } from './rng.js';
import { PLANET_TYPES } from './galaxy.js';

const cache = new Map();

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function paintPlanet(site) {
  const size = Math.ceil(site.radius * 2) + 4;
  const c = makeCanvas(size);
  const g = c.getContext('2d');
  const r = site.radius;
  const rng = makeRng(site.seed);
  const [c1, c2] = PLANET_TYPES[site.ptype].colors;
  g.translate(size / 2, size / 2);
  g.save();
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.clip();
  const base = g.createLinearGradient(0, -r, 0, r);
  base.addColorStop(0, c1); base.addColorStop(1, c2);
  g.fillStyle = base; g.fillRect(-r, -r, r * 2, r * 2);
  if (site.ptype === 'gas') {
    for (let i = 0; i < 11; i++) {
      g.fillStyle = `rgba(${rng.int(120, 255)},${rng.int(70, 190)},${rng.int(40, 130)},${rng.range(0.22, 0.5)})`;
      g.fillRect(-r, -r + (i / 11) * r * 2 + rng.range(-5, 5), r * 2, rng.range(6, r * 0.28));
    }
    g.fillStyle = 'rgba(190,60,40,0.7)';
    g.beginPath(); g.ellipse(r * 0.25, r * 0.22, r * 0.2, r * 0.1, 0, 0, Math.PI * 2); g.fill();
  } else if (site.ptype === 'ocean') {
    for (let i = 0; i < 7; i++) {
      g.fillStyle = 'rgba(120,200,120,0.75)';
      g.beginPath(); g.ellipse(rng.range(-r, r) * 0.7, rng.range(-r, r) * 0.7, rng.range(r * 0.12, r * 0.4), rng.range(r * 0.08, r * 0.25), rng.range(0, 3), 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(rng.range(-r, r), rng.range(-r, r), r * 0.4, r * 0.06, rng.range(-0.4, 0.4), 0, Math.PI * 2); g.fill(); }
  } else if (site.ptype === 'lava') {
    g.strokeStyle = 'rgba(255,140,40,0.9)'; g.lineWidth = 2.5;
    for (let i = 0; i < 9; i++) {
      g.beginPath(); g.moveTo(rng.range(-r, r), rng.range(-r, r));
      for (let k = 0; k < 4; k++) g.lineTo(rng.range(-r, r), rng.range(-r, r));
      g.stroke();
    }
  } else if (site.ptype === 'ice') {
    g.strokeStyle = 'rgba(80,130,180,0.5)'; g.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(rng.range(-r, r), rng.range(-r, r)); g.lineTo(rng.range(-r, r), rng.range(-r, r)); g.stroke(); }
  } else if (site.ptype === 'jungle') {
    for (let i = 0; i < 12; i++) {
      g.fillStyle = `rgba(${rng.int(20, 90)},${rng.int(110, 190)},${rng.int(40, 90)},0.55)`;
      g.beginPath(); g.arc(rng.range(-r, r), rng.range(-r, r), rng.range(r * 0.1, r * 0.34), 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(rng.range(-r, r), rng.range(-r, r), r * 0.35, r * 0.07, 0.3, 0, Math.PI * 2); g.fill(); }
  } else {
    for (let i = 0; i < 14; i++) {
      const x = rng.range(-r, r) * 0.8; const y = rng.range(-r, r) * 0.8; const cr = rng.range(r * 0.06, r * 0.2);
      g.fillStyle = 'rgba(40,20,10,0.35)'; g.beginPath(); g.arc(x, y, cr, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,230,200,0.3)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x - 1, y - 1, cr, 0, Math.PI * 2); g.stroke();
    }
  }
  g.restore();
  return c;
}

function sprite(site) {
  let c = cache.get(site.id);
  if (!c) { c = paintPlanet(site); cache.set(site.id, c); }
  return c;
}

export function drawPlanet(ctx, site, sx, sy, zoom, star, t) {
  const r = site.radius * zoom;
  const img = sprite(site);
  const lx = star.x - site.x;
  const ly = star.y - site.y;
  const ld = Math.hypot(lx, ly) || 1;
  const nx = lx / ld;
  const ny = ly / ld;
  const [c1] = PLANET_TYPES[site.ptype].colors;
  // atmosphere glow
  const glow = ctx.createRadialGradient(sx, sy, r * 0.92, sx, sy, r * 1.35);
  glow.addColorStop(0, site.ptype === 'lava' ? 'rgba(255,100,40,0.35)' : 'rgba(140,200,255,0.28)');
  glow.addColorStop(1, 'rgba(140,200,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sx, sy, r * 1.35, 0, Math.PI * 2); ctx.fill();
  if (site.ring) drawRing(ctx, site, sx, sy, zoom, false);
  ctx.drawImage(img, sx - img.width * zoom / 2, sy - img.height * zoom / 2, img.width * zoom, img.height * zoom);
  // night side: a dark disc slid away from the star, clipped to the planet
  ctx.save();
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.clip();
  const sh = ctx.createRadialGradient(sx + nx * r * 0.45, sy + ny * r * 0.45, r * 0.5, sx - nx * r * 0.35, sy - ny * r * 0.35, r * 1.35);
  sh.addColorStop(0, 'rgba(0,0,10,0)');
  sh.addColorStop(1, 'rgba(0,0,12,0.88)');
  ctx.fillStyle = sh; ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = c1; ctx.globalAlpha = 0.25; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
  if (site.ring) drawRing(ctx, site, sx, sy, zoom, true);
  for (let i = 0; i < site.moons; i++) {
    const a = t * (0.35 + i * 0.2) + site.seed + i * 2;
    const mr = (site.radius * (1.6 + i * 0.5)) * zoom;
    const mx = sx + Math.cos(a) * mr;
    const my = sy + Math.sin(a) * mr * 0.55;
    ctx.fillStyle = '#b9b2a8';
    ctx.beginPath(); ctx.arc(mx, my, Math.max(2, site.radius * 0.13 * zoom), 0, Math.PI * 2); ctx.fill();
  }
}

function drawRing(ctx, site, sx, sy, zoom, front) {
  const r = site.radius * zoom;
  ctx.save();
  ctx.translate(sx, sy); ctx.rotate(-0.35);
  ctx.strokeStyle = 'rgba(230,205,160,0.6)'; ctx.lineWidth = Math.max(2, r * 0.12);
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 0.5, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(180,150,110,0.45)'; ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.95, r * 0.58, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function drawStation(ctx, site, sx, sy, zoom, t) {
  const r = Math.max(10, site.radius * zoom);
  ctx.save();
  ctx.translate(sx, sy); ctx.rotate(t * 0.25);
  ctx.strokeStyle = '#9fd8ff'; ctx.lineWidth = 3;
  ctx.fillStyle = '#16304a';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI * 2 / 3);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(r * 0.9, -3, r * 0.9, 6);
    ctx.fillStyle = '#4a86c5'; ctx.fillRect(r * 1.6, -r * 0.35, 5, r * 0.7);
  }
  ctx.restore();
  ctx.fillStyle = Math.sin(t * 4) > 0 ? '#ffd76a' : '#7ad7ff';
  ctx.beginPath(); ctx.arc(sx, sy, Math.max(3, r * 0.2), 0, Math.PI * 2); ctx.fill();
}

export function drawCuriosity(ctx, site, sx, sy, zoom, t) {
  const r = Math.max(9, site.radius * zoom);
  ctx.save();
  ctx.translate(sx, sy);
  if (site.kind === 'wreck') {
    ctx.rotate(t * 0.1 + site.seed);
    ctx.fillStyle = '#6b7380'; ctx.strokeStyle = '#a9b4c4'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-r * 1.4, -r * 0.4); ctx.lineTo(r * 1.2, -r * 0.7); ctx.lineTo(r * 1.5, r * 0.2); ctx.lineTo(-r * 0.2, r * 0.8); ctx.lineTo(-r, r * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d6563a'; ctx.fillRect(-r * 0.3, -r * 0.2, r * 0.5, r * 0.3);
  } else if (site.kind === 'signal') {
    for (let i = 0; i < 3; i++) {
      const k = ((t * 0.6 + i / 3) % 1);
      ctx.strokeStyle = `rgba(122,215,255,${1 - k})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r * (0.6 + k * 2.4), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#7ad7ff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
  } else if (site.kind === 'gate') {
    ctx.rotate(t * 0.15);
    ctx.strokeStyle = '#d6b8ff'; ctx.lineWidth = Math.max(4, r * 0.18);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(138,75,255,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(r * 0.7, 0); ctx.lineTo(r * 1.25, 0); ctx.stroke(); }
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.9);
    g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(138,75,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.rotate(t * 0.8);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = `rgba(255,120,210,${0.8 - i * 0.15})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(r * 0.5, 0, r * (1.1 - i * 0.2), 0, Math.PI * 1.2); ctx.stroke();
    }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawStar(ctx, st, sx, sy, zoom, t) {
  const r = st.radius * zoom;
  const corona = ctx.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 3.2);
  corona.addColorStop(0, st.glow + 'cc');
  corona.addColorStop(0.35, st.glow + '44');
  corona.addColorStop(1, st.glow + '00');
  ctx.fillStyle = corona;
  ctx.beginPath(); ctx.arc(sx, sy, r * 3.2, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
  body.addColorStop(0, '#ffffff'); body.addColorStop(0.55, st.color); body.addColorStop(1, st.glow);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(sx, sy, r * (1 + Math.sin(t * 1.3) * 0.015), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = st.color + '88'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(sx, sy, st.heatR * zoom, 0, Math.PI * 2); ctx.setLineDash([6, 10]); ctx.stroke(); ctx.setLineDash([]);
}
