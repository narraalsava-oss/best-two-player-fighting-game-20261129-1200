// Every tuning number and colour in one place. The arena is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620, minX: 70, maxX: 1210 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const FIGHTER = {
  width: 64,
  height: 150,
  crouchHeight: 102,
  walkSpeed: 3.4,
  airSpeed: 2.1,
  jumpVel: -13.2,
  gravity: 0.72,
  maxFall: 16,
};

export const MATCH = {
  hp: 100,
  roundTime: 60, // seconds per round
  roundsToWin: 2, // best of 3
  introFrames: 95,
  roundEndFrames: 130,
  matchEndFrames: 240,
  chipDamage: 1,
};

/** Controls: P1 on the left hand, P2 on the arrows. */
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', jab: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', jab: 'Comma', kick: 'Period', special: 'Slash' },
};
export const KEY_CONFIRM = 'Enter';
export const KEY_CPU = 'KeyC';
export const KEY_PAUSE = 'KeyP';

export const PALETTE = {
  skyTop: '#241a3d',
  skyMid: '#5b2a4e',
  skyLow: '#c65b33',
  horizon: '#f2a65a',
  sun: '#ffd9a0',
  cloud: '#8f7ba8',
  cloudDark: '#6b5686',
  island: '#3a2f56',
  islandTop: '#4d7a52',
  platform: '#4a3f66',
  platformEdge: '#6e5a8e',
  platformTop: '#7d9b6a',
  rune: '#ffd166',
  text: '#f5efe4',
  muted: '#c9b8a8',
  ember: '#ff7a2f',
  emberDeep: '#d63c1e',
  emberGlow: '#ffb347',
  tide: '#2fb7ff',
  tideDeep: '#1a5fd0',
  tideGlow: '#7fe3ff',
  sparkHit: '#ffe066',
  sparkBlock: '#9fd8ff',
  ko: '#ff3b30',
  barBack: '#2a2138',
  barP1: '#ff7a2f',
  barP2: '#2fb7ff',
  chip: '#8b93a3',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the wins tally is kept between visits (this browser only). */
export const BEST_KEY = 'ember-vs-tide.wins';
