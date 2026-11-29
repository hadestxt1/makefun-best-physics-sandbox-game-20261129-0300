// The screenshot scenes behind ?shot=cover|collapse|flight|play. Each one
// builds a real yard with the same functions a player uses, then steps the
// real physics forward a fixed number of steps, so the frame is what a short
// game really looks like — and the same seed always gives the same frame.
import { STEP } from './config.js';
import {
  addBall,
  addCart,
  addCrate,
  addEgg,
  addTower,
  addTrussBridge,
  addWeight,
  addWheel,
  createWorld,
  demoScene,
  gust,
  releaseWreckingBall,
  stepWorld,
} from './world.js';

function runSteps(world, seconds) {
  const count = Math.round(seconds / STEP);
  for (let i = 0; i < count; i += 1) stepWorld(world, STEP);
}

/** Set the wrecking ball swinging gently instead of hanging dead still. */
function swingBall(world) {
  const ball = world.ball;
  ball.ox = ball.x - 2.2;
  ball.oy = ball.y;
}

/**
 * Stage the named scene on a fresh world and return the world ready to draw.
 * Any other name stages the cover.
 */
export function stageShot(name, seed = 1) {
  const world = createWorld(seed);
  if (name === 'collapse') {
    addTrussBridge(world);
    addWeight(world, 600, 600);
    addWeight(world, 680, 590);
    addWeight(world, 720, 620);
    addBall(world, 560, 560);
    addBall(world, 740, 540);
    releaseWreckingBall(world);
    runSteps(world, 1.1);
    return world;
  }
  if (name === 'flight') {
    // Launch the cart over the gap: a real verlet push, 520 px/s right and
    // 300 px/s up, then let gravity carry it across the pit.
    const cart = addCart(world, 360, 620);
    for (const p of cart.particles) {
      p.ox = p.x - (520 * STEP);
      p.oy = p.y + (300 * STEP);
    }
    addBall(world, 200, 600);
    addBall(world, 260, 540);
    addBall(world, 900, 620);
    addCrate(world, 980, 600);
    runSteps(world, 0.62);
    return world;
  }
  if (name === 'play') {
    demoScene(world);
    addCart(world, 900, 620);
    addBall(world, 150, 480);
    addWheel(world, 250, 560);
    runSteps(world, 3.0);
    return world;
  }
  // Cover: tower, bridge, balls in the air, ball swinging. The tall tower
  // stands on the right plateau, clear of the crane's swing; the cart is
  // left to the flight shot, where it belongs.
  addTower(world, 820, 5);
  addTrussBridge(world);
  addBall(world, 300, 520);
  addBall(world, 350, 460);
  addWheel(world, 990, 620);
  addCrate(world, 1050, 580);
  addEgg(world, 200, 670);
  swingBall(world);
  runSteps(world, 2.0);
  return world;
}

export const SHOT_NAMES = ['cover', 'collapse', 'flight', 'play'];
