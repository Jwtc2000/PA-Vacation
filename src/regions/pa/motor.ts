/** A car's engine from recordings (tools/pa/make_sounds.py): the same engine held at a few speeds, once pulling and once coasting. This plays them all at the
 *  speed the engine turns and fades between the nearest two, so none is ever stretched far from how it was recorded. The loops are cut firing on firing
 *  and started together, so they stay in step and do not beat against each other. */
import { clamp } from '../../core/ctx';

/** One recording: its loop inside the buffer, and the rpm it was made at. */
export interface Take { b: AudioBuffer; rpm: number; at: number; end: number }
/** How loud each recording is at this rpm: the two either side share it, by how near they are on a scale where doubling is one step. */
export function shares(rpm: number, at: number[]) {
  const w = at.map(() => 0); if (rpm <= at[0]) { w[0] = 1; return w; } for (let i = 1; i < at.length; i++) if (rpm <= at[i]) { const k = Math.log(rpm / at[i - 1]) / Math.log(at[i] / at[i - 1]) * Math.PI / 2; w[i - 1] = Math.cos(k); w[i] = Math.sin(k); return w; } w[at.length - 1] = 1; return w;
}
interface Part { s: AudioBufferSourceNode; g: GainNode; rpm: number }
export class Motor {
  private parts: { on: Part[]; off: Part[] }; private f: BiquadFilterNode; private g: GainNode;
  /** tone: 1 for the engine as recorded, lower for a bigger one. */
  constructor(private c: AudioContext, set: { on: Take[]; off: Take[] }, out: AudioNode, private tone = 1) {
    this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.Q.value = .3; this.f.frequency.value = 900; this.g = c.createGain(); this.g.gain.value = 0; this.f.connect(this.g); this.g.connect(out); const t = c.currentTime + .02;
    const make = (L: Take[]) => L.map(q => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = q.b; s.loop = true; s.loopStart = q.at; s.loopEnd = q.end; s.playbackRate.value = 1000 / q.rpm * tone; g.gain.value = 0; s.connect(g); g.connect(this.f); s.start(t, q.at); return { s, g, rpm: q.rpm }; });
    this.parts = { on: make(set.on), off: make(set.off) };
  }
  /** rpm, how hard it pulls (0 to 1), how loud, and how high the sound still reaches (Hz). */
  set(rpm: number, load: number, v: number, cut: number) {
    const t = this.c.currentTime, k = clamp(load, 0, 1) * Math.PI / 2; this.f.frequency.setTargetAtTime(cut, t, .08); this.g.gain.setTargetAtTime(v, t, .07);
    for (const [L, w] of [[this.parts.on, Math.sin(k)], [this.parts.off, Math.cos(k) * .7]] as const) { const q = shares(rpm, L.map(p => p.rpm)); L.forEach((p, i) => { p.s.playbackRate.setTargetAtTime(Math.max(.2, rpm / p.rpm * this.tone), t, .04); p.g.gain.setTargetAtTime(q[i] * w, t, .06); }); }
  }
  stop() { const t = this.c.currentTime; this.g.gain.setTargetAtTime(0, t, .12); for (const p of [...this.parts.on, ...this.parts.off]) p.s.stop(t + .9); setTimeout(() => this.g.disconnect(), 1200); }
}
