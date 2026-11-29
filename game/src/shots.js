// Screenshot scenes behind ?shot=start|play|end (with &seed=N). Each one plays
// the real rules forward from a fresh match, steered by the demo brains, so the
// frame is what a real game looks like and the same seed always gives the
// same frame. The renderer then paints it twice and sets window.__shotReady.

import { createRandom, STEP } from './config.js';
import { createDemoBrain } from './input.js';
import { createMatch, stepMatch } from './match.js';
import { createParticles, stepParticles } from './particles.js';
import { createArena } from './arena.js';
import { SCREEN_MATCH_END, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE, drawGame } from './render.js';

const START_STEPS = Math.floor(4 / STEP);
const PLAY_SECONDS = 11;
const END_LIMIT_SECONDS = 240;

/** Feed both demo brains into the match for one step. */
function botStep(match, brain1, brain2, particles) {
  const in1 = brain1.decide(match.p1, match.p2);
  const in2 = brain2.decide(match.p2, match.p1);
  stepMatch(match, {
    p1held: in1, p1pressed: in1,
    p2held: in2, p2pressed: in2,
  }, particles, false);
  stepParticles(particles, match.random);
}

/**
 * Stage the named scene and return everything the renderer needs to paint it.
 * `name` is start (title), play (mid-fight) or end (a finished round).
 */
export function stageShot(name, seed) {
  const random = createRandom(seed);
  const arena = createArena(random);
  const particles = createParticles();
  const match = createMatch(random);
  const brain1 = createDemoBrain(random);
  const brain2 = createDemoBrain(random);

  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_STEPS; i += 1) stepParticles(particles, random);
    return { arena, particles, match, screen: SCREEN_TITLE, time: 1.2 };
  }

  match.startMatch();
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let screen = SCREEN_PLAY;
  for (let i = 0; i < limit / STEP; i += 1) {
    botStep(match, brain1, brain2, particles);
    if (match.screen === SCREEN_ROUND_END || match.screen === SCREEN_MATCH_END) {
      screen = match.screen;
      break;
    }
  }
  // The play scene wants a live fight, not a round that just ended.
  if (name === 'play' && screen !== SCREEN_PLAY) {
    return stageShot('play', seed + 7);
  }
  const time = 2 + random() * 2;
  return { arena, particles, match, screen, time };
}

/** Paint a staged scene twice, then signal the screenshot runner. */
export function runShot(ctx, name, seed) {
  const scene = stageShot(name, seed);
  let painted = 0;
  function paint() {
    drawGame(ctx, scene.arena, scene.match, scene.particles, scene.screen, scene.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}
