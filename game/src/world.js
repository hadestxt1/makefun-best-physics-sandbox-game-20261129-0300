// The yard: everything the player builds, the crane and its wrecking ball,
// the challenges, and the score. Parts are groups of physics particles;
// the world steps them, watches the challenges, and reports what happened.
import {
  CHALLENGES,
  GROUND_Y,
  HEIGHT_LINE_Y,
  MATERIAL,
  PIT,
  VIEW,
} from './config.js';
import { makeConstraint, makeParticle, resetIds, stepPhysics } from './physics.js';
import { mulberry32, range } from './random.js';

let nextPartId = 1;

/** The yard's ground as line segments: two plateaus, the pit, and a ramp. */
export function groundSegments() {
  return [
    { x1: 0, y1: GROUND_Y, x2: PIT.x1, y2: GROUND_Y },
    { x1: PIT.x1, y1: GROUND_Y, x2: PIT.x1, y2: VIEW.height },
    { x1: PIT.x1, y1: VIEW.height, x2: PIT.x2, y2: VIEW.height },
    { x1: PIT.x2, y1: VIEW.height, x2: PIT.x2, y2: GROUND_Y },
    { x1: PIT.x2, y1: GROUND_Y, x2: 1020, y2: GROUND_Y },
    // The launch ramp on the right plateau.
    { x1: 1020, y1: GROUND_Y, x2: 1180, y2: GROUND_Y - 120 },
    { x1: 1180, y1: GROUND_Y - 120, x2: VIEW.width, y2: GROUND_Y - 120 },
  ];
}

export function createWorld(seed = 1) {
  resetIds();
  nextPartId = 1;
  const rand = mulberry32(seed);
  const world = {
    seed,
    rand,
    particles: [],
    constraints: [],
    parts: [],
    debris: [],
    grounds: groundSegments(),
    wind: 0,
    windTime: 0,
    paused: false,
    time: 0,
    score: 0,
    brokenCount: 0,
    // The crane on the left plateau and its wrecking ball.
    crane: { x: 150, y: 150, arm: 210 },
    ball: null,
    ballRope: null,
    ballReleased: false,
    challenges: CHALLENGES.map((c) => ({ ...c, done: false, hold: 0 })),
    events: [],
  };
  hangWreckingBall(world);
  return world;
}

/** Hang a fresh wrecking ball from the crane's arm, straight below it so it
 * hangs still until something moves it. */
export function hangWreckingBall(world) {
  const anchor = makeParticle(world.crane.x + world.crane.arm, world.crane.y, 4, 0, true);
  const ball = makeParticle(world.crane.x + world.crane.arm, world.crane.y + 190, 26, 0.06);
  const rope = makeConstraint(anchor, ball, 'rope', Infinity);
  world.particles.push(anchor, ball);
  world.constraints.push(rope);
  world.ball = ball;
  world.ballRope = rope;
  world.ballReleased = false;
  world.parts.push({ id: nextPartId, kind: 'wreck', particles: [anchor, ball], constraints: [rope] });
}

/** Let the wrecking ball fly free of its rope. */
export function releaseWreckingBall(world) {
  if (world.ballRope) world.ballRope.alive = false;
  world.ballReleased = true;
  world.events.push('release');
}

/** A gust of wind, left or right, for two seconds. */
export function gust(world, direction) {
  world.wind = direction * 520;
  world.windTime = 2;
  world.events.push(direction > 0 ? 'wind-right' : 'wind-left');
}

function addPart(world, kind, particles, constraints, extra = {}) {
  const part = { id: nextPartId, kind, particles, constraints, alive: true, ...extra };
  nextPartId += 1;
  world.particles.push(...particles);
  world.constraints.push(...constraints);
  world.parts.push(part);
  return part;
}

/** A beam, plank or rope stretched between two points the player dragged. */
export function addSpan(world, kind, x1, y1, x2, y2) {
  const mat = MATERIAL[kind];
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 24 || length > 420) return null;
  const r = kind === 'rope' ? 4 : 6;
  const inv = kind === 'rope' ? 0.9 : 1.1 / Math.max(1, length / 60);
  const a = makeParticle(x1, y1, r, inv * mat.density);
  const b = makeParticle(x2, y2, r, inv * mat.density);
  const link = makeConstraint(a, b, kind === 'rope' ? 'rope' : 'rod', mat.breakStrain);
  return addPart(world, kind, [a, b], [link], { material: kind });
}

export function addBall(world, x, y) {
  const p = makeParticle(x, y, 18, 0.8);
  return addPart(world, 'ball', [p], [], { radius: 18 });
}

export function addWheel(world, x, y) {
  const centre = makeParticle(x, y, 7, 0.5);
  const rim = [];
  const links = [];
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const p = makeParticle(x + Math.cos(a) * 22, y + Math.sin(a) * 22, 6, 0.5);
    rim.push(p);
    links.push(makeConstraint(centre, p, 'rod', Infinity));
  }
  // Close the rim ring properly: link each rim particle to the next one.
  for (let i = 0; i < 5; i += 1) {
    links.push(makeConstraint(rim[i], rim[(i + 1) % 5], 'rod', Infinity));
  }
  return addPart(world, 'wheel', [centre, ...rim], links, { radius: 24 });
}

export function addCrate(world, x, y) {
  const s = 26;
  const corners = [
    makeParticle(x - s, y - s, 7, 0.7),
    makeParticle(x + s, y - s, 7, 0.7),
    makeParticle(x + s, y + s, 7, 0.7),
    makeParticle(x - s, y + s, 7, 0.7),
  ];
  const links = [];
  for (let i = 0; i < 4; i += 1) {
    links.push(makeConstraint(corners[i], corners[(i + 1) % 4], 'rod', 0.12));
  }
  links.push(makeConstraint(corners[0], corners[2], 'rod', 0.12));
  links.push(makeConstraint(corners[1], corners[3], 'rod', 0.12));
  return addPart(world, 'crate', corners, links, { half: s });
}

export function addWeight(world, x, y) {
  const p = makeParticle(x, y, 20, 0.14);
  return addPart(world, 'weight', [p], [], { radius: 20 });
}

export function addEgg(world, x, y) {
  const p = makeParticle(x, y, 13, 0.9);
  return addPart(world, 'egg', [p], [], { radius: 13, cracked: false });
}

/** A truss tower: columns of shared particles, so every level is joined to the
 * one below it instead of merely resting on it. `levels` frames high. */
export function addTower(world, x, levels = 4) {
  const rows = levels + 1;
  const grid = [];
  const links = [];
  for (let r = 0; r < rows; r += 1) {
    // The footing sits exactly on the ground (radius 6 above it), so the
    // tower starts at rest instead of dropping four pixels and jolting.
    const y = GROUND_Y - 6 - r * 90;
    // The footing is heavy: a tall truss walks over when its base is as light
    // as its top, so the bottom row carries five times the mass.
    const foot = r === 0 ? 0.15 : 0.9;
    grid.push([makeParticle(x, y, 6, foot), makeParticle(x + 110, y, 6, foot)]);
  }
  for (let r = 0; r < rows; r += 1) {
    links.push(makeConstraint(grid[r][0], grid[r][1], 'rod', 0.09));
    if (r < levels) {
      links.push(makeConstraint(grid[r][0], grid[r + 1][0], 'rod', 0.09));
      links.push(makeConstraint(grid[r][1], grid[r + 1][1], 'rod', 0.09));
      links.push(makeConstraint(grid[r][0], grid[r + 1][1], 'rod', 0.09));
      links.push(makeConstraint(grid[r][1], grid[r + 1][0], 'rod', 0.09));
    }
  }
  for (const c of links) c.mat = 'beam';
  const flat = grid.flat();
  return addPart(world, 'tower', flat, links, { material: 'beam' });
}

/** A truss bridge across the pit: two chords, verticals and diagonals, all
 * sharing joints, so it holds until it is truly overloaded. */
export function addTrussBridge(world) {
  const xs = [480, 540, 600, 660, 720, 780];
  const top = 620;
  const deck = 680;
  const lower = xs.map((x) => makeParticle(x, deck, 6, 0.9));
  const upper = xs.map((x) => makeParticle(x, top, 6, 0.9));
  const links = [];
  for (let i = 0; i < xs.length - 1; i += 1) {
    const chord = makeConstraint(lower[i], lower[i + 1], 'rod', 0.05);
    chord.mat = 'plank';
    links.push(chord);
    const topChord = makeConstraint(upper[i], upper[i + 1], 'rod', 0.05);
    topChord.mat = 'plank';
    links.push(topChord);
    links.push(makeConstraint(lower[i], upper[i], 'rod', 0.09));
    links.push(makeConstraint(lower[i], upper[i + 1], 'rod', 0.09));
  }
  links.push(makeConstraint(lower[xs.length - 1], upper[xs.length - 1], 'rod', 0.09));
  for (const c of links) if (!c.mat) c.mat = 'beam';
  return addPart(world, 'bridge', [...lower, ...upper], links, { material: 'plank' });
}
export function addCart(world, x, y) {
  const c1 = makeParticle(x - 42, y, 7, 0.5);
  const c2 = makeParticle(x + 42, y, 7, 0.5);
  const top = makeParticle(x, y - 52, 7, 0.6);
  const wheels = [];
  const links = [];
  for (const c of [c1, c2]) {
    const rim = [];
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const p = makeParticle(c.x + Math.cos(a) * 22, c.y + Math.sin(a) * 22, 6, 0.5);
      rim.push(p);
      links.push(makeConstraint(c, p, 'rod', Infinity));
    }
    for (let i = 0; i < 5; i += 1) {
      links.push(makeConstraint(rim[i], rim[(i + 1) % 5], 'rod', Infinity));
    }
    wheels.push(...rim);
  }
  links.push(makeConstraint(c1, c2, 'rod', 0.1));
  links.push(makeConstraint(c1, top, 'rod', 0.1));
  links.push(makeConstraint(c2, top, 'rod', 0.1));
  const part = addPart(world, 'cart', [c1, c2, top, ...wheels], links, { wheels: [c1, c2] });
  return part;
}

/** Remove a part and every particle and link that belongs to it. */
export function removePart(world, part) {
  part.alive = false;
  const dead = new Set(part.particles);
  world.particles = world.particles.filter((p) => !dead.has(p));
  world.constraints = world.constraints.filter(
    (c) => c.alive && !dead.has(c.a) && !dead.has(c.b),
  );
  world.parts = world.parts.filter((p) => p !== part);
}

/** The part whose nearest particle lies within `maxDist` of a point. */
export function partNear(world, x, y, maxDist = 26) {
  let best = null;
  let bestDist = maxDist;
  for (const part of world.parts) {
    if (!part.alive || part.kind === 'wreck') continue;
    for (const p of part.particles) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = part;
      }
    }
  }
  return best;
}

/** The nearest loose particle to a point, for grabbing and dragging. */
export function particleNear(world, x, y, maxDist = 30) {
  let best = null;
  let bestDist = maxDist;
  for (const p of world.particles) {
    if (p.fixed) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

function scatterDebris(world, x, y, rand) {
  for (let i = 0; i < 7; i += 1) {
    world.debris.push({
      x,
      y,
      vx: range(rand, -160, 160),
      vy: range(rand, -260, -40),
      life: range(rand, 0.4, 0.9),
      size: range(rand, 2, 5),
    });
  }
}

/** Advance the yard one fixed step; returns the hardest impact this step. */
export function stepWorld(world, dt) {
  if (world.paused) return 0;
  world.time += dt;
  if (world.windTime > 0) {
    world.windTime -= dt;
    if (world.windTime <= 0) world.wind = 0;
  }
  const hardest = stepPhysics(world.particles, world.constraints, world.grounds, world.wind, (c) => {
    world.brokenCount += 1;
    scatterDebris(world, (c.a.x + c.b.x) / 2, (c.a.y + c.b.y) / 2, world.rand);
    world.events.push('break');
  });
  for (const d of world.debris) {
    d.life -= dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 500 * dt;
  }
  world.debris = world.debris.filter((d) => d.life > 0);
  // A hard knock cracks an egg; a cracked egg is out of the game.
  for (const part of world.parts) {
    if (part.kind !== 'egg' || part.cracked) continue;
    const p = part.particles[0];
    if (p.impact > 620) {
      part.cracked = true;
      scatterDebris(world, p.x, p.y, world.rand);
      world.events.push('egg-crack');
    }
  }
  updateChallenges(world, dt);
  world.score = scoreWorld(world);
  return hardest;
}

function anyBeamCrossingGap(world) {
  for (const part of world.parts) {
    if (part.kind !== 'beam' && part.kind !== 'plank') continue;
    const [a, b] = part.particles;
    if (!a || !b) continue;
    const left = Math.min(a.x, b.x);
    const right = Math.max(a.x, b.x);
    if (left < PIT.x1 - 10 && right > PIT.x2 + 10) return true;
  }
  return false;
}

function updateChallenges(world, dt) {
  for (const ch of world.challenges) {
    if (ch.done) continue;
    let holding = false;
    if (ch.id === 'bridge') holding = anyBeamCrossingGap(world);
    if (ch.id === 'tower') {
      holding = world.particles.some((p) => !p.fixed && p.y < HEIGHT_LINE_Y);
    }
    if (ch.id === 'egg') {
      holding = world.parts.some((p) => p.kind === 'egg' && !p.cracked);
    }
    ch.hold = holding ? ch.hold + dt : 0;
    if (ch.hold >= ch.holdSeconds) {
      ch.done = true;
      world.events.push(`challenge:${ch.id}`);
    }
  }
}

function scoreWorld(world) {
  const built = world.parts.filter((p) => p.alive && p.kind !== 'wreck').length;
  const top = world.particles.reduce((m, p) => (!p.fixed ? Math.min(m, p.y) : m), GROUND_Y);
  const height = Math.max(0, Math.round((GROUND_Y - top) / 10));
  const done = world.challenges.filter((c) => c.done).length;
  return built * 10 + height + done * 150 - world.brokenCount * 5;
}

/** A starter yard so the game opens looking alive, not empty. */
export function demoScene(world) {
  addTower(world, 400, 3);
  addTrussBridge(world);
  addBall(world, 300, 560);
  addBall(world, 340, 500);
  addWheel(world, 900, 620);
  addCrate(world, 880, 560);
  addEgg(world, 200, 670);
}
