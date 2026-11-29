// Fighter state machine and combat for Cinder Clash.
//
// DOM-free on purpose: this file never touches document, window or canvas,
// so the same code runs in the browser and in Node for headless tests.
// One fixed step is one 60fps frame. The bout (bout.js) owns the round,
// the timer and the projectiles; this file owns one body.

import { TUNE } from './tune.js';

const MOVES = {
  jab: TUNE.jab,
  kick: TUNE.kick,
  sweep: TUNE.sweep,
  airKick: TUNE.airKick,
  special: TUNE.special,
};

export function makeFighter(def, spawnX, facing) {
  return {
    def,
    x: spawnX,
    y: TUNE.floorY,
    vx: 0,
    vy: 0,
    facing,
    onGround: true,
    hp: TUNE.maxHealth,
    meter: 0,
    wins: 0,
    state: 'idle',
    attack: null,
    stun: 0,
    dashT: 0,
    cooldown: 0,
    blocking: false,
    walkPhase: 0,
    flash: 0,
    koT: 0,
  };
}

export function fighterHeight(f) {
  if (f.state === 'crouch' || (f.attack && f.attack.kind === 'sweep')) return TUNE.crouchHeight;
  return TUNE.fighterHeight;
}

export function hurtbox(f) {
  const h = fighterHeight(f);
  return {
    x0: f.x - TUNE.fighterWidth / 2,
    x1: f.x + TUNE.fighterWidth / 2,
    y0: f.y - h,
    y1: f.y,
  };
}

function startAttack(f, kind) {
  const move = MOVES[kind];
  f.attack = { kind, t: 0, move, hasHit: false, boltOut: false };
  f.state = 'attack';
  f.vx = 0;
}

function applyHit(target, dmg, kind, events, attacker) {
  const blocked = target.blocking && target.onGround && target.state !== 'ko';
  if (blocked) {
    target.hp = Math.max(0, target.hp - TUNE.chipDamage);
    target.stun = TUNE.blockstunFrames;
    target.state = 'blockstun';
    target.vx = (target.x < attacker.x ? -1 : 1) * 2.4;
    target.flash = 4;
    events.push({ type: 'blocked', target, chip: TUNE.chipDamage });
    if (target.hp <= 0) knockOut(target, events);
    return true;
  }
  target.hp = Math.max(0, target.hp - dmg);
  const stunFor = {
    jab: TUNE.hitstunJab,
    kick: TUNE.hitstunKick,
    sweep: TUNE.hitstunSweep,
    airKick: TUNE.hitstunKick,
    bolt: TUNE.hitstunBolt,
  };
  target.stun = stunFor[kind] || TUNE.hitstunJab;
  target.state = 'hitstun';
  target.attack = null;
  target.vx = (target.x < attacker.x ? -1 : 1) * (kind === 'jab' ? 2.2 : 4.2);
  if (!target.onGround) target.vy = Math.min(target.vy, -2.5);
  target.flash = 6;
  attacker.meter = Math.min(TUNE.maxMeter, attacker.meter + (MOVES[kind] ? MOVES[kind].meter : 8));
  target.meter = Math.min(TUNE.maxMeter, target.meter + TUNE.meterOnTakingHit);
  events.push({ type: 'hit', target, attacker, kind, damage: dmg });
  if (target.hp <= 0) knockOut(target, events);
  return true;
}

function knockOut(target, events) {
  target.hp = 0;
  target.state = 'ko';
  target.attack = null;
  target.stun = 0;
  target.koT = 0;
  target.vx = 0;
  events.push({ type: 'ko', target });
}

// One 60fps step. `input` is the pad shape from pad.js / blankInput().
// `events` collects what happened, for the bout to turn into sparks,
// sounds, hitstop and shake. Returns nothing; mutates f (and foe, on a hit).
export function stepFighter(f, foe, input, events) {
  if (f.state === 'ko') {
    f.koT += 1;
    return;
  }
  if (f.cooldown > 0) f.cooldown -= 1;
  if (f.flash > 0) f.flash -= 1;

  // Stun: frozen except for knockback slide and gravity.
  if (f.stun > 0) {
    f.stun -= 1;
    f.x += f.vx * 0.6;
    f.vx *= 0.82;
    applyGravity(f);
    clampWalls(f);
    if (f.stun === 0 && f.state !== 'ko') f.state = 'idle';
    return;
  }

  // Face the foe while grounded and free.
  if (f.onGround && !f.attack) {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  // An attack in progress owns the frame.
  if (f.attack) {
    const atk = f.attack;
    atk.t += 1;
    const { startup, active, recovery } = atk.move;
    const total = startup + active + recovery;
    if (atk.kind === 'special' && !atk.boltOut && atk.t >= 6) {
      atk.boltOut = true;
      events.push({
        type: 'bolt',
        owner: f,
        x: f.x + f.facing * 42,
        y: f.y - 68,
        vx: f.facing * TUNE.special.boltSpeed,
      });
    }
    if (!atk.hasHit && atk.kind !== 'special' && atk.t > startup && atk.t <= startup + active) {
      tryStrike(f, foe, atk, events);
    }
    if (atk.t >= total) {
      f.attack = null;
      f.state = 'idle';
    }
    applyGravity(f);
    clampWalls(f);
    return;
  }

  // Blocking: hold away from the foe while grounded.
  const awayHeld = foe.x < f.x ? input.right : input.left;
  f.blocking = f.onGround && awayHeld;
  const crouched = f.onGround && input.down;

  // Dash on double-tap.
  if (f.onGround && f.dashT <= 0 && (input.dashLeft || input.dashRight)) {
    const dir = input.dashLeft ? -1 : 1;
    f.dashT = TUNE.dashFrames;
    f.vx = dir * TUNE.dashSpeed;
    f.state = 'dash';
    events.push({ type: 'dash', fighter: f });
  }

  if (f.dashT > 0) {
    f.dashT -= 1;
    if (f.dashT === 0) {
      f.vx = 0;
      f.state = 'idle';
    }
  } else if (f.onGround && !f.blocking) {
    if (input.left) {
      f.vx = -TUNE.walkSpeed;
      f.state = crouched ? 'crouch' : 'walk';
      f.walkPhase += 0.22;
    } else if (input.right) {
      f.vx = TUNE.walkSpeed;
      f.state = crouched ? 'crouch' : 'walk';
      f.walkPhase += 0.22;
    } else {
      f.vx = 0;
      f.state = crouched ? 'crouch' : 'idle';
    }
  } else if (f.onGround) {
    f.vx = 0;
    f.state = crouched ? 'crouch' : 'block';
  }

  // Jump.
  if (input.up && f.onGround && f.dashT <= 0) {
    f.vy = -TUNE.jumpSpeed;
    f.onGround = false;
    f.state = 'jump';
    events.push({ type: 'jump', fighter: f });
  }

  // Attacks.
  if (!f.onGround) {
    if (input.kick) startAttack(f, 'airKick');
  } else if (f.dashT <= 0) {
    if (input.jab) startAttack(f, 'jab');
    else if (input.kick) startAttack(f, 'kick');
    else if (input.sweep) startAttack(f, 'sweep');
    else if (input.special && f.meter >= TUNE.special.cost && f.cooldown <= 0) {
      f.meter -= TUNE.special.cost;
      f.cooldown = TUNE.special.cooldownFrames;
      startAttack(f, 'special');
      events.push({ type: 'cast', fighter: f });
    }
  }

  // Integrate motion.
  f.x += f.vx;
  applyGravity(f);
  clampWalls(f);
}

function applyGravity(f) {
  if (f.onGround) return;
  f.vy += TUNE.gravity;
  f.y += f.vy;
  if (f.y >= TUNE.floorY) {
    f.y = TUNE.floorY;
    f.vy = 0;
    f.onGround = true;
    if (f.attack && f.attack.kind === 'airKick') {
      f.attack = null;
    }
    if (f.state === 'jump' || f.state === 'attack') f.state = 'idle';
  }
}

function clampWalls(f) {
  if (f.x < TUNE.leftWall) f.x = TUNE.leftWall;
  if (f.x > TUNE.rightWall) f.x = TUNE.rightWall;
}

function tryStrike(f, foe, atk, events) {
  if (foe.state === 'ko') return;
  const gap = Math.abs(foe.x - f.x) - TUNE.fighterWidth / 2;
  const inReach = gap <= atk.move.reach;
  const vertical = Math.abs(foe.y - f.y) < 78;
  if (!inReach || !vertical) return;
  atk.hasHit = true;
  const heavy = atk.kind === 'kick' || atk.kind === 'sweep' || atk.kind === 'airKick';
  applyHit(foe, atk.move.damage, atk.kind, events, f);
  events.push({ type: 'hitstop', frames: heavy ? TUNE.hitstopHeavy : TUNE.hitstopLight });
}

// Shared by the bout for bolt hits.
export function strikeBolt(bolt, target, events) {
  if (target.state === 'ko') return false;
  const box = hurtbox(target);
  if (bolt.x < box.x0 - 4 || bolt.x > box.x1 + 4) return false;
  if (bolt.y < box.y0 - 4 || bolt.y > box.y1 + 4) return false;
  applyHit(target, TUNE.special.damage, 'bolt', events, bolt.owner);
  events.push({ type: 'hitstop', frames: TUNE.hitstopHeavy });
  return true;
}

// Keep two bodies from standing inside each other. Called once per frame
// by the bout, after both fighters stepped.
export function separate(a, b) {
  const minGap = TUNE.fighterWidth - 6;
  const dx = b.x - a.x;
  if (Math.abs(dx) >= minGap) return;
  if (a.y < TUNE.floorY - 40 || b.y < TUNE.floorY - 40) return;
  const push = (minGap - Math.abs(dx)) / 2;
  const dir = dx >= 0 ? 1 : -1;
  a.x = Math.max(TUNE.leftWall, Math.min(TUNE.rightWall, a.x - push * dir));
  b.x = Math.max(TUNE.leftWall, Math.min(TUNE.rightWall, b.x + push * dir));
}
