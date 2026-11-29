// Drawing the yard on a 2D canvas: sky, hills, ground and pit, the crane,
// every part, debris, the ghost preview of the drag in progress, and the
// height line the Sky Tower challenge watches. Pure canvas, no images.
import { GROUND_Y, HEIGHT_LINE_Y, MATERIAL, PALETTE, PIT, VIEW } from './config.js';
import { mulberry32, range } from './random.js';

const clouds = [];
{
  const rand = mulberry32(7);
  for (let i = 0; i < 7; i += 1) {
    clouds.push({
      x: range(rand, 0, VIEW.width),
      y: range(rand, 40, 190),
      s: range(rand, 0.7, 1.5),
      v: range(rand, 4, 10),
    });
  }
}

function drawCloud(ctx, c, time) {
  const x = ((c.x + time * c.v) % (VIEW.width + 220)) - 110;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(x, c.y, 52 * c.s, 20 * c.s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 34 * c.s, c.y + 6 * c.s, 36 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 36 * c.s, c.y + 8 * c.s, 30 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGround(ctx) {
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND_Y, PIT.x1, VIEW.height - GROUND_Y);
  ctx.fillRect(PIT.x2, GROUND_Y, VIEW.width - PIT.x2, VIEW.height - GROUND_Y);
  ctx.fillStyle = PALETTE.pit;
  ctx.fillRect(PIT.x1, GROUND_Y, PIT.x2 - PIT.x1, VIEW.height - GROUND_Y);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, GROUND_Y - 6, PIT.x1, 10);
  ctx.fillRect(PIT.x2, GROUND_Y - 6, VIEW.width - PIT.x2, 10);
  // The launch ramp on the right plateau.
  ctx.fillStyle = PALETTE.ground;
  ctx.beginPath();
  ctx.moveTo(1020, GROUND_Y);
  ctx.lineTo(1180, GROUND_Y - 120);
  ctx.lineTo(VIEW.width, GROUND_Y - 120);
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.groundTop;
  ctx.beginPath();
  ctx.moveTo(1020, GROUND_Y - 6);
  ctx.lineTo(1180, GROUND_Y - 126);
  ctx.lineTo(VIEW.width, GROUND_Y - 126);
  ctx.lineTo(VIEW.width, GROUND_Y - 116);
  ctx.lineTo(1180, GROUND_Y - 116);
  ctx.lineTo(1020, GROUND_Y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,235,200,0.8)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('THE GAP', PIT.x1 + 62, GROUND_Y + 34);
}

function drawHeightLine(ctx) {
  ctx.strokeStyle = PALETTE.heightLine;
  ctx.setLineDash([12, 8]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT_LINE_Y);
  ctx.lineTo(VIEW.width, HEIGHT_LINE_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = PALETTE.heightLine;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('SKY TOWER LINE', 560, HEIGHT_LINE_Y - 10);
}

function drawCrane(ctx, world) {
  const c = world.crane;
  ctx.strokeStyle = PALETTE.craneDark;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c.x - 40, GROUND_Y);
  ctx.lineTo(c.x - 40, c.y + 30);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(c.x + c.arm, c.y);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.crane;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(c.x - 40, GROUND_Y);
  ctx.lineTo(c.x - 40, c.y + 30);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(c.x + c.arm, c.y);
  ctx.stroke();
  ctx.fillStyle = PALETTE.craneDark;
  ctx.fillRect(c.x - 58, GROUND_Y - 26, 36, 26);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('CRANE', c.x - 56, GROUND_Y - 32);
  // The wrecking ball's chain and ball — no chain once the ball is released.
  const anchor = world.ballRope && world.ballRope.alive ? world.ballRope.a : null;
  const ball = world.ball;
  if (anchor && ball) {
    ctx.strokeStyle = '#2c2c2c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(anchor.x, anchor.y);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
    ctx.fillStyle = '#33333a';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(ball.x - 8, ball.y - 8, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpan(ctx, part) {
  const [a, b] = part.particles;
  const mat = MATERIAL[part.material];
  ctx.strokeStyle = mat.edge;
  ctx.lineWidth = mat.width + 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.strokeStyle = mat.color;
  ctx.lineWidth = mat.width;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.fillStyle = mat.edge;
  ctx.beginPath();
  ctx.arc(a.x, a.y, mat.width / 2 + 1, 0, Math.PI * 2);
  ctx.arc(b.x, b.y, mat.width / 2 + 1, 0, Math.PI * 2);
  ctx.fill();
}

function drawBall(ctx, part) {
  const p = part.particles[0];
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(p.x, p.y, part.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(p.x - 5, p.y - 6, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawWheel(ctx, part) {
  const centre = part.particles[0];
  const rim = part.particles.slice(1);
  ctx.strokeStyle = PALETTE.wheel;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, part.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 3;
  for (const r of rim) {
    ctx.beginPath();
    ctx.moveTo(centre.x, centre.y);
    ctx.lineTo(r.x, r.y);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.wheelHub;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrate(ctx, part) {
  const ps = part.particles;
  ctx.fillStyle = PALETTE.crate;
  ctx.beginPath();
  ctx.moveTo(ps[0].x, ps[0].y);
  for (let i = 1; i < 4; i += 1) ctx.lineTo(ps[i].x, ps[i].y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.crateEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ps[0].x, ps[0].y);
  ctx.lineTo(ps[2].x, ps[2].y);
  ctx.moveTo(ps[1].x, ps[1].y);
  ctx.lineTo(ps[3].x, ps[3].y);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.crateEdge;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ps[0].x, ps[0].y);
  for (let i = 1; i < 4; i += 1) ctx.lineTo(ps[i].x, ps[i].y);
  ctx.closePath();
  ctx.stroke();
}

function drawWeight(ctx, part) {
  const p = part.particles[0];
  ctx.fillStyle = PALETTE.weight;
  ctx.beginPath();
  ctx.arc(p.x, p.y, part.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f3238';
  ctx.fillRect(p.x - 8, p.y - part.radius - 6, 16, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('1T', p.x - 7, p.y + 5);
}

function drawEgg(ctx, part) {
  const p = part.particles[0];
  ctx.fillStyle = PALETTE.egg;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, part.radius, part.radius * 1.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.eggCrack;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, part.radius, part.radius * 1.25, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (part.cracked) {
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - 10);
    ctx.lineTo(p.x, p.y - 2);
    ctx.lineTo(p.x - 4, p.y + 6);
    ctx.lineTo(p.x + 5, p.y + 12);
    ctx.stroke();
  }
}

function drawCart(ctx, part) {
  const [c1, c2, top, ...rest] = part.particles;
  const wheels = part.wheels || [];
  for (const w of wheels) {
    ctx.strokeStyle = PALETTE.wheel;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.wheelHub;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#7d5426';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c1.x, c1.y);
  ctx.lineTo(c2.x, c2.y);
  ctx.lineTo(top.x, top.y);
  ctx.lineTo(c1.x, c1.y);
  ctx.stroke();
  ctx.fillStyle = '#b07a3f';
  ctx.beginPath();
  ctx.moveTo(c1.x, c1.y);
  ctx.lineTo(c2.x, c2.y);
  ctx.lineTo(top.x, top.y);
  ctx.closePath();
  ctx.fill();
  void rest;
}

function drawTruss(ctx, part) {
  for (const c of part.constraints) {
    if (!c.alive) continue;
    const mat = MATERIAL[c.mat || 'beam'];
    ctx.strokeStyle = mat.edge;
    ctx.lineWidth = mat.width + 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(c.a.x, c.a.y);
    ctx.lineTo(c.b.x, c.b.y);
    ctx.stroke();
    ctx.strokeStyle = mat.color;
    ctx.lineWidth = mat.width;
    ctx.beginPath();
    ctx.moveTo(c.a.x, c.a.y);
    ctx.lineTo(c.b.x, c.b.y);
    ctx.stroke();
  }
  for (const p of part.particles) {
    ctx.fillStyle = '#7d5426';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPart(ctx, part) {
  if (!part.alive) return;
  switch (part.kind) {
    case 'beam':
    case 'plank':
    case 'rope':
      drawSpan(ctx, part);
      break;
    case 'tower':
    case 'bridge':
      drawTruss(ctx, part);
      break;
    case 'ball':
      drawBall(ctx, part);
      break;
    case 'wheel':
      drawWheel(ctx, part);
      break;
    case 'crate':
      drawCrate(ctx, part);
      break;
    case 'weight':
      drawWeight(ctx, part);
      break;
    case 'egg':
      drawEgg(ctx, part);
      break;
    case 'cart':
      drawCart(ctx, part);
      break;
    case 'wreck':
      break;
    default:
      break;
  }
}

/** Draw the whole yard for this frame. `ghost` is the drag preview, if any. */
export function render(ctx, world, ghost) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(1120, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  for (const c of clouds) drawCloud(ctx, c, world.time);
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(300, 560, 640, GROUND_Y);
  ctx.quadraticCurveTo(960, 600, VIEW.width, GROUND_Y - 40);
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  drawGround(ctx);
  drawHeightLine(ctx);
  drawCrane(ctx, world);
  for (const part of world.parts) drawPart(ctx, part);
  for (const d of world.debris) {
    ctx.fillStyle = `rgba(120, 90, 50, ${Math.max(0, d.life)})`;
    ctx.fillRect(d.x, d.y, d.size, d.size);
  }
  if (ghost) {
    ctx.strokeStyle = PALETTE.ghost;
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ghost.x1, ghost.y1);
    ctx.lineTo(ghost.x2, ghost.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.ghost;
    ctx.beginPath();
    ctx.arc(ghost.x1, ghost.y1, 7, 0, Math.PI * 2);
    ctx.arc(ghost.x2, ghost.y2, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press Space to resume', VIEW.width / 2, VIEW.height / 2);
    ctx.textAlign = 'left';
  }
}
