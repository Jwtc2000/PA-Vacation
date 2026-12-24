/** Keeps recorded sounds from getting repetitive (PA-Vacation). Nothing here plays anything, so it can be tested without a sound card. */
type Rnd = () => number;

/** Deals the takes of a sound like cards: every one is heard once before any comes back, and the last of one round is never the first of the next. */
export class Bag {
  private left: number[] = []; private last = -1;
  constructor(readonly n: number, private rnd: Rnd = Math.random) {}
  next(): number {
    if (this.n < 2) return 0; if (!this.left.length) this.left = Array.from({ length: this.n }, (_, i) => i);
    let k = Math.floor(this.rnd() * this.left.length); if (this.left[k] === this.last) k = (k + 1) % this.left.length;
    return this.last = this.left.splice(k, 1)[0];
  }
}

/** Lets a sound through only when enough time has passed since the last one of its name. */
export class Gate {
  private at = new Map<string, number>();
  /** Whether it would, without using the turn. */ free(name: string, now: number, wait: number) { return now - (this.at.get(name) ?? -1e9) >= wait; }
  ok(name: string, now: number, wait: number) { if (!this.free(name, now, wait)) return false; this.at.set(name, now); return true; }
}

/** Something heard now and then: waits a different time each time, between min and max seconds. w (0 to 1) is how likely the place is for it: at 0 its time stands still. One that is due while free is false waits for its turn. */
export class Now {
  private t: number;
  constructor(private min: number, private max: number, private rnd: Rnd = Math.random) { this.t = this.gap() * (.25 + rnd() * .75); }
  private gap() { return this.min + this.rnd() * (this.max - this.min); }
  step(dt: number, w: number, free = true) { if (w <= 0) return false; this.t -= dt * Math.min(1, w); if (this.t > 0 || !free) return false; this.t = this.gap(); return true; }
}

/** How loud something is d metres away when it is at full loudness up to about ref metres, gone at far. */
export const fall = (d: number, ref: number, far: number) => d >= far ? 0 : (1 - (d / far) ** 2) / (1 + (d / ref) ** 2);
/** The air takes the high notes first: the highest frequency left after d metres. */
export const dull = (d: number) => 500 + 13500 * Math.exp(-d / 170);
/** Left (-1) to right (1) for something dx, dz away from a camera that looks along yaw (atan2(x, z)). Things close by stay near the middle. */
export function side(dx: number, dz: number, yaw: number) { const d = Math.hypot(dx, dz); return d < .01 ? 0 : -Math.sin(Math.atan2(dx, dz) - yaw) * .85 * Math.min(1, d / 6); }
