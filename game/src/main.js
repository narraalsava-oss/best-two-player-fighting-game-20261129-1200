// Boot and the one loop: input is read every frame, the match advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and match over (with a rematch). ?seed=N fixes the match randomness.
// ?shot=clash|special|block|ko (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createMatch, stepMatch, resetRound } from './match.js';
import { createInput, emptyInput } from './input.js';
import { createAudio } from './audio.js';
import { createAI, aiInput } from './ai.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const match = createMatch(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const ai = createAI();

function runShot(name) {
  const scene = stageShot(name, match);
  let painted = 0;
  function paint() {
    renderer.draw(match, scene.screen, { cpu: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let cpuMode = false;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startMatch(cpu) {
    cpuMode = cpu;
    match.fighters[0].wins = 0;
    match.fighters[1].wins = 0;
    match.round = 1;
    match.winner = null;
    resetRound(match);
    screen = SCREEN_PLAY;
    announce(cpu ? 'Ember versus the CPU Tide. Fight!' : 'Ember versus Tide. Fight!');
  }

  function playEvents(events) {
    for (const e of events) {
      if (e.type === 'hitSpark') {
        if (e.big) audio.kick();
        else audio.jab();
      } else if (e.type === 'blockSpark') audio.block();
      else if (e.type === 'special') audio.special();
      else if (e.type === 'jump') audio.jump();
      else if (e.type === 'land') audio.land();
      else if (e.type === 'ko') audio.ko();
      else if (e.type === 'fight') audio.round();
      else if (e.type === 'matchEnd') audio.win();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const polled = input.poll();
    if (polled.confirm || polled.cpu || polled.click) audio.unlock();

    if (screen === SCREEN_TITLE) {
      if (polled.confirm || polled.click) startMatch(false);
      else if (polled.cpu) startMatch(true);
    } else if (screen === SCREEN_PLAY) {
      if (polled.pause) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
    } else if (screen === SCREEN_PAUSED) {
      if (polled.pause || polled.confirm) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (screen === SCREEN_OVER) {
      if (polled.confirm || polled.click) {
        screen = SCREEN_TITLE;
        announce('Ember versus Tide. Press Enter to start.');
      }
    }

    if (screen === SCREEN_PLAY) {
      // The first fixed step of the frame uses the fresh poll (edges included);
      // any catch-up steps run on held keys only, so a tap is never double-read.
      let first = true;
      while (accumulator >= STEP) {
        const in1 = first ? polled.p1 : holdOnly(polled.p1);
        const in2 = cpuMode ? aiInput(ai, match.fighters[1], match.fighters[0], match.rng) : first ? polled.p2 : holdOnly(polled.p2);
        first = false;
        const events = stepMatch(match, in1, in2);
        playEvents(events);
        if (match.phase === 'matchEnd' && match.phaseT > 30) {
          screen = SCREEN_OVER;
          announce(`${match.winner ? match.winner.name : 'Nobody'} wins the match. Press Enter for a rematch.`);
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }

    renderer.draw(match, screen, { cpu: cpuMode });
  }

  /** The held-key part of an input, with all press edges cleared. */
  function holdOnly(inp) {
    return { ...emptyInput(), left: inp.left, right: inp.right, up: inp.up, down: inp.down, blockHeld: inp.blockHeld };
  }

  // Leaving the tab pauses a running game rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember versus Tide. Press Enter for two players, or C versus the CPU.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
