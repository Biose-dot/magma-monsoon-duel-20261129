// Everything painted: the two fighters (drawn as distinct vector silhouettes),
// projectiles, the HUD (health bars, timer, round pips, special meters) and
// the title / round / KO / match-end screens.

import { FLOOR_Y, VIEW } from './config.js';
import { drawArena } from './arena.js';
import { drawParticles, shakeOffset } from './particles.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_INTRO = 'intro';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_MATCH_END = 'matchEnd';
export const SCREEN_PAUSED = 'paused';

/** The canvas keeps the game's 960x540 backing store; CSS stretches it to fill the window. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  return { ctx };
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function glowDot(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Paint one fighter. Poses come from state: idle bob, walk stride, jump tuck,
 * block guard, jab/kick/special extension, hitstun recoil, KO slump. Magma is
 * broad and rocky with glowing cracks; Monsoon is tall and lean with a
 * streaming scarf.
 */
export function drawFighter(ctx, f, time) {
  const d = f.def;
  const dir = f.facing;
  const h = d.height;
  const bob = f.state === 'idle' ? Math.sin(time * 3 + (f.id === 'magma' ? 0 : 2)) * 2 : 0;
  const groundY = f.y + bob * (f.grounded ? 1 : 0);
  const hipY = groundY - h * 0.52;
  const shoulderY = groundY - h * 0.82;
  const headY = groundY - h * 0.92;
  const cx = f.x;

  ctx.save();
  if (f.state === 'ko') {
    // Lying flat, slumped away from the winner.
    ctx.translate(cx, FLOOR_Y - 12);
    ctx.rotate(dir * 0.12);
    ctx.fillStyle = d.bodyDark;
    ctx.beginPath();
    ctx.ellipse(0, 0, d.width * 0.75, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.arc(-dir * d.width * 0.55, -8, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.fillRect(-dir * d.width * 0.55 - 12, -22, 24, 4);
    ctx.restore();
    return;
  }

  const lean = f.state === 'hitstun' ? -dir * 0.22 : f.state === 'walk' ? dir * 0.08 : f.state === 'jump' ? dir * 0.1 : 0;
  ctx.translate(cx, 0);
  ctx.rotate(lean);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, FLOOR_Y + 4 - (f.grounded ? 0 : 0), d.width * 0.55, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const airLift = f.grounded ? 0 : -14;
  const legSpread = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : f.state === 'jump' ? 10 : 8;
  const kneeBend = f.state === 'jump' ? 18 : f.state === 'block' ? 8 : 0;

  // Legs.
  limb(ctx, -6, hipY, -6 - legSpread * 0.4, groundY + airLift, 13, d.bodyDark);
  limb(ctx, 6, hipY, 6 + legSpread * 0.4, groundY + airLift, 13, d.bodyDark);
  if (f.state === 'jump') {
    limb(ctx, -6, hipY, -16, hipY + 26, 12, d.bodyDark);
    limb(ctx, 6, hipY, 16, hipY + 26, 12, d.bodyDark);
  }

  // Torso: Magma broad with rock plates, Monsoon slim with a sash.
  ctx.fillStyle = d.body;
  const torsoW = d.id === 'magma' ? 46 : 34;
  ctx.beginPath();
  if (d.id === 'magma') {
    ctx.moveTo(-torsoW / 2, hipY);
    ctx.lineTo(-torsoW / 2 - 4, shoulderY + 8);
    ctx.lineTo(-torsoW / 2 + 6, shoulderY);
    ctx.lineTo(torsoW / 2 - 6, shoulderY);
    ctx.lineTo(torsoW / 2 + 4, shoulderY + 8);
    ctx.lineTo(torsoW / 2, hipY);
  } else {
    ctx.moveTo(-torsoW / 2, hipY);
    ctx.quadraticCurveTo(-torsoW / 2 - 6, shoulderY + 14, -torsoW / 2 + 4, shoulderY);
    ctx.lineTo(torsoW / 2 - 4, shoulderY);
    ctx.quadraticCurveTo(torsoW / 2 + 6, shoulderY + 14, torsoW / 2, hipY);
  }
  ctx.closePath();
  ctx.fill();

  // Glowing cracks on Magma, rain sash on Monsoon.
  if (d.id === 'magma') {
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(-8, shoulderY + 12);
    ctx.lineTo(-2, shoulderY + 26);
    ctx.lineTo(-10, shoulderY + 38);
    ctx.moveTo(12, shoulderY + 10);
    ctx.lineTo(6, shoulderY + 30);
    ctx.stroke();
    ctx.globalAlpha = 1;
    glowDot(ctx, -6, shoulderY + 24, 16, 'rgba(255,90,31,0.35)');
  } else {
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-torsoW / 2, shoulderY + 22);
    ctx.quadraticCurveTo(0, shoulderY + 30, torsoW / 2, shoulderY + 20);
    ctx.stroke();
    // Streaming scarf behind.
    ctx.strokeStyle = d.glow;
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(-dir * torsoW / 2, shoulderY + 6);
    ctx.quadraticCurveTo(-dir * (torsoW / 2 + 26), shoulderY + 2 + Math.sin(time * 5) * 6, -dir * (torsoW / 2 + 44), shoulderY + 14 + Math.sin(time * 5 + 1) * 8);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Head: Magma horned crest, Monsoon wave crest.
  ctx.fillStyle = d.bodyDark;
  ctx.beginPath();
  ctx.arc(dir * 2, headY, 14, 0, Math.PI * 2);
  ctx.fill();
  if (d.id === 'magma') {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(dir * 2 - 12, headY - 10);
    ctx.lineTo(dir * 2 - 2, headY - 26);
    ctx.lineTo(dir * 2 + 6, headY - 10);
    ctx.closePath();
    ctx.fill();
    glowDot(ctx, dir * 2, headY - 16, 14, 'rgba(255,120,40,0.4)');
  } else {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(dir * 2 - 14, headY - 6);
    ctx.quadraticCurveTo(dir * 2, headY - 30, dir * 2 + 14, headY - 8);
    ctx.quadraticCurveTo(dir * 2, headY - 14, dir * 2 - 14, headY - 6);
    ctx.fill();
  }
  // Eyes.
  ctx.fillStyle = d.glow;
  ctx.beginPath();
  ctx.arc(dir * 8, headY - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Arms, by pose.
  const front = dir;
  const shoulderX = front * (torsoW / 2 - 4);
  const backX = -front * (torsoW / 2 - 4);
  if (f.state === 'block') {
    limb(ctx, shoulderX, shoulderY + 6, front * (torsoW / 2 + 16), shoulderY - 6, 12, d.body);
    limb(ctx, shoulderX, shoulderY + 6, front * (torsoW / 2 + 10), shoulderY + 18, 12, d.body);
    limb(ctx, backX, shoulderY + 6, -front * (torsoW / 2 + 8), shoulderY + 20, 11, d.bodyDark);
    ctx.fillStyle = d.accent;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(front * (torsoW / 2 + 18), shoulderY - 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (f.state === 'attack' && f.attack) {
    const atk = f.attack;
    const progress = Math.min(1, atk.time / (atk.def.startup + atk.def.active));
    const extend = atk.time < atk.def.startup ? progress * 0.7 : 1;
    if (atk.kind === 'jab') {
      const reach = (d.width / 2 + atk.def.range) * extend;
      limb(ctx, shoulderX, shoulderY + 8, front * reach, shoulderY + 6, 12, d.body);
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.arc(front * reach, shoulderY + 6, 8, 0, Math.PI * 2);
      ctx.fill();
      limb(ctx, backX, shoulderY + 6, -front * (torsoW / 2 + 6), shoulderY + 22, 11, d.bodyDark);
    } else if (atk.kind === 'kick') {
      const reach = (d.width / 2 + atk.def.range) * extend;
      limb(ctx, -4, hipY, front * reach, hipY - 18, 14, d.body);
      ctx.fillStyle = d.accent;
      ctx.beginPath();
      ctx.arc(front * reach, hipY - 18, 9, 0, Math.PI * 2);
      ctx.fill();
      limb(ctx, shoulderX, shoulderY + 6, front * (torsoW / 2 + 8), shoulderY + 20, 11, d.body);
      limb(ctx, backX, shoulderY + 6, -front * (torsoW / 2 + 6), shoulderY + 22, 11, d.bodyDark);
    } else {
      // Special: both arms raised, gathering energy.
      limb(ctx, shoulderX, shoulderY + 6, front * 14, shoulderY - 22, 12, d.body);
      limb(ctx, backX, shoulderY + 6, -front * 14, shoulderY - 22, 11, d.bodyDark);
      const pulse = 10 + Math.sin(time * 18) * 4;
      glowDot(ctx, front * 10, shoulderY - 26, pulse + 12, d.id === 'magma' ? 'rgba(255,90,31,0.55)' : 'rgba(46,196,216,0.55)');
    }
  } else if (f.state === 'hitstun') {
    limb(ctx, shoulderX, shoulderY + 6, front * 4, shoulderY - 14, 11, d.body);
    limb(ctx, backX, shoulderY + 6, -front * 18, shoulderY + 8, 11, d.bodyDark);
  } else {
    // Idle / walk guard: fists up.
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 5 : Math.sin(time * 3) * 2;
    limb(ctx, shoulderX, shoulderY + 6, front * (torsoW / 2 + 12), shoulderY + 6 + swing, 12, d.body);
    limb(ctx, backX, shoulderY + 6, -front * (torsoW / 2 + 8), shoulderY + 18 - swing, 11, d.bodyDark);
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(front * (torsoW / 2 + 12), shoulderY + 6 + swing, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawProjectile(ctx, p) {
  ctx.save();
  if (p.kind === 'magma') {
    glowDot(ctx, p.x, p.y, p.size + 14, 'rgba(255,90,31,0.5)');
    ctx.fillStyle = '#ff5a1f';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size / 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    glowDot(ctx, p.x, p.y, p.size + 10, 'rgba(46,196,216,0.45)');
    ctx.fillStyle = '#2ec4d8';
    ctx.beginPath();
    ctx.moveTo(p.x - p.size, p.y);
    ctx.lineTo(p.x + p.size, p.y - 5);
    ctx.lineTo(p.x + p.size, p.y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b8f4ff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function healthBar(ctx, x, y, w, hp, color, alignRight) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 22);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, 18);
  const fillW = Math.max(0, (w * hp) / 100);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  if (alignRight) ctx.fillRect(x + w - fillW, y, fillW, 18);
  else ctx.fillRect(x, y, fillW, 18);
  // Damage ticks.
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i += 1) {
    const tx = x + (w / 5) * i;
    ctx.beginPath();
    ctx.moveTo(tx, y);
    ctx.lineTo(tx, y + 18);
    ctx.stroke();
  }
}

function roundPips(ctx, x, y, won, color) {
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * 22, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** The HUD: names, health bars, timer, round pips and special meters. */
export function drawHud(ctx, match) {
  const { p1, p2 } = match;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = p1.def.trim;
  ctx.textAlign = 'left';
  ctx.fillText('P1 · MAGMA', 40, 34);
  ctx.fillStyle = p2.def.trim;
  ctx.textAlign = 'right';
  ctx.fillText('MONSOON · P2', VIEW.width - 40, 34);
  healthBar(ctx, 40, 42, 360, p1.hp, '#ff5a1f', false);
  healthBar(ctx, VIEW.width - 400, 42, 360, p2.hp, '#2ec4d8', true);
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(VIEW.width / 2, 52, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(match.timeLeft))), VIEW.width / 2, 62);
  // Round pips under each bar.
  roundPips(ctx, 56, 82, p1.roundsWon, '#ff5a1f');
  roundPips(ctx, VIEW.width - 100, 82, p2.roundsWon, '#2ec4d8');
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${match.round}`, VIEW.width / 2, 104);
  // Special meters.
  const meter = (x, fighter) => {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, 92, 120, 8);
    const frac = 1 - fighter.specialCooldown / fighter.def.special.cooldown;
    ctx.fillStyle = fighter.specialReady ? fighter.def.accent : 'rgba(255,255,255,0.4)';
    ctx.fillRect(x, 92, 120 * Math.max(0, frac), 8);
  };
  meter(40, p1);
  ctx.save();
  ctx.translate(VIEW.width - 40, 0);
  ctx.scale(-1, 1);
  meter(0, p2);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(p1.specialReady ? `${p1.def.special.name} READY [H]` : 'SPECIAL…', 40, 116);
  ctx.textAlign = 'right';
  ctx.fillText(p2.specialReady ? `${p2.def.special.name} READY [;]` : 'SPECIAL…', VIEW.width - 40, 116);
  ctx.restore();
}

function banner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW.width / 2, 240);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, VIEW.width / 2, 282);
  }
  ctx.restore();
}

/** Paint the whole frame for the current screen. */
export function drawGame(ctx, arena, match, particles, screen, time) {
  const shake = shakeOffset(particles);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  drawArena(ctx, arena, time);
  drawParticles(ctx, particles);
  const { p1, p2, projectiles } = match;
  for (const p of projectiles) if (p.alive) drawProjectile(ctx, p);
  if (screen !== SCREEN_TITLE) {
    drawFighter(ctx, p1, time);
    drawFighter(ctx, p2, time);
  }
  ctx.restore();

  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(8,4,18,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillStyle = '#ff5a1f';
    ctx.shadowColor = 'rgba(255,90,31,0.8)';
    ctx.shadowBlur = 24;
    ctx.fillText('MAGMA', VIEW.width / 2, 150);
    ctx.fillStyle = '#2ec4d8';
    ctx.shadowColor = 'rgba(46,196,216,0.8)';
    ctx.fillText('vs MONSOON', VIEW.width / 2, 214);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('A duel of two guardians on a crumbling sky island', VIEW.width / 2, 252);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('P1 — A/D move · W jump · S block · F jab · G kick · H Lava Wave', VIEW.width / 2, 300);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K jab · L kick · ; Rain Darts', VIEW.width / 2, 326);
    ctx.fillText('First to 2 rounds wins · 60 seconds a round', VIEW.width / 2, 352);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = Math.floor(time * 2) % 2 === 0 ? '#ffd27a' : '#fff';
    ctx.fillText('Press ENTER or click to fight', VIEW.width / 2, 404);
    ctx.restore();
    // The fighters flank the text, painted bright over the dim overlay.
    const x1 = p1.x;
    const x2 = p2.x;
    p1.x = 150;
    p2.x = 810;
    drawFighter(ctx, p1, time);
    drawFighter(ctx, p2, time);
    p1.x = x1;
    p2.x = x2;
    return;
  }

  drawHud(ctx, match);

  if (screen === SCREEN_INTRO) {
    banner(ctx, `ROUND ${match.round}`, match.introText || 'FIGHT!', '#ffd27a');
  } else if (screen === SCREEN_ROUND_END) {
    banner(ctx, match.roundEndText || 'K.O.!', match.roundEndSub || '', match.roundEndColor || '#ff5a1f');
  } else if (screen === SCREEN_MATCH_END) {
    ctx.fillStyle = 'rgba(8,4,18,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    banner(ctx, `${match.winner.name} WINS!`, 'The sky island belongs to them — for now', match.winner.def.accent);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Press R or ENTER to fight again', VIEW.width / 2, 320);
    ctx.restore();
  } else if (screen === SCREEN_PAUSED) {
    ctx.fillStyle = 'rgba(8,4,18,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    banner(ctx, 'PAUSED', 'Press ENTER to resume', '#fff');
  }
}
