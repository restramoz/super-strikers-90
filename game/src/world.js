// Pure match simulation: no DOM, no canvas, no Math.random.
// A step is one fixed tick; the renderer and the tests both drive it.
import { CFG, FORMATION, ROLES } from './config.js';
import { mulberry32, clamp, dist2 } from './random.js';

const KICK_DIST = CFG.KICK_RANGE + CFG.BALL_R; // centre-to-centre reach of a kick
const TOUCH_DIST = CFG.PLAYER_R + CFG.BALL_R; // centre-to-centre contact

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const players = [];
  for (const team of ['azure', 'crimson']) {
    for (let i = 0; i < ROLES.length; i++) {
      const role = ROLES[i];
      const [hx, hy] = FORMATION[team][role];
      players.push({
        team, role, num: i + 1,
        x: hx, y: hy, vx: 0, vy: 0,
        hx, hy, kickCd: 0,
      });
    }
  }
  const world = {
    seed, rng,
    time: CFG.MATCH_SECONDS,
    score: { azure: 0, crimson: 0 },
    shots: { azure: 0, crimson: 0 },
    phase: 'title', // title | kickoff | playing | goal | fulltime
    phaseT: 0,
    lastScorer: null,
    ball: { x: CFG.FIELD_W / 2, y: CFG.FIELD_H / 2, vx: 0, vy: 0, free: 0 },
    players,
    controlled: 3, // index into players: azure FW1
  };
  return world;
}

export function azurePlayers(world) {
  return world.players.filter((p) => p.team === 'azure');
}
export function crimsonPlayers(world) {
  return world.players.filter((p) => p.team === 'crimson');
}
function outfield(players) {
  return players.filter((p) => p.role !== 'GK');
}
function nearestTo(players, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function resetKickoff(world) {
  for (const p of world.players) {
    p.x = p.hx; p.y = p.hy; p.vx = 0; p.vy = 0; p.kickCd = 0;
  }
  world.ball.x = CFG.FIELD_W / 2;
  world.ball.y = CFG.FIELD_H / 2;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.free = 0;
  world.phase = 'kickoff';
  world.phaseT = 0;
  world.lastScorer = null;
  world.controlled = world.players.indexOf(nearestTo(outfield(azurePlayers(world)), world.ball.x, world.ball.y));
}

function startMatch(world) {
  world.time = CFG.MATCH_SECONDS;
  world.score = { azure: 0, crimson: 0 };
  world.shots = { azure: 0, crimson: 0 };
  resetKickoff(world);
}

// --- movement helpers -------------------------------------------------------

function steer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  let wantX = 0;
  let wantY = 0;
  if (d > 1) {
    wantX = (dx / d) * speed;
    wantY = (dy / d) * speed;
  }
  const k = Math.min(1, 11 * dt);
  p.vx += (wantX - p.vx) * k;
  p.vy += (wantY - p.vy) * k;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

function clampToField(p) {
  p.x = clamp(p.x, CFG.PLAYER_R, CFG.FIELD_W - CFG.PLAYER_R);
  p.y = clamp(p.y, CFG.PLAYER_R, CFG.FIELD_H - CFG.PLAYER_R);
}

function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = CFG.PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}

// --- kicking -----------------------------------------------------------------

function tryKick(world, p, tx, ty, cooldown = CFG.KICK_COOLDOWN) {
  if (p.kickCd > 0) return false;
  const b = world.ball;
  const d = Math.hypot(b.x - p.x, b.y - p.y);
  if (d > KICK_DIST) return false;
  const dx = tx - b.x;
  const dy = ty - b.y;
  const len = Math.hypot(dx, dy) || 1;
  b.vx = (dx / len) * CFG.KICK_SPEED;
  b.vy = (dy / len) * CFG.KICK_SPEED;
  // Freshly kicked balls ignore dribble contact for a moment, so the kick
  // keeps its power instead of being damped by the kicker's own touch.
  b.free = 0.18;
  p.kickCd = cooldown;
  world.shots[p.team] += 1;
  return true;
}

// --- goalkeeper ---------------------------------------------------------------

function gkTarget(world, gk) {
  const b = world.ball;
  const ownGoalX = gk.team === 'azure' ? 0 : CFG.FIELD_W;
  const dirToGoal = gk.team === 'azure' ? -1 : 1; // ball velocity sign heading for this goal
  const distToGoal = Math.abs(b.x - ownGoalX);
  // A slow ball sitting near the line gets smothered: come out and collect
  // it instead of watching it from the line.
  const ballSpeed = Math.hypot(b.vx, b.vy);
  if (distToGoal < 90 && ballSpeed < 150) {
    return [clamp(b.x, CFG.PLAYER_R, CFG.FIELD_W - CFG.PLAYER_R), clamp(b.y, CFG.PLAYER_R, CFG.FIELD_H - CFG.PLAYER_R)];
  }
  // Step out to meet a close ball instead of retreating onto the line;
  // hold the line when the ball is far away.
  const out = distToGoal < 280 ? 46 : 22;
  const inwardX = gk.team === 'azure' ? out : CFG.FIELD_W - out;
  let targetY = clamp(b.y, CFG.GOAL_TOP + 14, CFG.GOAL_BOTTOM - 14);
  // Predict where a fast ball heading for the goal will cross the line.
  if (b.vx * dirToGoal > 60) {
    const t = (ownGoalX - b.x) / b.vx;
    if (t > 0 && t < 1.2) {
      targetY = clamp(b.y + b.vy * t, CFG.GOAL_TOP + 10, CFG.GOAL_BOTTOM - 10);
    }
  }
  return [inwardX, targetY];
}

// --- team AI -------------------------------------------------------------------

function runTeamAI(world, dt, team) {
  const b = world.ball;
  const mine = team === 'azure' ? azurePlayers(world) : crimsonPlayers(world);
  const gk = mine.find((p) => p.role === 'GK');
  const field = outfield(mine);
  const attackGoalX = team === 'azure' ? CFG.FIELD_W : 0;

  // Goalkeeper: hold the line, track (and predict) the ball.
  const [gx, gy] = gkTarget(world, gk);
  steer(gk, gx, gy, CFG.GK_SPEED, dt);

  // One chaser hunts the ball; a second presser closes down when the ball
  // is in our defensive half; the rest hold a shifted formation.
  const chaser = nearestTo(field, b.x, b.y);
  const byDistance = [...field].sort((a, c) => dist2(a.x, a.y, b.x, b.y) - dist2(c.x, c.y, b.x, b.y));
  const presser = byDistance[1] ?? null;
  const defHalf = team === 'azure' ? b.x < CFG.FIELD_W / 2 : b.x > CFG.FIELD_W / 2;
  for (const p of field) {
    if (p === chaser) {
      // Lead the ball slightly. Shoot only from the attacking half or close
      // to goal; otherwise dribble the ball forward by running into it.
      const lead = 0.12;
      steer(p, b.x + b.vx * lead, b.y + b.vy * lead, CFG.AI_SPEED, dt);
      const distToGoal = Math.abs(b.x - attackGoalX);
      const inAttackingHalf = team === 'azure' ? b.x > CFG.FIELD_W / 2 : b.x < CFG.FIELD_W / 2;
      if (distToGoal < 320 || inAttackingHalf) {
        const aimY = 320 + (world.rng() - 0.5) * 110;
        tryKick(world, p, attackGoalX, aimY, CFG.AI_KICK_COOLDOWN);
      }
    } else if (p === presser && defHalf) {
      steer(p, b.x, b.y, CFG.AI_SPEED * 0.95, dt);
    } else if (p === presser && !defHalf) {
      // Support run: when we have the ball upfield, the second player makes
      // a run toward the goal for the rebound instead of holding shape.
      const goalIn = team === 'azure' ? CFG.FIELD_W - 170 : 170;
      steer(p, goalIn, clamp(b.y, 150, CFG.FIELD_H - 150), CFG.AI_SPEED * 0.95, dt);
    } else {
      // Anyone else who finds the ball at their feet in the defensive third
      // clears it upfield instead of letting it sit in a scrum.
      const defThird = team === 'azure' ? b.x < 340 : b.x > CFG.FIELD_W - 340;
      if (defThird) {
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < KICK_DIST && p.kickCd <= 0) {
          const aimY = 320 + (world.rng() - 0.5) * 300;
          tryKick(world, p, attackGoalX, aimY, CFG.AI_KICK_COOLDOWN);
        }
      }
      // Hold formation, shifted toward the ball; forwards push up when the
      // ball is on the attacking side.
      const shiftX = (b.x - CFG.FIELD_W / 2) * 0.22;
      const shiftY = (b.y - CFG.FIELD_H / 2) * 0.3;
      let tx = p.hx + (team === 'azure' ? shiftX : -shiftX);
      let ty = p.hy + shiftY;
      const attacking = team === 'azure' ? b.x > CFG.FIELD_W / 2 : b.x < CFG.FIELD_W / 2;
      if (attacking && p.role.startsWith('FW')) {
        tx = (tx + b.x) / 2;
        ty = (ty + b.y) / 2;
      }
      steer(p, tx, ty, CFG.AI_SPEED * 0.82, dt);
    }
  }
}

// --- ball ---------------------------------------------------------------------

function stepBall(world, dt) {
  const b = world.ball;
  const damp = Math.exp(-CFG.BALL_FRICTION * dt);
  b.vx *= damp;
  b.vy *= damp;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > CFG.MAX_BALL_SPEED) {
    b.vx = (b.vx / sp) * CFG.MAX_BALL_SPEED;
    b.vy = (b.vy / sp) * CFG.MAX_BALL_SPEED;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;

  // Top / bottom walls bounce.
  if (b.y - CFG.BALL_R < 0) { b.y = CFG.BALL_R; b.vy = Math.abs(b.vy) * CFG.WALL_BOUNCE; }
  if (b.y + CFG.BALL_R > CFG.FIELD_H) { b.y = CFG.FIELD_H - CFG.BALL_R; b.vy = -Math.abs(b.vy) * CFG.WALL_BOUNCE; }

  const inMouth = b.y > CFG.GOAL_TOP && b.y < CFG.GOAL_BOTTOM;
  if (b.x - CFG.BALL_R < 0) {
    if (inMouth && world.phase === 'playing') return 'crimson';
    b.x = CFG.BALL_R;
    b.vx = Math.abs(b.vx) * CFG.WALL_BOUNCE;
  }
  if (b.x + CFG.BALL_R > CFG.FIELD_W) {
    if (inMouth && world.phase === 'playing') return 'azure';
    b.x = CFG.FIELD_W - CFG.BALL_R;
    b.vx = -Math.abs(b.vx) * CFG.WALL_BOUNCE;
  }
  return null;
}

function collidePlayersBall(world) {
  const b = world.ball;
  if (b.free > 0) return; // freshly kicked: let it fly untouched
  for (const p of world.players) {
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.01 && d < TOUCH_DIST) {
      const nx = dx / d;
      const ny = dy / d;
      // Positional separation first: the ball never sits inside a player.
      b.x = p.x + nx * TOUCH_DIST;
      b.y = p.y + ny * TOUCH_DIST;
      // Relative velocity along the contact normal (negative = closing).
      const rvx = b.vx - p.vx;
      const rvy = b.vy - p.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn >= 0) continue; // already separating: leave it alone
      if (-vn > 180) {
        // A hard ball (a shot) bounces off the player's body: the keeper
        // blocks it instead of carrying it into the net.
        const e = 0.55;
        b.vx -= (1 + e) * vn * nx;
        b.vy -= (1 + e) * vn * ny;
        if (p.role === 'GK') {
          // A keeper parries wide, not back to the shooter: push the rebound
          // toward the nearest side so the same shot can't be retaken.
          const side = b.y >= CFG.FIELD_H / 2 ? 1 : -1;
          b.vy += side * 150;
          b.vx *= 0.6;
        }
      } else {
        // A soft touch is a dribble: the ball takes most of the player's
        // motion plus a small nudge, staying just ahead of the runner.
        b.vx = b.vx * 0.5 + p.vx * 0.8 + nx * 40;
        b.vy = b.vy * 0.5 + p.vy * 0.8 + ny * 40;
      }
      // A touch is never a shot: cap the speed a body contact can give the
      // ball, so an interception can't turn into a rocket on goal.
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 380) {
        b.vx = (b.vx / sp) * 380;
        b.vy = (b.vy / sp) * 380;
      }
    }
  }
}

// --- controlled (human) player ---------------------------------------------------

function runControlled(world, dt, input) {
  const p = world.players[world.controlled];
  if (!p) return;
  const len = Math.hypot(input.mx, input.my);
  let wantX = 0;
  let wantY = 0;
  if (len > 0.01) {
    wantX = (input.mx / len) * CFG.PLAYER_SPEED;
    wantY = (input.my / len) * CFG.PLAYER_SPEED;
  }
  const k = Math.min(1, 12 * dt);
  p.vx += (wantX - p.vx) * k;
  p.vy += (wantY - p.vy) * k;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (input.kick) {
    const tx = input.kx ?? CFG.FIELD_W;
    const ty = input.ky ?? 320;
    tryKick(world, p, tx, ty);
  }
}

// --- autopilot (drives blue the way the AI drives red; used by tests/scenes) ---

export function autopilotInput(world) {
  const p = world.players[world.controlled];
  const b = world.ball;
  const dx = b.x - p.x;
  const dy = b.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  const distToGoal = Math.abs(b.x - CFG.FIELD_W);
  const inAttackingHalf = b.x > CFG.FIELD_W / 2;
  const kick = d < KICK_DIST && p.kickCd <= 0 && (distToGoal < 320 || inAttackingHalf);
  return {
    mx: dx / d,
    my: dy / d,
    kick,
    kx: CFG.FIELD_W,
    ky: 320 + (world.rng() - 0.5) * 110,
  };
}

// --- main step -------------------------------------------------------------------

export function step(world, dt, blueInput) {
  world.phaseT += dt;
  for (const p of world.players) {
    if (p.kickCd > 0) p.kickCd -= dt;
  }
  if (world.ball.free > 0) world.ball.free -= dt;

  if (world.phase === 'kickoff') {
    if (world.phaseT >= CFG.KICKOFF_SECONDS) {
      world.phase = 'playing';
      world.phaseT = 0;
    }
    return;
  }
  if (world.phase === 'goal') {
    // Let the ball drift into the net while the banner shows; no wall
    // bounces here, just damping and the net box.
    const b = world.ball;
    b.vx *= Math.exp(-2.2 * dt);
    b.vy *= Math.exp(-2.2 * dt);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.x = clamp(b.x, -CFG.GOAL_DEPTH, CFG.FIELD_W + CFG.GOAL_DEPTH);
    b.y = clamp(b.y, CFG.BALL_R, CFG.FIELD_H - CFG.BALL_R);
    if (world.phaseT >= CFG.GOAL_BANNER_SECONDS) resetKickoff(world);
    return;
  }
  if (world.phase !== 'playing') return;

  world.time -= dt;
  if (world.time <= 0) {
    world.time = 0;
    world.phase = 'fulltime';
    world.phaseT = 0;
    return;
  }

  // Control switches to the blue outfielder nearest the ball.
  const blueField = outfield(azurePlayers(world));
  const nearest = nearestTo(blueField, world.ball.x, world.ball.y);
  world.controlled = world.players.indexOf(nearest);

  runControlled(world, dt, blueInput ?? { mx: 0, my: 0, kick: false });
  runTeamAI(world, dt, 'crimson');
  // Blue teammates: goalkeeper plus a presser when the ball is in our half,
  // otherwise a shifted formation (the human drives the attack).
  const blueGk = azurePlayers(world).find((p) => p.role === 'GK');
  const [bgx, bgy] = gkTarget(world, blueGk);
  steer(blueGk, bgx, bgy, CFG.GK_SPEED, dt);
  const blueByDistance = [...blueField]
    .filter((p) => world.players.indexOf(p) !== world.controlled)
    .sort((a, c) => dist2(a.x, a.y, world.ball.x, world.ball.y) - dist2(c.x, c.y, world.ball.x, world.ball.y));
  const bluePresser = blueByDistance[0] ?? null;
  const blueDefHalf = world.ball.x < CFG.FIELD_W / 2;
  for (const p of blueField) {
    if (world.players.indexOf(p) === world.controlled) continue;
    if (p === bluePresser && blueDefHalf) {
      steer(p, world.ball.x, world.ball.y, CFG.AI_SPEED * 0.95, dt);
      continue;
    }
    const shiftX = (world.ball.x - CFG.FIELD_W / 2) * 0.22;
    const shiftY = (world.ball.y - CFG.FIELD_H / 2) * 0.3;
    let tx = p.hx + shiftX;
    let ty = p.hy + shiftY;
    const attacking = world.ball.x > CFG.FIELD_W / 2;
    if (attacking && p.role.startsWith('FW')) {
      tx = (tx + world.ball.x) / 2;
      ty = (ty + world.ball.y) / 2;
    }
    steer(p, tx, ty, CFG.AI_SPEED * 0.82, dt);
  }

  collidePlayersBall(world);
  const scorer = stepBall(world, dt);
  if (scorer) {
    world.score[scorer] += 1;
    world.lastScorer = scorer;
    world.phase = 'goal';
    world.phaseT = 0;
  }

  separatePlayers(world.players);
  for (const p of world.players) clampToField(p);
  // The ball may sit in the net only during the goal banner; otherwise keep
  // it inside the field (the wall checks above already do that).
  if (world.phase === 'playing') {
    world.ball.x = clamp(world.ball.x, CFG.BALL_R, CFG.FIELD_W - CFG.BALL_R);
  }
}

export { startMatch };
