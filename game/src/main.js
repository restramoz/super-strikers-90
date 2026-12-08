// Game entry point: fixed-timestep loop, state machine, screenshot mode.
// Screenshot mode (?shot=start|play|end&seed=1) builds a deterministic scene,
// draws it once, and raises window.__shotReady for the capture script.
import { createWorld, step, startMatch } from './world.js';
import { attachInput, read, pressed, consume } from './input.js';
import { resizeCanvas, computeView, toField, draw } from './render.js';
import { buildScene } from './shots.js';

const params = new URLSearchParams(location.search);
const shotScene = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
attachInput(canvas);

let world;
if (shotScene) {
  world = buildScene(shotScene, seed);
} else {
  world = createWorld(seed);
  world.phase = 'title';
}

let paused = false;
let prevPauseKey = false;
let last = performance.now();
let acc = 0;
const DT = 1 / 60;
const NEUTRAL = { mx: 0, my: 0, kick: false };

function frame(now) {
  const dtMs = Math.min(100, now - last);
  last = now;
  resizeCanvas(canvas);
  const view = computeView(canvas);

  if (!shotScene) {
    // Pause is edge-triggered on P or Escape.
    const pauseKey = pressed('KeyP') || pressed('Escape');
    if (pauseKey && !prevPauseKey && world.phase === 'playing') paused = !paused;
    prevPauseKey = pauseKey;

    const input = read((px, py) => toField(view, px, py));
    if (world.phase === 'title' && input.kick) {
      startMatch(world);
      consume('Space');
    } else if (world.phase === 'fulltime' && input.kick) {
      startMatch(world);
      consume('Space');
    }

    if (!paused) {
      acc += dtMs / 1000;
      let n = 0;
      while (acc >= DT && n < 5) {
        step(world, DT, input);
        acc -= DT;
        n++;
      }
      if (n === 5) acc = 0;
    }
  }

  draw(ctx, world, view, now / 1000, paused);
  if (shotScene && !window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
