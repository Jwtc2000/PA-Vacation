import { Gearbox, GEARS, IDLE, REDLINE, TOP_88, renderEngineLoop } from '../src/audio/engine';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
/** 88 mph, the top speed of a standard car (PA-Vacation). */
export function topSpeedIs88Mph() { ok(Math.abs(TOP_88 * 2.23694 - 88) < .01, `${TOP_88} m/s`); }
/** Flat out from a stop to 88 mph: idles first, changes up one gear at a time as speed rises and well before the redline (the gearbox clamps at the redline, so a box that never shifted would sit there), and cruises in top gear. */
export function gearboxClimbsThroughTheGears() {
  const g = new Gearbox(); g.start(); for (let i = 0; i < 120; i++) g.step(0, 0, 1 / 60); ok(Math.abs(g.rpm - IDLE) < 60, `idle at ${g.rpm}`);
  let v = 0, top = 0; const seen = new Set<number>(), ups: number[] = []; for (let i = 0; i < 60 * 20; i++) { v = Math.min(TOP_88, v + 7 * (1 - v / (TOP_88 * 1.1)) / 60); const was = g.gear; g.step(v, 1, 1 / 60); ok(g.gear === was || g.gear === was + 1, `${was + 1} to ${g.gear + 1} at ${v.toFixed(1)} m/s`); if (g.gear > was) ups.push(v); seen.add(g.gear); top = Math.max(top, g.rpm); }
  ok(seen.size === GEARS.length && ups.length === GEARS.length - 1, `used gears ${[...seen]}, changed up at ${ups.map(u => u.toFixed(1))} m/s`); ok(ups.every((u, i) => i === 0 || u > ups[i - 1] + 1), `changed up at ${ups.map(u => u.toFixed(1))} m/s`);
  ok(top < REDLINE - 500, `revved to ${Math.round(top)} rpm before changing up`); ok(g.gear === GEARS.length - 1 && g.rpm > 2500 && g.rpm < 4000, `at 88 mph: gear ${g.gear + 1}, ${Math.round(g.rpm)} rpm`);
  for (let i = 0; i < 60 * 30; i++) { v = Math.max(0, v - 8 / 60); g.step(v, 0, 1 / 60); } ok(g.gear === 0 && Math.abs(g.rpm - IDLE) < 80, `stopped: gear ${g.gear + 1}, ${g.rpm} rpm`);
}
/** The loop is one second long, not silent, not clipping, and its two ends meet. */
export function engineLoopJoins() {
  const sr = 44100, d = new Float32Array(sr), b = renderEngineLoop({ sampleRate: sr, createBuffer: () => ({ getChannelData: () => d }) } as unknown as BaseAudioContext);
  void b; let peak = 0; for (const x of d) peak = Math.max(peak, Math.abs(x)); ok(peak > .2 && peak < 1, `peak ${peak}`); ok(Math.abs(d[0] - d[sr - 1]) < .1, `jump at the join: ${d[0]} to ${d[sr - 1]}`);
}
