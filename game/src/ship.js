// Ship flight: steering toward the mouse, thrust, drift, gravity, fuel burn and collisions.
import { SHIP, RULES } from './config.js';
import { clamp, angleDiff } from './rng.js';
import { gravityAt, systemNameAt } from './galaxy.js';
import { playSound, pushLog, spawnBurst } from './state.js';

const pull = { x: 0, y: 0 };

export function engineFactor(state) {
  return 1 + state.upg.engine * 0.18;
}

export function stepShip(state, input, dt) {
  const ship = state.ship;
  const res = state.res;

  // Nose swings toward the mouse; the arrow keys steer when the pointer is idle.
  let want = ship.a;
  if (input.keys.has('ArrowLeft')) want = ship.a - 1;
  else if (input.keys.has('ArrowRight')) want = ship.a + 1;
  else want = Math.atan2(input.aimY - ship.y, input.aimX - ship.x);
  const turn = clamp(angleDiff(ship.a, want), -SHIP.turnRate * dt, SHIP.turnRate * dt);
  ship.a += turn;

  const fwdKey = input.keys.has('KeyW') || input.keys.has('ArrowUp');
  const backKey = input.keys.has('KeyS') || input.keys.has('ArrowDown');
  const leftKey = input.keys.has('KeyA');
  const rightKey = input.keys.has('KeyD');
  const brakeKey = input.keys.has('KeyX');
  const boost = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
  const power = engineFactor(state);
  const burnScale = 1 - state.upg.engine * 0.1;
  const fx = Math.cos(ship.a);
  const fy = Math.sin(ship.a);
  let ax = 0;
  let ay = 0;
  ship.thrust = 0;
  ship.retro = 0;
  ship.boost = false;

  if (res.fuel > 0) {
    if (fwdKey) {
      const k = SHIP.mainThrust * power * (boost ? SHIP.boostFactor : 1);
      ax += fx * k; ay += fy * k;
      res.fuel -= SHIP.fuelPerSecond * burnScale * (boost ? SHIP.boostFuelFactor : 1) * dt;
      ship.thrust = boost ? 1.6 : 1;
      ship.boost = boost;
    }
    if (backKey) {
      ax -= fx * SHIP.retroThrust * power; ay -= fy * SHIP.retroThrust * power;
      res.fuel -= SHIP.fuelPerSecond * 0.5 * burnScale * dt;
      ship.retro = 1;
    }
    if (leftKey || rightKey) {
      const s = (rightKey ? 1 : 0) - (leftKey ? 1 : 0);
      ax += -fy * s * SHIP.strafeThrust; ay += fx * s * SHIP.strafeThrust;
      res.fuel -= SHIP.strafeFuel * burnScale * dt;
    }
    if (brakeKey) {
      const sp = Math.hypot(ship.vx, ship.vy);
      if (sp > 4) {
        const k = Math.min(SHIP.retroThrust * power, sp / dt);
        ax -= (ship.vx / sp) * k; ay -= (ship.vy / sp) * k;
        res.fuel -= SHIP.fuelPerSecond * 0.6 * burnScale * dt;
        ship.retro = 1;
      }
    }
  }
  res.fuel = Math.max(0, res.fuel);

  gravityAt(state.world, ship.x, ship.y, pull);
  ax += pull.x * RULES.gravityScale;
  ay += pull.y * RULES.gravityScale;

  ship.vx += ax * dt;
  ship.vy += ay * dt;
  const sp = Math.hypot(ship.vx, ship.vy);
  const cap = SHIP.maxSpeed * (boost ? 1.25 : 1);
  if (sp > cap) {
    const k = Math.max(cap / sp, 1 - 2.2 * dt);
    ship.vx *= k; ship.vy *= k;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  state.stats.distance += sp * dt;
  ship.hitCool = Math.max(0, ship.hitCool - dt);

  if (ship.thrust > 0 && Math.random() < 0.9) emitExhaust(state, ship, fx, fy, ship.thrust);
  collide(state, ship, dt);
}

function emitExhaust(state, ship, fx, fy, power) {
  state.particles.push({
    x: ship.x - fx * 15, y: ship.y - fy * 15,
    vx: ship.vx - fx * (160 + 100 * power) + (Math.random() - 0.5) * 40,
    vy: ship.vy - fy * (160 + 100 * power) + (Math.random() - 0.5) * 40,
    life: 0.45, max: 0.45, color: power > 1 ? '#9fe8ff' : '#ffc46b', size: 2.4 + power,
  });
}

function hurt(state, amount, why) {
  const ship = state.ship;
  if (ship.hitCool > 0) return;
  ship.hitCool = 0.5;
  state.res.hull = Math.max(0, state.res.hull - amount);
  state.shake = Math.min(1, state.shake + amount / 25);
  state.stats.crashes++;
  playSound(state, 'crash');
  spawnBurst(state, ship.x, ship.y, '#ff9a6b', 14, 140);
  if (state.res.hull <= 0) state.ending = { win: false, why };
}

function bounce(ship, nx, ny, minOut, speedLoss) {
  const dot = ship.vx * nx + ship.vy * ny;
  if (dot < 0) {
    ship.vx -= (1 + speedLoss) * dot * nx;
    ship.vy -= (1 + speedLoss) * dot * ny;
  }
  ship.x += nx * minOut;
  ship.y += ny * minOut;
}

function collide(state, ship, dt) {
  const world = state.world;
  for (const st of world.stars) {
    const d = Math.hypot(ship.x - st.x, ship.y - st.y);
    if (d < st.heatR) {
      const k = 1 - d / st.heatR;
      ship.heat = Math.max(ship.heat, k);
      state.res.hull = Math.max(0, state.res.hull - 9 * k * k * dt);
      if (state.res.hull <= 0) state.ending = { win: false, why: `Burned up in the corona of ${st.name}` };
    }
    if (d < st.radius + SHIP.radius) {
      state.res.hull = 0;
      state.ending = { win: false, why: `Fell into the star ${st.name}` };
    }
  }
  ship.heat *= Math.pow(0.4, dt);

  for (const s of world.sites) {
    if (s.kind !== 'planet') continue;
    const dx = ship.x - s.x;
    const dy = ship.y - s.y;
    const d = Math.hypot(dx, dy);
    const lim = s.radius + SHIP.radius;
    if (d < lim) {
      const rel = Math.hypot(ship.vx, ship.vy);
      bounce(ship, dx / d, dy / d, lim - d + 1, 0.35);
      if (rel > RULES.crashSpeed) hurt(state, Math.min(40, (rel - RULES.crashSpeed) * 0.22 + 4), `Broke up against ${s.name}`);
    }
  }
  for (const a of world.asteroids) {
    if (!a.alive) continue;
    const dx = ship.x - a.x;
    const dy = ship.y - a.y;
    if (Math.abs(dx) > 90 || Math.abs(dy) > 90) continue;
    const d = Math.hypot(dx, dy);
    const lim = a.radius + SHIP.radius;
    if (d < lim) {
      const rel = Math.hypot(ship.vx, ship.vy);
      bounce(ship, dx / d, dy / d, lim - d + 1, 0.4);
      if (rel > 55) hurt(state, 3 + rel * 0.04, 'Shredded by an asteroid');
    }
  }
}

export function describeLocation(state) {
  return systemNameAt(state.world, state.ship.x, state.ship.y);
}

export function logCrashRecovery(state) {
  pushLog(state, 'warn', 'Hull alarm: patch the plating at a dock.', 0);
}
