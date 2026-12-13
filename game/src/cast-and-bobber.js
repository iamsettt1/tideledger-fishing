// cast-and-bobber.js — aiming, the power charge, the bobber's arc through the
// wind, the plop, and the waiting game: fake nibbles versus the real BITE.
// Reading that difference is the first skill Tideledger asks for.

import { VIEW } from './config-species.js';
import { addRipple, burst, say } from './world-state.js';
import { biteDelay, rollSpecies } from './fish-behaviour.js';

export const ROD_BASE = { x: 168, y: 356 };
export function rodTip(world, bend = 0) {
  return { x: ROD_BASE.x + 118 - bend * 34, y: ROD_BASE.y - 96 + bend * 40 };
}

export function beginCharge(world) {
  if (world.phase !== 'aim') return false;
  world.phase = 'charging';
  world.power = 0;
  world.powerDir = 1;
  return true;
}

export function updateCharge(world, dt) {
  world.power += world.powerDir * dt * 0.95;
  if (world.power >= 1) { world.power = 1; world.powerDir = -1; }
  if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
}

// Where the bobber would land at the current power: used for the aim preview.
export function predictedLanding(world) {
  const tip = rodTip(world);
  const reach = (0.35 + world.power * 0.75) * (1 + world.gear.rod * 0.12);
  const x = tip.x + (world.aimX - tip.x) * Math.min(1.15, reach) + world.wind * 46 * world.power;
  const y = Math.max(VIEW.waterY + 22, Math.min(VIEW.height - 46, world.aimY));
  return { x: Math.max(300, Math.min(VIEW.sceneWidth - 36, x)), y };
}

export function releaseCast(world, sound) {
  if (world.phase !== 'charging') return false;
  const tip = rodTip(world);
  const landing = predictedLanding(world);
  const flight = 0.85 + world.power * 0.55;
  world.bobber = {
    x: tip.x, y: tip.y,
    vx: (landing.x - tip.x) / flight,
    vy: -330 - world.power * 190,
    targetY: landing.y,
    landed: false, dip: 0, age: 0,
  };
  world.phase = 'flying';
  sound.castWhoosh();
  return true;
}

export function updateFlight(world, dt, sound) {
  const b = world.bobber;
  if (!b) return;
  b.age += dt;
  b.vy += 640 * dt;
  b.vx += world.wind * 62 * dt; // the wind genuinely moves a light bobber
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.vy > 0 && b.y >= b.targetY) {
    b.y = b.targetY;
    b.landed = true;
    world.phase = 'waiting';
    world.waitTimer = biteDelay(world);
    world.nibbleTimer = world.rng.range(0.8, 2.0);
    world.biteWindow = 0;
    world.biteSpecies = null;
    addRipple(world, b.x, b.y, true);
    burst(world, b.x, b.y, 12, '#dff4ff', 110);
    sound.plop();
    say(world, 'Bobber down. Watch it — nibbles lie, the BITE does not.', 3);
  }
}

// Waiting: small dips are nibbles (do not strike), then one big dip with a
// splash ring and a "!" is the real bite, hookable for a short window.
export function updateWaiting(world, dt, sound) {
  const b = world.bobber;
  if (!b) return;
  b.dip = Math.max(0, b.dip - dt * 3.2);
  if (world.biteWindow > 0) {
    world.biteWindow -= dt;
    b.dip = 1;
    if (world.biteWindow <= 0) {
      // Too slow: the fish spits the hook and the spot goes quiet.
      world.biteSpecies = null;
      world.scaredFor = 2.4;
      world.waitTimer = biteDelay(world) + 2.4;
      say(world, 'Too slow — it felt the hook and vanished.', 2.6);
      sound.escape();
    }
    return;
  }
  world.nibbleTimer -= dt;
  if (world.nibbleTimer <= 0) {
    world.nibbling = 0.45;
    b.dip = Math.max(b.dip, 0.38);
    addRipple(world, b.x, b.y);
    sound.nibble();
    world.nibbleTimer = world.rng.range(1.1, 2.8);
  }
  world.nibbling = Math.max(0, world.nibbling - dt);
  world.waitTimer -= dt;
  if (world.waitTimer <= 0 && world.scaredFor <= 0) {
    world.biteSpecies = rollSpecies(world);
    world.biteWindow = 0.95;
    b.dip = 1;
    addRipple(world, b.x, b.y, true);
    burst(world, b.x, b.y, 16, '#ffffff', 150);
    sound.biteDing();
    say(world, 'BITE! Press SPACE now!', 1.2);
  }
  world.scaredFor = Math.max(0, world.scaredFor - dt);
}

// Pressing during the wait: strike on the bite, or scare everything off.
export function strike(world, sound) {
  if (world.phase !== 'waiting') return 'none';
  if (world.biteWindow > 0 && world.biteSpecies) {
    sound.hookSet();
    return 'hooked';
  }
  world.scaredFor = 3;
  world.waitTimer = biteDelay(world) + 3;
  world.nibbling = 0;
  if (world.bobber) { addRipple(world, world.bobber.x, world.bobber.y, true); }
  say(world, 'Struck at a nibble — the whole spot flinched.', 2.6);
  sound.splash(false);
  return 'scared';
}

export function cancelCast(world) {
  world.bobber = null;
  world.biteWindow = 0;
  world.biteSpecies = null;
  world.phase = 'aim';
}
