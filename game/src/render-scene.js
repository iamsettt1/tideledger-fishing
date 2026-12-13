// render-scene.js — the estuary itself: gradient sky, sun and moon, parallax
// hills and lighthouse, layered water with moving light, spot props (reeds,
// channel markers, the wreck), the dock, the angler, rod bend and the line.
// The interface lives in the ledger panel; the water stays water.

import { TIMES, VIEW } from './config-species.js';
import { ROD_BASE, rodTip } from './cast-and-bobber.js';
import { drawFish } from './render-fish.js';

const W = VIEW.sceneWidth;
const WY = VIEW.waterY;

function skyAndLight(ctx, world) {
  const t = TIMES[world.timeIndex];
  const grad = ctx.createLinearGradient(0, 0, 0, WY);
  grad.addColorStop(0, t.sky[0]);
  grad.addColorStop(0.62, t.sky[1]);
  grad.addColorStop(1, t.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WY + 2);
  if (world.timeIndex === 3) { // stars
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const x = (i * 173) % W;
      const y = (i * 97) % 300;
      ctx.globalAlpha = 0.35 + ((i * 37) % 60) / 100;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Sun / moon with a halo.
  const halo = ctx.createRadialGradient(t.sunX, t.sunY, 8, t.sunX, t.sunY, 190);
  halo.addColorStop(0, t.sun + 'cc');
  halo.addColorStop(1, t.sun + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(t.sunX - 200, t.sunY - 200, 400, 400);
  ctx.fillStyle = t.sun;
  ctx.beginPath(); ctx.arc(t.sunX, t.sunY, world.timeIndex === 3 ? 30 : 42, 0, Math.PI * 2); ctx.fill();
  if (world.timeIndex === 3) {
    ctx.fillStyle = t.sky[1];
    ctx.beginPath(); ctx.arc(t.sunX + 16, t.sunY - 8, 26, 0, Math.PI * 2); ctx.fill();
  }
  // Clouds drifting with the wind.
  ctx.fillStyle = world.timeIndex === 3 ? 'rgba(40,60,86,0.8)' : 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 263 + world.time * (6 + world.wind * 8)) % (W + 260)) - 130;
    const cy = 52 + (i % 3) * 44;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Birds at dawn and dusk.
  if (world.timeIndex === 0 || world.timeIndex === 2) {
    ctx.strokeStyle = 'rgba(20,30,44,0.8)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 151 + world.time * 26) % (W + 120)) - 60;
      const by = 84 + (i % 3) * 30 + Math.sin(world.time * 2 + i) * 5;
      const flap = Math.sin(world.time * 7 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
}

function hillsAndLighthouse(ctx, world) {
  const t = TIMES[world.timeIndex];
  ctx.fillStyle = t.hill;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, WY);
  for (let x = 0; x <= W; x += 46) ctx.lineTo(x, WY - 66 - Math.sin(x * 0.008 + 1.2) * 42 - Math.sin(x * 0.021) * 14);
  ctx.lineTo(W, WY); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, WY);
  for (let x = 0; x <= W; x += 46) ctx.lineTo(x, WY - 26 - Math.sin(x * 0.011 + 4) * 26);
  ctx.lineTo(W, WY); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  // Lighthouse on the far point, lamp lit at dusk and night.
  const lx = 846, ly = WY - 118;
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(lx - 17, WY); ctx.lineTo(lx - 11, ly); ctx.lineTo(lx + 11, ly); ctx.lineTo(lx + 17, WY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c65d3b';
  ctx.fillRect(lx - 14, ly + 34, 28, 20);
  ctx.fillRect(lx - 15.5, ly + 76, 31, 20);
  ctx.fillStyle = '#2c3a4a';
  ctx.fillRect(lx - 13, ly - 16, 26, 16);
  ctx.beginPath(); ctx.moveTo(lx - 16, ly - 16); ctx.lineTo(lx, ly - 32); ctx.lineTo(lx + 16, ly - 16); ctx.closePath(); ctx.fill();
  if (world.timeIndex >= 2) {
    const beam = ctx.createLinearGradient(lx, ly - 8, lx - 330, ly + 40);
    beam.addColorStop(0, 'rgba(255,230,160,0.5)');
    beam.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx - 6, ly - 12); ctx.lineTo(lx - 340, ly + 6 + Math.sin(world.time * 0.5) * 26);
    ctx.lineTo(lx - 340, ly + 74 + Math.sin(world.time * 0.5) * 26); ctx.lineTo(lx - 6, ly - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(lx, ly - 8, 7, 0, Math.PI * 2); ctx.fill();
  }
}

function water(ctx, world) {
  const t = TIMES[world.timeIndex];
  const grad = ctx.createLinearGradient(0, WY, 0, VIEW.height);
  grad.addColorStop(0, t.water[0]);
  grad.addColorStop(1, t.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WY, W, VIEW.height - WY);
  // Sun glitter path.
  ctx.fillStyle = t.sun;
  for (let i = 0; i < 46; i++) {
    const y = WY + 10 + i * 6.2;
    const spread = 26 + i * 3.4;
    const x = t.sunX + Math.sin(i * 12.9898 + Math.floor(world.time * 2.4) * 0.7) * spread;
    ctx.globalAlpha = 0.34 * t.glow * (1 - i / 60);
    ctx.fillRect(x - 16 - i * 0.5, y, 32 + i, 2.6);
  }
  ctx.globalAlpha = 1;
  // Moving surface highlights.
  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = WY + 18 + row * 38;
    for (let i = 0; i < 9; i++) {
      const x = ((i * 173 + row * 67 + world.time * (14 + row * 3)) % (W + 120)) - 60;
      ctx.globalAlpha = 0.16 + row * 0.02;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 26, y - 3.5, x + 52, y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // Underwater light rays at noon.
  if (world.timeIndex === 1) {
    ctx.fillStyle = 'rgba(255,255,220,0.06)';
    for (let i = 0; i < 5; i++) {
      const x = 300 + i * 140 + Math.sin(world.time * 0.4 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(x, WY); ctx.lineTo(x + 44, WY); ctx.lineTo(x + 130, VIEW.height); ctx.lineTo(x + 30, VIEW.height);
      ctx.closePath(); ctx.fill();
    }
  }
}

function spotProps(ctx, world) {
  if (world.spotIndex === 0) { // Reed Shallows: reed beds both sides
    for (const baseX of [238, 268, 820, 856, 884]) {
      for (let i = 0; i < 7; i++) {
        const x = baseX + i * 7 - 20;
        const h = 92 + ((i * 37 + baseX) % 46);
        const sway = Math.sin(world.time * 1.3 + i + baseX) * 5 + world.wind * 7;
        ctx.strokeStyle = i % 2 ? '#4d7a3a' : '#679c4a';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(x, WY + 66);
        ctx.quadraticCurveTo(x + sway * 0.4, WY + 66 - h * 0.6, x + sway, WY + 66 - h);
        ctx.stroke();
        ctx.fillStyle = '#7a5a38';
        ctx.beginPath(); ctx.ellipse(x + sway, WY + 60 - h, 4, 13, sway * 0.02, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Lily pads.
    ctx.fillStyle = 'rgba(70,140,80,0.85)';
    for (const [x, y, r] of [[420, 560, 30], [486, 596, 22], [730, 620, 34], [660, 574, 20]]) {
      ctx.beginPath(); ctx.ellipse(x, y + Math.sin(world.time + x) * 2, r, r * 0.34, 0, 0.4, Math.PI * 2 - 0.4); ctx.fill();
    }
  } else if (world.spotIndex === 1) { // Deep Channel: marker buoys + current lines
    for (const bx of [430, 700]) {
      const bob = Math.sin(world.time * 1.6 + bx) * 4;
      ctx.fillStyle = '#d94f30';
      ctx.beginPath();
      ctx.moveTo(bx - 17, WY + 34 + bob); ctx.lineTo(bx, WY - 22 + bob); ctx.lineTo(bx + 17, WY + 34 + bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 10, WY + 8 + bob, 20, 9);
      ctx.fillStyle = world.timeIndex >= 2 ? '#ffe9a8' : '#8a3320';
      ctx.beginPath(); ctx.arc(bx, WY - 28 + bob, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) {
      const y = WY + 90 + i * 34;
      const x = ((i * 211 + world.time * 74) % (W + 220)) - 110;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 92, y); ctx.stroke();
    }
  } else { // Wreck Buoy: broken hull, mast, lantern buoy
    ctx.fillStyle = '#4a3628';
    ctx.beginPath();
    ctx.moveTo(688, WY + 58); ctx.lineTo(716, WY - 26); ctx.lineTo(742, WY + 20);
    ctx.lineTo(864, WY + 6); ctx.lineTo(896, WY + 62); ctx.lineTo(700, WY + 76);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5e4632';
    for (let i = 0; i < 4; i++) ctx.fillRect(726 + i * 38, WY + 22 - i * 3, 30, 7);
    ctx.strokeStyle = '#3a2a1e';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(800, WY + 30); ctx.lineTo(772, WY - 168); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(772, WY - 168); ctx.lineTo(700, WY - 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(772, WY - 168); ctx.lineTo(884, WY + 4); ctx.stroke();
    // Torn sail scrap.
    ctx.fillStyle = 'rgba(232,226,212,0.88)';
    ctx.beginPath();
    ctx.moveTo(774, WY - 164); ctx.lineTo(838, WY - 96); ctx.lineTo(788, WY - 84);
    ctx.closePath(); ctx.fill();
    // Lantern buoy, glowing.
    const bob = Math.sin(world.time * 1.8) * 4;
    ctx.fillStyle = '#8a3320';
    ctx.beginPath(); ctx.ellipse(560, WY + 44 + bob, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(560, WY + 18 + bob, 9, 0, Math.PI * 2); ctx.fill();
    const glow = ctx.createRadialGradient(560, WY + 18 + bob, 4, 560, WY + 18 + bob, 74);
    glow.addColorStop(0, 'rgba(255,209,102,0.5)');
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(480, WY - 60 + bob, 160, 160);
  }
  // A small rowboat moored mid-scene.
  const bx = 330, by = WY + 52 + Math.sin(world.time * 1.4) * 3;
  ctx.fillStyle = '#7a4a2e';
  ctx.beginPath();
  ctx.moveTo(bx - 52, by); ctx.lineTo(bx + 52, by); ctx.lineTo(bx + 36, by + 22); ctx.lineTo(bx - 36, by + 22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#96603c';
  ctx.fillRect(bx - 52, by - 6, 104, 8);
  ctx.strokeStyle = '#5e4632';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(bx + 30, by - 2); ctx.lineTo(bx + 74, by + 26); ctx.stroke();
}

function dockAndAngler(ctx, world, bend) {
  // Dock planks and posts.
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(0, WY - 8, 252, 16);
  ctx.fillStyle = '#84603f';
  for (let x = 4; x < 248; x += 34) ctx.fillRect(x, WY - 8, 30, 16);
  ctx.fillStyle = '#503a26';
  for (const x of [26, 118, 218]) ctx.fillRect(x, WY + 6, 15, 120);
  // Tackle crate + bucket of bait.
  ctx.fillStyle = '#96603c'; ctx.fillRect(52, WY - 46, 54, 38);
  ctx.strokeStyle = '#6e4f33'; ctx.lineWidth = 3; ctx.strokeRect(52, WY - 46, 54, 38);
  ctx.fillStyle = '#3d7a8c';
  ctx.beginPath();
  ctx.moveTo(196, WY - 34); ctx.lineTo(232, WY - 34); ctx.lineTo(227, WY - 6); ctx.lineTo(201, WY - 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.ellipse(214, WY - 34, 18, 5, 0, 0, Math.PI * 2); ctx.fill();

  // Angler: legs, coat, head, hat, arms to the rod grip.
  const ax = 152, ay = WY - 8;
  const lean = bend * 10;
  ctx.strokeStyle = '#33475b';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 62); ctx.lineTo(ax - 16, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 62); ctx.lineTo(ax + 20, ay); ctx.stroke();
  ctx.fillStyle = '#c65d3b'; // oilskin coat
  ctx.beginPath();
  ctx.moveTo(ax - 21, ay - 58);
  ctx.quadraticCurveTo(ax - 24, ay - 118, ax + lean - 4, ay - 128);
  ctx.quadraticCurveTo(ax + lean + 22, ay - 118, ax + 23, ay - 58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a34a2e';
  ctx.fillRect(ax - 21, ay - 72, 44, 8);
  ctx.fillStyle = '#e8b48c'; // head
  ctx.beginPath(); ctx.arc(ax + lean + 4, ay - 142, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c33c'; // sou'wester hat
  ctx.beginPath(); ctx.ellipse(ax + lean + 4, ay - 152, 27, 8, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + lean + 4, ay - 154, 16, Math.PI, 0); ctx.fill();
  // Arms reaching to the grip.
  ctx.strokeStyle = '#c65d3b';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + lean + 12, ay - 112); ctx.lineTo(ROD_BASE.x + 6, ROD_BASE.y + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + lean + 8, ay - 100); ctx.lineTo(ROD_BASE.x - 8, ROD_BASE.y + 22); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 6, ROD_BASE.y + 6, 7, 0, Math.PI * 2); ctx.fill();
}

function drawRodAndLine(ctx, world) {
  const fight = world.fight;
  const bend = fight ? Math.min(1, fight.tension * 0.95)
    : world.phase === 'charging' ? world.power * 0.45 : 0.08;
  dockAndAngler(ctx, world, bend);
  const tip = rodTip(world, bend);
  // Rod as a bending curve.
  ctx.strokeStyle = '#4a3628';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x - 16, ROD_BASE.y + 30);
  ctx.quadraticCurveTo(ROD_BASE.x + 62, ROD_BASE.y - 52 + bend * 16, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a48';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x + 30, ROD_BASE.y - 16 + bend * 6);
  ctx.quadraticCurveTo(ROD_BASE.x + 78, ROD_BASE.y - 66 + bend * 24, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#2c3a4a';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 2, ROD_BASE.y + 20, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 2, ROD_BASE.y + 20, 5, 0, Math.PI * 2); ctx.fill();

  // The line: taut and coloured under tension, slack and sagging otherwise.
  let end = null;
  let slack = 60;
  let color = 'rgba(240,248,255,0.9)';
  if (fight) {
    end = { x: fight.x + Math.cos(fight.angle) * 40, y: fight.y - 6 };
    slack = Math.max(2, 74 * (1 - Math.min(1, fight.tension)));
    color = fight.tension > 0.78 ? '#ff5a47' : fight.tension > 0.5 ? '#ffd166' : '#eaffea';
  } else if (world.bobber) {
    end = { x: world.bobber.x, y: world.bobber.y - 8 };
    slack = world.phase === 'flying' ? 26 : 84;
  }
  if (end) {
    ctx.strokeStyle = color;
    ctx.lineWidth = fight ? 2.8 : 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + slack, end.x, end.y);
    ctx.stroke();
  }
  return tip;
}

function drawBobber(ctx, world) {
  const b = world.bobber;
  if (!b || world.phase === 'fight') return;
  const dipY = b.landed ? b.dip * 13 + Math.sin(world.time * 2.4) * 2.4 : 0;
  const y = b.y + dipY;
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.arc(b.x, y, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, y, 11, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,40,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(b.x, y, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#2c3a4a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b.x, y - 10); ctx.lineTo(b.x, y - 26 + b.dip * 8); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(b.x, y - 29 + b.dip * 8, 5, 0, Math.PI * 2); ctx.fill();
}

export function drawScene(ctx, world) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, VIEW.height); ctx.clip();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  skyAndLight(ctx, world);
  hillsAndLighthouse(ctx, world);
  water(ctx, world);
  // Underwater shadows (the hooked fish is drawn full-colour later).
  for (const fish of world.fishShadows) {
    drawFish(ctx, fish.species, fish.x, fish.y, fish.size, {
      flip: fish.dir < 0, shadow: true, wiggle: fish.phase,
      angle: Math.sin(fish.phase * 0.7) * 0.08,
    });
  }
  spotProps(ctx, world);
  // Ripples.
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - r.age / 1.4)})`;
    ctx.lineWidth = r.big ? 3.4 : 2.2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.30, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.19, 0, 0, Math.PI * 2); ctx.stroke();
  }
  drawRodAndLine(ctx, world);
  drawBobber(ctx, world);
  // The hooked fish, full colour, on the end of the line.
  const f = world.fight;
  if (f) {
    const size = 84 + f.species.rarity * 17 + f.stats.weight * 4;
    if (f.leap === 0) { // wake + foam while it runs under the surface
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(f.x, Math.min(f.y, WY + 40), size * 0.62, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFish(ctx, f.species, f.x, f.y, size, {
      angle: f.angle, flip: true, wiggle: world.time * 11,
      alpha: f.leap > 0 || f.y < WY + 66 ? 1 : 0.88,
    });
  }
  // Particles and floating text.
  for (const p of world.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const fl of world.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - fl.age / 1.8);
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,26,36,0.85)';
    const y = fl.y - fl.age * 46;
    ctx.strokeText(fl.text, fl.x, y);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
