// fish-behaviour.js — which fish live where, and how the shadows under the
// surface swim. Spot and time of day genuinely change the mix: Reed Shallows at
// dawn is sprats and ribbons; Wreck Buoy at night is eels, wrasse and worse.

import { SPECIES, VIEW } from './config-species.js';

// Weight of a species for this spot/time/gear: home water and feeding hours
// multiply up, lures tilt the odds toward rarity.
export function speciesWeight(species, world) {
  let w = Math.pow(0.42, species.rarity - 1);
  if (species.spots.includes(world.spotIndex)) w *= 3.2; else w *= 0.25;
  if (species.times.includes(world.timeIndex)) w *= 2.6; else w *= 0.3;
  w *= 1 + world.gear.lures * 0.22 * (species.rarity - 1);
  return w;
}

export function rollSpecies(world) {
  return world.rng.weighted(SPECIES.map((s) => [s, speciesWeight(s, world)]));
}

export function rollCatchStats(species, world) {
  const t = Math.pow(world.rng.next(), 1.6); // most fish modest, a few monsters
  const weight = species.weight[0] + t * (species.weight[1] - species.weight[0]);
  const length = species.lengthCm[0] + t * (species.lengthCm[1] - species.lengthCm[0]);
  const value = Math.max(2, Math.round(species.baseValue * (0.55 + t * 1.15)));
  return { weight: Math.round(weight * 10) / 10, length: Math.round(length), value, trophy: t > 0.82 };
}

// Ambient shadows: a living backdrop that also telegraphs what lives here.
export function seedShadows(world) {
  world.fishShadows = [];
  for (let i = 0; i < 7; i++) {
    const species = rollSpecies(world);
    world.fishShadows.push({
      species,
      x: world.rng.range(280, VIEW.sceneWidth - 60),
      y: world.rng.range(VIEW.waterY + 46, VIEW.height - 56),
      dir: world.rng.chance(0.5) ? 1 : -1,
      speed: world.rng.range(14, 42) * (1.4 - species.shape),
      size: 34 + species.shape * 90 + species.rarity * 7,
      phase: world.rng.range(0, Math.PI * 2),
      interest: 0,
    });
  }
}

export function updateShadows(world, dt) {
  const bobber = world.bobber;
  for (const fish of world.fishShadows) {
    fish.phase += dt * 3;
    let targetSpeed = fish.speed;
    if (bobber && bobber.landed && world.phase === 'waiting') {
      const dx = bobber.x - fish.x;
      const dy = (bobber.y + 26) - fish.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 300) {
        // Curious fish drift toward the bobber and circle it.
        fish.interest = Math.min(1, fish.interest + dt * 0.5);
        fish.x += (dx / Math.max(40, dist)) * 46 * fish.interest * dt;
        fish.y += (dy / Math.max(40, dist)) * 26 * fish.interest * dt;
        fish.dir = dx >= 0 ? 1 : -1;
        targetSpeed = fish.speed * 0.4;
      }
    } else {
      fish.interest = Math.max(0, fish.interest - dt);
    }
    fish.x += fish.dir * targetSpeed * dt;
    fish.y += Math.sin(fish.phase) * 7 * dt;
    if (fish.x < 250) { fish.x = 250; fish.dir = 1; }
    if (fish.x > VIEW.sceneWidth - 40) { fish.x = VIEW.sceneWidth - 40; fish.dir = -1; }
    fish.y = Math.max(VIEW.waterY + 34, Math.min(VIEW.height - 40, fish.y));
  }
  // Occasionally a shadow is replaced by whatever this spot/time favours now.
  if (world.rng.chance(dt * 0.05) && world.fishShadows.length) {
    const i = world.rng.int(0, world.fishShadows.length - 1);
    world.fishShadows[i].species = rollSpecies(world);
  }
}

// Seconds until the next nibble or bite, shaped by bait, spot and light.
export function biteDelay(world) {
  const spotSpeed = [1.25, 0.9, 0.8][world.spotIndex];
  const timeSpeed = [1.2, 0.85, 1.15, 1.0][world.timeIndex];
  const baitSpeed = 1 + world.gear.bait * 0.18;
  return world.rng.range(1.6, 4.2) / (spotSpeed * timeSpeed * baitSpeed);
}
