// Mouse and keyboard play: pick a tool from the toolbar, drag to lay beams,
// planks and ropes, click to drop balls, wheels, crates, weights and eggs,
// grab and drag any loose part, erase what you regret. Keyboard shortcuts
// mirror the toolbar; Space pauses, C clears, W blows wind.
import { TOOLS } from './config.js';
import {
  addBall,
  addCart,
  addCrate,
  addEgg,
  addSpan,
  addWeight,
  addWheel,
  gust,
  partNear,
  particleNear,
  releaseWreckingBall,
  removePart,
} from './world.js';
import { ensureAudio, whoosh } from './sound.js';

export function createInput(canvas, world, hooks) {
  const input = {
    tool: 'grab',
    ghost: null,
    dragStart: null,
    grabbed: null,
    grabOffset: { x: 0, y: 0 },
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function snap(v) {
    return Math.round(v / 10) * 10;
  }

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    canvas.setPointerCapture(event.pointerId);
    const p = canvasPoint(event);
    const tool = input.tool;
    if (tool === 'grab') {
      const near = particleNear(world, p.x, p.y);
      if (near) {
        input.grabbed = near;
        input.grabOffset = { x: near.x - p.x, y: near.y - p.y };
      }
      return;
    }
    if (tool === 'erase') {
      const part = partNear(world, p.x, p.y);
      if (part) {
        removePart(world, part);
        hooks.onErase();
      }
      return;
    }
    if (tool === 'beam' || tool === 'plank' || tool === 'rope') {
      input.dragStart = { x: snap(p.x), y: snap(p.y) };
      input.ghost = { x1: snap(p.x), y1: snap(p.y), x2: snap(p.x), y2: snap(p.y) };
      return;
    }
    if (tool === 'ball') addBall(world, p.x, p.y);
    if (tool === 'wheel') addWheel(world, p.x, p.y);
    if (tool === 'crate') addCrate(world, p.x, p.y);
    if (tool === 'weight') addWeight(world, p.x, p.y);
    if (tool === 'egg') addEgg(world, p.x, p.y);
    if (tool === 'cart') addCart(world, p.x, p.y);
    hooks.onPlace(tool);
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(event);
    if (input.grabbed) {
      input.grabbed.x = p.x + input.grabOffset.x;
      input.grabbed.y = p.y + input.grabOffset.y;
      input.grabbed.ox = input.grabbed.x;
      input.grabbed.oy = input.grabbed.y;
      return;
    }
    if (input.dragStart) {
      input.ghost = {
        x1: input.dragStart.x,
        y1: input.dragStart.y,
        x2: snap(p.x),
        y2: snap(p.y),
      };
    }
  });

  canvas.addEventListener('pointerup', (event) => {
    if (input.grabbed) {
      input.grabbed = null;
      return;
    }
    if (input.dragStart) {
      const p = canvasPoint(event);
      const made = addSpan(world, input.tool, input.dragStart.x, input.dragStart.y, snap(p.x), snap(p.y));
      if (made) hooks.onPlace(input.tool);
      input.dragStart = null;
      input.ghost = null;
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    const found = TOOLS.find((t) => t.key === event.key);
    if (found) {
      input.tool = found.id;
      hooks.onTool(found.id);
      return;
    }
    if (event.key === ' ') {
      event.preventDefault();
      hooks.onPause();
    } else if (event.key === 'c' || event.key === 'C') {
      hooks.onClear();
    } else if (event.key === 'w' || event.key === 'W') {
      gust(world, 1);
      whoosh();
    } else if (event.key === 'r' || event.key === 'R') {
      releaseWreckingBall(world);
    }
  });

  return input;
}
