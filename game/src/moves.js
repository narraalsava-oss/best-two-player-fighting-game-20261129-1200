// Move data: every attack's timing and reach. Frames are 1/60 s. The three shared
// moves differ in reach and recovery on purpose — the jab is fast and short, the kick
// is slow and long, and each fighter's special reaches further still in its own way.
//   range: how far the hitbox extends in front of the fighter, in pixels.
//   yOff:  the hitbox centre's height above the fighter's feet.
//   height: the hitbox's vertical size.
//   knockback: horizontal speed given to the victim, px/frame.
//   hitstop: frames both fighters freeze when the hit lands.
//   blockstun / hitstun: frames the victim cannot act after a blocked / clean hit.
export const MOVES = {
  jab: {
    name: 'Ember Jab',
    startup: 4, active: 3, recovery: 7,
    damage: 5, range: 82, height: 46, yOff: 98,
    knockback: 3.2, hitstun: 11, blockstun: 8, hitstop: 4, push: 2.2,
  },
  kick: {
    name: 'Heavy Kick',
    startup: 11, active: 4, recovery: 16,
    damage: 11, range: 122, height: 40, yOff: 72,
    knockback: 7.0, hitstun: 17, blockstun: 12, hitstop: 6, push: 5.0,
  },
  airJab: {
    name: 'Dive Jab',
    startup: 3, active: 4, recovery: 9,
    damage: 5, range: 80, height: 60, yOff: 62,
    knockback: 3.0, hitstun: 11, blockstun: 8, hitstop: 4, push: 2.0,
  },
};

// Ember's special: a lunging dash strike. Fast to close distance, long recovery if it
// whiffs, so it is a commitment.
export const EMBER_SPECIAL = {
  name: 'Cinder Dash',
  startup: 8, active: 12, recovery: 14,
  damage: 12, range: 96, height: 70, yOff: 88,
  knockback: 9.0, hitstun: 19, blockstun: 12, hitstop: 5, push: 6.0,
  dashSpeed: 13.5, cooldown: 150,
};

// Tide's special: a slow wave projectile that crosses the whole arena. It can be
// blocked, and it vanishes on the first thing it touches.
export const TIDE_SPECIAL = {
  name: 'Surge Wave',
  startup: 12, active: 1, recovery: 10,
  damage: 8, range: 0, height: 0, yOff: 0,
  knockback: 5.0, hitstun: 15, blockstun: 10, hitstop: 4, push: 3.0,
  cooldown: 150,
  projectileSpeed: 7.2,
  projectileW: 54,
  projectileH: 66,
};

export const SPECIAL_COOLDOWN = 150; // frames (2.5 s) shared by both specials
