// Staged screenshot scenes behind ?shot=kickoff|play|goal|fulltime.
// Each scene plays the real match rules forward from a fresh world for a
// fixed number of steps, steered by the same autopilot that drives the
// AI players, so every frame is what a real game looks like and the same
// seed always gives the same frame.
import { MATCH_SECONDS, PITCH, PITCH_CENTER_Y } from './config.js';
import { autopilotAction } from './ai.js';
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_PLAY, PHASE_TITLE, createWorld, resetKickoff, stepWorld } from './world.js';

const STEP = 1 / 60;
const PLAY_SECONDS = 34;
const SIM_LIMIT_SECONDS = 150;

/** Drive the controlled Harbor Lights player with the autopilot. */
function autoStep(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.phase !== PHASE_PLAY) break;
    const action = world.controlled ? autopilotAction(world.controlled, world) : null;
    stepWorld(world, action, STEP, null);
  }
}

/**
 * Set `world` to the named scene and return the phase to draw.
 * kickoff: title screen over a fresh pitch.
 * play: open play, a goal or two in, clock running.
 * goal: frozen a moment after a goal, crowd jumping, confetti falling.
 * fulltime: the final whistle, result on the board.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.phase = PHASE_PLAY;
    autoStep(world, PLAY_SECONDS);
    // Open play, not a celebration: if the window ends on a goal, play
    // through the celebration until the next kickoff settles.
    for (let t = 0; t < 6 && world.phase === PHASE_GOAL; t += STEP) {
      stepWorld(world, null, STEP, null);
    }
    return PHASE_PLAY;
  }
  if (name === 'goal') {
    world.clock = MATCH_SECONDS;
    world.phase = PHASE_PLAY;
    // Play until a real goal happens; the autopilot shoots when close.
    let scored = false;
    for (let t = 0; t < SIM_LIMIT_SECONDS; t += STEP) {
      if (world.phase === PHASE_GOAL) {
        scored = true;
        break;
      }
      const action = world.controlled ? autopilotAction(world.controlled, world) : null;
      stepWorld(world, action, STEP, null);
    }
    if (!scored) {
      // Fallback: a clean one-on-one the keeper cannot reach, still
      // scored through the real goal check in stepWorld.
      resetKickoff(world, 0);
      world.clock = 45;
      world.phase = PHASE_PLAY;
      const kicker = world.controlled;
      kicker.x = PITCH.right - 210;
      kicker.y = PITCH_CENTER_Y;
      world.ball.owner = kicker;
      const keeper = world.players.find((p) => p.team === 1 && p.role === 'GK');
      keeper.y = PITCH.top + 40;
      const action = autopilotAction(kicker, world);
      for (let i = 0; i < 240 && world.phase !== PHASE_GOAL; i += 1) {
        stepWorld(world, i === 0 ? action : autopilotAction(world.controlled, world), STEP, null);
      }
    }
    world.goalTimer = Math.max(world.goalTimer, 1.4);
    world.excitement = 1;
    return PHASE_GOAL;
  }
  if (name === 'fulltime') {
    world.phase = PHASE_PLAY;
    autoStep(world, MATCH_SECONDS + 2);
    world.phase = PHASE_FULLTIME;
    world.clock = 0;
    return PHASE_FULLTIME;
  }
  resetKickoff(world, 0);
  world.phase = PHASE_TITLE;
  return PHASE_TITLE;
}

export function shotNames() {
  return ['kickoff', 'play', 'goal', 'fulltime'];
}
