// The match: 5v5 (goalkeeper + 2 defenders + 2 forwards), top-down, fixed-step. Blue
// attacks right and is the player's team; Red is AI. A match is 90 seconds; when the clock
// hits zero the whistle blows. Goals, kick-offs and full time are events the loop reads.
// shortcut: no throw-ins, corners or offside — the ball bounces off the walls instead
// of going out. When to upgrade: if a rematch mode ever needs real restarts.
import { BALL, FIELD, GOAL, MATCH_SECONDS, PLAYER, SPOTS } from './config.js';

export const EVENT_GOAL = 1;
export const EVENT_OVER = 2;

const CENTRE = { x: FIELD.width / 2, y: (FIELD.bar + FIELD.height) / 2 };

function makeTeam(spots, gk) {
  return spots.map(([x, y], i) => ({ x, y, vx: 0, vy: 0, home: [x, y], gk: i === 0, kickCd: 0 }));
}

function steer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

export function createWorld(random) {
  const state = {
    blue: [], red: [],
    ball: { x: CENTRE.x, y: CENTRE.y, vx: 0, vy: 0 },
    scoreBlue: 0, scoreRed: 0,
    shotsBlue: 0, shotsRed: 0,
    timeLeft: MATCH_SECONDS,
    phase: 'kickoff', phaseT: 0.9,
    lastScorer: null,
  };

  function resetPositions() {
    state.blue = makeTeam(SPOTS.blue);
    state.red = makeTeam(SPOTS.red);
    state.ball.x = CENTRE.x;
    state.ball.y = CENTRE.y;
    state.ball.vx = 0;
    state.ball.vy = 0;
  }

  function reset() {
    resetPositions();
    state.scoreBlue = 0;
    state.scoreRed = 0;
    state.shotsBlue = 0;
    state.shotsRed = 0;
    state.timeLeft = MATCH_SECONDS;
    state.phase = 'kickoff';
    state.phaseT = 0.9;
    state.lastScorer = null;
  }

  /** The Blue outfielder nearest the ball: the one the player controls. */
  function controlled() {
    let best = null;
    let bestD = Infinity;
    for (let i = 1; i < state.blue.length; i += 1) {
      const p = state.blue[i];
      const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  // The keeper guards his own goal: he tracks the ball's height, dives at the
  // predicted crossing point when a shot is coming in, and rushes a slow ball at his feet.
  function goalkeeper(team, ownLine, dt, attacksRight) {
    const gk = team[0];
    const mouthTop = CENTRE.y - GOAL.halfMouth + 16;
    const mouthBottom = CENTRE.y + GOAL.halfMouth - 16;
    const clampY = (y) => Math.max(mouthTop, Math.min(mouthBottom, y));
    const dist = Math.abs(state.ball.x - ownLine);
    const incoming = attacksRight ? state.ball.vx > 60 : state.ball.vx < -60;
    if (dist < 90) {
      steer(gk, state.ball.x, state.ball.y, PLAYER.gkSpeed, dt);
    } else if (incoming && dist < 320) {
      const t = dist / Math.abs(state.ball.vx);
      steer(gk, ownLine, clampY(state.ball.y + state.ball.vy * t), 300, dt);
    } else {
      steer(gk, ownLine, clampY(state.ball.y), PLAYER.gkSpeed, dt);
    }
  }

  function kick(p, tx, ty, isBlue, isShot = true) {
    const dx = tx - state.ball.x;
    const dy = ty - state.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ball.vx = (dx / d) * BALL.kickSpeed + p.vx * 0.2;
    state.ball.vy = (dy / d) * BALL.kickSpeed + p.vy * 0.2;
    p.kickCd = PLAYER.kickCooldown;
    if (isShot) {
      if (isBlue) state.shotsBlue += 1;
      else state.shotsRed += 1;
    }
  }

  function step(dt, ctrl, demo) {
    if (state.phase === 'over') return 0;
    if (state.phase === 'kickoff' || state.phase === 'goal') {
      state.phaseT -= dt;
      if (state.phaseT <= 0) {
        if (state.phase === 'goal') resetPositions();
        state.phase = state.phase === 'goal' ? 'kickoff' : 'play';
        state.phaseT = state.phase === 'kickoff' ? 0.8 : 0;
      }
      return 0;
    }

    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.phase = 'over';
      return EVENT_OVER;
    }

    const ball = state.ball;
    const ctrlPlayer = controlled();

    // The player's Blue outfielder.
    for (const p of state.blue) {
      p.kickCd = Math.max(0, p.kickCd - dt);
      if (p === ctrlPlayer) {
        p.vx = ctrl.mx * PLAYER.speed;
        p.vy = ctrl.my * PLAYER.speed;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    // Blue teammates hold formation, drifting toward the ball.
    for (let i = 1; i < state.blue.length; i += 1) {
      const p = state.blue[i];
      if (p === ctrlPlayer) continue;
      const tx = p.home[0] + (ball.x - p.home[0]) * 0.2;
      const ty = p.home[1] + (ball.y - p.home[1]) * 0.2;
      steer(p, tx, ty, PLAYER.aiSpeed * 0.8, dt);
    }
    goalkeeper(state.blue, GOAL.line + 14, dt, false);

    // Red AI: nearest outfielder chases the ball, the rest hold formation.
    let chaser = null;
    let chaserD = Infinity;
    for (let i = 1; i < state.red.length; i += 1) {
      const p = state.red[i];
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < chaserD) {
        chaserD = d;
        chaser = p;
      }
    }
    for (let i = 1; i < state.red.length; i += 1) {
      const p = state.red[i];
      p.kickCd = Math.max(0, p.kickCd - dt);
      if (p === chaser) {
        const oy = (i % 2 === 0 ? 14 : -14);
        steer(p, ball.x, ball.y + oy, PLAYER.aiSpeed, dt);
        // Close to Blue's goal with the ball at his feet: shoot. Anywhere else with
        // the ball at his feet: clear it upfield, so Red turns defence into attack.
        const goalD = Math.hypot(p.x - GOAL.line, p.y - CENTRE.y);
        const ballD = Math.hypot(p.x - ball.x, p.y - ball.y);
        if (ballD < 32 && p.kickCd <= 0) {
          const onTarget = goalD < 250;
          const spread = onTarget ? 70 : 220;
          kick(p, GOAL.line, CENTRE.y + (random() - 0.5) * spread, false, onTarget);
        }
      } else {
        const tx = p.home[0] + (ball.x - p.home[0]) * 0.25;
        const ty = p.home[1] + (ball.y - p.home[1]) * 0.25;
        steer(p, tx, ty, PLAYER.aiSpeed * 0.8, dt);
      }
    }
    goalkeeper(state.red, FIELD.width - GOAL.line - 14, dt, true);

    // The player's kick: Space shoots at the far goal, a click shoots at the pointer.
    if (ctrl.shoot && ctrlPlayer && ctrlPlayer.kickCd <= 0) {
      const d = Math.hypot(ctrlPlayer.x - ball.x, ctrlPlayer.y - ball.y);
      if (d < 36) {
        const tx = ctrl.tx ?? FIELD.width - GOAL.line;
        const ty = ctrl.ty ?? CENTRE.y;
        kick(ctrlPlayer, tx, ty, true);
      }
    }

    // Keep everyone on the pitch.
    for (const p of [...state.blue, ...state.red]) {
      p.x = Math.max(14, Math.min(FIELD.width - 14, p.x));
      p.y = Math.max(FIELD.bar + PLAYER.radius, Math.min(FIELD.height - PLAYER.radius, p.y));
    }

    // Ball physics: friction, then feet, then walls and goals.
    const damp = Math.exp(-BALL.friction * dt);
    ball.vx *= damp;
    ball.vy *= damp;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 8) {
      ball.vx = 0;
      ball.vy = 0;
    } else if (speed > BALL.maxSpeed) {
      ball.vx = (ball.vx / speed) * BALL.maxSpeed;
      ball.vy = (ball.vy / speed) * BALL.maxSpeed;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    for (const p of [...state.blue, ...state.red]) {
      const dx = ball.x - p.x;
      const dy = ball.y - p.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.radius + BALL.radius;
      if (d > 0 && d < min) {
        const nx = dx / d;
        const ny = dy / d;
        ball.x = p.x + nx * min;
        ball.y = p.y + ny * min;
        ball.vx += p.vx * 0.85;
        ball.vy += p.vy * 0.85;
      }
    }

    const top = FIELD.bar + BALL.radius;
    const bottom = FIELD.height - BALL.radius;
    if (ball.y < top) {
      ball.y = top;
      ball.vy = Math.abs(ball.vy) * 0.6;
    } else if (ball.y > bottom) {
      ball.y = bottom;
      ball.vy = -Math.abs(ball.vy) * 0.6;
    }
    const mouthTop = CENTRE.y - GOAL.halfMouth;
    const mouthBottom = CENTRE.y + GOAL.halfMouth;
    const inMouth = ball.y > mouthTop && ball.y < mouthBottom;
    if (ball.x < GOAL.line + BALL.radius) {
      if (inMouth && ball.vx < 0) return goal(false);
      ball.x = GOAL.line + BALL.radius;
      ball.vx = Math.abs(ball.vx) * 0.6;
    } else if (ball.x > FIELD.width - GOAL.line - BALL.radius) {
      if (inMouth && ball.vx > 0) return goal(true);
      ball.x = FIELD.width - GOAL.line - BALL.radius;
      ball.vx = -Math.abs(ball.vx) * 0.6;
    }
    return 0;

    function goal(blueScored) {
      if (blueScored) state.scoreBlue += 1;
      else state.scoreRed += 1;
      state.lastScorer = blueScored ? 'blue' : 'red';
      state.phase = 'goal';
      state.phaseT = 1.6;
      ball.vx = 0;
      ball.vy = 0;
      return EVENT_GOAL;
    }
  }

  reset();
  return { state, reset, step, controlled };
}
