// A simple CPU opponent for the optional versus-CPU mode. It reads the same input
// shape a human produces, decides a new plan every few frames, and plays at a
// human-ish level: it walks in, pokes when close, blocks sometimes when the other
// fighter starts a move, and throws its special from range. It never reads the
// human's pressed keys, only the fighters' positions and states.
import { emptyInput } from './input.js';

export function createAI() {
  return { mode: 'approach', modeT: 0 };
}

export function aiInput(ai, self, opp, rng) {
  const input = emptyInput();
  const dist = Math.abs(opp.x - self.x);
  const toward = opp.x > self.x ? 'right' : 'left';
  const away = toward === 'right' ? 'left' : 'right';

  ai.modeT -= 1;
  if (ai.modeT <= 0) {
    const r = rng();
    const oppAttacking = opp.state === 'attack';
    if (oppAttacking && dist < 210 && r < 0.45) {
      ai.mode = 'block';
      ai.modeT = 14 + Math.floor(rng() * 16);
    } else if (dist > 250) {
      ai.mode = r < 0.8 ? 'approach' : 'special';
      ai.modeT = ai.mode === 'approach' ? 20 + Math.floor(rng() * 22) : 8;
    } else if (dist < 95) {
      const a = rng();
      if (a < 0.5) { ai.mode = 'jab'; ai.modeT = 8; }
      else if (a < 0.8) { ai.mode = 'kick'; ai.modeT = 8; }
      else { ai.mode = 'special'; ai.modeT = 8; }
    } else if (dist < 175) {
      const a = rng();
      if (a < 0.45) { ai.mode = 'kick'; ai.modeT = 8; }
      else if (a < 0.7) { ai.mode = 'approach'; ai.modeT = 14; }
      else { ai.mode = 'special'; ai.modeT = 8; }
    } else {
      const a = rng();
      if (a < 0.55) { ai.mode = 'approach'; ai.modeT = 18; }
      else if (a < 0.78) { ai.mode = 'special'; ai.modeT = 8; }
      else { ai.mode = 'jump'; ai.modeT = 10; }
    }
  }

  switch (ai.mode) {
    case 'approach':
      input[toward] = true;
      break;
    case 'block':
      input[away] = true;
      if (rng() < 0.4) input.down = true;
      break;
    case 'retreat':
      input[away] = true;
      break;
    case 'jump':
      input[toward] = true;
      input.up = true;
      input.jumpPressed = true;
      break;
    case 'jab':
      input.jab = true;
      ai.modeT = 0;
      break;
    case 'kick':
      input.kick = true;
      ai.modeT = 0;
      break;
    case 'special':
      input.special = true;
      ai.modeT = 0;
      break;
    default:
      break;
  }
  return input;
}
