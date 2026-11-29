// Cinder Clash — tuning table. Every number the fight runs on lives here,
// so a balance pass touches one file and nothing else.

export const TUNE = {
  // Stage and canvas.
  viewWidth: 960,
  viewHeight: 540,
  floorY: 468,
  leftWall: 52,
  rightWall: 908,
  gravity: 0.85,
  walkSpeed: 3.1,
  dashSpeed: 8.4,
  dashFrames: 13,
  jumpSpeed: 13.5,

  // Fighters.
  maxHealth: 100,
  maxMeter: 100,
  roundSeconds: 60,
  roundsToWin: 2,
  fighterWidth: 46,
  fighterHeight: 96,
  crouchHeight: 62,

  // Frame data: [startup, active, recovery] in 60fps frames.
  jab: { damage: 6, reach: 58, startup: 4, active: 3, recovery: 8, push: 2.2, meter: 7 },
  kick: { damage: 10, reach: 88, startup: 8, active: 4, recovery: 14, push: 4.5, meter: 9 },
  sweep: { damage: 8, reach: 76, startup: 7, active: 4, recovery: 16, push: 3.4, meter: 8 },
  airKick: { damage: 10, reach: 82, startup: 5, active: 6, recovery: 10, push: 4.0, meter: 9 },
  special: { damage: 13, cost: 25, cooldownFrames: 150, boltSpeed: 7.2, boltRadius: 13, meter: 0, startup: 6, active: 2, recovery: 16 },

  // Reactions to being hit.
  chipDamage: 1,
  blockstunFrames: 9,
  hitstunJab: 11,
  hitstunKick: 15,
  hitstunSweep: 17,
  hitstunBolt: 16,
  meterOnTakingHit: 4,
  hitstopLight: 3,
  hitstopHeavy: 6,

  // Round flow, in frames.
  introFrames: 100,
  roundEndFrames: 130,
  matchEndFrames: 400,
};

// Fighter identity: everything that makes Ara and Tirta look and feel
// different, kept as data so the fighter code never hard-codes a palette.
export const FIGHTERS = {
  ara: {
    id: 'ara',
    name: 'ARA',
    epithet: 'Ember Brawler',
    taunt: 'Burn bright, fall fast!',
    skin: '#f2b98a',
    skinShade: '#d99a63',
    gi: '#e8542f',
    giDark: '#a83216',
    trim: '#ffc23d',
    hair: '#ff7a1a',
    hairTip: '#ffd23d',
    bolt: '#ff8c2e',
    boltCore: '#ffe9a8',
    accent: '#ff6b35',
  },
  tirta: {
    id: 'tirta',
    name: 'TIRTA',
    epithet: 'Tide Brawler',
    taunt: 'The tide always returns.',
    skin: '#e8b48f',
    skinShade: '#c98f66',
    gi: '#1f7fd1',
    giDark: '#12507f',
    trim: '#7fe3ff',
    hair: '#1b6fd0',
    hairTip: '#8fe8ff',
    bolt: '#2fa8ff',
    boltCore: '#d6f4ff',
    accent: '#2fa8ff',
  },
};
