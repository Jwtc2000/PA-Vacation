/** A ride's controls written down small, and played back: for replays, ghosts and tests. */
import { BUTTONS, bit, idle, type InputFrame, type InputSource, type SkateButton } from '../contracts';
import { wayOf } from './source';

/** Frames where something changed, in order: steps since the row before, x and y in hundredths, down, hit, up, and the taps of the buttons in hit, two bits each. */
export type Row = readonly [number, number, number, number, number, number, number];
export interface Recording { v: 1; /** Steps in all. */ steps: number; /** Buttons already down when it began, and for how long. */ held: Partial<Record<SkateButton, number>>; rows: Row[] }

export class Recorder {
  readonly out: Recording = { v: 1, steps: 0, held: {}, rows: [] }; private last: Row | null = null; private at = 0;
  /** Give it every frame, in order. */
  add(f: InputFrame) {
    const o = this.out, l = this.last, x = Math.round(f.x * 100), y = Math.round(f.y * 100); let taps = 0; BUTTONS.forEach((b, i) => { taps |= (f.taps[b] ?? 0) << i * 2; });
    if (!o.steps) for (const b of BUTTONS) if ((f.down | f.up) & bit(b) && !(f.hit & bit(b))) o.held[b] = f.held[b] ?? 0;
    if (!l || l[1] !== x || l[2] !== y || l[3] !== f.down || l[4] || l[5] || f.hit || f.up) { this.last = [o.steps - this.at, x, y, f.down, f.hit, f.up, taps]; this.at = o.steps; o.rows.push(this.last); }
    o.steps++;
  }
}

/** Gives the recorded frames one after another, whatever step they are asked for, and nothing pressed after the end. */
export class Playback implements InputSource {
  private i = 0; private row = 0; private at = 0; private since = {} as Record<SkateButton, number>;
  constructor(private rec: Recording) { for (const b of BUTTONS) this.since[b] = -(rec.held[b] ?? 0); }
  get done() { return this.i >= this.rec.steps; }
  frame() { /* nothing to read */ }
  step(tick: number): InputFrame {
    if (this.done) return idle(tick, 'replay'); const R = this.rec.rows, i = this.i++; let fresh = i === 0; if (R[this.row + 1] && this.at + R[this.row + 1][0] === i) { this.at = i; this.row++; fresh = true; }
    const [, x, y, down, h, u, t] = R[this.row], hit = fresh ? h : 0, up = fresh ? u : 0, taps: Partial<Record<SkateButton, 1 | 2 | 3>> = {}, held: Partial<Record<SkateButton, number>> = {};
    BUTTONS.forEach((b, k) => { const m = bit(b); if (hit & m) { this.since[b] = i; taps[b] = (t >> k * 2 & 3) as 1 | 2 | 3; } if ((down | up) & m) held[b] = i - this.since[b]; });
    return { tick, x: x / 100, y: y / 100, way: wayOf(x / 100, y / 100), down, hit, up, taps, held, device: 'replay' };
  }
}
