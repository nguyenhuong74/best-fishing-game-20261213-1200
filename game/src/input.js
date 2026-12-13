// input.js: keyboard + mouse, in canvas coordinates. Keys are tracked
// as "held" and as "pressed this frame" so a single tap is never read
// twice, and a click is a single event the game consumes once.

import { VIEW_W, VIEW_H, WATER_Y } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: VIEW_W / 2, y: WATER_Y + 40, down: false, clicked: false };
  let scaleX = 1;
  let scaleY = 1;

  function rescale() {
    const rect = canvas.getBoundingClientRect();
    scaleX = canvas.width / rect.width;
    scaleY = canvas.height / rect.height;
  }

  function trackMouse(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * scaleX;
    mouse.y = (event.clientY - rect.top) * scaleY;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', (event) => {
    trackMouse(event);
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  window.addEventListener('resize', rescale);
  rescale();

  return {
    mouse,
    isHeld(code) {
      return held.has(code);
    },
    wasPressed(code) {
      return pressed.has(code);
    },
    // True when the player is reeling: holding Space or the mouse button.
    isReeling() {
      return held.has('Space') || mouse.down;
    },
    consumeClick() {
      const c = mouse.clicked;
      mouse.clicked = false;
      return c;
    },
    // Call once per frame, after the game has read the inputs.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
