// Rule-based CPU opponent for Cinder Clash. No learning, no search: a
// small set of readable rules with a reaction delay, so it feels like a
// sparring partner instead of a frame-perfect machine.
//
// The brain decides an action, holds its movement for a few frames, then
// decides again. Attack presses fire on the decision frame only.

import { blankInput } from './pad.js';
import { TUNE } from './tune.js';

export function makeCpu(rng) {
  return {
    rng,
    wait: 0,
    held: blankInput(),

    think(me, foe, bolts) {
      if (me.state === 'ko' || me.stun > 0 || me.attack) {
        return blankInput();
      }
      if (this.wait > 0) {
        this.wait -= 1;
        return { ...this.held };
      }

      const input = blankInput();
      const gap = Math.abs(foe.x - me.x);
      const towardMe = foe.x > me.x ? 'right' : 'left';
      const awayFromFoe = foe.x > me.x ? 'left' : 'right';

      // A fireball is coming: jump it, block it, or eat it.
      const incoming = bolts.find((bolt) => {
        if (bolt.owner === me) return false;
        if (bolt.vx > 0) return bolt.x < me.x && me.x - bolt.x < 300;
        return bolt.x > me.x && bolt.x - me.x < 300;
      });
      if (incoming && me.onGround) {
        const roll = this.rng.next();
        if (roll < 0.5) {
          input.up = true;
          input[towardMe] = true;
          this.held = blankInput();
          this.wait = this.rng.int(14, 26);
          return input;
        }
        if (roll < 0.8) {
          input[awayFromFoe] = true;
          this.held = { ...blankInput(), [awayFromFoe]: true };
          this.wait = this.rng.int(10, 20);
          return input;
        }
      }

      // The foe is swinging at close range: sometimes stand your ground
      // behind a block instead of trading.
      if (foe.attack && gap < 130 && this.rng.chance(0.4)) {
        input[awayFromFoe] = true;
        this.held = { ...blankInput(), [awayFromFoe]: true };
        this.wait = this.rng.int(10, 18);
        return input;
      }

      // Fire the special from mid-range when the meter and the cooldown
      // allow it, but not every time — a predictable CPU is a dead one.
      if (me.meter >= TUNE.special.cost && me.cooldown <= 0 && gap > 210 && this.rng.chance(0.5)) {
        input.special = true;
        this.held = blankInput();
        this.wait = this.rng.int(20, 40);
        return input;
      }

      // In range: pick a strike. Kicks reach further, sweeps catch a
      // croucher, jabs are the safe poke.
      if (gap <= TUNE.kick.reach + 26) {
        const roll = this.rng.next();
        if (roll < 0.42) input.jab = true;
        else if (roll < 0.78) input.kick = true;
        else input.sweep = true;
        this.held = blankInput();
        this.wait = this.rng.int(16, 34);
        return input;
      }

      // Too far: close the distance, sometimes with a dash or a jump-in.
      input[towardMe] = true;
      if (gap > 300 && this.rng.chance(0.16)) {
        input.dashLeft = towardMe === 'left';
        input.dashRight = towardMe === 'right';
      } else if (gap > 190 && gap < 320 && this.rng.chance(0.12)) {
        input.up = true;
      }
      this.held = { ...blankInput(), [towardMe]: true };
      this.wait = this.rng.int(8, 20);
      return input;
    },
  };
}
