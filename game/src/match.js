// The match: two fighters, projectiles, the round timer and the round flow.
// Phases: intro (fighters square up) -> fight -> roundEnd (KO / time up) ->
// intro again or matchEnd (a fighter has taken the match).
import { FIELD, FIGHTER, MATCH } from './config.js';
import { TIDE_SPECIAL } from './moves.js';
import { createFighter, resetFighter, updateFighter, hurtbox, attackHitbox, isBlocking, hitFighter, blockFighter } from './fighter.js';
import { createParticles } from './particles.js';

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createMatch(rng) {
  const m = {
    rng,
    fighters: [createFighter(0, 'ember', 430), createFighter(1, 'tide', 850)],
    projectiles: [],
    particles: createParticles(rng),
    phase: 'intro',
    phaseT: 0,
    round: 1,
    timerFrames: MATCH.roundTime * 60,
    hitstop: 0,
    shake: 0,
    koBanner: null, // 'KO' | 'TIME UP' | null
    winner: null, // the fighter who won the match
    roundWinner: null,
    ambientT: 0,
  };
  return m;
}

export function resetRound(m) {
  const [f1, f2] = m.fighters;
  resetFighter(f1, 430, 1);
  resetFighter(f2, 850, -1);
  m.projectiles = [];
  m.particles.clear();
  m.phase = 'intro';
  m.phaseT = 0;
  m.timerFrames = MATCH.roundTime * 60;
  m.hitstop = 0;
  m.shake = 0;
  m.koBanner = null;
  m.roundWinner = null;
}

function resolveAttack(m, attacker, victim, victimInput, events) {
  if (victim.state === 'ko') return;
  const box = attackHitbox(attacker);
  if (!box || attacker.moveHit) return;
  if (!boxesOverlap(box, hurtbox(victim))) return;
  attacker.moveHit = true;
  const move = attacker.move;
  if (isBlocking(victim, victimInput, attacker)) {
    blockFighter(victim, move, attacker, events);
    attacker.vx = -move.push * 0.5 * attacker.facing;
    m.hitstop = Math.max(m.hitstop, 2);
    events.push({ type: 'blockSpark', x: box.x + (attacker.facing === 1 ? box.w : 0), y: box.y + box.h / 2 });
  } else {
    hitFighter(victim, move, attacker, events);
    attacker.vx = -move.push * 0.4 * attacker.facing;
    m.hitstop = Math.max(m.hitstop, move.hitstop);
    m.shake = Math.max(m.shake, move.damage >= 11 ? 9 : 5);
    events.push({ type: 'hitSpark', x: box.x + (attacker.facing === 1 ? box.w : 0), y: box.y + box.h / 2, big: move.damage >= 11 });
  }
}

function resolveProjectile(m, proj, victim, victimInput, events) {
  if (victim.state === 'ko') return false;
  if (!boxesOverlap(proj, hurtbox(victim))) return false;
  const move = TIDE_SPECIAL;
  if (isBlocking(victim, victimInput, proj.owner)) {
    blockFighter(victim, move, proj.owner, events);
    m.hitstop = Math.max(m.hitstop, 2);
    events.push({ type: 'blockSpark', x: proj.x + (proj.vx > 0 ? proj.w : 0), y: proj.y + proj.h / 2 });
  } else {
    hitFighter(victim, move, proj.owner, events);
    m.hitstop = Math.max(m.hitstop, move.hitstop);
    m.shake = Math.max(m.shake, 6);
    events.push({ type: 'hitSpark', x: proj.x + (proj.vx > 0 ? proj.w : 0), y: proj.y + proj.h / 2, big: false });
  }
  return true;
}

function separateFighters(m) {
  const [f1, f2] = m.fighters;
  if (!f1.onGround || !f2.onGround) return;
  if (f1.state === 'ko' || f2.state === 'ko') return;
  const a = hurtbox(f1);
  const b = hurtbox(f2);
  const overlap = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  if (overlap > 0 && Math.abs(f1.y - f2.y) < 60) {
    const push = overlap / 2 + 0.5;
    if (f1.x < f2.x) { f1.x -= push; f2.x += push; }
    else { f1.x += push; f2.x -= push; }
    const half = FIGHTER.width / 2;
    f1.x = Math.max(FIELD.minX + half, Math.min(FIELD.maxX - half, f1.x));
    f2.x = Math.max(FIELD.minX + half, Math.min(FIELD.maxX - half, f2.x));
  }
}

function endRound(m, winner, reason, events) {
  m.roundWinner = winner;
  m.koBanner = reason;
  m.phase = 'roundEnd';
  m.phaseT = 0;
  if (winner) {
    winner.wins += 1;
    if (winner.wins >= MATCH.roundsToWin) {
      winner.state = 'win';
      winner.stateT = 0;
      m.winner = winner;
    }
  }
  events.push({ type: 'roundEnd', winner, reason });
}

/** Advance the match one fixed 1/60 s step. Returns the events of this step. */
export function stepMatch(m, in1, in2) {
  const events = [];
  const [f1, f2] = m.fighters;
  m.ambientT += 1;

  // Hit-stop freezes the fighters (not the particles) for a few frames.
  if (m.hitstop > 0) {
    m.hitstop -= 1;
    m.particles.update();
    return events;
  }
  if (m.shake > 0) m.shake = Math.max(0, m.shake - 0.9);

  // Ambient motes: embers off Ember, droplets off Tide.
  if (m.ambientT % 9 === 0) {
    m.particles.mote(f1.x + (m.rng() - 0.5) * 40, f1.y - 130, '#ff9a3c', true);
    m.particles.mote(f2.x + (m.rng() - 0.5) * 40, f2.y - 120, '#7fe3ff', false);
  }

  if (m.phase === 'intro') {
    m.phaseT += 1;
    updateFighter(f1, { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false, jumpPressed: false, blockHeld: false }, f2, events);
    updateFighter(f2, { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false, jumpPressed: false, blockHeld: false }, f1, events);
    separateFighters(m);
    if (m.phaseT >= MATCH.introFrames) {
      m.phase = 'fight';
      m.phaseT = 0;
      events.push({ type: 'fight' });
    }
  } else if (m.phase === 'fight') {
    m.phaseT += 1;
    updateFighter(f1, in1, f2, events);
    updateFighter(f2, in2, f1, events);
    resolveAttack(m, f1, f2, in2, events);
    resolveAttack(m, f2, f1, in1, events);

    // Projectiles: spawn, move, collide, expire.
    for (let i = m.projectiles.length - 1; i >= 0; i -= 1) {
      const p = m.projectiles[i];
      p.x += p.vx;
      p.trailT = (p.trailT || 0) + 1;
      if (p.trailT % 3 === 0) m.particles.mote(p.x + p.w / 2, p.y + p.h / 2, '#7fe3ff', false);
      const victim = p.owner === f1 ? f2 : f1;
      const victimInput = p.owner === f1 ? in2 : in1;
      let gone = false;
      if (resolveProjectile(m, p, victim, victimInput, events)) gone = true;
      if (!gone && (p.x < -80 || p.x > FIELD.width + 80)) gone = true;
      if (gone) m.projectiles.splice(i, 1);
    }

    separateFighters(m);
    m.particles.update();

    // A KO ends the round after the fall has had a moment to read.
    if (f1.state === 'ko' || f2.state === 'ko') {
      const winner = f1.state === 'ko' ? f2 : f1;
      if (m.phaseT > 0 && !m.koBanner) {
        m.koBanner = 'KO';
        events.push({ type: 'ko' });
        m.shake = 14;
        const loser = f1.state === 'ko' ? f1 : f2;
        m.particles.koBurst(loser.x, loser.y - 90);
      }
      // Wait for the KO banner to land before closing the round.
      if (m.phaseT >= 0 && m.koBanner) {
        // Count the KO hold in fight phase so the banner shows over the fight.
        m.koHold = (m.koHold || 0) + 1;
        if (m.koHold >= 55) {
          m.koHold = 0;
          endRound(m, winner, 'KO', events);
        }
      }
    } else {
      m.koHold = 0;
      m.timerFrames -= 1;
      if (m.timerFrames <= 0) {
        m.timerFrames = 0;
        const winner = f1.hp === f2.hp ? null : f1.hp > f2.hp ? f1 : f2;
        endRound(m, winner, 'TIME UP', events);
      }
    }
  } else if (m.phase === 'roundEnd') {
    m.phaseT += 1;
    m.particles.update();
    if (m.shake > 0) m.shake = Math.max(0, m.shake - 0.9);
    if (m.phaseT >= MATCH.roundEndFrames) {
      if (m.winner) {
        m.phase = 'matchEnd';
        m.phaseT = 0;
        events.push({ type: 'matchEnd', winner: m.winner });
      } else {
        m.round += 1;
        resetRound(m);
      }
    }
  } else if (m.phase === 'matchEnd') {
    m.phaseT += 1;
    m.particles.update();
  }

  // Turn fighter events into particle/sound events the main loop consumes.
  for (const e of events) {
    if (e.type === 'hitSpark') {
      m.particles.burst(e.x, e.y, '#ffe066', e.big ? 22 : 14, e.big ? 7 : 5);
      m.particles.star(e.x, e.y, e.big ? 34 : 24, e.big ? '#ff9a3d' : '#ffd166');
    } else if (e.type === 'blockSpark') {
      m.particles.blockSpark(e.x, e.y, '#9fd8ff');
      m.particles.star(e.x, e.y, 20, '#7fd4ff');
    } else if (e.type === 'land') {
      m.particles.dust(e.fighter.x, e.fighter.y, 4);
    } else if (e.type === 'projectile') {
      const o = e.owner;
      const front = o.x + (o.facing * FIGHTER.width) / 2;
      m.projectiles.push({
        x: o.facing === 1 ? front : front - TIDE_SPECIAL.projectileW,
        y: o.y - 118,
        w: TIDE_SPECIAL.projectileW,
        h: TIDE_SPECIAL.projectileH,
        vx: TIDE_SPECIAL.projectileSpeed * o.facing,
        owner: o,
        trailT: 0,
      });
    }
  }

  return events;
}
