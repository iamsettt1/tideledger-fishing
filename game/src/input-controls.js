// input-controls.js — keyboard and mouse for Tideledger. Mouse aims and the
// spot tabs / shop cards are clickable; Space (or click) is the one button
// that charges, casts, strikes and reels, so the reading is the skill.

import { VIEW } from './config-species.js';
import { shopCardAt } from './shop-and-log.js';

export function spotTabAt(x, y) {
  if (y < 14 || y > 60) return -1;
  for (let i = 0; i < 3; i++) {
    const tx = 16 + i * 196;
    if (x >= tx && x <= tx + 186) return i;
  }
  return -1;
}

// hooks: { press(), release(), key(name), spot(index), buy(gearId), anyInput() }
export function attachInput(canvas, world, hooks) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * VIEW.width,
      y: (event.clientY - rect.top) / rect.height * VIEW.height,
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const p = toGame(event);
    world.aimX = Math.max(300, Math.min(VIEW.sceneWidth - 30, p.x));
    world.aimY = Math.max(VIEW.waterY + 24, Math.min(VIEW.height - 44, p.y));
    hooks.anyInput(false);
  });

  canvas.addEventListener('mousedown', (event) => {
    hooks.anyInput(true);
    const p = toGame(event);
    if (world.shopOpen) {
      const gearId = shopCardAt(p.x, p.y);
      if (gearId) hooks.buy(gearId);
      return;
    }
    const tab = spotTabAt(p.x, p.y);
    if (tab >= 0) { hooks.spot(tab); return; }
    if (p.x < VIEW.sceneWidth) hooks.press();
  });

  window.addEventListener('mouseup', () => hooks.release());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    hooks.anyInput(true);
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      event.preventDefault();
      hooks.press();
    } else if (key === '1' || key === '2' || key === '3') {
      hooks.spot(Number(key) - 1);
    } else if (['b', 'h', 'm', 'p', 'r', 'enter', 'escape', '4', '5', '6', '7'].includes(key)) {
      hooks.key(key);
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') hooks.release();
  });

  // Touch: tap-hold mirrors the mouse button.
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    hooks.anyInput(true);
    const t = event.touches[0];
    const p = toGame(t);
    world.aimX = Math.max(300, Math.min(VIEW.sceneWidth - 30, p.x));
    world.aimY = Math.max(VIEW.waterY + 24, Math.min(VIEW.height - 44, p.y));
    hooks.press();
  }, { passive: false });
  canvas.addEventListener('touchend', (event) => {
    event.preventDefault();
    hooks.release();
  }, { passive: false });
}
