// The stage: a floating sky island split between Magma's ember dusk and
// Monsoon's rain clouds, with distant islands, a lava crack and a waterfall.

import { FLOOR_Y, VIEW } from './config.js';

/** Pre-rendered once per frame from a small seeded cloud layout. */
export function createArena(random) {
  const clouds = [];
  for (let i = 0; i < 9; i += 1) {
    clouds.push({ x: random() * VIEW.width, y: 30 + random() * 130, s: 0.6 + random() * 1.1, speed: 0.08 + random() * 0.16 });
  }
  const farIslands = [];
  for (let i = 0; i < 4; i += 1) {
    farIslands.push({ x: 60 + random() * (VIEW.width - 160), y: 120 + random() * 130, w: 70 + random() * 90 });
  }
  return { clouds, farIslands, time: 0 };
}

function drawCloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 26 * s, 0, Math.PI * 2);
  ctx.arc(x + 24 * s, y - 8 * s, 20 * s, 0, Math.PI * 2);
  ctx.arc(x + 48 * s, y, 22 * s, 0, Math.PI * 2);
  ctx.arc(x + 24 * s, y + 8 * s, 22 * s, 0, Math.PI * 2);
  ctx.fill();
}

export function drawArena(ctx, arena, time) {
  // Dusk sky: ember orange bleeding into monsoon teal.
  const sky = ctx.createLinearGradient(0, 0, VIEW.width, 0);
  sky.addColorStop(0, '#2b0f2e');
  sky.addColorStop(0.35, '#57203a');
  sky.addColorStop(0.62, '#1d3a4d');
  sky.addColorStop(1, '#0d2f3f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Low sun on the ember side, pale moon on the rain side.
  const sun = ctx.createRadialGradient(150, 150, 8, 150, 150, 90);
  sun.addColorStop(0, 'rgba(255,190,90,0.95)');
  sun.addColorStop(0.4, 'rgba(255,110,40,0.55)');
  sun.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(40, 40, 220, 220);
  ctx.fillStyle = '#e8f6ff';
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(895, 150, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Drifting clouds, darker and heavier over Monsoon's side.
  for (const c of arena.clouds) {
    const cx = ((c.x + time * c.speed * 10) % (VIEW.width + 160)) - 80;
    const dark = cx > VIEW.width * 0.55;
    drawCloud(ctx, cx, c.y, c.s, dark ? 'rgba(38,68,92,0.85)' : 'rgba(214,164,150,0.5)');
  }

  // Distant floating islands.
  for (const isle of arena.farIslands) {
    ctx.fillStyle = 'rgba(46,32,58,0.8)';
    ctx.beginPath();
    ctx.ellipse(isle.x, isle.y, isle.w / 2, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(isle.x - isle.w / 2 + 8, isle.y + 6);
    ctx.lineTo(isle.x, isle.y + 34);
    ctx.lineTo(isle.x + isle.w / 2 - 8, isle.y + 6);
    ctx.closePath();
    ctx.fill();
  }

  // The island itself: grassy top, rocky underside tapering to a point.
  ctx.fillStyle = '#3f7d4e';
  ctx.fillRect(40, FLOOR_Y, 880, 10);
  ctx.fillStyle = '#5da864';
  ctx.fillRect(40, FLOOR_Y, 880, 4);
  const rock = ctx.createLinearGradient(0, FLOOR_Y + 10, 0, VIEW.height);
  rock.addColorStop(0, '#4a3428');
  rock.addColorStop(0.5, '#33241c');
  rock.addColorStop(1, '#1a1210');
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(40, FLOOR_Y + 10);
  ctx.lineTo(920, FLOOR_Y + 10);
  ctx.lineTo(760, 512);
  ctx.lineTo(560, 540);
  ctx.lineTo(480, 508);
  ctx.lineTo(330, 540);
  ctx.lineTo(180, 506);
  ctx.closePath();
  ctx.fill();

  // Lava crack glowing on Magma's half of the island.
  ctx.strokeStyle = '#ff6a1f';
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.85 + Math.sin(time * 3) * 0.15;
  ctx.beginPath();
  ctx.moveTo(120, FLOOR_Y + 12);
  ctx.lineTo(150, FLOOR_Y + 40);
  ctx.lineTo(132, FLOOR_Y + 66);
  ctx.lineTo(168, FLOOR_Y + 96);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Waterfall spilling off Monsoon's edge.
  const fall = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
  fall.addColorStop(0, 'rgba(127,232,242,0.9)');
  fall.addColorStop(1, 'rgba(127,232,242,0)');
  ctx.fillStyle = fall;
  ctx.fillRect(872, FLOOR_Y + 10, 26, 88);

  // Faint arena bounds: two carved stone markers at the edges.
  ctx.fillStyle = '#6b5a4a';
  ctx.fillRect(48, FLOOR_Y - 34, 10, 34);
  ctx.fillRect(902, FLOOR_Y - 34, 10, 34);
  ctx.fillStyle = '#ff5a1f';
  ctx.fillRect(48, FLOOR_Y - 34, 10, 4);
  ctx.fillStyle = '#2ec4d8';
  ctx.fillRect(902, FLOOR_Y - 34, 10, 4);
}
