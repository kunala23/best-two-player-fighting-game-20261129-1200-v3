// Rendering for Cinder Clash: code-drawn fighters, projectiles, the HUD,
// banners and every menu screen. Reads bout state; never mutates it
// (except the two displayed-health numbers, which only the HUD owns).

import { TUNE } from './tune.js';
import { drawStage } from './stage.js';

let shownHpA = TUNE.maxHealth;
let shownHpB = TUNE.maxHealth;

const FONT = '"Trebuchet MS", Verdana, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x0, y0, x1, y1, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function attackExtend(f) {
  if (!f.attack) return 0;
  const atk = f.attack;
  const { startup, active, recovery } = atk.move;
  if (atk.t <= startup) return (atk.t / startup) * 0.5;
  if (atk.t <= startup + active) return 1;
  const r = (atk.t - startup - active) / recovery;
  return Math.max(0, 1 - r);
}

function drawFighter(ctx, f, time) {
  const d = f.def;

  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, TUNE.floorY + 5, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(f.x, f.y);

  if (f.state === 'ko') {
    // Fallen flat, ember/tide colours dimmed.
    ctx.rotate(f.facing * -Math.PI / 2 * 0.94);
    ctx.translate(0, 6);
    ctx.scale(1, 0.9);
    drawBody(ctx, d, 0, 0, 0, 0, time, true);
    ctx.restore();
    return;
  }

  ctx.scale(f.facing, 1);
  const crouch = f.state === 'crouch' || (f.attack && f.attack.kind === 'sweep') ? 1 : 0;
  const squash = 1 - crouch * 0.32;
  const bob = f.state === 'idle' ? Math.sin(time * 3 + f.x) * 1.6 : 0;
  const lean = f.state === 'hitstun' ? -0.28 : f.state === 'dash' ? 0.22 : f.state === 'block' || f.state === 'blockstun' ? -0.08 : 0;
  const ext = attackExtend(f);
  const kind = f.attack ? f.attack.kind : null;
  const air = !f.onGround;

  ctx.translate(0, -bob * squash);
  ctx.rotate(lean);
  ctx.scale(1, squash);

  const hipY = -46;
  const shoulderY = -74;
  const headY = -84;

  // Legs.
  const stepSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 12 : 0;
  if (kind === 'kick' || kind === 'airKick') {
    // Rear leg planted, front leg extended.
    limb(ctx, 0, hipY, -14, 0, 9, d.giDark);
    limb(ctx, 0, hipY, 10 + ext * 52, air ? -34 : -18, 9, d.skin);
    ctx.fillStyle = d.trim;
    ctx.beginPath();
    ctx.arc(10 + ext * 52, air ? -34 : -18, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'sweep') {
    limb(ctx, 0, hipY, -16, -2, 9, d.giDark);
    limb(ctx, 0, hipY, 12 + ext * 46, -6, 9, d.skin);
  } else if (air) {
    limb(ctx, 0, hipY, -12, -16, 9, d.giDark);
    limb(ctx, 0, hipY, 12, -20, 9, d.skin);
  } else if (crouch) {
    limb(ctx, 0, hipY + 10, -14, 0, 9, d.giDark);
    limb(ctx, 0, hipY + 10, 14, 0, 9, d.skin);
  } else {
    limb(ctx, 0, hipY, -10 + stepSwing * 0.4, 0, 9, d.giDark);
    limb(ctx, 0, hipY, 10 - stepSwing * 0.4, 0, 9, d.skin);
  }

  // Torso: gi top with belt.
  ctx.fillStyle = d.gi;
  ctx.beginPath();
  ctx.moveTo(-13, shoulderY + 4);
  ctx.lineTo(13, shoulderY + 4);
  ctx.lineTo(11, hipY + 2);
  ctx.lineTo(-11, hipY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = d.trim;
  ctx.fillRect(-12, -50, 24, 5);
  // Gi wrap line.
  ctx.strokeStyle = d.giDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, shoulderY + 6);
  ctx.lineTo(12, -52);
  ctx.stroke();

  // Arms.
  const guardY = shoulderY + 14;
  if (kind === 'jab') {
    limb(ctx, -6, guardY, -12, guardY + 12, 8, d.giDark);
    limb(ctx, 6, guardY, 16 + ext * 40, guardY - 2, 8, d.skin);
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(16 + ext * 40, guardY - 2, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'special') {
    const glow = 0.5 + 0.5 * Math.sin(time * 12);
    limb(ctx, -6, guardY, 10, guardY - 4, 8, d.skin);
    limb(ctx, 6, guardY, 14, guardY - 10, 8, d.skin);
    ctx.fillStyle = d.boltCore;
    ctx.globalAlpha = 0.5 + glow * 0.5;
    ctx.beginPath();
    ctx.arc(30, guardY - 8, 9 + glow * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (f.state === 'block' || f.state === 'blockstun') {
    limb(ctx, -8, guardY, 12, guardY - 12, 8, d.skin);
    limb(ctx, 8, guardY, 14, guardY + 2, 8, d.skin);
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(16, guardY - 4, 20, -1.2, 1.2);
    ctx.stroke();
  } else if (f.state === 'win') {
    limb(ctx, -8, guardY, -16, guardY + 12, 8, d.skin);
    limb(ctx, 8, guardY, 16, guardY - 26, 8, d.skin);
  } else if (f.state === 'hitstun') {
    limb(ctx, -8, guardY, -18, guardY + 6, 8, d.skin);
    limb(ctx, 8, guardY, 4, guardY + 16, 8, d.skin);
  } else {
    limb(ctx, -8, guardY, 8, guardY - 6, 8, d.skin);
    limb(ctx, 8, guardY, 12, guardY + 8, 8, d.skin);
  }

  drawBody(ctx, d, headY, kind, ext, time, false);

  // Hit flash.
  if (f.flash > 0) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -48, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// Head + hair, drawn in facing space. `fallen` reuses the torso only.
function drawBody(ctx, d, headY, kind, ext, time, fallen) {
  if (fallen) {
    ctx.fillStyle = d.gi;
    ctx.beginPath();
    ctx.moveTo(-13, -30);
    ctx.lineTo(13, -30);
    ctx.lineTo(11, 26);
    ctx.lineTo(-11, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(0, -42, 11, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Head.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(2, headY, 12, 0, Math.PI * 2);
  ctx.fill();
  // Eye: determined, facing forward.
  ctx.fillStyle = '#1d1420';
  ctx.beginPath();
  ctx.arc(7, headY - 1, 2, 0, Math.PI * 2);
  ctx.fill();
  // Hair: flame spikes for Ara, a wave crest for Tirta.
  ctx.fillStyle = d.hair;
  if (d.id === 'ara') {
    ctx.beginPath();
    ctx.moveTo(-10, headY - 4);
    ctx.lineTo(-13, headY - 22);
    ctx.lineTo(-5, headY - 14);
    ctx.lineTo(-2, headY - 26);
    ctx.lineTo(4, headY - 15);
    ctx.lineTo(10, headY - 24);
    ctx.lineTo(12, headY - 10);
    ctx.lineTo(13, headY - 2);
    ctx.lineTo(2, headY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.hairTip;
    ctx.beginPath();
    ctx.moveTo(-2, headY - 26);
    ctx.lineTo(4, headY - 15);
    ctx.lineTo(10, headY - 24);
    ctx.lineTo(8, headY - 13);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-11, headY - 2);
    ctx.bezierCurveTo(-14, headY - 20, -2, headY - 24, 6, headY - 18);
    ctx.bezierCurveTo(14, headY - 22, 15, headY - 8, 10, headY - 4);
    ctx.bezierCurveTo(12, headY - 12, 2, headY - 14, -4, headY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.hairTip;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 14);
    ctx.bezierCurveTo(-4, headY - 20, 6, headY - 20, 10, headY - 14);
    ctx.bezierCurveTo(4, headY - 17, -2, headY - 17, -8, headY - 14);
    ctx.closePath();
    ctx.fill();
  }
  // Headband tails fluttering behind.
  ctx.strokeStyle = d.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, headY - 6);
  ctx.quadraticCurveTo(-20, headY - 4 + Math.sin(time * 6) * 3, -26, headY + 2);
  ctx.stroke();
}

function drawBolt(ctx, bolt) {
  const d = bolt.owner.def;
  if (bolt.trail) {
    for (let i = 0; i < bolt.trail.length; i++) {
      const p = bolt.trail[i];
      ctx.globalAlpha = (i / bolt.trail.length) * 0.35;
      ctx.fillStyle = d.bolt;
      ctx.beginPath();
      ctx.arc(p.x, p.y, bolt.r * (0.4 + 0.6 * (i / bolt.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const grad = ctx.createRadialGradient(bolt.x, bolt.y, 1, bolt.x, bolt.y, bolt.r + 8);
  grad.addColorStop(0, d.boltCore);
  grad.addColorStop(0.5, d.bolt);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(bolt.x, bolt.y, bolt.r + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.boltCore;
  ctx.beginPath();
  ctx.arc(bolt.x, bolt.y, bolt.r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function bar(ctx, x, y, w, h, frac, fill, ghost, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  if (ghost > frac) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    const gw = w * ghost;
    if (flip) ctx.fillRect(x + w - gw, y, gw, h);
    else ctx.fillRect(x, y, gw, h);
  }
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = fill;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
}

function drawHud(ctx, bout) {
  const [a, b] = bout.fighters;
  shownHpA += (a.hp - shownHpA) * 0.12;
  shownHpB += (b.hp - shownHpB) * 0.12;
  if (Math.abs(a.hp - shownHpA) < 0.5) shownHpA = a.hp;
  if (Math.abs(b.hp - shownHpB) < 0.5) shownHpB = b.hp;

  ctx.textBaseline = 'alphabetic';
  // Health bars.
  bar(ctx, 30, 22, 360, 20, a.hp / TUNE.maxHealth, '#ff6b35', shownHpA / TUNE.maxHealth, false);
  bar(ctx, 570, 22, 360, 20, b.hp / TUNE.maxHealth, '#2fa8ff', shownHpB / TUNE.maxHealth, true);
  // Meter bars.
  bar(ctx, 30, 48, 360, 8, a.meter / TUNE.maxMeter, '#ffc23d', 0, false);
  bar(ctx, 570, 48, 360, 8, b.meter / TUNE.maxMeter, '#7fe3ff', 0, true);
  // Names, with the READY call-out on the inner end of the same row.
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText('ARA — EMBER', 30, 78);
  ctx.textAlign = 'right';
  ctx.fillText('TIRTA — TIDE', 930, 78);
  ctx.font = `bold 12px ${FONT}`;
  if (a.meter >= TUNE.special.cost) {
    ctx.fillStyle = '#ffd23d';
    ctx.textAlign = 'right';
    ctx.fillText('EMBER READY — press T', 390, 78);
  }
  if (b.meter >= TUNE.special.cost) {
    ctx.fillStyle = '#7fe3ff';
    ctx.textAlign = 'left';
    ctx.fillText('press SHIFT — TIDE READY', 570, 78);
  }
  // Round-win pips, one row below the names.
  for (let i = 0; i < TUNE.roundsToWin; i++) {
    ctx.beginPath();
    ctx.arc(40 + i * 22, 94, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < a.wins ? '#ffc23d' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(920 - i * 22, 94, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < b.wins ? '#ffc23d' : 'rgba(255,255,255,0.25)';
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.arc(480, 40, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffc23d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'center';
  const secs = Math.max(0, Math.ceil(bout.timerFrames / 60));
  ctx.fillText(String(secs), 480, 49);
}

// Screenshot poses set health outright; snap the displayed bars to it so
// a still frame never catches the damage ghost mid-lerp.
export function snapHud(bout) {
  shownHpA = bout.fighters[0].hp;
  shownHpB = bout.fighters[1].hp;
}

function drawBannerText(ctx, text, sub, scale) {
  ctx.save();
  ctx.translate(480, 230);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = `bold 72px ${FONT}`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.strokeText(text, 0, 0);
  const grad = ctx.createLinearGradient(0, -50, 0, 10);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(0.5, '#ffc23d');
  grad.addColorStop(1, '#ff6b35');
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeText(sub, 0, 44);
    ctx.fillText(sub, 0, 44);
  }
  ctx.restore();
}

export function drawFight(ctx, bout, time) {
  ctx.save();
  if (bout.shake > 0) {
    ctx.translate((Math.random() - 0.5) * bout.shake, (Math.random() - 0.5) * bout.shake);
  }
  drawStage(ctx, time);
  for (const f of bout.fighters) drawFighter(ctx, f, time);
  for (const bolt of bout.bolts) drawBolt(ctx, bolt);
  for (const s of bout.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const fl of bout.floats) {
    ctx.globalAlpha = Math.min(1, fl.life / 20);
    ctx.font = `bold 20px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(fl.text, fl.x, fl.y);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawHud(ctx, bout);

  if (bout.phase === 'intro') {
    const pop = Math.min(1, bout.phaseT / 12);
    drawBannerText(ctx, bout.banner, bout.phaseT > 55 ? 'First to 2 rounds takes the match' : '', 0.7 + 0.3 * pop);
  } else if (bout.phase === 'fight' && bout.phaseT < 40) {
    drawBannerText(ctx, 'FIGHT!', '', 1);
  } else if (bout.phase === 'roundEnd') {
    const pop = Math.min(1, bout.phaseT / 10);
    const sub = bout.roundWinner
      ? `${bout.roundWinner.def.name} takes round ${bout.round}`
      : 'No winner — the round is fought again';
    drawBannerText(ctx, bout.banner, sub, 0.7 + 0.3 * pop);
  } else if (bout.phase === 'matchEnd') {
    const pop = Math.min(1, bout.phaseT / 14);
    drawBannerText(ctx, bout.banner, 'Press ENTER or click for a rematch', 0.7 + 0.3 * pop);
  }

  // Bottom hint line.
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('P pause · R restart · M mute', 480, 528);
}

export function menuButtons() {
  return [
    { id: 'cpu', label: '1 PLAYER — FIGHT THE CPU', sub: 'Ara vs Tirta, best of 3', x: 300, y: 300, w: 360, h: 52 },
    { id: 'versus', label: '2 PLAYERS — LOCAL VERSUS', sub: 'Same keyboard, two fighters', x: 300, y: 362, w: 360, h: 52 },
    { id: 'howto', label: 'HOW TO PLAY', sub: 'Moves, keys and rules', x: 300, y: 424, w: 360, h: 52 },
  ];
}

function drawButton(ctx, btn, hovered, time) {
  ctx.fillStyle = hovered ? 'rgba(255, 194, 61, 0.95)' : 'rgba(20, 12, 32, 0.85)';
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 8);
  ctx.fill();
  ctx.strokeStyle = hovered ? '#ffffff' : '#ffc23d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = hovered ? '#241631' : '#ffffff';
  ctx.font = `bold 19px ${FONT}`;
  ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + 24);
  ctx.fillStyle = hovered ? '#4a2c12' : 'rgba(255,255,255,0.65)';
  ctx.font = `14px ${FONT}`;
  ctx.fillText(btn.sub, btn.x + btn.w / 2, btn.y + 43);
}

export function drawTitle(ctx, bout, time, hoverId) {
  drawStage(ctx, time);
  // The two fighters facing off under the logo.
  const [a, b] = bout.fighters;
  const idleA = { ...a, x: 250, y: TUNE.floorY, state: 'idle', attack: null, facing: 1, flash: 0 };
  const idleB = { ...b, x: 710, y: TUNE.floorY, state: 'idle', attack: null, facing: -1, flash: 0 };
  drawFighter(ctx, idleA, time);
  drawFighter(ctx, idleB, time);

  ctx.textAlign = 'center';
  ctx.font = `bold 84px ${FONT}`;
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.strokeText('CINDER CLASH', 480, 128);
  const grad = ctx.createLinearGradient(0, 60, 0, 130);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(0.5, '#ff8c2e');
  grad.addColorStop(1, '#2fa8ff');
  ctx.fillStyle = grad;
  ctx.fillText('CINDER CLASH', 480, 128);
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.strokeText('DUEL OF EMBER & TIDE', 480, 168);
  ctx.fillText('DUEL OF EMBER & TIDE', 480, 168);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Ara the ember brawler  ·  Tirta the tide brawler  ·  Best of 3 rounds', 480, 196);

  for (const btn of menuButtons()) drawButton(ctx, btn, hoverId === btn.id, time);

  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('Click a button or press 1 / 2 · M mute', 480, 512);
}

export function drawHowTo(ctx, time) {
  drawStage(ctx, time);
  ctx.fillStyle = 'rgba(12, 8, 24, 0.88)';
  rr(ctx, 90, 40, 780, 460, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffc23d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffc23d';
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText('HOW TO PLAY', 480, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 18px ${FONT}`;
  ctx.textAlign = 'left';
  const rows = [
    ['ARA (player 1)', 'A / D move · W jump · S crouch'],
    ['', 'F jab (6) · G kick (10) · H sweep (8) · T ember bolt (13)'],
    ['TIRTA (player 2)', '← / → move · ↑ jump · ↓ crouch'],
    ['', ', jab (6) · . kick (10) · / sweep (8) · Right Shift tide bolt (13)'],
    ['BLOCK', 'Hold AWAY from your rival — a blocked hit deals only 1 chip damage'],
    ['DASH', 'Double-tap ← or → to dash through the arena'],
    ['SPECIAL', 'Costs 25 meter, 2.5 s cooldown — rival bolts cancel mid-air'],
    ['AIR KICK', 'Press kick while jumping for 10 damage from above'],
    ['WIN', 'Best of 3 rounds · 60-second timer · K.O. or most health left'],
    ['KEYS', 'P pause · R restart · M mute · Enter rematch'],
  ];
  let y = 132;
  for (const [head, body] of rows) {
    ctx.fillStyle = '#ffc23d';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(head, 120, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = `16px ${FONT}`;
    ctx.fillText(body, 300, y);
    y += 34;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7fe3ff';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('Click BACK or press Esc to return', 480, 478);
}

export function howToBackButton() {
  return { id: 'back', x: 330, y: 452, w: 300, h: 34 };
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 5, 18, 0.72)';
  ctx.fillRect(0, 0, TUNE.viewWidth, TUNE.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText('PAUSED', 480, 250);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('P resume · R restart the match · M mute', 480, 292);
}
