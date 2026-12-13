// reel-fight.js — the catch that needs reading, not mashing. The hooked fish
// cycles calm -> telegraph -> surge -> dive. Reeling through a surge spikes
// tension toward a snap; never reeling lets slack build toward an escape.
// Ease off when it runs, wind when it rests: that rhythm lands fish.

import { VIEW } from './config-species.js';
import { addFloater, addRipple, burst, resolveCast, say } from './world-state.js';
import { rollCatchStats } from './fish-behaviour.js';
import { recordCatch } from './shop-and-log.js';

export function startFight(world, species) {
  const stats = rollCatchStats(species, world);
  const b = world.bobber || { x: 640, y: 540 };
  world.fight = {
    species, stats,
    x: b.x, y: b.y + 18,
    distance: Math.max(0.25, Math.min(1, (b.x - 260) / 620)),
    tension: 0.32,
    stamina: 100,
    mode: 'calm',          // calm | telegraph | surge | dive
    modeTimer: world.rng.range(1.6, 2.6),
    strainFor: 0,          // seconds spent at max tension
    slackFor: 0,           // seconds spent with a slack line
    reeling: false,
    leap: 0,               // 0..1 leap arc progress, 0 = in the water
    leapCooldown: world.rng.range(1.2, 2.4),
    angle: 0,
    clickTimer: 0,
    strainTimer: 0,
  };
  world.phase = 'fight';
  world.biteWindow = 0;
  say(world, `Hooked! Something ${species.rarity >= 3 ? 'heavy' : 'lively'} — hold SPACE to reel, ease off on surges.`, 3.4);
}

function nextMode(world, fight) {
  const order = { calm: 'telegraph', telegraph: 'surge', surge: 'dive', dive: 'calm' };
  fight.mode = order[fight.mode];
  const tired = 1 - fight.stamina / 160; // a tired fish surges shorter
  fight.modeTimer = {
    calm: world.rng.range(1.8, 3.0),
    telegraph: 0.65,
    surge: world.rng.range(0.9, 1.5) * tired * (0.7 + fight.species.strength * 0.35),
    dive: world.rng.range(1.0, 1.7),
  }[fight.mode];
  if (fight.mode === 'surge') {
    world.shake = Math.min(7, 2 + fight.species.strength * 2.4);
    addRipple(world, fight.x, VIEW.waterY + 30, true);
  }
}

export function tensionCap(world) { return 1 + world.gear.line * 0.18; }

// Returns 'landed' | 'snapped' | 'escaped' | null each tick.
export function updateFight(world, dt, sound) {
  const f = world.fight;
  if (!f) return null;
  const strength = f.species.strength;
  f.modeTimer -= dt;
  if (f.modeTimer <= 0) nextMode(world, f);

  const cap = tensionCap(world);
  const reelPower = (0.16 + world.gear.rod * 0.024) * (1.25 - strength * 0.28);
  if (f.reeling) {
    f.distance -= reelPower * dt * (f.mode === 'calm' ? 1.25 : f.mode === 'dive' ? 0.55 : 0.3);
    const spike = { calm: 0.30, telegraph: 0.55, surge: 1.55, dive: 0.85 }[f.mode];
    f.tension += spike * strength * dt * 0.62;
    f.stamina -= dt * (f.mode === 'calm' ? 15 : 8) * (0.7 + f.tension * 0.5);
    f.clickTimer -= dt;
    if (f.clickTimer <= 0) { sound.reelClick(); f.clickTimer = 0.09; }
  } else {
    f.tension -= dt * 0.85;
    f.distance += dt * 0.028 * strength * (f.mode === 'surge' ? 2.6 : 1);
    f.stamina -= dt * 1.6; // even resting, the hook tires it a little
  }
  if (f.mode === 'surge') { f.tension += dt * 0.30 * strength; f.stamina -= dt * 5; }
  if (f.mode === 'dive') f.tension += dt * 0.12 * strength;
  f.tension = Math.max(0, Math.min(cap, f.tension));
  f.distance = Math.max(0, Math.min(1.08, f.distance));
  f.stamina = Math.max(0, f.stamina);

  if (f.tension > 0.82) {
    f.strainTimer -= dt;
    if (f.strainTimer <= 0) { sound.strain(f.tension); f.strainTimer = 0.22; }
  }
  f.strainFor = f.tension >= cap - 0.02 ? f.strainFor + dt : Math.max(0, f.strainFor - dt * 2);
  f.slackFor = f.tension < 0.07 ? f.slackFor + dt : Math.max(0, f.slackFor - dt * 2);

  // Position: distance maps across the water; surges leap, dives go deep.
  const targetX = 300 + f.distance * 560;
  f.x += (targetX - f.x) * Math.min(1, dt * 3.2);
  f.leapCooldown -= dt;
  if (f.mode === 'surge' && f.leap === 0 && f.leapCooldown <= 0) {
    f.leap = 0.001;
    sound.splash(true);
    burst(world, f.x, VIEW.waterY + 26, 22, '#eaf7ff', 190);
  }
  if (f.leap > 0) {
    f.leap += dt * 1.5;
    if (f.leap >= 1) {
      f.leap = 0;
      f.leapCooldown = world.rng.range(1.4, 2.8);
      addRipple(world, f.x, VIEW.waterY + 30, true);
      burst(world, f.x, VIEW.waterY + 26, 18, '#eaf7ff', 160);
      sound.splash(false);
    }
  }
  const leapHeight = f.leap > 0 ? Math.sin(f.leap * Math.PI) * 118 : 0;
  const depth = f.mode === 'dive' ? 128 : f.mode === 'calm' ? 58 : 34;
  const targetY = VIEW.waterY + depth - leapHeight;
  f.y += (targetY - f.y) * Math.min(1, dt * 5);
  f.angle = f.leap > 0 ? (f.leap - 0.5) * 1.5
    : f.mode === 'surge' ? -0.42 : f.mode === 'dive' ? 0.5 : Math.sin(world.time * 2.2) * 0.1;

  if (f.strainFor > 0.75) {
    sound.snap();
    say(world, 'SNAP! The line parted at full strain.', 3.4);
    addFloater(world, f.x, f.y - 60, 'LINE SNAPPED', '#ff7b6b');
    resolveCast(world);
    return 'snapped';
  }
  if (f.slackFor > 2.6 || f.distance >= 1.08) {
    sound.escape();
    say(world, 'Slack line — it shook the hook free.', 3.4);
    addFloater(world, f.x, f.y - 60, 'IT ESCAPED', '#ffd166');
    resolveCast(world);
    return 'escaped';
  }
  if (f.distance <= 0.06 || (f.stamina <= 0 && f.distance <= 0.3)) {
    landFish(world, sound);
    return 'landed';
  }
  return null;
}

export function landFish(world, sound) {
  const f = world.fight;
  const entry = recordCatch(world, f.species, f.stats);
  world.lastCatch = entry;
  world.phase = 'caught';
  world.caughtAt = world.time;
  burst(world, 300, VIEW.waterY + 10, 30, '#ffd166', 220);
  addFloater(world, 330, VIEW.waterY - 90, `+${entry.value} coins`, '#ffd166');
  sound.catchChime(f.species.rarity);
  say(world, `${f.species.name} landed — ${entry.weight} kg, worth ${entry.value} coins.`, 4);
}

// After the catch card, the cast resolves and the light moves on.
export function dismissCatch(world) {
  if (world.phase !== 'caught') return;
  world.lastCatch = null;
  resolveCast(world);
}
