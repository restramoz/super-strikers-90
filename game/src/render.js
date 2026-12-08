// Canvas rendering for Super Strikers 90. The backing store is always the
// window size (canvas.width/height), and the field is scaled to fit below a
// scoreboard strip — nothing is ever drawn outside the visible area.
import { CFG } from './config.js';

export function resizeCanvas(canvas) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

// Layout of the scoreboard strip + field inside the canvas, in canvas pixels.
export function computeView(canvas) {
  const cw = canvas.width;
  const ch = canvas.height;
  const barH = Math.max(46, Math.round(ch * 0.078));
  const availH = ch - barH - 12;
  const scale = Math.min(cw / CFG.FIELD_W, availH / CFG.FIELD_H);
  const fw = CFG.FIELD_W * scale;
  const fh = CFG.FIELD_H * scale;
  return {
    cw, ch, barH, scale,
    ox: (cw - fw) / 2,
    oy: barH + (availH - fh) / 2 + 6,
    fw, fh,
  };
}

export function toField(view, px, py) {
  return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawScoreBar(ctx, world, view) {
  const { cw, barH } = view;
  ctx.fillStyle = CFG.COLORS.scoreBar;
  ctx.fillRect(0, 0, cw, barH);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, barH - 2, cw, 2);
  const mid = cw / 2;
  const fs = Math.round(barH * 0.42);
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${fs}px Arial, sans-serif`;
  ctx.fillStyle = CFG.COLORS.azure;
  ctx.textAlign = 'right';
  ctx.fillText('AZURE FC', mid - 90, barH / 2);
  ctx.fillStyle = CFG.COLORS.crimson;
  ctx.textAlign = 'left';
  ctx.fillText('CRIMSON FC', mid + 90, barH / 2);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(barH * 0.52)}px Arial, sans-serif`;
  ctx.fillText(`${world.score.azure} : ${world.score.crimson}`, mid, barH / 2 + 1);
  ctx.font = `700 ${Math.round(barH * 0.3)}px Arial, sans-serif`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(fmtClock(world.time), mid, barH - Math.round(barH * 0.16));
}

function drawPitch(ctx, view) {
  const { ox, oy, scale } = view;
  const W = CFG.FIELD_W;
  const H = CFG.FIELD_H;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  // Mowing stripes.
  const bands = 8;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? CFG.COLORS.pitchA : CFG.COLORS.pitchB;
    ctx.fillRect((W / bands) * i, 0, W / bands + 1, H);
  }
  // Boundary + halfway line + centre circle.
  ctx.strokeStyle = CFG.COLORS.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
  ctx.beginPath();
  ctx.moveTo(W / 2, 0);
  ctx.lineTo(W / 2, H);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = CFG.COLORS.line;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes.
  ctx.strokeRect(0, 170, 130, 300);
  ctx.strokeRect(W - 130, 170, 130, 300);
  ctx.strokeRect(0, 250, 52, 140);
  ctx.strokeRect(W - 52, 250, 52, 140);
  // Goals: net box outside each line + posts.
  for (const side of [0, 1]) {
    const gx = side === 0 ? -CFG.GOAL_DEPTH : W;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, CFG.GOAL_TOP, CFG.GOAL_DEPTH, CFG.GOAL_BOTTOM - CFG.GOAL_TOP);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.5;
    for (let y = CFG.GOAL_TOP + 12; y < CFG.GOAL_BOTTOM; y += 12) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + CFG.GOAL_DEPTH, y);
      ctx.stroke();
    }
    for (const gy of [CFG.GOAL_TOP, CFG.GOAL_BOTTOM]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(side === 0 ? 0 : W, gy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPlayers(ctx, world, view, now) {
  const { ox, oy, scale } = view;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  // Ball shadow + ball.
  const b = world.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(b.x + 3, b.y + 4, CFG.BALL_R, CFG.BALL_R * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CFG.COLORS.ball;
  ctx.strokeStyle = '#9aa5b1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(b.x, b.y, CFG.BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(b.x - 2.5, b.y - 2, 2.2, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < world.players.length; i++) {
    const p = world.players[i];
    const col = p.team === 'azure' ? CFG.COLORS.azure : CFG.COLORS.crimson;
    const dark = p.team === 'azure' ? CFG.COLORS.azureDark : CFG.COLORS.crimsonDark;
    // Controlled-player arrow.
    if (i === world.controlled && world.phase !== 'title') {
      const bob = Math.sin(now * 5) * 3;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - CFG.PLAYER_R - 14 + bob);
      ctx.lineTo(p.x - 8, p.y - CFG.PLAYER_R - 24 + bob);
      ctx.lineTo(p.x + 8, p.y - CFG.PLAYER_R - 24 + bob);
      ctx.closePath();
      ctx.fill();
    }
    // Shadow + body + ring + number.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + 3, CFG.PLAYER_R, CFG.PLAYER_R * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, CFG.PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
  }
  ctx.restore();
}

function overlayPanel(ctx, view, lines, big) {
  const { cw, ch } = view;
  ctx.fillStyle = 'rgba(8, 18, 36, 0.72)';
  ctx.fillRect(0, 0, cw, ch);
  const cx = cw / 2;
  let y = ch / 2 - (lines.length - 1) * 26;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const line of lines) {
    ctx.font = line.big ? `800 ${Math.round(cw * 0.055)}px Arial, sans-serif` : `600 ${Math.round(cw * 0.02)}px Arial, sans-serif`;
    ctx.fillStyle = line.color ?? '#ffffff';
    ctx.fillText(line.text, cx, y);
    y += line.big ? 74 : 34;
  }
  void big;
}

export function draw(ctx, world, view, now, paused) {
  ctx.fillStyle = '#0e1a2b';
  ctx.fillRect(0, 0, view.cw, view.ch);
  drawScoreBar(ctx, world, view);
  drawPitch(ctx, view);
  drawPlayers(ctx, world, view, now);

  if (world.phase === 'title') {
    overlayPanel(ctx, view, [
      { text: 'SUPER STRIKERS 90', big: true, color: '#ffd94d' },
      { text: 'AZURE FC  vs  CRIMSON FC  •  5 v 5  •  90 detik', color: '#cfe3ff' },
      { text: 'Gerak: WASD / panah  •  Tembak: Spasi atau klik' },
      { text: 'P / Esc: jeda  •  Pemain yang dikontrol bertanda panah putih' },
      { text: Math.floor(now * 2) % 2 === 0 ? 'KLIK ATAU TEKAN SPASI UNTUK MULAI' : '', color: '#ffd94d' },
    ]);
  } else if (world.phase === 'kickoff') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${Math.round(view.cw * 0.04)}px Arial, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('KICK-OFF', view.cw / 2, view.ch / 2);
  } else if (world.phase === 'goal') {
    const team = world.lastScorer === 'azure' ? 'AZURE FC' : 'CRIMSON FC';
    const color = world.lastScorer === 'azure' ? CFG.COLORS.azure : CFG.COLORS.crimson;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${Math.round(view.cw * 0.075)}px Arial, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('GOAL!', view.cw / 2, view.ch / 2 - 30);
    ctx.font = `700 ${Math.round(view.cw * 0.028)}px Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(`${team}  ${world.score.azure} : ${world.score.crimson}`, view.cw / 2, view.ch / 2 + 34);
  } else if (world.phase === 'fulltime') {
    const result = world.score.azure > world.score.crimson
      ? 'AZURE FC MENANG!'
      : world.score.azure < world.score.crimson ? 'CRIMSON FC MENANG!' : 'SERI!';
    overlayPanel(ctx, view, [
      { text: 'FULL TIME', big: true, color: '#ffd94d' },
      { text: result, color: '#ffffff' },
      { text: `AZURE FC ${world.score.azure} — ${world.score.crimson} CRIMSON FC`, color: '#cfe3ff' },
      { text: `Shots: Azure ${world.shots.azure}  •  Crimson ${world.shots.crimson}` },
      { text: Math.floor(now * 2) % 2 === 0 ? 'KLIK UNTUK MAIN LAGI' : '', color: '#ffd94d' },
    ]);
  }
  if (paused && world.phase === 'playing') {
    ctx.fillStyle = 'rgba(8, 18, 36, 0.6)';
    ctx.fillRect(0, 0, view.cw, view.ch);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${Math.round(view.cw * 0.05)}px Arial, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', view.cw / 2, view.ch / 2);
  }
}
