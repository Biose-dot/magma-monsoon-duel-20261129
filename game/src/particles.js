// Particles and screen shake: hit sparks, embers rising off Magma's side, rain
// streaks on Monsoon's side, dust, and the shake that sells a heavy blow.

import { FLOOR_Y, VIEW } from './config.js';

/** A burst of sparks at a hit, a puff of dust, a single ember or rain drop. */
export function createParticles() {
  return { list: [], shake: 0, shakeTime: 0 };
}

export function addHitSpark(particles, x, y, color, heavy) {
  const count = heavy ? 26 : 14;
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (heavy ? 6.5 : 4.5) * (0.4 + Math.random() * 0.8);
    particles.list.push({
      kind: 'spark', x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.5,
      life: heavy ? 22 : 14, maxLife: heavy ? 22 : 14,
      size: 2 + Math.random() * 3, color,
    });
  }
  particles.list.push({ kind: 'ring', x, y, life: 10, maxLife: 10, size: 6, color });
}

export function addDust(particles, x, y) {
  for (let i = 0; i < 6; i += 1) {
    particles.list.push({
      kind: 'dust', x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 4,
      vx: (Math.random() - 0.5) * 1.6, vy: -0.4 - Math.random() * 0.8,
      life: 18, maxLife: 18, size: 3 + Math.random() * 4, color: '#c9b8a3',
    });
  }
}

export function addShake(particles, amount) {
  particles.shake = Math.max(particles.shake, amount);
  particles.shakeTime = 10;
}

export function stepParticles(particles, random) {
  if (particles.shakeTime > 0) {
    particles.shakeTime -= 1;
    if (particles.shakeTime === 0) particles.shake = 0;
  }
  // Ambient embers drift up on the left (Magma's side), rain falls on the right.
  if (random() < 0.35) {
    particles.list.push({
      kind: 'ember', x: 70 + random() * 300, y: FLOOR_Y + 10,
      vx: (random() - 0.5) * 0.4, vy: -0.7 - random() * 0.9,
      life: 90, maxLife: 90, size: 1.5 + random() * 2.5, color: random() < 0.5 ? '#ff7a2a' : '#ffb347',
    });
  }
  if (random() < 0.6) {
    particles.list.push({
      kind: 'rain', x: 560 + random() * 380, y: -10,
      vx: -1.2, vy: 9 + random() * 3,
      life: 70, maxLife: 70, size: 14 + random() * 10, color: '#6fd8ea',
    });
  }
  for (const p of particles.list) {
    p.life -= 1;
    p.x += p.vx;
    p.y += p.vy;
    if (p.kind === 'spark') { p.vy += 0.25; p.vx *= 0.92; }
    if (p.kind === 'dust') { p.vy -= 0.02; p.vx *= 0.94; }
    if (p.kind === 'ember') { p.vx += (random() - 0.5) * 0.12; }
    if (p.kind === 'ring') p.size += 3.2;
  }
  particles.list = particles.list.filter((p) => p.life > 0 && p.y < VIEW.height + 30);
}

export function shakeOffset(particles) {
  if (particles.shakeTime <= 0) return { x: 0, y: 0 };
  const s = particles.shake * (particles.shakeTime / 10);
  return { x: (Math.random() - 0.5) * s * 2, y: (Math.random() - 0.5) * s * 2 };
}

export function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    const alpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    } else if (p.kind === 'ring') {
      ctx.globalAlpha = alpha * 0.9;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.globalAlpha = alpha * 0.5;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ember') {
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'rain') {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 3, p.y + p.size);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
