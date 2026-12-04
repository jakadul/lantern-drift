// The Lantern ship silhouette (swept wings, glowing cockpit, engine plume) and the mining beam.
export function drawShip(ctx, state, sx, sy, zoom) {
  const ship = state.ship;
  const k = Math.max(0.9, zoom * 1.35);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.a);
  ctx.scale(k, k);
  if (ship.thrust > 0) {
    const len = 22 + Math.sin(state.t * 60) * 5 + ship.thrust * 14;
    const g = ctx.createLinearGradient(-12, 0, -12 - len, 0);
    g.addColorStop(0, ship.boost ? '#bff4ff' : '#fff0b0'); g.addColorStop(0.5, ship.boost ? '#4fb8ff' : '#ff9a3c'); g.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-10, -5); ctx.lineTo(-12 - len, 0); ctx.lineTo(-10, 5); ctx.closePath(); ctx.fill();
  }
  if (ship.retro > 0) {
    ctx.fillStyle = '#9fe8ff';
    ctx.beginPath(); ctx.moveTo(8, -9); ctx.lineTo(20, -12); ctx.lineTo(10, -6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, 9); ctx.lineTo(20, 12); ctx.lineTo(10, 6); ctx.closePath(); ctx.fill();
  }
  // hull
  ctx.fillStyle = '#d9e6f5'; ctx.strokeStyle = '#6fb4ff'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(4, -5); ctx.lineTo(-14, -17); ctx.lineTo(-9, -4); ctx.lineTo(-12, 0);
  ctx.lineTo(-9, 4); ctx.lineTo(-14, 17); ctx.lineTo(4, 5); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath(); ctx.moveTo(-3, -9); ctx.lineTo(-12, -16); ctx.lineTo(-8, -5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-3, 9); ctx.lineTo(-12, 16); ctx.lineTo(-8, 5); ctx.closePath(); ctx.fill();
  const glow = 0.6 + 0.4 * Math.sin(state.t * 3);
  ctx.fillStyle = `rgba(122,215,255,${glow})`;
  ctx.beginPath(); ctx.ellipse(6, 0, 5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawMiningBeam(ctx, state, cam, toScreen) {
  const a = state.mine.target;
  const s = toScreen(cam, state.ship.x, state.ship.y);
  const e = toScreen(cam, a.x, a.y);
  ctx.strokeStyle = 'rgba(216,195,255,0.9)'; ctx.lineWidth = 3 + Math.sin(state.t * 50) * 1.5;
  ctx.beginPath(); ctx.moveTo(s.x + Math.cos(state.ship.a) * 20, s.y + Math.sin(state.ship.a) * 20); ctx.lineTo(e.x, e.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(s.x + Math.cos(state.ship.a) * 20, s.y + Math.sin(state.ship.a) * 20); ctx.lineTo(e.x, e.y); ctx.stroke();
}
