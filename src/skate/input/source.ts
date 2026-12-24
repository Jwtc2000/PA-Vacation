/** Turns what src/core/input.ts knows into one InputFrame a step, the same from every device. */
import type { Action, Input } from '../../core/input';
import { BUFFERING, BUTTONS, bit, type InputFrame, type InputSource, type SkateButton, type Way } from '../contracts';
import { LAYOUT, padActions } from './layout';
import { Pair, type Press } from './pair';

/** How far the stick leans before it picks a way. */
const LEAN = .4;
/** A swipe this far, in the units of Input.mx (a finger moves 2.6 of them per pixel), spins for this many steps; swiping on keeps it spinning. */
export const SWIPE = 60, SWIPE_STEPS = 36;
const WAYS: readonly Way[] = ['r', 'ur', 'u', 'ul', 'l', 'dl', 'd', 'dr'];
/** The nearest of eight ways. */
export const wayOf = (x: number, y: number): Way => Math.hypot(x, y) < LEAN ? '' : WAYS[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8];
/** Two decimals are finer than any thumb, and keep recordings short. */
const round = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 100) / 100 || 0;
const all = <T>(f: (b: SkateButton) => T) => Object.fromEntries(BUTTONS.map(b => [b, f(b)])) as Record<SkateButton, T>;

const OFF: Press = { hit: false, held: false };

/** Call reset() when the rider gets on or starts again from an earlier step, frame() once a frame after Input.poll and before the camera, and step() for each step. The presses it uses are taken, so nothing else in the game acts on them. */
export class SkateInput implements InputSource {
  /** Set each frame by whoever runs the rider. In the air a swipe on a touch screen spins instead of turning the camera. */ air = false;
  /** Says when a press belongs to something else, such as E beside a person to talk to. It is then left for them and the rider does not see it. */ theirs: (a: Action) => boolean = () => false;
  /** Whether each button is down, as of the last frame. */ private raw = all(() => false);
  /** Goings down (true) and up (false) not yet given to a step. Each step takes one a button, so a press shorter than a frame is down on one step and up on the next. */ private wait = all<boolean[]>(() => []);
  /** Of the buttons as the rider knows them: when each went down, and how many quick presses in a row. */ private since = all(() => 0); private taps = all(() => ({ tick: -Infinity, n: 0 })); private down = 0;
  private x = 0; private y = 0; private tick = -1; /** Steps ever made. */ private n = 0; /** Keys down on the last frame. */ private keys = new Set<Action>();
  private bumpers = new Pair(); private sticks = new Pair(); private drag = 0; private spin: 'spinL' | 'spinR' | '' = ''; private spinEnd = 0;
  constructor(private input: Input) { }

  /** Forgets everything. A button already down counts again only after it is let go. */
  reset() { this.drop(); for (const b of BUTTONS) this.taps[b] = { tick: -Infinity, n: 0 }; }
  /** Lets go of everything without the rider seeing it as a release, so opening a window never pops the board. */
  private drop() { for (const b of BUTTONS) { this.raw[b] = false; this.wait[b].length = 0; } this.down = this.x = this.y = this.drag = 0; this.spin = ''; this.bumpers.clear(); this.sticks.clear(); }

  frame() {
    const I = this.input; if (!I.enabled) { this.drop(); this.seen(); return; }
    const a = I.axis(); this.x = round(a.x); this.y = round(a.y);
    // Everything is read before anything is taken, because one action can have its key on one skate button and its controller button on another.
    const key = all(b => this.key(LAYOUT[b].key)), pad = all<Press>(() => OFF), swipe = this.swipe(), used: number[] = [];
    for (const b of BUTTONS) { const p = LAYOUT[b].pad; if (typeof p === 'number') { used.push(p); pad[b] = this.pad(p); } else used.push(...p); }
    const [l, r] = LAYOUT.dismount.pad as readonly [number, number], [ls, rs] = LAYOUT.focus.pad as readonly [number, number];
    const bump = this.bumpers.read([this.pad(l), this.pad(r)], this.n), stick = this.sticks.read([this.pad(ls), this.pad(rs)], this.n);
    [pad.spinL, pad.spinR] = bump.one; pad.dismount = bump.both; pad.focus = stick.both;
    for (const b of BUTTONS) if (key[b].hit) I.consume(LAYOUT[b].key);
    for (const i of used) if (I.taps.has(i)) for (const q of padActions(I, i)) if (!this.theirs(q)) I.consume(q);
    if (stick.one[1].hit) for (const q of padActions(I, rs)) I.press(q); // the right stick pressed alone still changes the camera
    for (const b of BUTTONS) { const P = [key[b], pad[b], b === 'spinL' ? swipe[0] : b === 'spinR' ? swipe[1] : OFF]; this.edge(b, P.some(p => p.hit), P.some(p => p.held)); }
    this.seen();
  }
  private seen() { this.keys.clear(); for (const b of BUTTONS) { const a = LAYOUT[b].key; if (this.isDown(a)) this.keys.add(a); } }
  private isDown(a: Action) { return this.input.down.has(this.input.keys[a]); }
  /** The key, or the button on the screen that stands in for it. The controller button of the same action is a skate button of its own, so its presses are left out here. */
  private key(a: Action): Press {
    const I = this.input, held = this.isDown(a), byPad = [...I.taps].some(i => padActions(I, i).includes(a));
    return { held, hit: I.pressed(a) && !this.theirs(a) && (!byPad || (held && !this.keys.has(a))) };
  }
  /** A press something else has already taken does not count. */
  private pad(i: number): Press { const I = this.input, q = I.taps.has(i) ? padActions(I, i) : []; return { held: I.padHeld(i), hit: I.taps.has(i) && q.every(a => I.pressed(a) && !this.theirs(a)) }; }
  private swipe(): [Press, Press] {
    const I = this.input, was = this.spin; if (!this.air || I.mode !== 'touch') { this.drag = 0; this.spin = ''; return [OFF, OFF]; }
    if (this.n >= this.spinEnd) this.spin = ''; this.drag += I.mx; I.mx = 0;
    if (Math.abs(this.drag) >= SWIPE) { this.spin = this.drag < 0 ? 'spinL' : 'spinR'; this.spinEnd = this.n + SWIPE_STEPS; this.drag = 0; }
    const p = (b: 'spinL' | 'spinR'): Press => ({ held: this.spin === b, hit: this.spin === b && was !== b }); return [p('spinL'), p('spinR')];
  }
  /** Notes what changed since the last frame. A button that is down without having been seen to go down was pressed for something else, and is ignored until it is let go. */
  private edge(b: SkateButton, hit: boolean, held: boolean) {
    const q = this.wait[b]; if (hit) { if (this.raw[b]) q.push(false); q.push(true); if (!held) q.push(false); this.raw[b] = held; } else if (this.raw[b] && !held) { q.push(false); this.raw[b] = false; }
  }

  step(tick: number): InputFrame {
    if (tick <= this.tick) this.reset(); this.tick = tick; this.n++; let hit = 0, up = 0; const taps: Partial<Record<SkateButton, 1 | 2 | 3>> = {}, held: Partial<Record<SkateButton, number>> = {};
    for (const b of BUTTONS) {
      const e = this.wait[b].shift(), m = bit(b); if (e === true) { const t = this.taps[b]; t.n = tick - t.tick <= BUFFERING.tap ? t.n % 3 + 1 : 1; t.tick = tick; this.since[b] = tick; this.down |= m; hit |= m; taps[b] = t.n as 1 | 2 | 3; } else if (e === false) { this.down &= ~m; up |= m; }
      if ((this.down | up) & m) held[b] = tick - this.since[b];
    }
    return { tick, x: this.x, y: this.y, way: wayOf(this.x, this.y), down: this.down, hit, up, taps, held, device: this.input.mode };
  }
}
