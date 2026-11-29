// Keyboard input for two players on one keyboard. Each frame the game reads the held
// keys and the keys pressed since the last frame (edges), so a tap is never lost between
// fixed steps. Mouse clicks count as confirm (title screen buttons, restart).
import { CONTROLS, KEY_CONFIRM, KEY_CPU, KEY_PAUSE } from './config.js';

/** Build one player's input from the held-key set and the pressed-edge set. */
function playerInput(map, held, pressed) {
  return {
    left: held.has(map.left),
    right: held.has(map.right),
    up: held.has(map.up),
    down: held.has(map.down),
    jab: pressed.has(map.jab),
    kick: pressed.has(map.kick),
    special: pressed.has(map.special),
    jumpPressed: pressed.has(map.up),
    blockHeld: held.has(map.down),
  };
}

/** An empty (no keys) input, for scripted scenes and the CPU when it idles. */
export function emptyInput() {
  return { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false, jumpPressed: false, blockHeld: false };
}

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let confirmPressed = false;
  let cpuPressed = false;
  let pausePressed = false;
  let clicked = false;
  let clickX = 0;
  let clickY = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (event.code === KEY_CONFIRM) confirmPressed = true;
    if (event.code === KEY_CPU) cpuPressed = true;
    if (event.code === KEY_PAUSE || event.code === 'Escape') pausePressed = true;
    // Keep the page from scrolling on game keys (arrows, space).
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    clicked = true;
    confirmPressed = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Read and clear this frame's edges; held keys stay. */
    poll() {
      const out = {
        p1: playerInput(CONTROLS.p1, held, pressed),
        p2: playerInput(CONTROLS.p2, held, pressed),
        confirm: confirmPressed,
        cpu: cpuPressed,
        pause: pausePressed,
        click: clicked,
        clickX,
        clickY,
      };
      pressed.clear();
      confirmPressed = false;
      cpuPressed = false;
      pausePressed = false;
      clicked = false;
      return out;
    },
    /** True while the key is held down. */
    isHeld(code) {
      return held.has(code);
    },
  };
}
