// shop-and-log.js — the ledger half of Tideledger: recording a catch (count,
// coins, species, records) and spending those coins on gear that visibly
// changes the next cast and fight. This is what the day was worth, in writing.

import { GEAR, TIMES } from './config-species.js';
import { say } from './world-state.js';

export function recordCatch(world, species, stats) {
  const entry = {
    speciesId: species.id,
    name: species.name,
    rarity: species.rarity,
    weight: stats.weight,
    length: stats.length,
    value: stats.value,
    trophy: stats.trophy,
    timeName: TIMES[world.timeIndex].name,
    spotName: ['Reed Shallows', 'Deep Channel', 'Wreck Buoy'][world.spotIndex],
    isNewSpecies: !world.speciesSeen.has(species.id),
    isRecord: stats.weight > (world.bestWeight[species.id] || 0),
  };
  world.catches += 1;
  world.catchesToday += 1;
  world.coins += stats.value;
  world.coinsToday += stats.value;
  world.speciesSeen.add(species.id);
  if (entry.isRecord) world.bestWeight[species.id] = stats.weight;
  if (!world.bestFish || stats.value > world.bestFish.value) world.bestFish = entry;
  world.log.unshift(entry);
  world.log = world.log.slice(0, 30);
  return entry;
}

export function gearCost(world, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const lvl = world.gear[gearId];
  return lvl >= gear.max ? null : gear.costs[lvl];
}

export function buyGear(world, gearId, sound) {
  const gear = GEAR.find((g) => g.id === gearId);
  const cost = gearCost(world, gearId);
  if (cost === null) { say(world, `${gear.name} is already the best on the estuary.`); sound.denied(); return false; }
  if (world.coins < cost) {
    say(world, `${gear.name} upgrade costs ${cost} coins — the ledger says ${world.coins}.`);
    sound.denied();
    return false;
  }
  world.coins -= cost;
  world.gear[gearId] += 1;
  const lvl = world.gear[gearId];
  say(world, `${gear.name}: ${gear.levels[lvl]} (${gear.effect(lvl)}).`, 3.6);
  sound.buy();
  return true;
}

// Shop card rectangles, shared by rendering and mouse clicks. The shop sits
// over the scene; the ledger panel on the right stays visible beside it.
export const SHOP_RECT = { x: 96, y: 118, w: 730, h: 452 };
export function shopCardRect(index) {
  const col = index % 2;
  const row = Math.floor(index / 2);
  return { x: SHOP_RECT.x + 28 + col * 352, y: SHOP_RECT.y + 108 + row * 158, w: 330, h: 140 };
}

export function shopCardAt(x, y) {
  for (let i = 0; i < GEAR.length; i++) {
    const r = shopCardRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return GEAR[i].id;
  }
  return null;
}

export function dayWorthLine(world) {
  return `${world.coinsToday} coins · ${world.catchesToday} catches · ${world.speciesSeen.size}/12 species`;
}
