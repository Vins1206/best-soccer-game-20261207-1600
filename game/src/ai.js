// Teammate, opponent and goalkeeper decisions. Every outfield player
// returns one action per frame: where to run, whether to sprint, and
// whether to pass or shoot. The human-controlled player uses the same
// brain in staged screenshot scenes (see shots.js).
import {
  GOAL_MOUTH, PITCH, PITCH_CENTER_Y, PLAYER_RADIUS,
  SPRINT_SPEED, WALK_SPEED,
} from './config.js';
import { dist } from './physics.js';

function goalXFor(team) {
  return team === 0 ? PITCH.right : PITCH.left;
}

function moveToward(p, tx, ty, sprint) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 4) return { mx: 0, my: 0, sprint: false };
  return { mx: (tx - p.x) / d, my: (ty - p.y) / d, sprint: !!sprint };
}

function bestPassTarget(p, world) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of world.players) {
    if (mate.team !== p.team || mate === p || mate.role === 'GK') continue;
    const forward = (mate.x - p.x) * (p.team === 0 ? 1 : -1);
    let score = forward * 0.6 - dist(p.x, p.y, mate.x, mate.y) * 0.25;
    for (const opp of world.players) {
      if (opp.team !== p.team && dist(opp.x, opp.y, mate.x, mate.y) < 70) score -= 60;
    }
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function nearestOpponent(p, world) {
  let best = null;
  let bestD = Infinity;
  for (const opp of world.players) {
    if (opp.team === p.team) continue;
    const d = dist(p.x, p.y, opp.x, opp.y);
    if (d < bestD) {
      bestD = d;
      best = opp;
    }
  }
  return { opp: best, d: bestD };
}

/** The keeper shuffles along the goal line, tracking the ball. */
export function goalkeeperAction(p, world) {
  const ball = world.ball;
  const lineX = p.team === 0 ? PITCH.left + 26 : PITCH.right - 26;
  const targetY = Math.min(
    PITCH_CENTER_Y + GOAL_MOUTH / 2 - 10,
    Math.max(PITCH_CENTER_Y - GOAL_MOUTH / 2 + 10, ball.y),
  );
  // Hold the line: a keeper a step off it cannot reach a ball crossing it.
  const action = moveToward(p, lineX, targetY, false);
  action.wantPass = false;
  action.wantShoot = false;
  return action;
}

/** What a player with the ball does: dribble, pass under pressure, shoot. */
export function carrierAction(p, world) {
  const ball = world.ball;
  const gx = goalXFor(p.team);
  const gy = PITCH_CENTER_Y + (p.num % 2 === 0 ? -48 : 48);
  const goalDist = dist(p.x, p.y, gx, PITCH_CENTER_Y);
  const { d: oppDist } = nearestOpponent(p, world);
  const action = { mx: 0, my: 0, sprint: false, wantPass: false, wantShoot: false, passTarget: null, shootY: gy };
  if (goalDist < 220 && ball.z === 0) {
    action.wantShoot = true;
    // Aim for a corner, with a little human error.
    action.shootY = gy + (world.rng() - 0.5) * 36;
    return action;
  }
  if (oppDist < 34 && (p.passCooldown || 0) <= 0) {
    const target = bestPassTarget(p, world);
    if (target) {
      action.wantPass = true;
      action.passTarget = target;
      return action;
    }
  }
  // Dribble at the goal, steering around the nearest opponent.
  let tx = gx;
  let ty = gy;
  const { opp } = nearestOpponent(p, world);
  if (opp && dist(p.x, p.y, opp.x, opp.y) < 90) {
    const side = p.y < opp.y ? -1 : 1;
    ty = p.y + side * 70;
  }
  const move = moveToward(p, tx, ty, goalDist > 200);
  action.mx = move.mx;
  action.my = move.my;
  action.sprint = move.sprint;
  return action;
}

/** Support runs: hold a shifted formation spot, drifting toward the ball. */
export function supportAction(p, world) {
  const ball = world.ball;
  const spotX = p.homeX + (ball.x - p.homeX) * 0.25;
  const spotY = p.homeY + (ball.y - p.homeY) * 0.35;
  const action = moveToward(p, spotX, spotY, false);
  action.wantPass = false;
  action.wantShoot = false;
  return action;
}

/** Defending: the nearest outfielder presses the carrier, the rest go goal-side. */
export function defendAction(p, world) {
  const ball = world.ball;
  const carrier = ball.owner;
  let nearest = true;
  for (const mate of world.players) {
    if (mate.team !== p.team || mate === p || mate.role === 'GK') continue;
    if (carrier && dist(mate.x, mate.y, carrier.x, carrier.y) < dist(p.x, p.y, carrier.x, carrier.y)) nearest = false;
  }
  if (nearest && carrier) {
    const action = moveToward(p, carrier.x, carrier.y, true);
    action.wantPass = false;
    action.wantShoot = false;
    return action;
  }
  const gx = goalXFor(p.team === 0 ? 1 : 0);
  const spotX = p.homeX * 0.7 + gx * 0.3;
  const spotY = p.homeY + (ball.y - p.homeY) * 0.3;
  const action = moveToward(p, spotX, spotY, false);
  action.wantPass = false;
  action.wantShoot = false;
  return action;
}

/** One decision for any outfield player, from the state of the match. */
export function decideAction(p, world) {
  if (p.role === 'GK') return goalkeeperAction(p, world);
  const ball = world.ball;
  const myTeamHasIt = ball.owner && ball.owner.team === p.team;
  if (ball.owner === p) return carrierAction(p, world);
  if (myTeamHasIt) return supportAction(p, world);
  if (!ball.owner) {
    // Loose ball: the nearest outfielder chases it.
    let nearest = true;
    for (const mate of world.players) {
      if (mate.team !== p.team || mate === p || mate.role === 'GK') continue;
      if (dist(mate.x, mate.y, ball.x, ball.y) < dist(p.x, p.y, ball.x, ball.y)) nearest = false;
    }
    if (nearest) {
      const action = moveToward(p, ball.x, ball.y, true);
      action.wantPass = false;
      action.wantShoot = false;
      return action;
    }
    return supportAction(p, world);
  }
  return defendAction(p, world);
}

/** The autopilot that drives the human side in staged screenshots. */
export function autopilotAction(p, world) {
  return decideAction(p, world);
}
