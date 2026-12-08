// Keyboard + mouse state for the human player. The world only ever sees the
// plain object from read(): { mx, my, kick, kx, ky }. In Node (headless
// tests) there is no window, so nothing is attached and read() stays neutral.
const keys = new Set();
let mouseX = 0;
let mouseY = 0;
let mouseDown = false;
let attached = false;

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function attachInput(canvas) {
  if (typeof window === 'undefined' || attached) return;
  attached = true;
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = e.clientX - r.left;
    mouseY = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    mouseDown = true;
    const r = canvas.getBoundingClientRect();
    mouseX = e.clientX - r.left;
    mouseY = e.clientY - r.top;
  });
  window.addEventListener('mouseup', () => { mouseDown = false; });
}

// toField converts a canvas pixel to a field coordinate using the current view.
export function read(toField) {
  let mx = 0;
  let my = 0;
  for (const code of keys) {
    const dir = MOVE_KEYS[code];
    if (dir) { mx += dir[0]; my += dir[1]; }
  }
  const kickKey = keys.has('Space');
  let kx;
  let ky;
  if (mouseDown && toField) {
    const p = toField(mouseX, mouseY);
    kx = p.x;
    ky = p.y;
  }
  return { mx, my, kick: kickKey || mouseDown, kx, ky };
}

export function pressed(code) {
  return keys.has(code);
}

export function consume(code) {
  keys.delete(code);
}

export function clearKeys() {
  keys.clear();
  mouseDown = false;
}
