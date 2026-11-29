// Boot and the one loop: input is read every frame, the match advances in fixed
// 1/60 s steps, and the renderer paints what is there.
//
// ?demo=1 runs bot vs bot (both fighters driven by the demo brains) and
// restarts the match on its own — the mode the screenshots' live fight uses.
// ?shot=start|play|end (with &seed=N) stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.

import { STEP, createRandom } from './config.js';
import { createArena } from './arena.js';
import { createParticles, stepParticles, addDust } from './particles.js';
import { createMatch, stepMatch } from './match.js';
import {
  ACTION_CONFIRM, ACTION_RESTART, createDemoBrain, createGlobalKeys,
  createKeyboardPlayer,
} from './input.js';
import { unlockAudio } from './audio.js';
import {
  SCREEN_INTRO, SCREEN_MATCH_END, SCREEN_PAUSED, SCREEN_PLAY,
  SCREEN_ROUND_END, SCREEN_TITLE, createRenderer, drawGame,
} from './render.js';
import { runShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const demo = params.get('demo') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const random = createRandom(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const arena = createArena(random);
const particles = createParticles();
const match = createMatch(random);
// Debug handle for automated play-testing (read-only state, no network).
window.__mm = match;

function announce(message) {
  status.textContent = message;
}

if (shot) {
  runShot(renderer.ctx, shot, seed);
} else {
  runGame();
}

function runGame() {
  const p1keys = createKeyboardPlayer({
    KeyA: 1, KeyD: 2, KeyW: 4, KeyS: 8, KeyF: 16, KeyG: 32, KeyH: 64,
  });
  const p2keys = createKeyboardPlayer({
    ArrowLeft: 1, ArrowRight: 2, ArrowUp: 4, ArrowDown: 8, KeyK: 16, KeyL: 32, Semicolon: 64,
  });
  const global = createGlobalKeys();
  const brain1 = createDemoBrain(random);
  const brain2 = createDemoBrain(random);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let time = 0;
  let pausedFrom = null;

  const demoBrains = demo ? { b1: brain1, b2: brain2 } : null;
  if (demo) {
    match.startMatch();
    screen = SCREEN_INTRO;
    announce('Demo: Magma versus Monsoon, bot against bot.');
  } else {
    announce('Magma vs Monsoon. Press Enter or click to fight.');
  }

  canvas.addEventListener('pointerdown', () => {
    unlockAudio();
    if (screen === SCREEN_TITLE) startMatch();
    else if (screen === SCREEN_MATCH_END) startMatch();
  });
  window.addEventListener('keydown', (event) => {
    unlockAudio();
    if (event.code === 'KeyP' && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      if (screen === SCREEN_PLAY) { pausedFrom = screen; screen = SCREEN_PAUSED; announce('Paused.'); }
      else { screen = pausedFrom || SCREEN_PLAY; announce('Playing.'); }
    }
  });

  function startMatch() {
    match.startMatch();
    screen = SCREEN_INTRO;
    announce(`Round 1. ${match.p1.name} versus ${match.p2.name}.`);
  }

  function step() {
    time += STEP;
    stepParticles(particles, random);
    const globalPressed = global.takePressed();
    if (screen === SCREEN_TITLE) {
      if (globalPressed & ACTION_CONFIRM) startMatch();
      return;
    }
    if (screen === SCREEN_MATCH_END) {
      if (globalPressed & (ACTION_CONFIRM | ACTION_RESTART)) startMatch();
      if (demo && match.screenTime > 180) startMatch();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (globalPressed & ACTION_CONFIRM) { screen = pausedFrom || SCREEN_PLAY; announce('Playing.'); }
      return;
    }

    let p1held;
    let p1pressed;
    let p2held;
    let p2pressed;
    if (demoBrains) {
      const d1 = demoBrains.b1.decide(match.p1, match.p2);
      const d2 = demoBrains.b2.decide(match.p2, match.p1);
      p1held = d1; p1pressed = d1;
      p2held = d2; p2pressed = d2;
    } else {
      p1held = p1keys.heldActions();
      p1pressed = p1keys.takePressed();
      p2held = p2keys.heldActions();
      p2pressed = p2keys.takePressed();
    }
    const prevScreen = match.screen;
    const prevHp1 = match.p1.hp;
    const prevHp2 = match.p2.hp;
    stepMatch(match, { p1held, p1pressed, p2held, p2pressed }, particles, true);
    screen = match.screen;
    if (match.screen === SCREEN_PLAY && (prevHp1 !== match.p1.hp || prevHp2 !== match.p2.hp)) {
      announce(`Magma ${match.p1.hp} health, Monsoon ${match.p2.hp} health.`);
    }
    if (prevScreen !== match.screen) {
      if (match.screen === SCREEN_ROUND_END) announce(`${match.roundEndText} ${match.roundEndSub}`);
      else if (match.screen === SCREEN_MATCH_END) announce(`${match.winner.name} wins the match.`);
      else if (match.screen === SCREEN_INTRO) announce(`Round ${match.round}.`);
    }
    // Landing dust when a fighter touches down.
    if (match.p1.grounded && match.p1.vy === 0 && match.p1.state === 'idle') addDust(particles, match.p1.x, match.p1.y);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP && screen !== SCREEN_PAUSED) {
      step();
      accumulator -= STEP;
    }
    if (screen === SCREEN_PAUSED) accumulator = 0;
    drawGame(renderer.ctx, arena, match, particles, screen, time);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      pausedFrom = SCREEN_PLAY;
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  requestAnimationFrame(frame);
}
