// The match: title, round intro, fighting, KO, round end and match end.
// Best of 3 rounds, 60 seconds a round; the higher HP wins a timeout.

import { FIGHTERS, ROUND_TIME, ROUNDS_TO_WIN, STEP } from './config.js';
import {
  EVENT_BLOCKED, EVENT_HIT_LANDED, EVENT_KO, EVENT_PROJECTILE,
  createFighter, knockOut, separateFighters, stepFighter, stepProjectiles,
} from './fighter.js';
import { addHitSpark, addShake } from './particles.js';
import { playBlock, playHit, playKo, playRoundStart, playSpecial, playSwing, playWin } from './audio.js';
import { SCREEN_INTRO, SCREEN_MATCH_END, SCREEN_PLAY, SCREEN_ROUND_END } from './render.js';

export function createMatch(random) {
  const p1 = createFighter(FIGHTERS.magma, 300, 1);
  const p2 = createFighter(FIGHTERS.monsoon, 660, -1);
  return {
    p1,
    p2,
    projectiles: [],
    round: 1,
    timeLeft: ROUND_TIME,
    screen: SCREEN_INTRO,
    screenTime: 0,
    hitstop: 0,
    winner: null,
    roundEndText: '',
    roundEndSub: '',
    roundEndColor: '#ff5a1f',
    introText: 'FIGHT!',
    random,
    resetPositions() {
      this.p1.reset(300, 1);
      this.p2.reset(660, -1);
      this.projectiles = [];
      this.timeLeft = ROUND_TIME;
      this.hitstop = 0;
    },
    startRound() {
      this.resetPositions();
      this.screen = SCREEN_INTRO;
      this.screenTime = 0;
      this.introText = this.round === 1 ? 'FIGHT!' : `ROUND ${this.round} — FIGHT!`;
    },
    startMatch() {
      this.p1.roundsWon = 0;
      this.p2.roundsWon = 0;
      this.round = 1;
      this.winner = null;
      this.startRound();
    },
  };
}

function roundWinner(match) {
  if (match.p1.hp <= 0 && match.p2.hp <= 0) return match.p1.hp >= match.p2.hp ? match.p1 : match.p2;
  if (match.p1.hp <= 0) return match.p2;
  if (match.p2.hp <= 0) return match.p1;
  return match.p1.hp >= match.p2.hp ? match.p1 : match.p2;
}

function endRound(match, reason) {
  const winner = roundWinner(match);
  const loser = winner === match.p1 ? match.p2 : match.p1;
  knockOut(loser);
  winner.roundsWon += 1;
  match.screen = SCREEN_ROUND_END;
  match.screenTime = 0;
  if (reason === 'ko') {
    match.roundEndText = 'K.O.!';
    match.roundEndSub = `${winner.name} takes round ${match.round}`;
  } else {
    match.roundEndText = 'TIME!';
    match.roundEndSub = `${winner.name} takes round ${match.round} on health`;
  }
  match.roundEndColor = winner.def.accent;
  playKo();
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    match.winner = winner;
    match.screen = SCREEN_MATCH_END;
    match.screenTime = 0;
    playWin();
  }
}

/**
 * Advance the match one fixed step. `inputs` carries each player's held and
 * pressed action bits (or the demo brain's decisions). Returns nothing; the
 * match object and `particles` carry every visible effect.
 */
export function stepMatch(match, inputs, particles, sound) {
  match.screenTime += 1;
  if (match.screen === SCREEN_INTRO) {
    if (match.screenTime === 1 && sound) playRoundStart();
    if (match.screenTime >= 75) {
      match.screen = SCREEN_PLAY;
      match.screenTime = 0;
    }
    return;
  }
  if (match.screen === SCREEN_ROUND_END) {
    if (match.screenTime >= 150) {
      if (match.winner) {
        match.screen = SCREEN_MATCH_END;
        match.screenTime = 0;
      } else {
        match.round += 1;
        match.startRound();
      }
    }
    return;
  }
  if (match.screen !== SCREEN_PLAY) return;

  // Hitstop freezes the fighters for a few frames after a hit lands.
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    return;
  }

  match.timeLeft -= STEP;
  let events = 0;
  events = stepFighter(match.p1, match.p2, inputs.p1held, inputs.p1pressed, match.projectiles, events);
  events = stepFighter(match.p2, match.p1, inputs.p2held, inputs.p2pressed, match.projectiles, events);
  separateFighters(match.p1, match.p2);
  events = stepProjectiles(match.projectiles, [match.p1, match.p2], events);
  match.projectiles = match.projectiles.filter((p) => p.alive);

  if (events & EVENT_HIT_LANDED) {
    const hitFighter = match.p1.state === 'hitstun' ? match.p1 : match.p2;
    const heavy = hitFighter.hp <= 0;
    const x = hitFighter.x - hitFighter.facing * 20;
    const y = hitFighter.y - 100;
    addHitSpark(particles, x, y, hitFighter.def.accent, heavy);
    addShake(particles, heavy ? 7 : 4);
    match.hitstop = heavy ? 6 : 4;
    if (sound) playHit(heavy);
  }
  if (events & EVENT_BLOCKED) {
    const blocked = match.p1.blocking ? match.p1 : match.p2;
    addHitSpark(particles, blocked.x - blocked.facing * 24, blocked.y - 96, '#cfe8ff', false);
    if (sound) playBlock();
  }
  if (events & EVENT_PROJECTILE && sound) playSpecial();
  if ((inputs.p1pressed & 16) !== 0 || (inputs.p1pressed & 32) !== 0 || (inputs.p2pressed & 16) !== 0 || (inputs.p2pressed & 32) !== 0) {
    if (sound) playSwing();
  }

  if (events & EVENT_KO) {
    endRound(match, 'ko');
    return;
  }
  if (match.timeLeft <= 0) {
    match.timeLeft = 0;
    endRound(match, 'time');
  }
}
