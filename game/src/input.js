// Keyboard and mouse state. Mouse positions are kept in the 1280x720 logical screen space.
import { VIEW } from './config.js';

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),   // keys that went down this frame
    mouseX: VIEW.w / 2, mouseY: VIEW.h / 2,
    mouseDown: false, clicked: false, wheel: 0,
    aimX: 0, aimY: 0,
  };
  const toLogical = (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * VIEW.w;
    input.mouseY = ((e.clientY - r.top) / r.height) * VIEW.h;
  };
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => { input.keys.clear(); input.mouseDown = false; });
  canvas.addEventListener('mousemove', toLogical);
  canvas.addEventListener('mousedown', (e) => { toLogical(e); input.mouseDown = true; input.clicked = true; });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); input.wheel += Math.sign(e.deltaY); }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}

export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
  input.wheel = 0;
}
