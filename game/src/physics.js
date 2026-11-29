// The physics core: verlet point masses joined by rods and ropes, colliding
// with the yard's ground segments and with each other. Fixed-step and
// deterministic — the same inputs always give the same yard. No library.
import { GRAVITY, ITERATIONS, SUBSTEPS, STEP, VIEW } from './config.js';

let nextParticleId = 1;
let nextConstraintId = 1;

/** A point mass. `ox`/`oy` is where it was last step (verlet integration). */
export function makeParticle(x, y, radius, invMass, fixed = false) {
  return {
    id: nextParticleId,
    x,
    y,
    ox: x,
    oy: y,
    radius,
    invMass: fixed ? 0 : invMass,
    fixed,
    // Last hard impact speed, read by the world for sounds and egg cracks.
    impact: 0,
  };
}

/**
 * A link between two particles. A rod holds its rest length both ways; a rope
 * only stops the pair drifting further apart than its rest length. A link
 * snaps when stretched past `breakStrain` (Infinity never snaps).
 */
export function makeConstraint(a, b, type, breakStrain = Infinity) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    id: nextConstraintId,
    a,
    b,
    type,
    rest: Math.hypot(dx, dy),
    breakStrain,
    alive: true,
  };
}

export function resetIds() {
  nextParticleId = 1;
  nextConstraintId = 1;
}

/**
 * One fixed physics step of the particle list against the ground segments.
 * `wind` is a horizontal acceleration applied this step; `onBreak` is called
 * with each constraint that snaps. Returns the hardest impact this step.
 */
export function stepPhysics(particles, constraints, grounds, wind, onBreak) {
  const dt = STEP / SUBSTEPS;
  let hardest = 0;
  for (let sub = 0; sub < SUBSTEPS; sub += 1) {
    for (const p of particles) {
      if (p.fixed || p.invMass === 0) continue;
      const vx = (p.x - p.ox) * 0.995;
      const vy = (p.y - p.oy) * 0.995;
      p.ox = p.x;
      p.oy = p.y;
      p.x += vx + wind * dt * dt;
      p.y += vy + GRAVITY * dt * dt;
    }
    for (let iter = 0; iter < ITERATIONS; iter += 1) {
      // Alternate the sweep direction each pass: a fixed order biases a tall
      // truss one way until it walks over, so even passes run forward and
      // odd passes run backward, and the bias cancels.
      const forward = iter % 2 === 0;
      for (let k = 0; k < constraints.length; k += 1) {
        const c = constraints[forward ? k : constraints.length - 1 - k];
        if (!c.alive) continue;
        const dx = c.b.x - c.a.x;
        const dy = c.b.y - c.a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const strain = (dist - c.rest) / c.rest;
        if (strain > c.breakStrain) {
          c.alive = false;
          if (onBreak) onBreak(c, strain);
          continue;
        }
        if (c.type === 'rope' && dist <= c.rest) continue;
        const diff = (dist - c.rest) / dist;
        const wa = c.a.invMass;
        const wb = c.b.invMass;
        const sum = wa + wb;
        if (sum === 0) continue;
        const fa = (wa / sum) * diff;
        const fb = (wb / sum) * diff;
        c.a.x += dx * fa;
        c.a.y += dy * fa;
        c.b.x -= dx * fb;
        c.b.y -= dy * fb;
      }
      collideGround(particles, grounds);
      collideParticles(particles);
    }
    groundFriction(particles, grounds);
  }
  for (const p of particles) {
    const speed = Math.hypot(p.x - p.ox, p.y - p.oy) / STEP;
    p.impact = speed;
    if (speed > hardest) hardest = speed;
  }
  return hardest;
}

/** Ground friction, once per substep after the constraint iterations. A tall
 * truss has no grip without it: its base slides out from under it and the
 * whole tower walks over. On flat ground (normal near vertical) a slow
 * particle is pinned outright — static friction — and a fast one loses a
 * little speed, so balls still roll. Slopes and walls are left alone, so a
 * cart still rolls down the ramp and wreckage still slides into the pit. */
function groundFriction(particles, grounds) {
  for (const p of particles) {
    if (p.fixed || p.invMass === 0) continue;
    for (const g of grounds) {
      const dx = g.x2 - g.x1;
      const dy = g.y2 - g.y1;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((p.x - g.x1) * dx + (p.y - g.y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = g.x1 + dx * t;
      const cy = g.y1 + dy * t;
      const ox = p.x - cx;
      const oy = p.y - cy;
      const dist = Math.hypot(ox, oy);
      if (dist >= p.radius + 1) continue;
      const ny = dist > 0.0001 ? oy / dist : -1;
      if (Math.abs(ny) < 0.96) continue;
      const vx = p.x - p.ox;
      if (Math.abs(vx) < 0.3) p.ox = p.x;
      else p.ox = p.x - vx * 0.98;
      break;
    }
  }
}

/** Push every particle out of the ground segments and the yard's walls. */
function collideGround(particles, grounds) {
  for (const p of particles) {
    for (const g of grounds) {
      const dx = g.x2 - g.x1;
      const dy = g.y2 - g.y1;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((p.x - g.x1) * dx + (p.y - g.y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = g.x1 + dx * t;
      const cy = g.y1 + dy * t;
      const ox = p.x - cx;
      const oy = p.y - cy;
      const dist = Math.hypot(ox, oy);
      if (dist < p.radius && dist > 0.0001) {
        const push = (p.radius - dist) / dist;
        p.x += ox * push;
        p.y += oy * push;
      } else if (dist <= 0.0001) {
        p.y = cy - p.radius;
      }
    }
    if (p.x < p.radius) p.x = p.radius;
    if (p.x > VIEW.width - p.radius) p.x = VIEW.width - p.radius;
    if (p.y > VIEW.height - p.radius) p.y = VIEW.height - p.radius;
  }
}

/** Circle-versus-circle collisions, weighted by inverse mass. */
function collideParticles(particles) {
  for (let i = 0; i < particles.length; i += 1) {
    const a = particles[i];
    for (let j = i + 1; j < particles.length; j += 1) {
      const b = particles[j];
      const sum = a.invMass + b.invMass;
      if (sum === 0) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = a.radius + b.radius;
      const dist2 = dx * dx + dy * dy;
      if (dist2 >= min * min || dist2 === 0) continue;
      const dist = Math.sqrt(dist2);
      const push = (min - dist) / dist;
      const fa = (a.invMass / sum) * push;
      const fb = (b.invMass / sum) * push;
      a.x -= dx * fa;
      a.y -= dy * fa;
      b.x += dx * fb;
      b.y += dy * fb;
    }
  }
}
