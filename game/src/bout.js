// The bout: everything around one fight. Rounds, the 60-second timer,
// projectiles and their mid-air clash, sparks, floating damage numbers,
// hitstop and screen shake. Still DOM-free — the browser only reads this
// state to draw it and plays the sounds it reports.

import { TUNE, FIGHTERS } from './tune.js';
import { makeFighter, stepFighter, separate, strikeBolt, hurtbox } from './fighter.js';
import { makeRng } from './rng.js';

export function makeBout(seed) {
  const rng = makeRng(seed);
  const bout = {
    rng,
    fighters: [
      makeFighter(FIGHTERS.ara, 300, 1),
      makeFighter(FIGHTERS.tirta, 660, -1),
    ],
    bolts: [],
    sparks: [],
    floats: [],
    phase: 'intro',
    phaseT: 0,
    round: 1,
    timerFrames: TUNE.roundSeconds * 60,
    roundWinner: null,
    matchWinner: null,
    banner: '',
    hitstop: 0,
    shake: 0,
    frame: 0,
  };
  return bout;
}

export function startRound(bout) {
  const [a, b] = bout.fighters;
  a.x = 300; b.x = 660;
  for (const f of bout.fighters) {
    f.y = TUNE.floorY;
    f.vx = 0; f.vy = 0;
    f.onGround = true;
    f.hp = TUNE.maxHealth;
    f.meter = 0;
    f.state = 'idle';
    f.attack = null;
    f.stun = 0;
    f.dashT = 0;
    f.cooldown = 0;
    f.blocking = false;
    f.flash = 0;
    f.koT = 0;
  }
  bout.fighters[0].facing = 1;
  bout.fighters[1].facing = -1;
  bout.bolts = [];
  bout.timerFrames = TUNE.roundSeconds * 60;
  bout.phase = 'intro';
  bout.phaseT = 0;
  bout.roundWinner = null;
  bout.banner = `ROUND ${bout.round}`;
}

export function resetMatch(bout) {
  for (const f of bout.fighters) f.wins = 0;
  bout.round = 1;
  bout.matchWinner = null;
  bout.sparks = [];
  bout.floats = [];
  startRound(bout);
}

function burst(bout, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = bout.rng.range(0, Math.PI * 2);
    const v = bout.rng.range(speed * 0.3, speed);
    bout.sparks.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 1,
      life: bout.rng.int(10, 22),
      maxLife: 22,
      color,
      size: bout.rng.range(2, 5),
    });
  }
}

function floatText(bout, x, y, text, color) {
  bout.floats.push({ x, y, text, color, life: 42 });
}

function handleFighterEvents(bout, events, fx) {
  for (const ev of events) {
    const [a, b] = bout.fighters;
    if (ev.type === 'hit') {
      const midX = (ev.attacker.x + ev.target.x) / 2;
      const midY = ev.target.y - 62;
      burst(bout, midX, midY, ev.attacker.def.accent, ev.kind === 'jab' ? 8 : 14, 5);
      floatText(bout, midX, midY - 18, `-${ev.damage}`, '#ffffff');
      bout.shake = ev.kind === 'jab' ? 3 : 6;
      fx.push({ sound: ev.kind === 'jab' ? 'jab' : ev.kind === 'sweep' ? 'sweep' : 'kick' });
      fx.push({ sound: 'hurt' });
    } else if (ev.type === 'blocked') {
      const midX = (ev.target.x + (ev.target.x < 480 ? 26 : -26));
      const midY = ev.target.y - 58;
      burst(bout, midX, midY, '#9fd8ff', 7, 3.5);
      floatText(bout, midX, midY - 16, 'BLOCK', '#9fd8ff');
      fx.push({ sound: 'block' });
    } else if (ev.type === 'ko') {
      burst(bout, ev.target.x, ev.target.y - 60, '#ffd23d', 26, 7);
      bout.shake = 10;
      fx.push({ sound: 'ko' });
    } else if (ev.type === 'bolt') {
      bout.bolts.push({
        x: ev.x, y: ev.y, vx: ev.vx,
        owner: ev.owner, r: TUNE.special.boltRadius, life: 0,
      });
      fx.push({ sound: 'bolt' });
    } else if (ev.type === 'cast') {
      burst(bout, ev.fighter.x + ev.fighter.facing * 40, ev.fighter.y - 68, ev.fighter.def.bolt, 6, 3);
    } else if (ev.type === 'jump') {
      fx.push({ sound: 'jump' });
    } else if (ev.type === 'dash') {
      fx.push({ sound: 'dash' });
    } else if (ev.type === 'hitstop') {
      bout.hitstop = Math.max(bout.hitstop, ev.frames);
    }
  }
}

function stepBolts(bout, fx) {
  // Opposing bolts cancel each other mid-air.
  for (let i = 0; i < bout.bolts.length; i++) {
    for (let j = i + 1; j < bout.bolts.length; j++) {
      const p = bout.bolts[i];
      const q = bout.bolts[j];
      if (p.owner === q.owner) continue;
      if (Math.abs(p.x - q.x) < 26 && Math.abs(p.y - q.y) < 30) {
        burst(bout, (p.x + q.x) / 2, (p.y + q.y) / 2, '#ffffff', 16, 5);
        burst(bout, (p.x + q.x) / 2, (p.y + q.y) / 2, '#ffd23d', 10, 4);
        floatText(bout, (p.x + q.x) / 2, (p.y + q.y) / 2 - 20, 'CLASH!', '#ffd23d');
        bout.shake = Math.max(bout.shake, 5);
        fx.push({ sound: 'clash' });
        p.dead = true;
        q.dead = true;
      }
    }
  }
  for (const bolt of bout.bolts) {
    if (bolt.dead) continue;
    bolt.x += bolt.vx;
    bolt.life += 1;
    bolt.trail = bolt.trail || [];
    bolt.trail.push({ x: bolt.x, y: bolt.y });
    if (bolt.trail.length > 7) bolt.trail.shift();
    const foe = bout.fighters.find((f) => f !== bolt.owner);
    const events = [];
    if (strikeBolt(bolt, foe, events)) {
      burst(bout, bolt.x, bolt.y - 10, bolt.owner.def.bolt, 14, 5);
      handleFighterEvents(bout, events, fx);
      bolt.dead = true;
    }
    if (bolt.x < 20 || bolt.x > TUNE.viewWidth - 20 || bolt.life > 420) bolt.dead = true;
  }
  bout.bolts = bout.bolts.filter((bolt) => !bolt.dead);
}

function stepParticles(bout) {
  for (const s of bout.sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.18;
    s.life -= 1;
  }
  bout.sparks = bout.sparks.filter((s) => s.life > 0);
  for (const fl of bout.floats) {
    fl.y -= 0.7;
    fl.life -= 1;
  }
  bout.floats = bout.floats.filter((fl) => fl.life > 0);
  if (bout.shake > 0) bout.shake = Math.max(0, bout.shake - 1);
}

function endRound(bout, winner, banner, fx) {
  bout.roundWinner = winner;
  bout.banner = banner;
  bout.phase = 'roundEnd';
  bout.phaseT = 0;
  if (winner) {
    winner.wins += 1;
    winner.state = 'win';
    if (winner.wins >= TUNE.roundsToWin) {
      bout.matchWinner = winner;
    }
  }
  void fx;
}

// One 60fps step. Returns presentation effects for the frame:
// [{ sound: 'jab' | 'kick' | ... }] — the boot plays them.
export function stepBout(bout, inputA, inputB) {
  const fx = [];
  bout.frame += 1;
  if (bout.hitstop > 0) {
    bout.hitstop -= 1;
    return fx;
  }
  if (bout.phase === 'intro') {
    bout.phaseT += 1;
    if (bout.phaseT === 1) fx.push({ sound: 'roundStart' });
    if (bout.phaseT >= TUNE.introFrames) {
      bout.phase = 'fight';
      bout.phaseT = 0;
      bout.banner = 'FIGHT!';
    }
    stepParticles(bout);
    return fx;
  }
  if (bout.phase === 'roundEnd') {
    bout.phaseT += 1;
    stepParticles(bout);
    if (bout.phaseT >= TUNE.roundEndFrames) {
      if (bout.matchWinner) {
        bout.phase = 'matchEnd';
        bout.phaseT = 0;
        bout.banner = `${bout.matchWinner.def.name} WINS!`;
        fx.push({ sound: 'win' });
      } else {
        if (bout.roundWinner) bout.round += 1;
        startRound(bout);
      }
    }
    return fx;
  }
  if (bout.phase === 'matchEnd') {
    bout.phaseT += 1;
    stepParticles(bout);
    return fx;
  }

  // Fight phase.
  if (bout.timerFrames > 0) bout.timerFrames -= 1;
  const [a, b] = bout.fighters;
  const eventsA = [];
  const eventsB = [];
  stepFighter(a, b, inputA, eventsA);
  stepFighter(b, a, inputB, eventsB);
  separate(a, b);
  handleFighterEvents(bout, eventsA, fx);
  handleFighterEvents(bout, eventsB, fx);
  stepBolts(bout, fx);
  stepParticles(bout);

  if (a.hp <= 0 && b.hp <= 0) {
    endRound(bout, null, 'DOUBLE K.O.!', fx);
  } else if (a.hp <= 0) {
    endRound(bout, b, 'K.O.!', fx);
  } else if (b.hp <= 0) {
    endRound(bout, a, 'K.O.!', fx);
  } else if (bout.timerFrames <= 0) {
    if (a.hp === b.hp) endRound(bout, null, 'DRAW!', fx);
    else if (a.hp > b.hp) endRound(bout, a, 'TIME UP!', fx);
    else endRound(bout, b, 'TIME UP!', fx);
  }
  return fx;
}

export function timerSeconds(bout) {
  return Math.max(0, Math.ceil(bout.timerFrames / 60));
}

export { hurtbox };
