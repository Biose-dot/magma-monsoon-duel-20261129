// Keyboard input for both players, plus the demo autopilot that drives a fighter
// when ?demo=1 (bot vs bot) or when a screenshot scene is staged.

export const ACTION_LEFT = 1;
export const ACTION_RIGHT = 2;
export const ACTION_JUMP = 4;
export const ACTION_BLOCK = 8;
export const ACTION_JAB = 16;
export const ACTION_KICK = 32;
export const ACTION_SPECIAL = 64;
export const ACTION_CONFIRM = 128;
export const ACTION_RESTART = 256;

const P1_KEYS = {
  KeyA: ACTION_LEFT, KeyD: ACTION_RIGHT, KeyW: ACTION_JUMP, KeyS: ACTION_BLOCK,
  KeyF: ACTION_JAB, KeyG: ACTION_KICK, KeyH: ACTION_SPECIAL,
};
const P2_KEYS = {
  ArrowLeft: ACTION_LEFT, ArrowRight: ACTION_RIGHT, ArrowUp: ACTION_JUMP, ArrowDown: ACTION_BLOCK,
  KeyK: ACTION_JAB, KeyL: ACTION_KICK, Semicolon: ACTION_SPECIAL,
};

/** Live keyboard state for one player: held buttons and edge-triggered presses. */
export function createKeyboardPlayer(mapping) {
  const held = new Set();
  const pressed = new Set();
  function onDown(event) {
    const action = mapping[event.code];
    if (action === undefined) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (!held.has(action)) pressed.add(action);
    held.add(action);
  }
  function onUp(event) {
    const action = mapping[event.code];
    if (action !== undefined) held.delete(action);
  }
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  return {
    heldActions() {
      let bits = 0;
      held.forEach((a) => { bits |= a; });
      return bits;
    },
    takePressed() {
      let bits = 0;
      pressed.forEach((a) => { bits |= a; });
      pressed.clear();
      return bits;
    },
    clearPressed() { pressed.clear(); },
  };
}

/** Global keys shared by both players: start, restart, pause. */
export function createGlobalKeys() {
  const pressed = new Set();
  function onDown(event) {
    if (event.code === 'Enter' || event.code === 'Space') pressed.add(ACTION_CONFIRM);
    if (event.code === 'KeyR') pressed.add(ACTION_RESTART);
    if (event.code === 'Space') event.preventDefault();
  }
  window.addEventListener('keydown', onDown);
  return {
    takePressed() {
      let bits = 0;
      pressed.forEach((a) => { bits |= a; });
      pressed.clear();
      return bits;
    },
  };
}

/**
 * A simple fighting-game brain: walk into range, strike when a move can reach,
 * block when the opponent winds up, jump now and then, and fire the special
 * when it is ready and the distance is right. `random` is seeded for screenshots.
 */
export function createDemoBrain(random) {
  let decision = 0;
  let decisionAge = 0;
  let aggression = 0.55 + random() * 0.3;
  return {
    decide(me, foe) {
      decisionAge += 1;
      const dx = foe.x - me.x;
      const dist = Math.abs(dx);
      const dir = dx > 0 ? ACTION_RIGHT : ACTION_LEFT;
      const foeAttacking = foe.state === 'attack';
      const foeClose = dist < 150;
      if (decisionAge > 14 + Math.floor(random() * 20) || (foeAttacking && foeClose && decisionAge > 4)) {
        decisionAge = 0;
        decision = 0;
        if (foeAttacking && foeClose && random() < 0.55) {
          decision = ACTION_BLOCK;
        } else if (me.specialReady && dist > 170 && dist < 460 && random() < 0.8) {
          decision = ACTION_SPECIAL;
        } else if (dist <= me.kickRange && random() < aggression) {
          decision = random() < 0.55 ? ACTION_KICK : ACTION_JAB;
        } else if (dist <= me.jabRange + 6 && random() < aggression + 0.2) {
          decision = ACTION_JAB;
        } else if (dist > me.kickRange) {
          decision = dir;
          if (random() < 0.06) decision |= ACTION_JUMP;
        } else if (random() < 0.12) {
          decision = ACTION_JUMP | dir;
        }
        if (random() < 0.05) aggression = 0.45 + random() * 0.4;
      }
      // Attacks are one-frame impulses; movement and block persist while decided.
      const out = decision;
      if (decision & (ACTION_JAB | ACTION_KICK | ACTION_SPECIAL | ACTION_JUMP)) decision &= ~(ACTION_JAB | ACTION_KICK | ACTION_SPECIAL | ACTION_JUMP);
      return out;
    },
  };
}
