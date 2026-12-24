/** A car's engine, from recordings made inside moving cars (tools/pa/make_sounds.py). Nothing is looped or held: this finds a stretch of a real drive where the engine
 *  was turning as fast as it should turn now, lets it run on, and moves to another stretch when the two drift apart. It changes over between one firing and the next, so the beat goes on. */
import { clamp } from '../../core/ctx';

/** The engines there are: which cars have which is in kindOf (sounds.ts). */
export type Kind = 'car' | 'old' | 'sport' | 'v8' | 'truck';
/** For each stretch of a recording, how many firings a turn, and the moment of each firing in tenths of a millisecond: the first from the start of the file, the others from the one before. */
export type Marks = { o: number; t: number[] }[];
export interface Stretch { t: number[]; rpm: number[] }
/** Seconds and rpm at every firing. */
export const stretches = (m: Marks): Stretch[] => m.map(q => { let a = 0; const t = q.t.map(d => (a += d) / 1e4), n = t.length; return { t, rpm: t.map((_, i) => { const l = Math.max(0, i - 6), r = Math.min(n - 1, i + 6); return 60 / q.o * (r - l) / (t[r] - t[l]); }) }; });
/** Seconds that must be left of a stretch to begin there. */
const LEFT = .35;
/** Where to go on for this rpm: any firing recorded within an eighth of it, not near where it has just been; failing that, one of the nearest. */
export function seek(S: Stretch[], rpm: number, was: number[] = [], rnd = Math.random): { s: number; i: number } {
  const near: { s: number; i: number; c: number }[] = []; let best = { s: 0, i: 0, c: 9 };
  S.forEach((q, s) => { const end = q.t[q.t.length - 1] - LEFT; for (let i = 0; q.t[i] < end; i++) { const c = Math.abs(Math.log(rpm / q.rpm[i])) + (was.some(w => Math.abs(w - q.t[i]) < .25) ? .15 : 0); if (c < best.c) best = { s, i, c }; if (c < .12) near.push({ s, i, c }); } });
  return near.length ? near[Math.floor(rnd() * near.length)] : best;
}

/** An automatic gearbox, driven as people drive: it changes up early with a light foot and late with a heavy one, slips a little at a crawl, and cruises low. */
export class Auto {
  gear = 0; rpm = 800; load = 0; private hold = 0; static G = [330, 195, 128, 90, 66];
  step(speed: number, throttle: number, dt: number) {
    const v = Math.abs(speed), G = Auto.G, up = 2000 + 2100 * this.load; this.load += (clamp(throttle, 0, 1) - this.load) * Math.min(1, dt * 3.5); this.hold -= dt;
    if (this.hold < 0) { if (v * G[this.gear] > up && this.gear < G.length - 1 && speed > 0) { this.gear++; this.hold = .7; } else if (this.gear > 0 && v * G[this.gear - 1] < up * .72) { this.gear--; this.hold = .35; } }
    const slip = 800 + this.load * 1100 * clamp(1 - v / 9, 0, 1), want = clamp(Math.max(slip, v * G[this.gear] + this.load * 120), 780, 4600); this.rpm += (want - this.rpm) * Math.min(1, dt * (want < this.rpm ? 5 : 6)); return this;
  }
}

interface Run { s: AudioBufferSourceNode; g: GainNode; n: number; at: number; t0: number; rate: number }
export class Motor {
  private f: BiquadFilterNode; private g: GainNode; private run?: Run; private next = 0; private was: number[] = []; private sway = 0; private S: Stretch[];
  /** tone: 1 for the engine as recorded, lower for a bigger one. */
  constructor(private c: AudioContext, private b: AudioBuffer, S: Stretch[], out: AudioNode, private tone = 1) { this.S = S; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.Q.value = .2; this.f.frequency.value = 2000; this.g = c.createGain(); this.g.gain.value = 0; this.f.connect(this.g); this.g.connect(out); }
  /** rpm, how loud, and how high the sound still reaches (Hz). Call it every frame. */
  set(rpm: number, v: number, cut: number) {
    const c = this.c, now = c.currentTime; this.f.frequency.setTargetAtTime(cut, now, .1); this.g.gain.setTargetAtTime(v, now, .08); if (now + .03 < this.next) return;
    const T = Math.max(this.next, now + .015); this.next = T + .06; this.sway = clamp(this.sway + (Math.random() - .5) * .003, -.006, .006); const want = rpm * (1 + this.sway) / this.tone; let frac = 0;
    if (this.run) {
      const r = this.run, q = this.S[r.n], p = r.at + (T - r.t0) * r.rate; let i = 0; while (i < q.t.length - 2 && q.t[i + 1] <= p) i++;
      const k = want / q.rpm[i], left = q.t[q.t.length - 1] - p; if (left > .16 && Math.abs(Math.log(k)) < .13) { r.at = p; r.t0 = T; r.rate = k * this.tone; r.s.playbackRate.setValueAtTime(r.rate, T); return; }
      frac = clamp((p - q.t[i]) / (q.t[i + 1] - q.t[i]), 0, 1); r.g.gain.setValueAtTime(1, T); r.g.gain.linearRampToValueAtTime(0, T + .08); r.s.stop(T + .1); this.was = [p, ...this.was].slice(0, 5);
    }
    const { s: n, i } = seek(this.S, want, this.was), q = this.S[n], at = q.t[i] + frac * (q.t[i + 1] - q.t[i]), rate = want / q.rpm[i] * this.tone, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.b; s.playbackRate.value = rate; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(1, T + (this.run ? .08 : .02)); s.connect(g); g.connect(this.f); s.start(T, at); s.onended = () => g.disconnect(); this.run = { s, g, n, at, t0: T, rate }; this.was = [at, ...this.was].slice(0, 5);
  }
  stop() { const t = this.c.currentTime; this.g.gain.setTargetAtTime(0, t, .12); this.run?.s.stop(t + .8); this.run = undefined; setTimeout(() => this.g.disconnect(), 1000); }
}
