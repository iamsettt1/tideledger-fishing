// main.js — Tideledger's conductor: owns the canvas and clock, routes input
// into cast / strike / reel / shop actions, runs the idle demo angler, and
// draws scene + HUD + ledger each frame. Game rules live in their own files.

import { GEAR, SPOTS, VIEW } from './config-species.js';
import { readUrlOptions } from './seeded-random.js';
import { createWorld, say, startNextDay, tickEffects } from './world-state.js';
import { seedShadows, updateShadows } from './fish-behaviour.js';
import {
  beginCharge, predictedLanding, releaseCast, rodTip, strike,
  updateCharge, updateFlight, updateWaiting,
} from './cast-and-bobber.js';
import { dismissCatch, startFight, updateFight } from './reel-fight.js';
import { buyGear } from './shop-and-log.js';
import { drawScene } from './render-scene.js';
import {
  drawCatchCard, drawDayEnd, drawDayWorthStrip, drawHelp,
  drawLedger, drawSceneHud, drawShop,
} from './render-hud-ledger.js';
import { SoundBank } from './audio-synth.js';
import { attachInput } from './input-controls.js';
import { stageShot } from './shot-staging.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const options = readUrlOptions();
const world = createWorld(options.seed);
const sound = new SoundBank();
seedShadows(world);
stageShot(world, options.shot);

let holding = false;
let catchTimer = 0;

function press() {
  sound.ensureStarted();
  if (world.frozenShot || world.paused || world.shopOpen || world.help) return;
  holding = true;
  if (world.phase === 'aim') beginCharge(world);
  else if (world.phase === 'waiting') {
    if (strike(world, sound) === 'hooked') startFight(world, world.biteSpecies);
  } else if (world.phase === 'fight' && world.fight) {
    world.fight.reeling = true;
  } else if (world.phase === 'caught') {
    dismissCatch(world);
  } else if (world.phase === 'dayend') {
    startNextDay(world);
    seedShadows(world);
  }
}

function release() {
  if (!holding) return;
  holding = false;
  if (world.frozenShot || world.paused) return;
  if (world.phase === 'charging') releaseCast(world, sound);
  if (world.phase === 'fight' && world.fight) world.fight.reeling = false;
}

function switchSpot(index) {
  if (world.frozenShot || index === world.spotIndex) return;
  if (world.phase === 'fight' || world.phase === 'flying') {
    say(world, 'Land this one first — then we move.');
    return;
  }
  world.spotIndex = index;
  world.bobber = null;
  world.biteWindow = 0;
  if (world.phase === 'waiting' || world.phase === 'charging') world.phase = 'aim';
  seedShadows(world);
  say(world, `${SPOTS[index].name}: ${SPOTS[index].blurb}.`, 3.4);
}

function handleKey(key) {
  sound.ensureStarted();
  if (key === 'b' || key === 'escape') {
    world.shopOpen = key === 'b' ? !world.shopOpen : false;
    if (world.shopOpen) say(world, 'Tackle shop — gear changes the cast and the fight.');
  } else if (key === 'h') world.help = !world.help;
  else if (key === 'm') say(world, sound.toggleMute() ? 'Sound off (M).' : 'Sound on (M).');
  else if (key === 'p') world.paused = !world.paused;
  else if (key === 'r' && !world.frozenShot) {
    const day = world.day;
    Object.assign(world, createWorld(world.seed));
    world.day = day;
    seedShadows(world);
    say(world, 'Fresh ledger, dawn light. Twelve casts.');
  } else if (key === 'enter' && world.phase === 'dayend') {
    startNextDay(world);
    seedShadows(world);
  } else if (['4', '5', '6', '7'].includes(key) && world.shopOpen) {
    buyGear(world, GEAR[Number(key) - 4].id, sound);
  }
}

attachInput(canvas, world, {
  press,
  release,
  key: handleKey,
  spot: switchSpot,
  buy: (gearId) => { sound.ensureStarted(); buyGear(world, gearId, sound); },
  anyInput: (strong) => {
    if (strong) { world.idleFor = 0; world.demo = false; }
  },
});

// Idle demo angler: after ~18 quiet seconds it fishes by itself so the game
// is alive on load; any real input hands the rod straight back.
const demo = { timer: 0, stage: 'aim' };
function runDemo(dt) {
  demo.timer -= dt;
  if (demo.timer > 0) return;
  if (world.phase === 'aim') {
    world.aimX = world.rng.range(460, 840);
    world.aimY = world.rng.range(480, 620);
    press(); demo.stage = 'charging'; demo.timer = world.rng.range(0.5, 1.0);
  } else if (world.phase === 'charging') {
    release(); demo.timer = 1.2;
  } else if (world.phase === 'waiting') {
    if (world.biteWindow > 0.25) { press(); release(); }
    demo.timer = 0.18;
  } else if (world.phase === 'fight' && world.fight) {
    const f = world.fight;
    const shouldReel = f.mode === 'calm' || (f.mode === 'dive' && f.tension < 0.55) || f.tension < 0.22;
    if (shouldReel && !holding) press();
    if (!shouldReel && holding) release();
    demo.timer = 0.22;
  } else if (world.phase === 'caught') {
    press(); release(); demo.timer = 0.8;
  } else if (world.phase === 'dayend') {
    press(); release(); demo.timer = 1;
  } else {
    demo.timer = 0.4;
  }
}

function update(dt) {
  if (world.frozenShot || world.paused) return;
  world.time += dt;
  world.idleFor += dt;
  if (world.idleFor > 18 && !world.shopOpen && !world.help) world.demo = true;
  if (world.demo) runDemo(dt);
  tickEffects(world, dt);
  updateShadows(world, dt);
  if (world.shopOpen || world.help) return;
  if (world.phase === 'charging') updateCharge(world, dt);
  else if (world.phase === 'flying') updateFlight(world, dt, sound);
  else if (world.phase === 'waiting') updateWaiting(world, dt, sound);
  else if (world.phase === 'fight') updateFight(world, dt, sound);
  else if (world.phase === 'caught') {
    catchTimer += dt;
    if (catchTimer > 4.2) { catchTimer = 0; dismissCatch(world); }
  }
  if (world.phase !== 'caught') catchTimer = 0;
  status.textContent = `${world.message} Coins ${world.coins}, catches ${world.catches}.`;
}

function drawAimPreview() {
  if (world.phase !== 'aim' && world.phase !== 'charging') return;
  const tip = rodTip(world, world.phase === 'charging' ? world.power * 0.45 : 0.08);
  const landing = predictedLanding(world);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 1; i <= 11; i++) {
    const t = i / 12;
    const x = tip.x + (landing.x - tip.x) * t;
    const y = tip.y + (landing.y - tip.y) * t - Math.sin(t * Math.PI) * (120 + world.power * 90);
    ctx.globalAlpha = 0.25 + t * 0.65;
    ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(landing.x, landing.y, 30, 10, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(landing.x, landing.y, 15, 5, 0, 0, Math.PI * 2); ctx.stroke();
}

function draw() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawScene(ctx, world);
  drawAimPreview();
  drawSceneHud(ctx, world);
  if (world.phase === 'caught') {
    drawCatchCard(ctx, world);
    if (world.daySummary) drawDayWorthStrip(ctx, world);
  }
  if (world.phase === 'dayend') drawDayEnd(ctx, world);
  if (world.shopOpen) drawShop(ctx, world);
  drawLedger(ctx, world);
  drawHelp(ctx, world);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
