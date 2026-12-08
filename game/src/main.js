// Game loop: title, play, goal celebration, full time. With ?shot=
// in the URL the game stages one screenshot scene and holds it still.
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { createWorld, humanAction, PHASE_FULLTIME, PHASE_GOAL, PHASE_PLAY, PHASE_TITLE, resetKickoff, stepWorld } from './world.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');
const sound = new SoundBank();
const input = new Input(canvas);
const world = createWorld(seed);

let time = 0;
let last = performance.now();

function render() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawWorld(ctx, world, time);
}

function startMatch() {
  sound.ensure();
  sound.click();
  resetKickoff(world, 0);
  world.phase = PHASE_PLAY;
  sound.whistle(false);
}

function restartMatch() {
  sound.ensure();
  resetKickoff(world, 0);
  world.score = [0, 0];
  world.clock = 120;
  world.phase = PHASE_PLAY;
  sound.whistle(false);
}

if (shotName) {
  // Screenshot mode: stage the scene once and keep drawing the same
  // frozen frame, so the capture is deterministic.
  stageShot(shotName, world);
  time = shotName === 'goal' ? 0.8 : 1.2;
  const frozen = () => {
    render();
    requestAnimationFrame(frozen);
  };
  frozen();
} else {
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;

    if (input.consumeKey('m')) sound.muted = !sound.muted;
    if (world.phase === PHASE_TITLE) {
      if (input.consumeKey('enter') || input.consumeClick()) startMatch();
    } else if (world.phase === PHASE_FULLTIME) {
      if (input.consumeKey('r') || input.consumeClick()) restartMatch();
    } else if (world.phase === PHASE_PLAY) {
      const action = humanAction(world, input);
      stepWorld(world, action, dt, sound);
    } else if (world.phase === PHASE_GOAL) {
      stepWorld(world, null, dt, sound);
    }
    input.endFrame();
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
