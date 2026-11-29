// Screenshot poses for Cinder Clash. Each preset arranges the live bout
// state into one readable scene — title, mid-fight, both specials flying,
// K.O. end — and the boot renders it with the game's own draw code, so
// every screenshot is a real render of the game, not a mock-up.
//
// Poses are deterministic: fixed positions, fixed health, fixed timers.

import { TUNE } from './tune.js';

export const SHOT_NAMES = ['title', 'fight', 'specials', 'ko'];

function setFighter(f, patch) {
  Object.assign(f, patch);
  f.attack = patch.attack !== undefined ? patch.attack : null;
}

export function setupShot(bout, name) {
  const [a, b] = bout.fighters;
  bout.sparks = [];
  bout.floats = [];
  bout.bolts = [];
  bout.hitstop = 0;
  bout.shake = 0;

  if (name === 'title') {
    return 'title';
  }

  if (name === 'fight') {
    bout.phase = 'fight';
    bout.phaseT = 60;
    bout.round = 2;
    bout.timerFrames = 47 * 60;
    a.wins = 1;
    b.wins = 0;
    setFighter(a, { x: 428, y: TUNE.floorY, hp: 64, meter: 58, facing: 1, onGround: true, state: 'attack', stun: 0, flash: 0, attack: { kind: 'kick', t: TUNE.kick.startup + 1, move: TUNE.kick, hasHit: false, boltOut: false } });
    setFighter(b, { x: 508, y: TUNE.floorY, hp: 71, meter: 34, facing: -1, onGround: true, state: 'hitstun', stun: 8, flash: 5 });
    for (let i = 0; i < 10; i++) {
      bout.sparks.push({
        x: 474 + bout.rng.range(-16, 16),
        y: 398 + bout.rng.range(-18, 4),
        vx: bout.rng.range(-1.5, 1.5),
        vy: bout.rng.range(-2, -0.5),
        life: 16,
        maxLife: 22,
        color: i % 2 ? '#ff8c2e' : '#ffe9a8',
        size: 3,
      });
    }
    bout.floats.push({ x: 478, y: 372, text: '-10', color: '#ffffff', life: 30 });
    return 'fight';
  }

  if (name === 'specials') {
    bout.phase = 'fight';
    bout.phaseT = 60;
    bout.round = 1;
    bout.timerFrames = 52 * 60;
    a.wins = 0;
    b.wins = 0;
    setFighter(a, { x: 268, y: TUNE.floorY, hp: 88, meter: 61, facing: 1, onGround: true, state: 'attack', stun: 0, flash: 0, attack: { kind: 'special', t: 14, move: { startup: 6, active: 2, recovery: 16 }, hasHit: false, boltOut: true } });
    setFighter(b, { x: 692, y: TUNE.floorY, hp: 92, meter: 74, facing: -1, onGround: true, state: 'attack', stun: 0, flash: 0, attack: { kind: 'special', t: 14, move: { startup: 6, active: 2, recovery: 16 }, hasHit: false, boltOut: true } });
    bout.bolts.push(
      { x: 402, y: TUNE.floorY - 68, vx: TUNE.special.boltSpeed, owner: a, r: TUNE.special.boltRadius, life: 20, trail: [{ x: 380, y: TUNE.floorY - 68 }, { x: 390, y: TUNE.floorY - 68 }] },
      { x: 558, y: TUNE.floorY - 68, vx: -TUNE.special.boltSpeed, owner: b, r: TUNE.special.boltRadius, life: 20, trail: [{ x: 580, y: TUNE.floorY - 68 }, { x: 570, y: TUNE.floorY - 68 }] },
    );
    return 'fight';
  }

  // ko: the end screen. Ara has taken the match; Tirta is down.
  bout.phase = 'matchEnd';
  bout.phaseT = 30;
  bout.round = 3;
  bout.timerFrames = 31 * 60;
  a.wins = 2;
  b.wins = 1;
  bout.matchWinner = a;
  bout.roundWinner = a;
  bout.banner = 'ARA WINS!';
  setFighter(a, { x: 400, y: TUNE.floorY, hp: 34, meter: 12, facing: 1, onGround: true, state: 'win', stun: 0, flash: 0 });
  setFighter(b, { x: 590, y: TUNE.floorY, hp: 0, meter: 40, facing: -1, onGround: true, state: 'ko', stun: 0, flash: 0, koT: 40 });
  for (let i = 0; i < 14; i++) {
    bout.sparks.push({
      x: 590 + bout.rng.range(-34, 34),
      y: 424 + bout.rng.range(-30, 4),
      vx: bout.rng.range(-1.5, 1.5),
      vy: bout.rng.range(-2, -0.5),
      life: 18,
      maxLife: 22,
      color: i % 2 ? '#ffd23d' : '#ff8c2e',
      size: 3,
    });
  }
  return 'fight';
}
