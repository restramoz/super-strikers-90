// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world, steered by a simple autopilot (chase the ball, shoot when close and
// roughly facing the far goal), so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { FIELD, GOAL, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const CENTRE_Y = (FIELD.bar + FIELD.height) / 2;
const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 200;

/** Control for the Blue side: chase the ball, shoot at the far goal when close. */
export function autopilot(state, random) {
  let nearest = null;
  let nearestD = Infinity;
  for (let i = 1; i < state.blue.length; i += 1) {
    const p = state.blue[i];
    const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
    if (d < nearestD) {
      nearestD = d;
      nearest = p;
    }
  }
  if (!nearest) return { mx: 0, my: 0, shoot: false, tx: null, ty: null };
  const dx = state.ball.x - nearest.x;
  const dy = state.ball.y - nearest.y;
  const d = Math.hypot(dx, dy) || 1;
  const shoot = nearestD < 34 && state.ball.x > FIELD.width * 0.55;
  return {
    mx: dx / d,
    my: dy / d,
    shoot,
    tx: shoot ? FIELD.width - GOAL.line : null,
    ty: shoot ? CENTRE_Y + (random() - 0.5) * 60 : null,
  };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world, random) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, autopilot(world.state, random), true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, random), false) & EVENT_OVER) break;
  }
  const over = world.state.phase === 'over';
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.scoreBlue };
}
