// Paints the world on a canvas scaled to the window. Screens: title, play, paused, over.
// The scoreboard bar, pitch, goals, players and ball are all drawn here; the loop only
// passes state, so a screenshot is just the same draw after staging the world.
import { BALL, FIELD, FONT, GOAL, PALETTE, PLAYER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CENTRE_Y = (FIELD.bar + FIELD.height) / 2;

function clock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let ox = 0;
  let oy = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Backing store must cover the whole window: sizing it to the field made
    // the window-fit scale overflow it, cropping the scoreboard bar and the
    // goals/players near the edges out of every screenshot.
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height) * dpr;
    ox = (canvas.width - FIELD.width * scale) / 2;
    oy = (canvas.height - FIELD.height * scale) / 2;
    canvas.style.width = `${FIELD.width * (scale / dpr)}px`;
    canvas.style.height = `${FIELD.height * (scale / dpr)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  /** Canvas pixels (e.g. from a click) back to logical pitch points. */
  function toLogical(px, py) {
    const rect = canvas.getBoundingClientRect();
    return { x: ((px - rect.left) / rect.width) * FIELD.width, y: ((py - rect.top) / rect.height) * FIELD.height };
  }

  function panel(text, sub) {
    ctx.fillStyle = 'rgba(8, 20, 12, 0.82)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = `700 54px ${FONT}`;
    ctx.fillText(text, FIELD.width / 2, FIELD.height / 2 - 8);
    if (sub) {
      ctx.font = `400 20px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(sub, FIELD.width / 2, FIELD.height / 2 + 32);
    }
  }

  function drawPitch() {
    ctx.fillStyle = PALETTE.stand;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Mowing stripes.
    for (let i = 0; i < 12; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.pitchA : PALETTE.pitchB;
      ctx.fillRect(GOAL.line + (i * (FIELD.width - GOAL.line * 2)) / 12, FIELD.bar, (FIELD.width - GOAL.line * 2) / 12, FIELD.height - FIELD.bar);
    }
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(GOAL.line, FIELD.bar + 6, FIELD.width - GOAL.line * 2, FIELD.height - FIELD.bar - 12);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(FIELD.width / 2, FIELD.bar + 6);
    ctx.lineTo(FIELD.width / 2, FIELD.height - 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(FIELD.width / 2, CENTRE_Y, 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.arc(FIELD.width / 2, CENTRE_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes.
    ctx.strokeRect(GOAL.line, CENTRE_Y - 110, 110, 220);
    ctx.strokeRect(FIELD.width - GOAL.line - 110, CENTRE_Y - 110, 110, 220);
    ctx.strokeRect(GOAL.line, CENTRE_Y - 60, 46, 120);
    ctx.strokeRect(FIELD.width - GOAL.line - 46, CENTRE_Y - 60, 46, 120);
  }

  function drawGoal(x, facing) {
    // facing: 1 for the left goal (net extends left), -1 for the right goal.
    const top = CENTRE_Y - GOAL.halfMouth;
    const depth = GOAL.depth;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(facing === 1 ? x - depth : x, top, depth, GOAL.halfMouth * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(facing === 1 ? x - depth : x, top, depth, GOAL.halfMouth * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      const gx = facing === 1 ? x - (depth * i) / 4 : x + (depth * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, top);
      ctx.lineTo(gx, top + GOAL.halfMouth * 2);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i += 1) {
      const gy = top + (GOAL.halfMouth * 2 * i) / 6;
      ctx.beginPath();
      ctx.moveTo(facing === 1 ? x - depth : x, gy);
      ctx.lineTo(facing === 1 ? x : x + depth, gy);
      ctx.stroke();
    }
  }

  function drawPlayer(p, colour, dark, number, isControlled) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + PLAYER.radius - 2, PLAYER.radius, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (isControlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - PLAYER.radius - 14);
      ctx.lineTo(p.x - 7, p.y - PLAYER.radius - 24);
      ctx.lineTo(p.x + 7, p.y - PLAYER.radius - 24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(number), p.x, p.y + 1);
    ctx.textBaseline = 'alphabetic';
  }

  function drawScoreboard(state) {
    ctx.fillStyle = PALETTE.bar;
    ctx.fillRect(0, 0, FIELD.width, FIELD.bar);
    ctx.fillStyle = PALETTE.azure;
    ctx.fillRect(0, FIELD.bar - 4, FIELD.width, 4);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 24px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('AZURE FC', FIELD.width / 2 - 190, FIELD.bar / 2);
    ctx.fillText('CRIMSON FC', FIELD.width / 2 + 190, FIELD.bar / 2);
    ctx.font = `700 30px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`${state.scoreBlue}  :  ${state.scoreRed}`, FIELD.width / 2, FIELD.bar / 2);
    ctx.font = `700 22px ${FONT}`;
    ctx.fillStyle = state.phase === 'play' ? PALETTE.text : PALETTE.muted;
    ctx.textAlign = 'right';
    ctx.fillText(clock(state.timeLeft), FIELD.width - 24, FIELD.bar / 2);
    ctx.fillStyle = state.phase === 'play' ? '#ff5a4e' : PALETTE.muted;
    ctx.beginPath();
    ctx.arc(FIELD.width - 96, FIELD.bar / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.textBaseline = 'alphabetic';
  }

  function draw(state, screen, best, controlled) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#06110a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    drawPitch();
    drawGoal(GOAL.line, 1);
    drawGoal(FIELD.width - GOAL.line, -1);
    drawScoreboard(state);

    for (let i = 0; i < state.red.length; i += 1) {
      drawPlayer(state.red[i], PALETTE.crimson, PALETTE.crimsonDark, i + 1, false);
    }
    for (let i = 0; i < state.blue.length; i += 1) {
      drawPlayer(state.blue[i], PALETTE.azure, PALETTE.azureDark, i + 1, state.blue[i] === controlled);
    }
    // Ball with its shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(state.ball.x + 2, state.ball.y + BALL.radius - 1, BALL.radius, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ball;
    ctx.beginPath();
    ctx.arc(state.ball.x, state.ball.y, BALL.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(state.ball.x, state.ball.y, 3, 0, Math.PI * 2);
    ctx.fill();

    if (state.phase === 'goal' && screen === SCREEN_PLAY) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 64px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('GOAL!', FIELD.width / 2, 190);
      ctx.font = `400 24px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(state.lastScorer === 'blue' ? 'Azure FC scores!' : 'Crimson FC scores!', FIELD.width / 2, 228);
    } else if (state.phase === 'kickoff' && screen === SCREEN_PLAY) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 30px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('KICK-OFF', FIELD.width / 2, 150);
    }

    if (screen === SCREEN_TITLE) {
      panel('SUPER STRIKERS 90', 'You are Azure FC (blue) — first to the final whistle wins.');
      ctx.fillStyle = PALETTE.text;
      ctx.font = `400 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('WASD / Arrows — move    SPACE — shoot at goal    Click — shoot at pointer    P — pause', FIELD.width / 2, FIELD.height / 2 + 70);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `400 18px ${FONT}`;
      ctx.fillText('Press SPACE or click to kick off', FIELD.width / 2, FIELD.height / 2 + 102);
      if (best > 0) {
        ctx.fillStyle = PALETTE.gold;
        ctx.fillText(`Most goals in a match: ${best}`, FIELD.width / 2, FIELD.height / 2 + 132);
      }
    } else if (screen === SCREEN_PAUSED) {
      panel('PAUSED', 'Press P or click to resume.');
    } else if (screen === SCREEN_OVER) {
      const result = state.scoreBlue > state.scoreRed ? 'AZURE FC WINS!' : state.scoreBlue < state.scoreRed ? 'CRIMSON FC WINS' : 'DRAW';
      panel('FULL TIME', `${result}   ${state.scoreBlue} — ${state.scoreRed}`);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `400 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`Shots: Azure ${state.shotsBlue}  •  Crimson ${state.shotsRed}      Most goals in a match: ${best}`, FIELD.width / 2, FIELD.height / 2 + 70);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `400 18px ${FONT}`;
      ctx.fillText('Press SPACE or click for a rematch', FIELD.width / 2, FIELD.height / 2 + 102);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw, toLogical };
}
