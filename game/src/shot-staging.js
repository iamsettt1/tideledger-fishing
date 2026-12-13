// shot-staging.js — deterministic screenshot states (?shot=cover|bite|shop|dusk
// &seed=7). Each stages a rich, readable moment instantly and freezes the sim
// so the render is exact: a leaping hooked fish over a full ledger, the bite
// instant, the shop at dusk, and a legendary catch with the day's worth.

import { speciesById } from './config-species.js';
import { recordCatch } from './shop-and-log.js';
import { seedShadows } from './fish-behaviour.js';

function seedLedger(world, entries, coins) {
  world.coins = 0;
  world.coinsToday = 0;
  for (const [id, weight, length, value] of entries) {
    recordCatch(world, speciesById(id), { weight, length, value, trophy: value > 60 });
  }
  world.coins = coins;
}

function splashAt(world, x, y) {
  world.ripples.push({ x, y, r: 52, age: 0.25, big: true });
  world.ripples.push({ x, y, r: 30, age: 0.1, big: false });
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI * (0.15 + (i % 9) / 12);
    world.particles.push({
      x: x + (i - 13) * 4, y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 150,
      age: 0.18, life: 0.9, color: '#eaf7ff', size: 3.4, gravity: 520,
    });
  }
}

export function stageShot(world, shot) {
  if (!shot) return false;
  world.frozenShot = true;
  world.time = 12.4;
  world.messageUntil = 999;
  seedShadows(world);

  if (shot === 'cover') {
    world.spotIndex = 1; // Deep Channel
    world.timeIndex = 0; // dawn gold
    world.wind = 0.35;
    world.castsLeft = 7;
    seedLedger(world, [
      ['sprat', 0.4, 14, 9], ['ribbon', 0.6, 31, 13], ['mudcoin', 1.1, 26, 17],
      ['darter', 0.8, 23, 27], ['channel', 2.1, 49, 41], ['lantern', 0.7, 19, 31],
      ['tideglass', 1.6, 33, 74],
    ], 186);
    world.gear = { rod: 1, line: 1, lures: 1, bait: 1 };
    const ember = speciesById('ember');
    world.phase = 'fight';
    world.fight = {
      species: ember, stats: { weight: 3.1, length: 48, value: 82, trophy: true },
      x: 688, y: 322, distance: 0.69, tension: 0.68, stamina: 57,
      mode: 'surge', modeTimer: 1, strainFor: 0, slackFor: 0, reeling: true,
      leap: 0.52, leapCooldown: 2, angle: -0.34, clickTimer: 0, strainTimer: 0,
    };
    world.message = 'Hold SPACE to reel — ease off when it surges!';
    splashAt(world, 688, 466);
  } else if (shot === 'bite') {
    world.spotIndex = 0; // Reed Shallows
    world.timeIndex = 0;
    world.castsLeft = 9;
    seedLedger(world, [
      ['sprat', 0.3, 13, 8], ['mudcoin', 0.9, 24, 15], ['darter', 0.7, 22, 25],
    ], 108);
    world.phase = 'waiting';
    world.bobber = { x: 648, y: 522, vx: 0, vy: 0, targetY: 522, landed: true, dip: 1, age: 4 };
    world.biteWindow = 0.8;
    world.biteSpecies = speciesById('ember');
    world.message = 'Nibbles lie — strike only on the big BITE!';
    // A big shadow right under the bobber.
    world.fishShadows.unshift({
      species: speciesById('ember'), x: 640, y: 578, dir: 1, speed: 20,
      size: 126, phase: 1.2, interest: 1,
    });
    splashAt(world, 648, 536);
  } else if (shot === 'shop') {
    world.spotIndex = 2; // Wreck Buoy
    world.timeIndex = 2; // golden dusk
    world.castsLeft = 5;
    seedLedger(world, [
      ['sprat', 0.4, 14, 9], ['darter', 0.9, 24, 29], ['lantern', 0.8, 20, 34],
      ['velvet', 2.2, 78, 71], ['wreck', 3.4, 52, 118],
    ], 214);
    world.gear = { rod: 1, line: 1, lures: 0, bait: 2 };
    world.phase = 'aim';
    world.shopOpen = true;
    world.message = 'Spend the day\'s coins — gear changes the next cast.';
  } else if (shot === 'dusk') {
    world.spotIndex = 2;
    world.timeIndex = 3; // night at the wreck
    world.castsLeft = 0;
    seedLedger(world, [
      ['ribbon', 0.5, 29, 12], ['lantern', 0.6, 18, 28], ['velvet', 2.6, 84, 82],
      ['wreck', 3.9, 56, 132], ['moonfin', 7.8, 104, 186],
      ['gilded', 11.4, 138, 318],
    ], 758);
    world.gear = { rod: 2, line: 2, lures: 2, bait: 1 };
    world.phase = 'caught';
    world.lastCatch = world.log[0];
    world.daySummary = {
      day: 1, coins: world.coinsToday, catches: world.catchesToday,
      species: world.speciesSeen.size, best: world.bestFish, goalMet: true,
    };
    world.message = 'A legendary night at the Wreck Buoy.';
    splashAt(world, 560, 470);
  } else {
    return false;
  }
  return true;
}
