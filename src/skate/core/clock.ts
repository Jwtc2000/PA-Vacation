/** Turns frames of any length into fixed steps, and draws between them. */
import { MAX_STEPS, PACE, STEP, type SkaterState } from '../contracts';
import { add, clamp, slerp, sub, mul } from './math';

export class Clock {
  /** The next step's number. */ tick = 0; private left = 0;
  /** Steps to make for a frame of dt seconds. pace is the player's game speed; time past the longest frame is dropped, not saved up. */
  steps(dt: number, pace = 1) { this.left += Math.max(0, dt) * clamp(pace, PACE[0], PACE[1]); const most = Math.ceil(MAX_STEPS * Math.max(1, pace)); let n = Math.floor(this.left / STEP + 1e-6); if (n > most) { n = most; this.left = 0; } else this.left = Math.max(0, this.left - n * STEP); return n; }
  /** How far the time now is past the last step, 0 to 1. */ get part() { return clamp(this.left / STEP, 0, 1); }
}
/** Where to draw the board between two steps. A jump of more than 2 m is a teleport and is not smoothed. */
export function between(a: SkaterState, b: SkaterState, k: number) { const d = sub(b.pos, a.pos); return Math.hypot(d[0], d[1], d[2]) > 2 ? { pos: b.pos, rot: b.rot } : { pos: add(a.pos, mul(d, k)), rot: slerp(a.rot, b.rot, k) }; }
