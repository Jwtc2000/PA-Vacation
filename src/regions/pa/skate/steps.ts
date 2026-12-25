/** What the skating lesson teaches, and how it knows that something has been done. It watches the rider and never the keys, so anything that counts as an ollie counts here, on any device. */
import { trick } from '../../../../server/skate/tricks.js';
import { HZ, type ComboSnapshot, type SkateButton, type SkaterState, type TrickEvent } from '../../../skate/contracts';
import { angDiff, clamp } from '../../../core/ctx';

/** Names of the controls on the device in use. */
export interface Names { b(b: SkateButton): string; /** Onto the board, for someone standing. */ on: string; fwd: string; back: string; /** Both ways of steering. */ steer: string; /** Leaning forward and back. */ tip: string }
export interface Step { id: string; /** The task. */ t: string; /** How it is done. */ how: (n: Names) => string; /** Said after a fall or a while without luck. */ more?: (n: Names) => string; /** What the arrow points at (index.ts). */ at?: 'ramp' | 'rail' }
export const STEPS: readonly Step[] = [
  { id: 'board', t: 'Get on your board', how: n => `Press ${n.on} to get on, and ${n.b('dismount')} to get off again.` },
  { id: 'push', t: 'Push off', how: n => `Hold ${n.fwd} until the bar is full. ${n.back} brakes.` },
  { id: 'turn', t: 'Turn left, then right', how: n => `Keep rolling and steer with ${n.steer}.` },
  { id: 'ollie', t: 'Do an ollie', how: n => `Hold ${n.b('pop')}, then let go to jump. Hold it longer to go higher.` },
  { id: 'ramp', t: 'Fly out of the ramp', how: () => 'Ride straight up the curved ramp under the arrow. You turn and come back down by yourself.', more: n => `You need speed. Start from the far end of the park and hold ${n.fwd} all the way up.`, at: 'ramp' },
  { id: 'flip', t: 'Land a kickflip', how: n => `Do an ollie and tap ${n.b('flip')} in the air.`, more: n => `Hold ${n.b('pop')} a little longer first, and tap ${n.b('flip')} right after you leave the ground.` },
  { id: 'grind', t: 'Grind a rail', how: n => `Roll at the end of the rail under the arrow, ollie just before it, and hold ${n.b('grind')} in the air. Steer to keep the needle in the middle.`, more: n => `Start farther back, in line with the rail, and let go of ${n.b('pop')} a board’s length before it. Curbs and ledges count too.`, at: 'rail' },
  { id: 'manual', t: 'Hold a manual', how: n => `While rolling, press ${n.b('flat')} to lift the front wheels. Lean with ${n.tip} to keep the needle in the middle.`, more: n => `Pick up speed first, then use short taps of ${n.tip}.` },
  { id: 'line', t: 'Join two tricks together', how: n => `Start a manual with ${n.b('flat')}, ollie out of it, tap ${n.b('flip')} in the air, and land.`, more: () => 'Any two tricks count, as long as you do not roll away or fall between them.' },
];
/** Needed for each: m/s, radians each way, and seconds. */
export const FAST = 5, ROUND = 1, HELD = 1;
/** Falls, or seconds, before more is said. */
const FALLS = 2, LONG = 30;

/** Follows one step at a time. */
export class Coach {
  /** How far into the step, 0 to 1, for steps that take a while. */ part = 0; /** Said beside the bar. */ note = ''; falls = 0; /** Seconds in this step, while riding. */ t = 0; done = false;
  private yaw: number | null = null; private l = 0; private r = 0; private flew = false;
  constructor(public i = 0) { }
  get step() { return STEPS[this.i]; }
  get stuck() { return this.falls >= FALLS || this.t > LONG; }
  /** On to a step. */
  to(i: number) { this.i = i; this.part = this.falls = this.t = this.l = this.r = 0; this.note = ''; this.done = this.flew = false; this.yaw = null; }

  /** Once a frame. s is null for someone who is not on a board. */
  see(s: SkaterState | null, c: ComboSnapshot | null, dt: number) {
    if (this.done) return; if (!s) { this.yaw = null; this.flew = false; return; } const id = this.step?.id; this.t += dt;
    const [x, , z] = s.vel, v = Math.hypot(x, z), rolls = s.k === 'GroundedRiding';
    if (id === 'board') this.done = true;
    else if (id === 'push') { if (rolls) { this.part = Math.max(this.part, clamp(v / FAST, 0, 1)); this.done = this.part >= 1; } }
    else if (id === 'turn') {
      const yaw = rolls && v > 1 ? Math.atan2(x, z) : null; if (yaw !== null && this.yaw !== null) { const d = angDiff(this.yaw, yaw); if (Math.abs(d) < 1) { if (d > 0) this.l += d; else this.r -= d; } } this.yaw = yaw;
      const l = this.l >= ROUND, r = this.r >= ROUND; this.part = (Math.min(1, this.l / ROUND) + Math.min(1, this.r / ROUND)) / 2; this.note = l && !r ? 'Now right' : r && !l ? 'Now left' : ''; this.done = l && r;
    } else if (id === 'ramp') { if (s.k === 'VertLaunch') this.flew = true; else if (s.k === 'Bailed') this.flew = false; else if (this.flew && rolls) this.done = true; }
    else if (id === 'manual') { const h = s.k === 'Manualing' && c?.holding; this.part = h ? clamp((s.tick - h.since) / HZ / HELD, 0, 1) : 0; this.done = this.part >= 1; }
  }
  /** Everything the rider reports, with the combo it belongs to. */
  hear(e: TrickEvent, c: ComboSnapshot) {
    if (this.done) return; const id = this.step?.id, F = (t: string) => trick(t)?.family; if (e.k === 'bail') { this.falls++; this.flew = false; return; }
    if (id === 'grind') { if (e.k === 'release' && F(e.trick) === 'grind') this.done = true; } // a fall off the rail is a bail, not a release
    else if (e.k === 'land') { const L = c.links.map(l => l.trick), did = L.filter(t => !['link', 'foot'].includes(F(t) ?? 'link')); if (id === 'ollie') this.done = L.some(t => t === 'ollie' || t === 'nollie'); else if (id === 'flip') this.done = L.some(t => F(t) === 'flip'); else if (id === 'line') this.done = did.length >= 2; }
  }
}
