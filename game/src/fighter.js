// The fighter: physics, the attack state machine, blocking, hitstun, projectiles
// and KO. A fighter never draws itself; render.js reads this state to paint it.

import { ARENA_LEFT, ARENA_RIGHT, FLOOR_Y, GRAVITY, JUMP_SPEED, WALK_SPEED } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT_LANDED = 1;
export const EVENT_BLOCKED = 2;
export const EVENT_KO = 4;
export const EVENT_PROJECTILE = 8;

let projectileId = 0;

/** A fireball / rain-dart travelling across the arena. */
export function createProjectile(owner, def, x, y, direction) {
  return {
    id: projectileId += 1,
    owner,
    x,
    y,
    vx: def.projectileSpeed * direction,
    size: def.projectileSize,
    damage: def.damage,
    hitstun: def.hitstun,
    kind: owner.id,
    alive: true,
  };
}

/** A fighter standing at `x`, facing `facing` (1 = right, -1 = left). */
export function createFighter(def, x, facing) {
  return {
    def,
    id: def.id,
    name: def.name,
    x,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    state: 'idle',
    stateTime: 0,
    attack: null,
    attackHasHit: false,
    blocking: false,
    grounded: true,
    specialCooldown: 0,
    roundsWon: 0,
    walkPhase: 0,
    get specialReady() { return this.specialCooldown <= 0; },
    get jabRange() { return this.def.jab.range; },
    get kickRange() { return this.def.kick.range; },
    get width() { return this.def.width; },
    get height() { return this.def.height; },
    reset(x0, facing0) {
      this.x = x0;
      this.y = FLOOR_Y;
      this.vx = 0;
      this.vy = 0;
      this.facing = facing0;
      this.hp = 100;
      this.state = 'idle';
      this.stateTime = 0;
      this.attack = null;
      this.attackHasHit = false;
      this.blocking = false;
      this.grounded = true;
      this.specialCooldown = 0;
      this.walkPhase = 0;
    },
  };
}

function startAttack(fighter, move, kind) {
  fighter.attack = { def: move, kind, time: 0 };
  fighter.state = 'attack';
  fighter.stateTime = 0;
  fighter.attackHasHit = false;
  fighter.vx = 0;
}

function applyHit(attacker, defender, damage, hitstun, push, events) {
  const blocked = defender.blocking && defender.grounded && defender.state !== 'attack' && defender.state !== 'hitstun';
  if (blocked) {
    defender.hp = Math.max(0, defender.hp - 1);
    defender.vx = push * 0.6 * attacker.facing;
    return events | EVENT_BLOCKED;
  }
  defender.hp = Math.max(0, defender.hp - damage);
  defender.state = 'hitstun';
  defender.stateTime = 0;
  defender.hitstunFrames = hitstun;
  defender.vx = (push / defender.def.weight) * attacker.facing;
  defender.attack = null;
  if (defender.hp <= 0) return events | EVENT_HIT_LANDED | EVENT_KO;
  return events | EVENT_HIT_LANDED;
}

/** Advance one fighter one fixed step. Returns events; `foe` may be null in title demos. */
export function stepFighter(fighter, foe, held, pressed, projectiles, events) {
  fighter.stateTime += 1;
  if (fighter.specialCooldown > 0) fighter.specialCooldown -= 1;

  if (fighter.state === 'ko') {
    fighter.vx *= 0.8;
    fighter.x += fighter.vx;
    return events;
  }

  if (fighter.state === 'hitstun') {
    fighter.x += fighter.vx;
    fighter.vx *= 0.86;
    if (fighter.stateTime >= (fighter.hitstunFrames || 10)) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
      fighter.vx = 0;
    }
    fighter.x = Math.min(ARENA_RIGHT, Math.max(ARENA_LEFT, fighter.x));
    return events;
  }

  // Face the opponent whenever free to act.
  if (foe) fighter.facing = foe.x >= fighter.x ? 1 : -1;

  const wantBlock = (held & 8) !== 0 && fighter.grounded && fighter.state !== 'attack';
  fighter.blocking = wantBlock && fighter.state !== 'jump';
  if (fighter.blocking) fighter.state = 'block';
  else if (fighter.state === 'block') { fighter.state = 'idle'; fighter.stateTime = 0; }

  if (fighter.state === 'attack') {
    const atk = fighter.attack;
    atk.time += 1;
    const total = atk.def.startup + atk.def.active + atk.def.recovery;
    if (!atk.hasHit && foe && atk.time >= atk.def.startup && atk.time < atk.def.startup + atk.def.active) {
      const reach = atk.def.range + fighter.width / 2 + foe.width / 2;
      const gap = Math.abs(foe.x - fighter.x);
      const verticalOverlap = Math.abs((foe.y - foe.height / 2) - (fighter.y - atk.def.height / 2)) < 130;
      if (gap <= reach && verticalOverlap && foe.state !== 'ko') {
        atk.hasHit = true;
        events = applyHit(fighter, foe, atk.def.damage, atk.def.hitstun, atk.def.push, events);
      }
    }
    if (atk.kind === 'special' && atk.time === atk.def.startup && !atk.spawned) {
      atk.spawned = true;
      const count = atk.def.projectiles || 1;
      for (let i = 0; i < count; i += 1) {
        projectiles.push(createProjectile(fighter, atk.def, fighter.x + fighter.facing * (fighter.width / 2 + 10), fighter.y - 96 - i * 16, fighter.facing));
      }
      events |= EVENT_PROJECTILE;
    }
    if (atk.time >= total) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
      fighter.attack = null;
    }
    fighter.x = Math.min(ARENA_RIGHT, Math.max(ARENA_LEFT, fighter.x));
    return events;
  }

  // Ground movement.
  if (fighter.grounded) {
    if (!fighter.blocking) {
      let move = 0;
      if (held & 1) move -= 1;
      if (held & 2) move += 1;
      fighter.vx = move * WALK_SPEED;
      fighter.x += fighter.vx;
      if (move !== 0) {
        fighter.state = 'walk';
        fighter.walkPhase += 0.25;
      } else if (fighter.state === 'walk') {
        fighter.state = 'idle';
        fighter.stateTime = 0;
      }
      if (pressed & 4) {
        fighter.vy = -JUMP_SPEED;
        fighter.grounded = false;
        fighter.state = 'jump';
        fighter.stateTime = 0;
      }
    } else {
      fighter.vx = 0;
    }
  }

  // Attacks (ground or air jab/kick; special only on the ground).
  if (!fighter.blocking) {
    if (pressed & 16) startAttack(fighter, fighter.def.jab, 'jab');
    else if (pressed & 32) startAttack(fighter, fighter.def.kick, 'kick');
    else if ((pressed & 64) !== 0 && fighter.grounded && fighter.specialReady) {
      fighter.specialCooldown = fighter.def.special.cooldown;
      startAttack(fighter, fighter.def.special, 'special');
    }
  }

  // Air physics.
  if (!fighter.grounded) {
    fighter.vy += GRAVITY;
    fighter.y += fighter.vy;
    let airMove = 0;
    if (held & 1) airMove -= 1;
    if (held & 2) airMove += 1;
    fighter.x += airMove * WALK_SPEED * 0.8;
    if (fighter.y >= FLOOR_Y) {
      fighter.y = FLOOR_Y;
      fighter.vy = 0;
      fighter.grounded = true;
      fighter.state = 'idle';
      fighter.stateTime = 0;
    }
  }

  fighter.x = Math.min(ARENA_RIGHT, Math.max(ARENA_LEFT, fighter.x));
  return events;
}

/** Keep two fighters from walking through each other. */
export function separateFighters(a, b) {
  const minGap = (a.width + b.width) / 2 + 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap && a.state !== 'ko' && b.state !== 'ko') {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= push * dir;
    b.x += push * dir;
    a.x = Math.min(ARENA_RIGHT, Math.max(ARENA_LEFT, a.x));
    b.x = Math.min(ARENA_RIGHT, Math.max(ARENA_LEFT, b.x));
  }
}

/** Move projectiles and test them against the fighter that did not fire them. */
export function stepProjectiles(projectiles, fighters, events) {
  for (const p of projectiles) {
    if (!p.alive) continue;
    p.x += p.vx;
    if (p.x < ARENA_LEFT - 40 || p.x > ARENA_RIGHT + 40) { p.alive = false; continue; }
    for (const foe of fighters) {
      if (foe.id === p.owner.id || foe.state === 'ko') continue;
      const dx = Math.abs(foe.x - p.x);
      const dy = Math.abs((foe.y - foe.height / 2) - p.y);
      if (dx < foe.width / 2 + p.size / 2 && dy < foe.height / 2 + p.size / 2) {
        p.alive = false;
        events = applyHit(p.owner, foe, p.damage, p.hitstun, 4.5, events);
        break;
      }
    }
  }
  return events;
}

/** Put a fighter down after a KO and freeze them there. */
export function knockOut(fighter) {
  fighter.state = 'ko';
  fighter.stateTime = 0;
  fighter.attack = null;
  fighter.blocking = false;
  fighter.vx = 0;
}
