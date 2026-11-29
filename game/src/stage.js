// The stage: a dusk shrine courtyard where ember meets tide. Everything is
// drawn in code — gradients, silhouettes, braziers — no image files.
// `time` is seconds; flames flicker and embers drift with it.

import { TUNE } from './tune.js';
import { makeRng } from './rng.js';

const emberSeeds = (() => {
  const rng = makeRng(20261129);
  const motes = [];
  for (let i = 0; i < 46; i++) {
    motes.push({
      x: rng.range(0, TUNE.viewWidth),
      y: rng.range(60, TUNE.floorY - 30),
      r: rng.range(1, 3.2),
      speed: rng.range(6, 22),
      sway: rng.range(0.4, 1.4),
      ember: rng.chance(0.5),
    });
  }
  return motes;
})();

function flame(ctx, x, y, size, time, seed) {
  const flick = Math.sin(time * 9 + seed) * 0.16 + Math.sin(time * 23 + seed * 2) * 0.08;
  const h = size * (1 + flick);
  const grad = ctx.createLinearGradient(x, y, x, y - h);
  grad.addColorStop(0, '#ffdf6b');
  grad.addColorStop(0.45, '#ff8c2e');
  grad.addColorStop(1, '#e83a12');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.42, y);
  ctx.bezierCurveTo(x - size * 0.55, y - h * 0.5, x - size * 0.1, y - h * 0.75, x, y - h);
  ctx.bezierCurveTo(x + size * 0.1, y - h * 0.75, x + size * 0.55, y - h * 0.5, x + size * 0.42, y);
  ctx.closePath();
  ctx.fill();
}

function brazier(ctx, x, time, seed) {
  const y = TUNE.floorY + 6;
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(x - 5, y - 26, 10, 30);
  ctx.fillStyle = '#54402e';
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 24);
  ctx.lineTo(x + 24, y - 24);
  ctx.lineTo(x + 16, y - 8);
  ctx.lineTo(x - 16, y - 8);
  ctx.closePath();
  ctx.fill();
  flame(ctx, x, y - 22, 20, time, seed);
  const glow = ctx.createRadialGradient(x, y - 34, 4, x, y - 34, 90);
  glow.addColorStop(0, 'rgba(255, 150, 50, 0.28)');
  glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 90, y - 124, 180, 180);
}

export function drawStage(ctx, time) {
  const W = TUNE.viewWidth;
  const H = TUNE.viewHeight;
  const floorY = TUNE.floorY;

  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, '#1c1440');
  sky.addColorStop(0.45, '#5b2a63');
  sky.addColorStop(0.8, '#c65a3c');
  sky.addColorStop(1, '#e08a4e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, floorY + 2);

  // Low sun and its haze.
  const sun = ctx.createRadialGradient(480, 330, 8, 480, 330, 190);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 170, 90, 0.5)');
  sun.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(280, 130, 400, 400);
  ctx.fillStyle = '#ffe3a1';
  ctx.beginPath();
  ctx.arc(480, 330, 42, 0, Math.PI * 2);
  ctx.fill();

  // Far mountains.
  ctx.fillStyle = '#4a2d5e';
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(0, 330);
  ctx.lineTo(130, 250);
  ctx.lineTo(260, 335);
  ctx.lineTo(380, 262);
  ctx.lineTo(520, 340);
  ctx.lineTo(660, 258);
  ctx.lineTo(790, 338);
  ctx.lineTo(900, 272);
  ctx.lineTo(W, 336);
  ctx.lineTo(W, floorY);
  ctx.closePath();
  ctx.fill();

  // Near ridge with pine silhouettes.
  ctx.fillStyle = '#2c1c40';
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(0, 398);
  ctx.lineTo(120, 372);
  ctx.lineTo(240, 404);
  ctx.lineTo(360, 378);
  ctx.lineTo(480, 402);
  ctx.lineTo(620, 374);
  ctx.lineTo(760, 402);
  ctx.lineTo(880, 376);
  ctx.lineTo(W, 400);
  ctx.lineTo(W, floorY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241631';
  for (const px of [90, 170, 700, 820]) {
    ctx.beginPath();
    ctx.moveTo(px, 396);
    ctx.lineTo(px - 14, 362);
    ctx.lineTo(px - 5, 362);
    ctx.lineTo(px - 16, 334);
    ctx.lineTo(px, 310);
    ctx.lineTo(px + 16, 334);
    ctx.lineTo(px + 5, 362);
    ctx.lineTo(px + 14, 362);
    ctx.closePath();
    ctx.fill();
  }

  // Shrine gate posts framing the arena.
  ctx.fillStyle = '#241631';
  ctx.fillRect(18, 180, 16, floorY - 180);
  ctx.fillRect(W - 34, 180, 16, floorY - 180);
  ctx.fillStyle = '#c65a3c';
  ctx.fillRect(8, 168, 36, 14);
  ctx.fillRect(W - 44, 168, 36, 14);

  // Stone floor.
  const floor = ctx.createLinearGradient(0, floorY, 0, H);
  floor.addColorStop(0, '#5d4a3a');
  floor.addColorStop(0.25, '#4a3b2e');
  floor.addColorStop(1, '#241a12');
  ctx.fillStyle = floor;
  ctx.fillRect(0, floorY, W, H - floorY);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = floorY + 12 + i * 14;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  for (let i = 1; i < 8; i++) {
    const x = i * 120;
    ctx.beginPath();
    ctx.moveTo(x, floorY);
    ctx.lineTo(x - 26, H);
    ctx.stroke();
  }

  // Braziers at both ends.
  brazier(ctx, 84, time, 1.7);
  brazier(ctx, W - 84, time, 4.2);

  // Drifting embers and tide motes.
  for (const m of emberSeeds) {
    const y = ((m.y - time * m.speed) % (floorY - 40) + (floorY - 40)) % (floorY - 40) + 40;
    const x = m.x + Math.sin(time * m.sway + m.y) * 14;
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time * 2 + m.x);
    ctx.fillStyle = m.ember ? '#ffb347' : '#8fe8ff';
    ctx.beginPath();
    ctx.arc(x, y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
