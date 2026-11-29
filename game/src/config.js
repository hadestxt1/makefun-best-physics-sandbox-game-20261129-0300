// CRASHYARD — a junkyard physics sandbox. Shared constants: the yard's size,
// the physics step, every tool's look and behaviour, and the challenge rules.
// Nothing here is a copy of another game: the yard, its crane, its pit and its
// challenges are this game's own.
export const VIEW = { width: 1280, height: 800 };
export const GROUND_Y = 700;
export const PIT = { x1: 520, x2: 760, top: GROUND_Y, bottom: 800 };
export const HEIGHT_LINE_Y = 240;
export const STEP = 1 / 60;
export const GRAVITY = 980;
export const SUBSTEPS = 2;
export const ITERATIONS = 10;
export const MAX_PARTICLES = 900;
export const MAX_CONSTRAINTS = 1400;

// The tools on the build toolbar, in toolbar order. `key` is the keyboard
// shortcut, `kind` tells input.js how a click or drag uses the tool.
export const TOOLS = [
  { id: 'grab', label: 'Grab', key: '1', hint: 'Drag parts around' },
  { id: 'beam', label: 'Beam', key: '2', hint: 'Drag to lay a wooden beam' },
  { id: 'plank', label: 'Plank', key: '3', hint: 'Drag to lay a steel plank' },
  { id: 'rope', label: 'Rope', key: '4', hint: 'Drag to string a rope' },
  { id: 'ball', label: 'Ball', key: '5', hint: 'Click to drop a rubber ball' },
  { id: 'wheel', label: 'Wheel', key: '6', hint: 'Click to drop a wheel' },
  { id: 'crate', label: 'Crate', key: '7', hint: 'Click to drop a crate' },
  { id: 'weight', label: 'Weight', key: '8', hint: 'Click to drop an anvil' },
  { id: 'egg', label: 'Egg', key: '9', hint: 'Click to place a fragile egg' },
  { id: 'erase', label: 'Eraser', key: '0', hint: 'Click a part to remove it' },
];

export const MATERIAL = {
  beam: { color: '#b07a3f', edge: '#7d5426', width: 10, breakStrain: 0.09, density: 1 },
  plank: { color: '#8fa3b0', edge: '#5d6f7c', width: 8, breakStrain: 0.05, density: 2 },
  rope: { color: '#d8c690', edge: '#a89468', width: 3, breakStrain: 0.35, density: 0.4 },
};

export const CHALLENGES = [
  {
    id: 'bridge',
    name: 'Bridge the Gap',
    text: 'Span the pit with beams and hold it 5 seconds',
    holdSeconds: 5,
  },
  {
    id: 'tower',
    name: 'Sky Tower',
    text: 'Get any part above the red line for 3 seconds',
    holdSeconds: 3,
  },
  {
    id: 'egg',
    name: 'Egg Guard',
    text: 'Keep an egg whole for 8 seconds while the ball swings',
    holdSeconds: 8,
  },
];

export const PALETTE = {
  skyTop: '#7ec3ee',
  skyBottom: '#dcefff',
  sun: '#ffd94d',
  hillFar: '#9ccb8f',
  hillNear: '#79b06a',
  ground: '#8a6a45',
  groundTop: '#6fae4e',
  pit: '#4a3826',
  crane: '#e0a52e',
  craneDark: '#9c7420',
  heightLine: '#e33f2f',
  ball: '#e2543e',
  wheel: '#3b3b3b',
  wheelHub: '#d8d8d8',
  crate: '#c98f4e',
  crateEdge: '#8a5f2c',
  weight: '#4c4f57',
  egg: '#fff6dd',
  eggCrack: '#c9a86a',
  ghost: 'rgba(255,255,255,0.55)',
};
