// Match state: kickoff, clock, goals, stamina, tackles, full time.
import {
  BALL_RADIUS, FORMATION, GOAL_CELEBRATION_SECONDS, MATCH_SECONDS,
  PASS_COOLDOWN_SECONDS, PITCH, PITCH_CENTER_Y, PLAYER_RADIUS, SPRINT_DRAIN, SPRINT_SPEED,
  STAMINA_REGEN, STEAL_SECONDS, TEAMS, WALK_SPEED, PICKUP_SPEED,
} from './config.js';
import { mulberry32 } from './random.js';
import {
  ballMeetsPlayer, clampPlayer, deflectBall, dribbleBall, passBall,
  separatePlayers, shootBall, stepBall, dist,
} from './physics.js';
import { autopilotAction, decideAction } from './ai.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_FULLTIME = 'fulltime';

function makePlayer(team, spot, index) {
  const home = team === 0;
  const fx = home ? spot.x : 1 - spot.x;
  const x = PITCH.left + fx * (PITCH.right - PITCH.left);
  const y = PITCH.top + spot.y * (PITCH.bottom - PITCH.top);
  return {
    team, role: spot.role, num: spot.num, x, y, homeX: x, homeY: y,
    vx: 0, vy: 0, faceX: home ? 1 : -1, faceY: 0,
    stamina: 100, stealTimer: 0, passCooldown: 0, speed: spot.role === 'GK' ? 185 : 175,
  };
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const players = [];
  for (let team = 0; team < 2; team += 1) {
    for (let i = 0; i < FORMATION.length; i += 1) {
      players.push(makePlayer(team, FORMATION[i], i));
    }
  }
  const world = {
    seed,
    rng,
    players,
    ball: { x: (PITCH.left + PITCH.right) / 2, y: PITCH_CENTER_Y, z: 0, vx: 0, vy: 0, vz: 0, owner: null, receiver: null, trail: [] },
    score: [0, 0],
    clock: MATCH_SECONDS,
    phase: PHASE_TITLE,
    goalTimer: 0,
    goalTeam: -1,
    goalScorer: null,
    excitement: 0,
    controlled: null,
    message: '',
    events: [],
  };
  resetKickoff(world, 0);
  return world;
}

/** Everyone back to formation; the named team kicks off from the centre. */
export function resetKickoff(world, kickoffTeam) {
  for (const p of world.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.faceX = p.team === 0 ? 1 : -1;
    p.faceY = 0;
    p.stamina = 100;
    p.stealTimer = 0;
  }
  const kicker = world.players.find((p) => p.team === kickoffTeam && p.num === 9);
  kicker.x = (PITCH.left + PITCH.right) / 2 - (kickoffTeam === 0 ? 26 : -26);
  kicker.y = PITCH_CENTER_Y;
  world.ball.x = (PITCH.left + PITCH.right) / 2;
  world.ball.y = PITCH_CENTER_Y;
  world.ball.z = 0;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  world.ball.owner = kicker;
  world.ball.receiver = null;
  world.ball.trail = [];
  world.controlled = kicker;
  world.goalTeam = -1;
  world.goalScorer = null;
}

/** The Harbor Lights outfielder nearest the ball is the one you drive. */
export function pickControlled(world) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== 0 || p.role === 'GK') continue;
    const d = dist(p.x, p.y, world.ball.x, world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function movePlayer(p, mx, my, sprint, dt, carrying) {
  const wantSprint = sprint && p.stamina > 1 && (mx !== 0 || my !== 0);
  const speed = (wantSprint ? SPRINT_SPEED : p.speed) + (carrying ? 18 : 0);
  p.vx = mx * speed;
  p.vy = my * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my) || 1;
    p.faceX = mx / len;
    p.faceY = my / len;
  }
  p.stamina = Math.min(100, Math.max(0, p.stamina + (wantSprint ? -SPRINT_DRAIN : STAMINA_REGEN) * dt));
  clampPlayer(p);
}

function applyAction(world, p, action, dt, sound) {
  movePlayer(p, action.mx, action.my, action.sprint, dt, world.ball.owner === p);
  if (world.ball.owner !== p) return;
  if (action.wantShoot) {
    world.ball.lastTouch = p;
    shootBall(world.ball, p, action.shootY ?? PITCH_CENTER_Y);
    if (sound) sound.kick(1);
    world.events.push('shot');
    return;
  }
  if (action.wantPass && action.passTarget) {
    world.ball.lastTouch = p;
    passBall(world.ball, p, action.passTarget);
    if (sound) sound.kick(0.6);
    world.events.push('pass');
  }
}

/** One fixed step of the match. `human` is null in staged scenes. */
export function stepWorld(world, human, dt, sound) {
  if (world.phase === PHASE_GOAL) {
    world.goalTimer -= dt;
    world.excitement = Math.max(world.excitement, 0.6);
    if (world.goalTimer <= 0) {
      if (world.clock <= 0) {
        world.phase = PHASE_FULLTIME;
        if (sound) sound.whistle(true);
      } else {
        resetKickoff(world, world.goalTeam === 0 ? 1 : 0);
        world.phase = PHASE_PLAY;
      }
    }
    return;
  }
  if (world.phase !== PHASE_PLAY) return;

  world.clock = Math.max(0, world.clock - dt);
  world.excitement = Math.max(0, world.excitement - dt * 0.25);
  world.controlled = pickControlled(world);

  for (const p of world.players) {
    p.passCooldown = Math.max(0, (p.passCooldown || 0) - dt);
    let action;
    if (human && p === world.controlled) {
      action = human;
    } else if (p.role === 'GK' || p.team === 1 || world.ball.owner !== p) {
      action = decideAction(p, world);
    } else {
      action = decideAction(p, world);
    }
    applyAction(world, p, action, dt, sound);
  }
  separatePlayers(world.players);

  const ball = world.ball;
  if (ball.owner) {
    dribbleBall(ball, ball.owner);
    // A close opponent wins the ball after pressing for a moment.
    for (const opp of world.players) {
      if (opp.team === ball.owner.team || opp.role === 'GK') continue;
      if (dist(opp.x, opp.y, ball.owner.x, ball.owner.y) < PLAYER_RADIUS * 2 + 4) {
        opp.stealTimer += dt;
        if (opp.stealTimer >= STEAL_SECONDS) {
          ball.owner = opp;
          opp.stealTimer = 0;
          opp.passCooldown = PASS_COOLDOWN_SECONDS;
          world.events.push('steal');
          break;
        }
      } else {
        opp.stealTimer = 0;
      }
    }
  } else {
    const result = stepBall(ball, dt);
    if (result === 'goal-home' || result === 'goal-away') {
      const team = result === 'goal-home' ? 0 : 1;
      world.score[team] += 1;
      world.goalTeam = team;
      world.goalScorer = ball.lastTouch;
      world.phase = PHASE_GOAL;
      world.goalTimer = GOAL_CELEBRATION_SECONDS;
      world.excitement = 1;
      world.events.push('goal');
      if (sound) sound.cheer();
      return;
    }
    const speed = Math.hypot(ball.vx, ball.vy);
    for (const p of world.players) {
      if (!ballMeetsPlayer(ball, p, speed)) continue;
      if (speed < PICKUP_SPEED) {
        // Any player traps a slow ball: an interception is good football,
        // and the intended receiver is never left waiting on a dead ball.
        ball.owner = p;
        ball.receiver = null;
        ball.lastTouch = p;
        p.passCooldown = PASS_COOLDOWN_SECONDS;
        world.events.push('trap');
        break;
      }
      deflectBall(ball, p);
    }
  }

  if (world.clock <= 0 && world.phase === PHASE_PLAY) {
    world.phase = PHASE_FULLTIME;
    if (sound) sound.whistle(true);
  }
}

/** The human action for this frame, from keyboard and mouse. */
export function humanAction(world, input) {
  const p = world.controlled;
  const axis = input.axis();
  const action = {
    mx: axis.x, my: axis.y, sprint: input.sprinting(),
    wantPass: false, wantShoot: false, passTarget: null, shootY: PITCH_CENTER_Y,
  };
  if (!p || world.ball.owner !== p) return action;
  if (input.consumeKey(' ') || input.consumeKey('spacebar')) {
    action.wantShoot = true;
    action.shootY = PITCH_CENTER_Y + (world.rng() < 0.5 ? -30 : 30);
    return action;
  }
  const click = input.consumeClick();
  if (click) {
    const inGoal = click.x > PITCH.right - 60 && Math.abs(click.y - PITCH_CENTER_Y) < GOAL_MOUTH / 2;
    if (inGoal) {
      action.wantShoot = true;
      action.shootY = click.y;
    } else {
      // Click-to-pass: find the teammate nearest the clicked spot.
      let best = null;
      let bestD = Infinity;
      for (const mate of world.players) {
        if (mate.team !== 0 || mate === p || mate.role === 'GK') continue;
        const d = dist(mate.x, mate.y, click.x, click.y);
        if (d < bestD) {
          bestD = d;
          best = mate;
        }
      }
      if (best) {
        action.wantPass = true;
        action.passTarget = best;
      }
    }
    return action;
  }
  if (input.consumeKey('x')) {
    let best = null;
    let bestScore = -Infinity;
    for (const mate of world.players) {
      if (mate.team !== 0 || mate === p || mate.role === 'GK') continue;
      const forward = (mate.x - p.x);
      const score = forward - dist(p.x, p.y, mate.x, mate.y) * 0.3;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (best) {
      action.wantPass = true;
      action.passTarget = best;
    }
  }
  return action;
}

export function teamName(world, team) {
  return TEAMS[team].name;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export { autopilotAction };
