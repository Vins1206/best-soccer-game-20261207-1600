// Ball physics, dribbling, passing, shooting and tackles.
import {
  BALL_RADIUS, GOAL_MOUTH, PITCH, PITCH_CENTER_Y, PLAYER_RADIUS,
  PASS_SPEED, SHOT_SPEED,
} from './config.js';

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Keep a player inside the pitch (goalkeepers may step into the mouth). */
export function clampPlayer(p) {
  p.x = Math.min(PITCH.right - PLAYER_RADIUS, Math.max(PITCH.left + PLAYER_RADIUS, p.x));
  p.y = Math.min(PITCH.bottom - PLAYER_RADIUS, Math.max(PITCH.top + PLAYER_RADIUS, p.y));
}

/** Push two overlapping players apart so the pack never stacks. */
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const a = players[i];
      const b = players[j];
      const d = dist(a.x, a.y, b.x, b.y);
      const min = PLAYER_RADIUS * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = (b.x - a.x) / d;
        const ny = (b.y - a.y) / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        clampPlayer(a);
        clampPlayer(b);
      }
    }
  }
}

/** The ball sticks just ahead of its owner while they dribble. */
export function dribbleBall(ball, owner) {
  const fx = owner.faceX || 1;
  const fy = owner.faceY || 0;
  ball.x = owner.x + fx * (PLAYER_RADIUS + BALL_RADIUS + 2);
  ball.y = owner.y + fy * (PLAYER_RADIUS + BALL_RADIUS + 2);
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
}

/** Kick the ball toward a point. A shot rises; a pass stays flat. */
export function kickBall(ball, tx, ty, power, rising) {
  const d = Math.max(1, dist(ball.x, ball.y, tx, ty));
  const speed = rising ? SHOT_SPEED * power : PASS_SPEED * power;
  ball.vx = ((tx - ball.x) / d) * speed;
  ball.vy = ((ty - ball.y) / d) * speed;
  ball.vz = rising ? 260 * power : 0;
  ball.owner = null;
  ball.receiver = null;
}

export function passBall(ball, from, target) {
  const leadX = target.x + (target.vx || 0) * 0.25;
  const leadY = target.y + (target.vy || 0) * 0.25;
  kickBall(ball, leadX, leadY, 0.85, false);
  ball.receiver = target;
}

export function shootBall(ball, from, goalY) {
  const goalX = from.team === 0 ? PITCH.right + 30 : PITCH.left - 30;
  kickBall(ball, goalX, goalY, 1, true);
  ball.receiver = null;
}

/**
 * Advance a free ball one step. Returns 'goal-home' | 'goal-away' | null.
 * The ball bounces off the boards everywhere except inside a goal mouth,
 * where crossing the line is a goal.
 */
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= 900 * dt;
  if (ball.z < 0) {
    ball.z = 0;
    ball.vz = 0;
  }
  const drag = Math.exp(-1.1 * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 10) ball.trail.pop();

  const inMouth = Math.abs(ball.y - PITCH_CENTER_Y) < GOAL_MOUTH / 2;
  if (ball.x < PITCH.left + BALL_RADIUS) {
    if (inMouth && ball.z < 46) return 'goal-away';
    ball.x = PITCH.left + BALL_RADIUS;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x > PITCH.right - BALL_RADIUS) {
    if (inMouth && ball.z < 46) return 'goal-home';
    ball.x = PITCH.right - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  if (ball.y < PITCH.top + BALL_RADIUS) {
    ball.y = PITCH.top + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > PITCH.bottom - BALL_RADIUS) {
    ball.y = PITCH.bottom - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  return null;
}

/** A slow ball near a player is trapped; a fast one deflects off them.
 *  A keeper can reach a rising ball (they jump); an outfielder cannot. */
export function ballMeetsPlayer(ball, p, speed) {
  const reach = p.role === 'GK' ? 70 : 26;
  if (ball.z > reach) return false;
  return dist(ball.x, ball.y, p.x, p.y) < PLAYER_RADIUS + BALL_RADIUS + 2;
}

export function deflectBall(ball, p) {
  const d = Math.max(1, dist(ball.x, ball.y, p.x, p.y));
  const nx = (ball.x - p.x) / d;
  const ny = (ball.y - p.y) / d;
  const dot = ball.vx * nx + ball.vy * ny;
  if (dot < 0) {
    ball.vx -= 2 * dot * nx;
    ball.vy -= 2 * dot * ny;
    ball.vx *= 0.4;
    ball.vy *= 0.4;
  }
}
