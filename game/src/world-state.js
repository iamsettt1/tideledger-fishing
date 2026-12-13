// world-state.js — the single mutable game state and its day cycle. Every other
// module reads or advances this object; rendering never mutates it. A day is
// twelve casts from dawn to night; the ledger (coins, catches, log) is the score.

import { DAY_CASTS, SPOTS, TIMES } from './config-species.js';
import { makeRandom } from './seeded-random.js';

export function createWorld(seed) {
  return {
    seed,
    rng: makeRandom(seed),
    time: 0,               // seconds since load, drives all animation
    phase: 'aim',          // aim|charging|flying|waiting|fight|caught|dayend
    paused: false,
    help: false,
    shopOpen: false,
    frozenShot: false,
    demo: false,
    idleFor: 0,
    message: 'Aim with the mouse — hold SPACE to charge your cast',
    messageUntil: 6,
    floaters: [],          // {x,y,text,color,age}
    particles: [],         // {x,y,vx,vy,age,life,color,size,gravity}
    ripples: [],           // {x,y,r,age}
    shake: 0,

    // The day and the ledger.
    day: 1,
    spotIndex: 0,
    timeIndex: 0,
    castsLeft: DAY_CASTS,
    castsMade: 0,
    coins: 60,
    coinsToday: 0,
    catches: 0,
    catchesToday: 0,
    log: [],               // newest first: {speciesId,name,weight,value,rarity,timeName}
    speciesSeen: new Set(),
    bestWeight: {},        // speciesId -> kg
    bestFish: null,
    gear: { rod: 0, line: 0, lures: 0, bait: 0 },
    wind: 0.4,             // -1..1, pushes the cast sideways

    // Aim / cast / bobber.
    aimX: 640,
    aimY: 540,
    power: 0,
    powerDir: 1,
    bobber: null,          // {x,y,vx,vy,targetY,landed,dip}
    waitTimer: 0,
    nibbleTimer: 0,
    nibbling: 0,
    biteWindow: 0,         // >0 while the real BITE can be hooked
    biteSpecies: null,
    scaredFor: 0,

    // The hooked fish and the reel fight.
    fight: null,           // see reel-fight.js startFight()
    lastCatch: null,
    daySummary: null,
    fishShadows: [],
  };
}

export function currentSpot(world) { return SPOTS[world.spotIndex]; }
export function currentTime(world) { return TIMES[world.timeIndex]; }

export function say(world, text, seconds = 3.2) {
  world.message = text;
  world.messageUntil = world.time + seconds;
}

export function addFloater(world, x, y, text, color = '#ffd166') {
  world.floaters.push({ x, y, text, color, age: 0 });
}

export function burst(world, x, y, count, color, speed = 130) {
  for (let i = 0; i < count; i++) {
    const a = world.rng.range(-Math.PI, 0);
    const v = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      age: 0, life: world.rng.range(0.35, 0.9), color,
      size: world.rng.range(2, 5), gravity: 520,
    });
  }
}

export function addRipple(world, x, y, big = false) {
  world.ripples.push({ x, y, r: big ? 14 : 7, age: 0, big });
}

export function tickEffects(world, dt) {
  for (const f of world.floaters) f.age += dt;
  world.floaters = world.floaters.filter((f) => f.age < 1.8);
  for (const p of world.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);
  for (const r of world.ripples) { r.age += dt; r.r += dt * (r.big ? 90 : 46); }
  world.ripples = world.ripples.filter((r) => r.age < 1.4);
  world.shake = Math.max(0, world.shake - dt * 26);
}

// After each resolved cast the light moves on: dawn -> noon -> dusk -> night,
// then the next cast is a new morning within the same twelve-cast day.
export function advanceLight(world) {
  world.timeIndex = (world.timeIndex + 1) % TIMES.length;
  world.wind = world.rng.range(-1, 1);
}

export function finishDay(world) {
  world.phase = 'dayend';
  world.daySummary = {
    day: world.day,
    coins: world.coinsToday,
    catches: world.catchesToday,
    species: world.speciesSeen.size,
    best: world.bestFish,
    goalMet: world.coinsToday >= 320 || world.speciesSeen.size >= 8,
  };
}

export function startNextDay(world) {
  world.day += 1;
  world.castsLeft = DAY_CASTS;
  world.castsMade = 0;
  world.coinsToday = 0;
  world.catchesToday = 0;
  world.timeIndex = 0;
  world.phase = 'aim';
  world.bobber = null;
  world.fight = null;
  world.lastCatch = null;
  world.daySummary = null;
  say(world, `Day ${world.day} — dawn again. Twelve casts, ledger open.`, 4);
}

// Called when a cast resolves (landed, escaped, snapped, or scared off).
export function resolveCast(world) {
  world.castsLeft -= 1;
  world.castsMade += 1;
  world.bobber = null;
  world.fight = null;
  world.biteWindow = 0;
  world.biteSpecies = null;
  if (world.castsLeft <= 0) { finishDay(world); return; }
  advanceLight(world);
  world.phase = 'aim';
}
