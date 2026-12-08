// Everything the eye sees: pitch, players, ball, crowd, scoreboard.
import {
  BALL_RADIUS, CANVAS_HEIGHT, CANVAS_WIDTH, GOAL_DEPTH, GOAL_MOUTH,
  HUD_HEIGHT, PITCH, PITCH_CENTER_Y, PLAYER_RADIUS, TEAMS,
} from './config.js';
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_TITLE, formatClock } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPitch(ctx, world) {
  // Surround: dark stands frame.
  ctx.fillStyle = '#0b1f16';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Mowing stripes.
  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3d';
    ctx.fillRect(PITCH.left + (i * (PITCH.right - PITCH.left)) / 12, PITCH.top, (PITCH.right - PITCH.left) / 12 + 1, PITCH.bottom - PITCH.top);
  }
  // Lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.beginPath();
  ctx.moveTo((PITCH.left + PITCH.right) / 2, PITCH.top);
  ctx.lineTo((PITCH.left + PITCH.right) / 2, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc((PITCH.left + PITCH.right) / 2, PITCH_CENTER_Y, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc((PITCH.left + PITCH.right) / 2, PITCH_CENTER_Y, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), PITCH_CENTER_Y - 105, 150, 210);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), PITCH_CENTER_Y - 62, 62, 124);
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, PITCH_CENTER_Y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Goals: white posts and a net behind the line.
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? -1 : 1;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL_DEPTH), PITCH_CENTER_Y - GOAL_MOUTH / 2, GOAL_DEPTH, GOAL_MOUTH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(Math.min(gx, gx + dir * GOAL_DEPTH), PITCH_CENTER_Y - GOAL_MOUTH / 2, GOAL_DEPTH, GOAL_MOUTH);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(gx + (dir * GOAL_DEPTH * i) / 4, PITCH_CENTER_Y - GOAL_MOUTH / 2);
      ctx.lineTo(gx + (dir * GOAL_DEPTH * i) / 4, PITCH_CENTER_Y + GOAL_MOUTH / 2);
      ctx.stroke();
    }
  }
}

function drawCrowd(ctx, world, time) {
  const jump = world.excitement;
  const colors = ['#f8fafc', '#fbbf24', '#38bdf8', '#f472b6', '#a3e635', '#fca5a5'];
  // Bottom stand: two rows of heads that bounce when the crowd erupts.
  for (let row = 0; row < 2; row += 1) {
    for (let i = 0; i < 96; i += 1) {
      const x = 14 + i * 13.2;
      const baseY = 446 + row * 18;
      const bounce = jump > 0.05 ? Math.abs(Math.sin(time * 9 + i * 1.7)) * 10 * jump : 0;
      ctx.fillStyle = colors[(i * 7 + row * 3) % colors.length];
      ctx.beginPath();
      ctx.arc(x, baseY - bounce, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Advertising boards between pitch and crowd.
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 432, CANVAS_WIDTH, 8);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 7px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOR LIGHTS  •  MAKE.FUN  •  FIVE-A-SIDE  •  NO NETWORK, JUST FOOTBALL', CANVAS_WIDTH / 2, 439);
}

export function drawScoreboard(ctx, world) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, CANVAS_WIDTH, HUD_HEIGHT);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, HUD_HEIGHT - 3, CANVAS_WIDTH, 3);
  const cx = CANVAS_WIDTH / 2;
  // Team chips.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = TEAMS[0].shirt;
  roundRect(ctx, cx - 300, 8, 96, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(TEAMS[0].short, cx - 252, 24);
  ctx.fillStyle = TEAMS[1].shirt;
  roundRect(ctx, cx + 204, 8, 96, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(TEAMS[1].short, cx + 252, 24);
  // Score.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`${world.score[0]}  —  ${world.score[1]}`, cx, 24);
  // Clock.
  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = world.clock <= 15 && world.phase !== PHASE_FULLTIME ? '#fbbf24' : '#e2e8f0';
  ctx.fillText(formatClock(world.clock), cx + 170, 24);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'left';
  ctx.fillText(world.phase === PHASE_FULLTIME ? 'FULL TIME' : '2:00 MATCH', 16, 24);
  ctx.textAlign = 'right';
  ctx.fillText('HARBOUR LIGHTS vs EMBER ROVERS', CANVAS_WIDTH - 16, 24);
  ctx.textAlign = 'center';
}

function drawPlayer(ctx, p, world, time) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (world.controlled === p && world.phase !== PHASE_TITLE) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 6, 0, Math.PI * 2);
    ctx.stroke();
    // Stamina bar.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - 16, p.y - PLAYER_RADIUS - 13, 32, 5);
    ctx.fillStyle = p.stamina > 30 ? '#4ade80' : '#f87171';
    ctx.fillRect(p.x - 15, p.y - PLAYER_RADIUS - 12, 30 * (p.stamina / 100), 3);
  }
  // Shirt, shorts, head.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 7, 6, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(p.x + p.faceX * 3, p.y + p.faceY * 3 - 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 1);
  // Ball carrier marker.
  if (world.ball.owner === p) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 3, time * 4, time * 4 + Math.PI * 1.5);
    ctx.stroke();
  }
}

export function drawBall(ctx, world) {
  const ball = world.ball;
  const lift = ball.z * 0.55;
  // Trail: the ball must read at speed.
  for (let i = ball.trail.length - 1; i >= 0; i -= 1) {
    const t = ball.trail[i];
    ctx.fillStyle = `rgba(255,255,255,${0.05 + (0.22 * (ball.trail.length - i)) / ball.trail.length})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, BALL_RADIUS * (0.5 + (0.4 * i) / ball.trail.length), 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow stays on the grass while the ball rises.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_RADIUS, BALL_RADIUS, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(ball.x - 1, ball.y - lift - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 3, ball.y - lift + 2, 1.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBanner(ctx, text, sub, color) {
  ctx.fillStyle = 'rgba(2,6,23,0.72)';
  ctx.fillRect(0, 150, CANVAS_WIDTH, 110);
  ctx.fillStyle = color;
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CANVAS_WIDTH / 2, 195);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '20px sans-serif';
  ctx.fillText(sub, CANVAS_WIDTH / 2, 238);
}

function drawConfetti(ctx, world, time) {
  const colors = ['#fde047', '#38bdf8', '#f472b6', '#4ade80', '#ffffff'];
  for (let i = 0; i < 90; i += 1) {
    const seed = i * 137.5;
    const x = (seed * 7.3) % CANVAS_WIDTH;
    const y = ((time * 160 + seed) % 480);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, 5, 3);
  }
}

export function drawWorld(ctx, world, time) {
  drawPitch(ctx, world);
  drawCrowd(ctx, world, time);
  for (const p of world.players) drawPlayer(ctx, p, world, time);
  drawBall(ctx, world);
  drawScoreboard(ctx, world);

  if (world.phase === PHASE_GOAL) {
    drawConfetti(ctx, world, time);
    const scorer = world.goalTeam === 0 ? TEAMS[0].name : TEAMS[1].name;
    drawBanner(ctx, 'GOAL!', `${scorer} score — ${world.score[0]} : ${world.score[1]}`, '#fde047');
  }
  if (world.phase === PHASE_TITLE) {
    ctx.fillStyle = 'rgba(2,6,23,0.78)';
    ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('HARBOR LIGHTS', CANVAS_WIDTH / 2, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('FIVE-A-SIDE SOCCER', CANVAS_WIDTH / 2, 192);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('Harbor Lights (teal) vs Ember Rovers (orange) — 2:00 on the clock, most goals wins.', CANVAS_WIDTH / 2, 232);
    ctx.fillText('WASD / arrows to move  •  SPACE to shoot  •  X or click to pass  •  SHIFT to sprint', CANVAS_WIDTH / 2, 262);
    ctx.fillText('The white ring is your player. Click or press Enter to kick off.', CANVAS_WIDTH / 2, 292);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('▶  KICK OFF', CANVAS_WIDTH / 2, 340);
  }
  if (world.phase === PHASE_FULLTIME) {
    ctx.fillStyle = 'rgba(2,6,23,0.78)';
    ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_HEIGHT);
    const result = world.score[0] > world.score[1]
      ? 'HARBOR LIGHTS WIN!'
      : world.score[0] < world.score[1] ? 'EMBER ROVERS WIN' : 'A DRAW AT THE HARBOUR';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('FULL TIME', CANVAS_WIDTH / 2, 160);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`${TEAMS[0].short} ${world.score[0]} — ${world.score[1]} ${TEAMS[1].short}`, CANVAS_WIDTH / 2, 210);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(result, CANVAS_WIDTH / 2, 250);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Press R or click to play again', CANVAS_WIDTH / 2, 300);
  }
}
