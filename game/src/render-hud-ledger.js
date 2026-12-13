// render-hud-ledger.js — everything readable: the right-hand ledger panel
// (catches counted, coins, species logged, recent catches, gear), the scene
// HUD (spot tabs, clock, wind, casts), power and tension meters, the BITE
// call, catch card, shop, help and the day-end summary. Big type throughout:
// this game is judged from screenshots shrunk to thumbnails.

import { DAY_GOAL, GEAR, SPOTS, TIMES, VIEW, rarityName, rarityStars, speciesById } from './config-species.js';
import { SHOP_RECT, gearCost, shopCardRect } from './shop-and-log.js';
import { drawFish, drawFishGlyph } from './render-fish.js';

const PANEL_X = VIEW.sceneWidth;
const FONT = 'system-ui, "Segoe UI", sans-serif';

function panel(ctx, x, y, w, h, fill = 'rgba(13,34,46,0.92)', stroke = 'rgba(255,209,102,0.55)') {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill(); ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#f4ead2', weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, align = 'center') {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.lineWidth = Math.max(4, size / 7);
  ctx.strokeStyle = 'rgba(8,24,34,0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// ---- scene HUD -------------------------------------------------------------
export function drawSceneHud(ctx, world) {
  // Spot tabs (clickable, keys 1/2/3).
  SPOTS.forEach((spot, i) => {
    const x = 16 + i * 196, y = 14, w = 186, h = 46;
    const active = i === world.spotIndex;
    panel(ctx, x, y, w, h, active ? 'rgba(255,209,102,0.95)' : 'rgba(13,34,46,0.78)',
      active ? '#fff3d6' : 'rgba(255,255,255,0.35)');
    text(ctx, `${spot.key}  ${spot.name}`, x + w / 2, y + 30, 19,
      active ? '#20303c' : '#f4ead2', 800, 'center');
  });
  // Clock, wind, casts left.
  const t = TIMES[world.timeIndex];
  panel(ctx, 604, 14, 304, 46, 'rgba(13,34,46,0.78)', 'rgba(255,255,255,0.35)');
  const windArrow = world.wind > 0.18 ? '→→' : world.wind < -0.18 ? '←←' : '·';
  text(ctx, `${t.name.replace('Golden ', '')} ${t.clock}  wind ${windArrow}  casts ${world.castsLeft}`, 756, 44, 17.5, '#f4ead2', 800, 'center');

  // Message line.
  if (world.time < world.messageUntil || world.phase === 'aim') {
    panel(ctx, 96, 664, 730, 40, 'rgba(13,34,46,0.82)', 'rgba(255,255,255,0.28)');
    text(ctx, world.message, 461, 691, 20, '#ffe9a8', 750, 'center');
  }
  text(ctx, 'Mouse aim · hold SPACE cast/reel · 1/2/3 spots · B shop · H help · M mute · P pause',
    461, 717, 13.5, 'rgba(255,255,255,0.75)', 600, 'center');

  if (world.phase === 'charging' || (world.phase === 'aim' && world.power > 0)) {
    drawMeter(ctx, 'CAST POWER', world.power, '#ffd166');
  }
  if (world.phase === 'fight' && world.fight) drawFightHud(ctx, world);
  if (world.phase === 'waiting' && world.biteWindow > 0 && world.bobber) {
    const b = world.bobber;
    outlinedText(ctx, '!', b.x + 34, b.y - 64, 76, '#ffd166');
    outlinedText(ctx, 'BITE!  SPACE!', b.x, b.y - 108, 40, '#ffffff');
  } else if (world.phase === 'waiting' && world.nibbling > 0 && world.bobber) {
    outlinedText(ctx, 'nibble… wait', world.bobber.x, world.bobber.y - 58, 24, '#cfe8ff');
  }
  if (world.demo) outlinedText(ctx, 'DEMO — press any key to fish', 461, 104, 26, '#ffe9a8');
  if (world.paused) outlinedText(ctx, 'PAUSED — P to resume', 461, 360, 44, '#ffffff');
}

function drawMeter(ctx, label, frac, color) {
  const x = 261, y = 568, w = 400, h = 30;
  panel(ctx, x - 14, y - 34, w + 28, h + 48, 'rgba(13,34,46,0.88)');
  text(ctx, label, x + w / 2, y - 10, 19, '#f4ead2', 850, 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(10, w * Math.min(1, frac)), h, 8); ctx.fill();
}

function drawFightHud(ctx, world) {
  const f = world.fight;
  const frac = Math.min(1, f.tension);
  const color = frac > 0.78 ? '#ff5a47' : frac > 0.5 ? '#ffd166' : '#7fd069';
  const label = f.mode === 'surge' ? 'TENSION — SURGE! EASE OFF!'
    : f.mode === 'telegraph' ? 'TENSION — it is about to run…'
    : f.mode === 'dive' ? 'TENSION — diving deep'
    : 'TENSION — reel now!';
  drawMeter(ctx, label, frac, color);
  // Fish stamina + distance, small bars under the tension meter.
  const x = 261, w = 400;
  text(ctx, 'fish stamina', x, 630, 15, '#cfe8ff', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + 118, 619, w - 118, 11);
  ctx.fillStyle = '#7fd1c0';
  ctx.fillRect(x + 118, 619, (w - 118) * (f.stamina / 100), 11);
  // Name plate over the fish.
  outlinedText(ctx, `${f.species.name}  ${rarityStars(f.species.rarity)}`,
    f.x, Math.max(96, f.y - 86), 27, '#ffffff');
  if (f.mode === 'surge') outlinedText(ctx, 'SURGE!', f.x, Math.max(140, f.y - 128), 34, '#ff8a75');
  if (f.tension < 0.1) outlinedText(ctx, 'SLACK — REEL!', f.x, Math.max(140, f.y - 128), 30, '#ffd166');
}

// ---- the ledger panel -------------------------------------------------------
export function drawLedger(ctx, world) {
  const x = PANEL_X;
  const grad = ctx.createLinearGradient(x, 0, VIEW.width, 0);
  grad.addColorStop(0, '#17384a');
  grad.addColorStop(1, '#0e2836');
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, VIEW.width - x, VIEW.height);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x, 0, 4, VIEW.height);
  const px = x + 24;
  const pw = VIEW.width - x - 48;

  text(ctx, 'TIDELEDGER', px, 48, 36, '#ffd166', 900);
  text(ctx, 'one dawn-to-dusk day on the estuary', px, 74, 16, '#b8d4e2', 600);

  // The counted numbers.
  const stats = [
    ['🪙 COINS', String(world.coins)],
    ['🐟 CATCHES', String(world.catches)],
    ['📖 SPECIES', `${world.speciesSeen.size}/12`],
    ['🎯 DAY GOAL', `${world.coinsToday}/${DAY_GOAL.coins}c`],
  ];
  stats.forEach(([label, value], i) => {
    const sx = px + (i % 2) * (pw / 2 + 4);
    const sy = 92 + Math.floor(i / 2) * 62;
    panel(ctx, sx, sy, pw / 2 - 8, 54, 'rgba(255,255,255,0.07)', 'rgba(255,209,102,0.35)');
    text(ctx, label, sx + 12, sy + 21, 14, '#b8d4e2', 800);
    text(ctx, value, sx + 12, sy + 46, 25, '#ffffff', 900);
  });

  // Catch log.
  let y = 240;
  text(ctx, 'CATCH LOG — the day in fish', px, y, 17, '#ffd166', 900);
  y += 12;
  if (!world.log.length) {
    text(ctx, 'No catches yet. The first cast writes', px, y + 28, 17, '#b8d4e2', 600);
    text(ctx, 'the first line of the ledger.', px, y + 52, 17, '#b8d4e2', 600);
    y += 70;
  } else {
    for (const entry of world.log.slice(0, 6)) {
      y += 40;
      ctx.fillStyle = 'rgba(255,255,255,0.055)';
      ctx.beginPath(); ctx.roundRect(px, y - 29, pw, 37, 8); ctx.fill();
      drawFishGlyph(ctx, speciesById(entry.speciesId), px + 34, y - 10, 52);
      text(ctx, entry.name, px + 72, y - 12, 17.5, '#ffffff', 800);
      text(ctx, `${entry.weight} kg · ${entry.timeName}`, px + 72, y + 5, 14, '#b8d4e2', 600);
      text(ctx, `+${entry.value}c`, px + pw - 8, y - 4, 19, '#ffd166', 900, 'right');
    }
    y += 16;
  }

  // Gear summary + shop invitation.
  y = Math.max(y + 8, 512);
  text(ctx, 'GEAR  (B = shop)', px, y, 17, '#ffd166', 900);
  GEAR.forEach((gear, i) => {
    const gy = y + 14 + i * 34;
    const lvl = world.gear[gear.id];
    text(ctx, `${gear.icon} ${gear.name}`, px, gy + 16, 16.5, '#f4ead2', 750);
    for (let p = 0; p < gear.max; p++) {
      ctx.fillStyle = p < lvl ? '#ffd166' : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(px + 102 + p * 17, gy + 10, 6, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, gear.effect(lvl), px + pw, gy + 16, 13.5, '#b8d4e2', 650, 'right');
  });
  text(ctx, `Day ${world.day} · ${SPOTS[world.spotIndex].name}`, px, 700, 14.5, '#b8d4e2', 700);
  text(ctx, `${world.catchesToday} today · ${world.coinsToday}c`, px + pw, 700, 14.5, '#ffe9a8', 800, 'right');
}

// ---- overlays ---------------------------------------------------------------
export function drawCatchCard(ctx, world) {
  const entry = world.lastCatch;
  if (!entry) return;
  const species = speciesById(entry.speciesId);
  const x = 196, y = 128, w = 530, h = 330;
  panel(ctx, x, y, w, h, 'rgba(250,243,222,0.97)', '#c9a86a');
  text(ctx, entry.isNewSpecies ? 'NEW SPECIES LOGGED!' : 'CAUGHT!', x + w / 2, y + 48, 30, '#8a5a1e', 900, 'center');
  drawFish(ctx, species, x + w / 2, y + 146, 212, { wiggle: world.time * 6 });
  text(ctx, entry.name, x + w / 2, y + 216, 38, '#20303c', 900, 'center');
  text(ctx, `${rarityStars(entry.rarity)}  ${rarityName(entry.rarity)}${entry.trophy ? '  ·  TROPHY' : ''}${entry.isRecord ? '  ·  RECORD' : ''}`,
    x + w / 2, y + 248, 21, '#b3541e', 850, 'center');
  text(ctx, `${entry.weight} kg · ${entry.length} cm · ${entry.spotName} at ${entry.timeName}`,
    x + w / 2, y + 282, 20, '#4a5a66', 700, 'center');
  text(ctx, `+${entry.value} coins    catches: ${world.catches}    species: ${world.speciesSeen.size}/12`,
    x + w / 2, y + 314, 21, '#2e6b34', 900, 'center');
}

// Compact day-worth strip under the catch card when the last cast of the day
// lands something: the summary rides with the fish that finished the day.
export function drawDayWorthStrip(ctx, world) {
  const s = world.daySummary;
  if (!s) return;
  const x = 156, y = 486, w = 610, h = 118;
  panel(ctx, x, y, w, h, 'rgba(13,34,46,0.94)', '#ffd166');
  text(ctx, `DAY ${s.day} — WHAT THE DAY WAS WORTH`, x + w / 2, y + 38, 24, '#ffd166', 900, 'center');
  text(ctx, `${s.coins} coins earned · ${s.catches} catches · ${s.species}/12 species logged`,
    x + w / 2, y + 72, 22, '#ffffff', 850, 'center');
  text(ctx, s.goalMet ? 'Day goal MET ★ — press ENTER for the next dawn'
    : 'Press ENTER for the next dawn',
    x + w / 2, y + 100, 18, '#b8d4e2', 700, 'center');
}

export function drawShop(ctx, world) {
  ctx.fillStyle = 'rgba(6,18,26,0.45)';
  ctx.fillRect(0, 0, VIEW.sceneWidth, VIEW.height);
  const { x, y, w, h } = SHOP_RECT;
  panel(ctx, x, y, w, h, 'rgba(250,243,222,0.98)', '#c9a86a');
  text(ctx, '🛒  TACKLE SHOP', x + 28, y + 52, 34, '#20303c', 900);
  text(ctx, `🪙 ${world.coins} coins`, x + w - 28, y + 52, 28, '#8a5a1e', 900, 'right');
  text(ctx, 'Gear changes the cast and the fight. Click a card or press 4–7. B closes.',
    x + 28, y + 84, 18, '#4a5a66', 650);
  GEAR.forEach((gear, i) => {
    const r = shopCardRect(i);
    const lvl = world.gear[gear.id];
    const cost = gearCost(world, gear.id);
    const afford = cost !== null && world.coins >= cost;
    panel(ctx, r.x, r.y, r.w, r.h, afford ? '#ffffff' : 'rgba(255,255,255,0.55)',
      afford ? '#2a9d8f' : '#b8a888');
    text(ctx, `${gear.icon} ${gear.name}  Lv ${lvl}`, r.x + 18, r.y + 38, 25, '#20303c', 900);
    text(ctx, gear.levels[lvl], r.x + 18, r.y + 66, 18, '#4a5a66', 700);
    text(ctx, `now: ${gear.effect(lvl)}`, r.x + 18, r.y + 94, 17, '#2e6b34', 750);
    if (cost === null) {
      text(ctx, 'MAX — best on the estuary', r.x + 18, r.y + 124, 18, '#8a5a1e', 900);
    } else {
      text(ctx, `next: ${gear.levels[lvl + 1]} (${gear.effect(lvl + 1)})`, r.x + 18, r.y + 118, 16, '#4a5a66', 650);
      text(ctx, `${cost}c  [${4 + i}]`, r.x + r.w - 16, r.y + 38, 24, afford ? '#2e6b34' : '#b3541e', 900, 'right');
    }
  });
}

export function drawDayEnd(ctx, world) {
  const s = world.daySummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(6,18,26,0.5)';
  ctx.fillRect(0, 0, VIEW.sceneWidth, VIEW.height);
  const x = 156, y = 108, w = 610, h = 452;
  panel(ctx, x, y, w, h, 'rgba(250,243,222,0.98)', '#c9a86a');
  text(ctx, `DAY ${s.day} — WHAT THE DAY WAS WORTH`, x + w / 2, y + 58, 31, '#20303c', 900, 'center');
  if (s.best) drawFish(ctx, speciesById(s.best.speciesId), x + w / 2, y + 148, 280, { wiggle: 1 });
  const rows = [
    ['Coins earned today', `${s.coins}c`],
    ['Catches counted', String(s.catches)],
    ['Species in the ledger', `${s.species}/12`],
    ['Best fish', s.best ? `${s.best.name} · ${s.best.weight} kg · ${s.best.value}c` : '—'],
    ['Day goal', s.goalMet ? 'MET ★' : `${DAY_GOAL.coins}c or ${DAY_GOAL.species} species — tomorrow`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 232 + i * 38;
    text(ctx, label, x + 48, ry, 21, '#4a5a66', 700);
    text(ctx, value, x + w - 48, ry, 21, '#20303c', 900, 'right');
  });
  text(ctx, 'Press ENTER for the next dawn (gear and coins carry over)',
    x + w / 2, y + h - 24, 19, '#8a5a1e', 850, 'center');
}

export function drawHelp(ctx, world) {
  if (!world.help) return;
  const x = 116, y = 92, w = 690, h = 500;
  panel(ctx, x, y, w, h, 'rgba(13,34,46,0.96)', '#ffd166');
  text(ctx, 'HOW TO FISH THE ESTUARY', x + w / 2, y + 52, 30, '#ffd166', 900, 'center');
  const lines = [
    'Mouse aims · hold SPACE / click to charge, release to cast.',
    'Wind pushes the bobber — watch the arrow up top.',
    'Small dips are nibbles. Strike only on the big BITE!',
    'Hold SPACE to reel. Ease off during a SURGE or the',
    'line snaps; stay slack too long and it shakes free.',
    '1/2/3 change spot · light changes every cast —',
    'dawn, noon, golden dusk and night fish differently.',
    'B opens the tackle shop · gear changes cast & fight.',
    'Twelve casts a day. Fill the ledger: 12 species live here.',
    'P pause · R restart day · M mute · H close help.',
  ];
  lines.forEach((line, i) => text(ctx, line, x + w / 2, y + 104 + i * 38, 21, '#f4ead2', 650, 'center'));
}
