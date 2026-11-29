// CRASHYARD bootstrap: build the toolbar from the tool list, wire the
// buttons, run the fixed-step loop, and keep the score and challenge panel
// in step. With ?shot=<name> it stages one deterministic scene, draws it
// once, and stops — that is how the screenshots are taken.
import { STEP, TOOLS, VIEW } from './config.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { chime, crack, ensureAudio, thud } from './sound.js';
import {
  createWorld,
  demoScene,
  gust,
  hangWreckingBall,
  releaseWreckingBall,
  stepWorld,
} from './world.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1);

const canvas = document.getElementById('yard');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const challengesEl = document.getElementById('challenges');
const statusEl = document.getElementById('status');

let world = shotName ? stageShot(shotName, seed) : createWorld(seed);
if (!shotName) demoScene(world);

const input = createInput(canvas, world, {
  onPlace() {
    updateHud();
  },
  onErase() {
    updateHud();
  },
  onTool(id) {
    syncToolbar(id);
  },
  onPause() {
    world.paused = !world.paused;
    statusEl.textContent = world.paused ? 'Paused' : 'Playing';
  },
  onClear() {
    clearWorld();
  },
});

function clearWorld() {
  // Reset the same object in place: the input handlers hold this reference.
  const paused = world.paused;
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  world.paused = paused;
  input.tool = 'grab';
  input.ghost = null;
  input.grabbed = null;
  syncToolbar('grab');
  updateHud();
}

function syncToolbar(activeId) {
  for (const button of document.querySelectorAll('#toolbar [data-tool]')) {
    button.classList.toggle('active', button.dataset.tool === activeId);
  }
}

function buildToolbar() {
  const bar = document.getElementById('toolbar');
  for (const tool of TOOLS) {
    const button = document.createElement('button');
    button.dataset.tool = tool.id;
    button.textContent = `${tool.label} (${tool.key})`;
    button.title = tool.hint;
    button.addEventListener('click', () => {
      ensureAudio();
      input.tool = tool.id;
      syncToolbar(tool.id);
    });
    bar.appendChild(button);
  }
  const actions = [
    ['release', 'Release Ball (R)', () => releaseWreckingBall(world)],
    ['rehang', 'Re-hang Ball', () => hangWreckingBall(world)],
    ['wind-left', 'Wind ← (W)', () => gust(world, -1)],
    ['wind-right', 'Wind →', () => gust(world, 1)],
    ['pause', 'Pause (Space)', () => {
      world.paused = !world.paused;
      statusEl.textContent = world.paused ? 'Paused' : 'Playing';
    }],
    ['clear', 'Clear (C)', () => clearWorld()],
  ];
  for (const [id, label, fn] of actions) {
    const button = document.createElement('button');
    button.dataset.action = id;
    button.textContent = label;
    button.addEventListener('click', () => {
      ensureAudio();
      fn();
    });
    bar.appendChild(button);
  }
}

function updateHud() {
  scoreEl.textContent = `Score ${world.score} · Parts ${world.parts.filter((p) => p.alive && p.kind !== 'wreck').length} · Broken ${world.brokenCount}`;
  challengesEl.innerHTML = '';
  for (const ch of world.challenges) {
    const li = document.createElement('li');
    li.className = ch.done ? 'done' : '';
    li.textContent = `${ch.done ? '✓ ' : '○ '}${ch.name} — ${ch.text}`;
    challengesEl.appendChild(li);
  }
}

function drainEvents() {
  for (const event of world.events) {
    if (event === 'break' || event === 'egg-crack') crack();
    if (event.startsWith('challenge:')) chime();
  }
  world.events.length = 0;
}

let last = performance.now();
let accumulator = 0;
let lastThudAt = 0;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    const hardest = stepWorld(world, STEP);
    if (hardest > 500 && now - lastThudAt > 120) {
      thud(hardest);
      lastThudAt = now;
    }
    accumulator -= STEP;
  }
  drainEvents();
  render(ctx, world, input.ghost);
  updateHud();
  requestAnimationFrame(frame);
}

buildToolbar();
syncToolbar('grab');
updateHud();

if (shotName) {
  // One staged frame, then stop: the screenshot is deterministic.
  render(ctx, world, null);
  updateHud();
  window.__crashyardReady = true;
} else {
  requestAnimationFrame(frame);
}
