// Staged screenshot scenes behind ?shot=clash|special|block|ko. Each one plays the
// real match forward from a fresh round with scripted inputs (a deterministic
// director, no randomness beyond the match's seeded RNG), so the frame is what a
// real fight looks like and the same seed always gives the same frame. The loop
// stops the moment the scene's decisive beat is on screen: a heavy kick landing
// (hit spark + hit-stop), a wave crossing mid-arena, a blocked attack (block
// spark), or the KO banner over a downed fighter.
import { emptyInput } from './input.js';
import { stepMatch, resetRound } from './match.js';
import { SCREEN_PLAY } from './render.js';

function bothApproach(m) {
  const [f1, f2] = m.fighters;
  const in1 = emptyInput();
  const in2 = emptyInput();
  const dist = Math.abs(f2.x - f1.x);
  if (dist > 130) {
    in1.right = true;
    in2.left = true;
  }
  return { in1, in2, dist };
}

/** Run the match until `stop(events, tick)` is true, or `maxTicks` pass. */
function runUntil(m, maxTicks, drive, stop) {
  for (let tick = 0; tick < maxTicks; tick += 1) {
    const { in1, in2 } = drive(m, tick);
    const events = stepMatch(m, in1, in2);
    if (stop(events, tick)) return tick;
  }
  return maxTicks;
}

function stageClash(m) {
  resetRound(m);
  const d = { stage: 0, t: 0, jabbed: false, tideJabbed: false };
  runUntil(m, 60 * 12, (mm, tick) => {
    const base = bothApproach(mm);
    const [f1, f2] = mm.fighters;
    const idle1 = f1.state === 'idle' || f1.state === 'walk' || f1.state === 'block';
    const idle2 = f2.state === 'idle' || f2.state === 'walk' || f2.state === 'block';
    if (d.stage === 0 && base.dist <= 130) { d.stage = 1; d.t = tick; }
    if (d.stage === 1) {
      // Tide jabs first; Ember holds her guard.
      if (tick === d.t && idle2) base.in2.jab = true;
      base.in1.left = true;
      if (tick > d.t + 14) { d.stage = 2; d.t = tick; }
    } else if (d.stage === 2) {
      // Ember answers with a jab, Tide with one of her own.
      if (!d.jabbed && idle1) { base.in1.jab = true; d.jabbed = true; }
      if (!d.tideJabbed && tick >= d.t + 12 && idle2) { base.in2.jab = true; d.tideJabbed = true; }
      if (tick > d.t + 26) { d.stage = 3; d.t = tick; }
    } else if (d.stage === 3) {
      // Ember steps in and lands the heavy kick: the cover moment. She keeps
      // kicking until one lands clean, re-approaching if the knockback pushed
      // Tide out of range.
      if (idle1 && base.dist <= 150) base.in1.kick = true;
    }
    return base;
  }, (events) => events.some((e) => e.type === 'hitSpark' && e.big));
  return { screen: SCREEN_PLAY, cpu: false };
}

function stageSpecial(m) {
  resetRound(m);
  runUntil(m, 60 * 10, (mm) => {
    const base = bothApproach(mm);
    const [f1, f2] = mm.fighters;
    const dist = Math.abs(f2.x - f1.x);
    // Tide casts her wave from mid-range; Ember holds her guard as it crosses.
    if (dist < 430 && f2.specialCooldown <= 0 && (f2.state === 'idle' || f2.state === 'walk')) base.in2.special = true;
    base.in1.left = true;
    return base;
  }, () => {
    const p = m.projectiles[0];
    return !!p && p.x > 560 && p.x < 660;
  });
  return { screen: SCREEN_PLAY, cpu: false };
}

function stageBlock(m) {
  resetRound(m);
  runUntil(m, 60 * 10, (mm, tick) => {
    const base = bothApproach(mm);
    const [f1] = mm.fighters;
    const idle1 = f1.state === 'idle' || f1.state === 'walk';
    if (base.dist <= 130 && idle1 && tick % 40 < 2) base.in1.jab = true;
    // Tide holds her guard the whole time.
    base.in2.right = true;
    return base;
  }, (events) => events.some((e) => e.type === 'blockSpark'));
  return { screen: SCREEN_PLAY, cpu: false };
}

function stageKo(m) {
  resetRound(m);
  let koTick = -1;
  runUntil(m, 60 * 30, (mm, tick) => {
    const base = bothApproach(mm);
    const [f1, f2] = mm.fighters;
    const idle1 = f1.state === 'idle' || f1.state === 'walk';
    // Ember walks in and keeps landing heavy kicks; Tide stands her ground.
    if (base.dist <= 130 && idle1) base.in1.kick = true;
    if (f2.state === 'ko' && koTick < 0) koTick = tick;
    return base;
  }, (events, tick) => m.phase === 'roundEnd' && m.koBanner === 'KO' && tick > koTick + 18);
  return { screen: SCREEN_PLAY, cpu: false };
}

/**
 * Set the match to the named scene (clash, special, block or ko; any other name
 * is clash) and return the screen to draw over it.
 */
export function stageShot(name, match) {
  if (name === 'special') return stageSpecial(match);
  if (name === 'block') return stageBlock(match);
  if (name === 'ko') return stageKo(match);
  return stageClash(match);
}
