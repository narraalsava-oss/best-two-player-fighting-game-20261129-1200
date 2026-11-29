// One fighter: its state machine, physics and attacks. A fighter is always in exactly
// one state: idle, walk, jump, crouch, block, attack, hitstun, blockstun, ko or win.
// Attacks are data (moves.js); this file runs them. Hit resolution lives in match.js.
import { FIELD, FIGHTER } from './config.js';
import { MOVES, EMBER_SPECIAL, TIDE_SPECIAL } from './moves.js';

export function createFighter(id, kind, x) {
  const f = {
    id, kind,
    name: kind === 'ember' ? 'EMBER' : 'TIDE',
    x, y: FIELD.groundY, vx: 0, vy: 0,
    facing: id === 0 ? 1 : -1,
    onGround: true,
    hp: 100, wins: 0,
    state: 'idle', stateT: 0,
    move: null, moveT: 0, moveHit: false,
    specialCooldown: 0,
    flash: 0,
    walkPhase: 0,
  };
  return f;
}

export function resetFighter(f, x, facing) {
  f.x = x; f.y = FIELD.groundY; f.vx = 0; f.vy = 0;
  f.facing = facing; f.onGround = true;
  f.hp = 100;
  f.state = 'idle'; f.stateT = 0;
  f.move = null; f.moveT = 0; f.moveHit = false;
  f.specialCooldown = 0; f.flash = 0;
}

/** The hurtbox: the area an attack must overlap to hit. Crouching is a smaller target. */
export function hurtbox(f) {
  const h = f.state === 'crouch' || f.state === 'block' ? FIGHTER.crouchHeight : FIGHTER.height;
  const w = FIGHTER.width;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}

/** The attack's hitbox this frame, or null when no active frames are running. */
export function attackHitbox(f) {
  if (f.state !== 'attack' || !f.move) return null;
  const m = f.move;
  if (f.moveT < m.startup || f.moveT >= m.startup + m.active) return null;
  const front = f.x + (f.facing * FIGHTER.width) / 2;
  const x = f.facing === 1 ? front : front - m.range;
  return { x, y: f.y - m.yOff - m.height / 2, w: m.range, h: m.height };
}

/** Whether the victim is blocking against this attacker right now. */
export function isBlocking(victim, victimInput, attacker) {
  if (!victim.onGround) return false;
  if (victim.state === 'hitstun' || victim.state === 'blockstun' || victim.state === 'attack' || victim.state === 'ko') return false;
  if (victim.state === 'crouch' || victim.state === 'block') return true;
  // Holding away from the opponent blocks.
  const away = victim.x < attacker.x ? victimInput.left : victimInput.right;
  return !!away;
}

function startMove(f, move) {
  f.state = 'attack';
  f.stateT = 0;
  f.move = move;
  f.moveT = 0;
  f.moveHit = false;
  f.vx = 0;
}

function applyHit(f, move, attacker, events) {
  // Called by match.js when this fighter is hit cleanly.
  f.hp = Math.max(0, f.hp - move.damage);
  f.flash = 6;
  f.state = 'hitstun';
  f.stateT = 0;
  f.move = null;
  f.vx = move.knockback * attacker.facing;
  if (f.hp <= 0) {
    f.state = 'ko';
    f.stateT = 0;
    f.vy = -6;
    f.onGround = false;
    events.push({ type: 'ko', victim: f, attacker });
  }
}

function applyBlock(f, move, attacker, events) {
  f.hp = Math.max(0, f.hp - 1); // chip damage
  f.flash = 3;
  f.state = 'blockstun';
  f.stateT = 0;
  f.move = null;
  f.vx = move.push * 0.6 * attacker.facing;
  events.push({ type: 'block', victim: f, attacker, move });
  if (f.hp <= 0) {
    f.state = 'ko';
    f.stateT = 0;
    f.vy = -6;
    f.onGround = false;
    events.push({ type: 'ko', victim: f, attacker });
  }
}

/**
 * Advance one fighter one fixed step. `events` collects what happened (jump, land,
 * attack start, special cast, hit, block, ko) for sound, particles and shake.
 */
export function updateFighter(f, input, opponent, events) {
  if (f.flash > 0) f.flash -= 1;
  if (f.specialCooldown > 0) f.specialCooldown -= 1;
  f.stateT += 1;

  if (f.state === 'ko' || f.state === 'win') {
    // A downed fighter only falls and stays down.
    f.vx *= 0.8;
  } else if (f.state === 'hitstun') {
    f.vx *= 0.86;
    if (f.stateT >= f.hitstunFrames) {
      f.state = 'idle';
      f.stateT = 0;
      f.vx = 0;
    }
  } else if (f.state === 'blockstun') {
    f.vx *= 0.8;
    if (f.stateT >= f.blockstunFrames) {
      f.state = 'idle';
      f.stateT = 0;
      f.vx = 0;
    }
  } else if (f.state === 'attack') {
    f.moveT += 1;
    const m = f.move;
    // Ember's dash carries her forward through the active frames.
    if (m === EMBER_SPECIAL && f.moveT >= m.startup && f.moveT < m.startup + m.active) {
      f.vx = m.dashSpeed * f.facing;
    }
    // Tide's wave leaves on the first active frame.
    if (m === TIDE_SPECIAL && f.moveT === m.startup) {
      events.push({ type: 'projectile', owner: f });
    }
    if (f.moveT >= m.startup + m.active + m.recovery) {
      f.state = 'idle';
      f.stateT = 0;
      f.move = null;
      f.vx = 0;
    }
  } else {
    // Neutral states: face the opponent, then read movement and attacks.
    if (f.onGround && opponent) {
      const want = opponent.x >= f.x ? 1 : -1;
      if (want !== 0) f.facing = want;
    }
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (f.onGround && input.down) {
      f.state = 'crouch';
      f.vx = 0;
    } else if (dir !== 0) {
      // Moving away from the opponent reads as a guard: slow retreat, block pose.
      const awayDir = opponent && ((f.x < opponent.x && dir === -1) || (f.x > opponent.x && dir === 1));
      if (f.onGround && awayDir) {
        f.state = 'block';
        f.vx = dir * FIGHTER.walkSpeed * 0.55;
      } else {
        f.state = f.onGround ? 'walk' : 'jump';
        f.vx = dir * (f.onGround ? FIGHTER.walkSpeed : FIGHTER.airSpeed);
        if (f.onGround) f.walkPhase += 0.28;
      }
    } else if (f.onGround) {
      f.state = 'idle';
      f.vx = 0;
    } else {
      f.state = 'jump';
    }
    if (f.onGround && input.jumpPressed) {
      f.vy = FIGHTER.jumpVel;
      f.onGround = false;
      f.state = 'jump';
      events.push({ type: 'jump', fighter: f });
    }
    // Attacks (only from neutral ground states, or an air jab while jumping).
    if (input.jab) {
      if (f.onGround) startMove(f, MOVES.jab);
      else startMove(f, MOVES.airJab);
      events.push({ type: 'attack', fighter: f, move: f.move });
    } else if (input.kick && f.onGround) {
      startMove(f, MOVES.kick);
      events.push({ type: 'attack', fighter: f, move: f.move });
    } else if (input.special && f.onGround && f.specialCooldown <= 0) {
      const special = f.kind === 'ember' ? EMBER_SPECIAL : TIDE_SPECIAL;
      startMove(f, special);
      f.specialCooldown = special.cooldown;
      events.push({ type: 'special', fighter: f, move: special });
    }
  }

  // Physics: gravity, ground, arena bounds.
  const wasAir = !f.onGround;
  f.vy = Math.min(f.vy + FIGHTER.gravity, FIGHTER.maxFall);
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= FIELD.groundY) {
    f.y = FIELD.groundY;
    f.vy = 0;
    if (wasAir) {
      f.onGround = true;
      if (f.state === 'attack' && f.move === MOVES.airJab) {
        f.state = 'idle';
        f.stateT = 0;
        f.move = null;
      } else if (f.state === 'jump') {
        f.state = 'idle';
        f.stateT = 0;
      }
      if (f.state !== 'ko') events.push({ type: 'land', fighter: f });
    }
  }
  const half = FIGHTER.width / 2;
  if (f.x < FIELD.minX + half) f.x = FIELD.minX + half;
  if (f.x > FIELD.maxX - half) f.x = FIELD.maxX - half;
}

// Re-exported for match.js: the hit/block appliers set the stun durations the
// fighter's update reads back.
export function hitFighter(victim, move, attacker, events) {
  victim.hitstunFrames = move.hitstun;
  applyHit(victim, move, attacker, events);
}

export function blockFighter(victim, move, attacker, events) {
  victim.blockstunFrames = move.blockstun;
  applyBlock(victim, move, attacker, events);
}
