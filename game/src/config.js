// Shared constants for MAGMA vs MONSOON: arena size, physics, fighter stats and timings.
// Every number the rules use lives here so the match, fighters and renderer agree.

export const VIEW = { width: 960, height: 540 };
export const FLOOR_Y = 452;
export const ARENA_LEFT = 56;
export const ARENA_RIGHT = 904;
export const GRAVITY = 0.55;
export const WALK_SPEED = 3.1;
export const JUMP_SPEED = 11.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;

/** A seeded generator so screenshot scenes stage the same frame every run. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Per-fighter identity: silhouette, palette, reach and damage. */
export const FIGHTERS = {
  magma: {
    id: 'magma',
    name: 'MAGMA',
    title: 'Guardian of the Ember Deep',
    body: '#57291a',
    bodyDark: '#331710',
    accent: '#ff5a1f',
    glow: '#ffb347',
    trim: '#ffd27a',
    width: 64,
    height: 158,
    weight: 1.25,
    jab: { name: 'Ember Jab', range: 62, damage: 6, startup: 5, active: 3, recovery: 9, hitstun: 11, push: 3.2, height: 96 },
    kick: { name: 'Basalt Kick', range: 92, damage: 10, startup: 9, active: 4, recovery: 15, hitstun: 16, push: 5.5, height: 78 },
    special: { name: 'Lava Wave', damage: 14, startup: 16, active: 2, recovery: 24, hitstun: 20, cooldown: 240, projectileSpeed: 5.2, projectileSize: 26 },
  },
  monsoon: {
    id: 'monsoon',
    name: 'MONSOON',
    title: 'Guardian of the Falling Sky',
    body: '#175a70',
    bodyDark: '#0c3547',
    accent: '#2ec4d8',
    glow: '#7fe8f2',
    trim: '#b8f4ff',
    width: 50,
    height: 166,
    weight: 1.0,
    jab: { name: 'Rain Jab', range: 74, damage: 5, startup: 4, active: 3, recovery: 7, hitstun: 10, push: 2.6, height: 100 },
    kick: { name: 'Squall Kick', range: 116, damage: 9, startup: 8, active: 4, recovery: 13, hitstun: 15, push: 5.0, height: 82 },
    special: { name: 'Rain Darts', damage: 6, startup: 13, active: 2, recovery: 20, hitstun: 12, cooldown: 210, projectileSpeed: 8.5, projectileSize: 13, projectiles: 3 },
  },
};
