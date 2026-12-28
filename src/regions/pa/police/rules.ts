/** How much trouble the player is in, and what it takes to get out of it. Numbers and small sums only, so that the balance can be read, tuned and tested here; papd.ts plays it out in the town.
 *  The idea: a slip is a warning, a habit is a chase, and every chase can be got out of. By stopping (half the fine), by hiding, or by driving well. */
import { clamp } from '../../../core/ctx';

/** bump: ran into somebody slowly on wheels. crash: fast. throw: threw or bowled over a passer-by. officer: an officer. steal: took a car. patrol: took a police car. smash: rammed one. tap: only touched it. trespass: walked into somebody's house. speed: clocked far over the limit. resist: pulled free. */
export type Crime = 'bump' | 'crash' | 'throw' | 'officer' | 'steal' | 'patrol' | 'smash' | 'tap' | 'trespass' | 'speed' | 'resist';
/** What each is worth in stars. Under one star is a warning, and is forgotten after a while. */
export const WORTH: Record<Crime, number> = { bump: .5, crash: 1, throw: .5, officer: 1, steal: 1, patrol: 2, smash: 1, tap: .5, trespass: 1, speed: .5, resist: .25 };
/** The same thing again within this many seconds is still the one before: a car that ploughs through a group did one thing. */
const SAME: Record<Crime, number> = { bump: 3, crash: 3, throw: 2, officer: 2, steal: 2, patrol: 2, smash: 4, tap: 4, trespass: 10, speed: 25, resist: 6 };
/** Seconds between two stars, so that one bad moment is never three of them. */ export const PAUSE = 8;
/** Seconds a warning takes to be forgotten. */ export const FORGET = 75;
/** Seconds after a catch or an escape in which nothing counts, to get away from the scene. */ export const GRACE = 8;

export interface Tier {
  /** Officers on foot: how many, their jog, their sprint (a player sprints at 6.6 m/s), and how many seconds they can keep the sprint up. */ men: number; jog: number; run: number; wind: number;
  /** Patrol cars after somebody on foot and on wheels, and their top speed in m/s. */ cars: [number, number]; top: number;
  /** Seconds out of sight before they give up, and how wide they look around the last place they saw the player, in metres. */ lose: number; zone: number;
  /** Seconds near the player that fill the timer: on foot while they keep moving, on foot when they stand or are held, and in a car that has stopped. */ slow: number; fast: number; car: number;
}
export const TIERS: Tier[] = [
  { men: 2, jog: 1.3, run: 1.3, wind: 0, cars: [0, 0], top: 0, lose: 0, zone: 0, slow: 1, fast: 1, car: 1 },
  { men: 2, jog: 3.3, run: 4.6, wind: 9, cars: [1, 1], top: 19, lose: 9, zone: 45, slow: 10, fast: 4, car: 6 },
  { men: 3, jog: 3.6, run: 5.9, wind: 11, cars: [1, 2], top: 25, lose: 15, zone: 70, slow: 8, fast: 3.2, car: 5 },
  { men: 4, jog: 4, run: 6.3, wind: 14, cars: [2, 3], top: 30, lose: 24, zone: 100, slow: 7, fast: 2.6, car: 4 },
];

export class Heat {
  stars = 0; private v = 0; private last: Partial<Record<Crime, number>> = {}; private up = -1e9; private free = -1e9;
  /** Something was seen at time t, in seconds. Says what comes of it. */
  add(k: Crime, t: number): 'star' | 'more' | 'warning' | null {
    if (t < this.free || t - (this.last[k] ?? -1e9) < SAME[k]) return null; this.last[k] = t; const was = this.stars; this.v += WORTH[k];
    let n = clamp(Math.floor(this.v + 1e-6), was, 3); if (k !== 'patrol') n = Math.min(n, t - this.up < PAUSE ? was : was + 1); this.v = Math.min(this.v, n + .75); this.stars = n; if (n > was) { this.up = t; return 'star'; } return was ? 'more' : 'warning';
  }
  /** Warnings wear off; stars don't, they have to be shaken off. */
  step(dt: number) { if (!this.stars) this.v = Math.max(0, this.v - dt * .5 / FORGET); }
  clear(t: number) { this.stars = this.v = 0; this.last = {}; this.up = -1e9; this.free = t + GRACE; }
}

/** The look around for a player who is out of sight: a circle that grows around where they were last seen. */
export class Search {
  x = 0; z = 0; /** Seconds they have been looking. */ t = 0; private need = 1; private wide = 1;
  /** The player is in plain view. */ see(x: number, z: number) { this.x = x; this.z = z; this.t = 0; }
  /** Radius of the circle: small at first, all of it after a third of the time. */ get r() { return this.wide * (.4 + .6 * Math.min(1, this.t / this.need * 3)); }
  /** How far along the giving up is, 0 to 1. */ get k() { return clamp(this.t / this.need, 0, 1); }
  /** Out of sight for dt. Outside the circle, and hidden in a bush or a crowd, it goes faster. True once they give up. */
  step(dt: number, stars: number, x: number, z: number, hidden: boolean) { const q = TIERS[stars]; this.need = q.lose; this.wide = q.zone; this.t += dt * (1 + (Math.hypot(x - this.x, z - this.z) > this.r ? .6 : 0) + (hidden ? 1 : 0)); return this.t >= this.need; }
  /** They are looking for the wrong car or coat now. */ fooled() { this.t = Math.max(this.t, this.need * .6); }
}

export interface Look { /** Metres away. */ d: number; /** How far off to the side of where the officer faces, in radians. */ off: number; night?: boolean; crouched?: boolean; /** In a bush. */ hidden?: boolean; /** Already looking for the player. */ alert?: boolean; car?: boolean }
/** Could an officer notice, if no wall is in the way? They don't have eyes in the back of the head: on their beat they look ahead, and during a chase all around but straight behind. */
export function notices(q: Look) { if (q.hidden) return q.d < 3.5; const far = (q.car ? 52 : 36) * (q.night ? .7 : 1) * (q.crouched ? .6 : 1); return q.d < far && (q.d < 4 && !q.crouched || Math.abs(q.off) < (q.alert ? 2.2 : 1.1)); }

/** What a catch costs. Somebody who stops by themselves pays half. */
export const due = (full: number, money: number, quiet: boolean) => Math.max(0, Math.min(money, quiet ? Math.ceil(full / 2) : full));
/** An officer's breath: full tilt until it runs out, then a jog until most of it is back. */
export function breathe(w: { left: number; spent: boolean }, wind: number, running: boolean, dt: number) { if (w.spent) { w.left = Math.min(wind, w.left + dt * 1.6); if (w.left >= wind * .6) w.spent = false; } else if (running) { w.left = Math.min(wind, w.left) - dt; if (w.left <= 0) { w.left = 0; w.spent = true; } } else w.left = Math.min(wind, w.left + dt * 2); return running && !w.spent; }
/** Tops up a patrol car's speed when it is far behind and takes some away when it is close, so that a chase lasts long enough to be one. */
export const elastic = (top: number, d: number) => top * clamp(1 + (d - 45) / 260, .86, 1.12);

/** In a car, in m/s: below this it has as good as stopped (2 mph), and above this it is driving again (10 mph). */ export const STOPPED = 1, MOVING = 4.5;
/** Seconds a car has to stand before the timer starts: a bump or a tight corner is not giving up. */ export const SETTLE = 1.5;
/** The timer that ends in jail. It fills while the PAPD is close, faster for somebody who stands still, and runs out again when they are shaken off. */
export class Timer {
  k = 0; private near = 0; private stood = 0;
  step(dt: number, stars: number, close: boolean, pinned: boolean) { this.near = close ? this.near + dt : 0; if (!close) this.k = Math.max(0, this.k - dt / 5); else if (this.near > 1) this.k = Math.min(1, this.k + dt / (pinned ? TIERS[stars].fast : TIERS[stars].slow)); return this.k >= 1; }
  /** The same for somebody in a car, whose speed is all that counts: it fills only once the car has all but stopped for a moment, waits while it creeps, and starts over as soon as it drives. */
  drive(dt: number, stars: number, close: boolean, v: number) {
    if (v > MOVING) this.k = 0; this.stood = close && v < STOPPED ? this.stood + dt : 0;
    if (!close) this.k = Math.max(0, this.k - dt / 5); else if (this.stood > SETTLE) this.k = Math.min(1, this.k + dt / TIERS[stars].car); return this.k >= 1;
  }
  clear() { this.k = this.near = this.stood = 0; }
}
