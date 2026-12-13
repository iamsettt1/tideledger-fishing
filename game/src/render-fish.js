// render-fish.js — drawing fish that look like their species. Every one of the
// twelve invented estuary fish has its own body depth, tail, fin, pattern and
// palette, drawn from the table in config-species.js with a swimming wiggle.

function bodyPath(ctx, len, h) {
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.quadraticCurveTo(-len * 0.18, -h, len * 0.28, -h * 0.72);
  ctx.quadraticCurveTo(len / 2, -h * 0.28, len / 2, 0);
  ctx.quadraticCurveTo(len / 2, h * 0.28, len * 0.28, h * 0.72);
  ctx.quadraticCurveTo(-len * 0.18, h, -len / 2, 0);
  ctx.closePath();
}

function drawTail(ctx, species, len, h, wiggle) {
  const sway = Math.sin(wiggle) * h * 0.35;
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  const x = -len / 2;
  if (species.tail === 'fork') {
    ctx.moveTo(x, 0);
    ctx.lineTo(x - len * 0.30, -h * 1.05 + sway);
    ctx.lineTo(x - len * 0.16, sway * 0.4);
    ctx.lineTo(x - len * 0.30, h * 1.05 + sway);
  } else if (species.tail === 'fan') {
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x - len * 0.34, -h * 1.1 + sway, x - len * 0.36, sway);
    ctx.quadraticCurveTo(x - len * 0.34, h * 1.1 + sway, x, 0);
  } else if (species.tail === 'shark') {
    ctx.moveTo(x, 0);
    ctx.lineTo(x - len * 0.24, -h * 1.08 + sway);
    ctx.lineTo(x - len * 0.10, sway * 0.3);
    ctx.lineTo(x - len * 0.20, h * 0.7 + sway);
  } else if (species.tail === 'point') {
    ctx.moveTo(x, -h * 0.4);
    ctx.quadraticCurveTo(x - len * 0.42, sway, x, h * 0.4);
  } else { // round
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x - len * 0.30, -h * 0.95 + sway, x - len * 0.28, sway);
    ctx.quadraticCurveTo(x - len * 0.30, h * 0.95 + sway, x, 0);
  }
  ctx.closePath();
  ctx.fill();
}

function drawPattern(ctx, species, len, h) {
  ctx.save();
  bodyPath(ctx, len, h);
  ctx.clip();
  ctx.fillStyle = species.mark;
  ctx.strokeStyle = species.mark;
  if (species.pattern === 'bands') {
    for (let i = 0; i < 4; i++) {
      const x = -len * 0.32 + i * len * 0.2;
      ctx.beginPath();
      ctx.moveTo(x, -h);
      ctx.quadraticCurveTo(x + len * 0.07, 0, x, h);
      ctx.lineTo(x + len * 0.09, h);
      ctx.quadraticCurveTo(x + len * 0.16, 0, x + len * 0.09, -h);
      ctx.fill();
    }
  } else if (species.pattern === 'stripe') {
    ctx.globalAlpha = 0.75;
    ctx.fillRect(-len / 2, -h * 0.22, len, h * 0.44);
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'spots' || species.pattern === 'speckles') {
    const n = species.pattern === 'spots' ? 7 : 16;
    const r = species.pattern === 'spots' ? h * 0.20 : h * 0.11;
    // Fixed pseudo-random spots so a species always wears the same coat.
    let seed = species.id.length * 97 + species.rarity * 31;
    for (let i = 0; i < n; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const fx = (seed % 1000) / 1000;
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const fy = (seed % 1000) / 1000;
      ctx.beginPath();
      ctx.arc(-len * 0.36 + fx * len * 0.72, -h * 0.6 + fy * h * 1.2, r * (0.7 + fx * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'diamonds') {
    for (let i = 0; i < 4; i++) {
      const x = -len * 0.28 + i * len * 0.19;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.55); ctx.lineTo(x + len * 0.07, 0);
      ctx.lineTo(x, h * 0.55); ctx.lineTo(x - len * 0.07, 0);
      ctx.closePath(); ctx.fill();
    }
  }
  // Pale belly.
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  ctx.ellipse(len * 0.05, h * 0.62, len * 0.42, h * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

// Draw one fish centred at (x, y). size is body length in pixels; flip mirrors
// it to face left; shadow renders a dark silhouette for underwater fish.
export function drawFish(ctx, species, x, y, size, options = {}) {
  const { angle = 0, flip = false, alpha = 1, wiggle = 0, shadow = false } = options;
  const len = size;
  const h = size * species.shape;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  if (shadow) {
    ctx.fillStyle = 'rgba(8,32,44,0.55)';
    drawTail(ctx, { ...species, fin: 'rgba(8,32,44,0.55)' }, len, h, wiggle);
    bodyPath(ctx, len, h);
    ctx.fill();
    ctx.restore();
    return;
  }
  drawTail(ctx, species, len, h, wiggle);
  // Dorsal fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.82);
  ctx.quadraticCurveTo(len * 0.08, -h * 1.55, len * 0.30, -h * 0.70);
  ctx.quadraticCurveTo(len * 0.08, -h * 0.95, -len * 0.12, -h * 0.82);
  ctx.fill();
  // Body with a soft vertical gradient.
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, species.body);
  grad.addColorStop(1, species.belly);
  bodyPath(ctx, len, h);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,40,0.35)';
  ctx.lineWidth = Math.max(1, size * 0.012);
  ctx.stroke();
  drawPattern(ctx, species, len, h);
  // Pectoral fin, gill curve, eye, mouth.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.16, h * 0.34, len * 0.11, h * 0.30, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,40,0.4)';
  ctx.lineWidth = Math.max(1, size * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.30, 0, h * 0.62, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10222b';
  ctx.beginPath(); ctx.arc(len * 0.38, -h * 0.22, Math.max(2, size * 0.035), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.395, -h * 0.27, Math.max(1, size * 0.014), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,40,0.55)';
  ctx.beginPath();
  ctx.arc(len * 0.485, h * 0.10, size * 0.045, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

// Small glyph for log rows.
export function drawFishGlyph(ctx, species, x, y, size) {
  drawFish(ctx, species, x, y, size, { wiggle: 0.6 });
}
