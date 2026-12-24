// Port Angeles overhead wires: tools/pa/make_wires.py's file fits the map, and src/regions/pa/wires.ts hangs them where they belong.
import fs from 'fs';
import type { BData, ChunkData } from '../src/world/types';
import { BOLD, STEP, UP, near, string, type WireData } from '../src/regions/pa/wires';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', J = JSON.parse(fs.readFileSync(D + 'wires.json', 'utf8')) as WireData, C = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData);
const X = (i: number) => J.poles[i * 2], Z = (i: number) => J.poles[i * 2 + 1], N = J.poles.length / 2, flat = string(J, () => 0);

/** Every wire hangs from a pole that is really drawn there. A failure means the poles moved: run tools/pa/make_wires.py again. */
export function wiresHangFromPoles() {
  const have = new Set(C.flatMap(c => c.p ?? []).filter(p => p[0] === 'pole' || p[0] === 'polelamp').map(p => p[1] + ',' + p[2])); let lost = 0; for (let i = 0; i < N; i++) if (!have.has(X(i) + ',' + Z(i))) lost++;
  ok(!lost, `${lost} of ${N} poles are not in the map`); for (const [a, w] of [[J.lines, 3], [J.drops, 4], [J.cans, 3], [J.guys, 3]] as const) ok(a.length > 1500 && a.length % w === 0 && a.every((v, i) => i % w || (Number.isInteger(v) && v >= 0 && v < N)), 'a wire names a pole that is not there');
  ok(J.lines.length / 3 > 4000 && J.drops.length / 4 > 4500, 'wires are missing'); return `${N} poles, ${J.lines.length / 3} spans, ${J.drops.length / 4} drops`;
}
/** Numbers are sound, spans are believable, and nothing sags to where a truck or a bus would reach it. */
export function wiresHangHighEnough() {
  const w = flat.wires; ok(w.every(Number.isFinite), 'a wire has no place'); let low = 99, long = 0;
  for (let i = 0; i < J.lines.length; i += 3) { const d = Math.hypot(X(J.lines[i]) - X(J.lines[i + 1]), Z(J.lines[i]) - Z(J.lines[i + 1])); long = Math.max(long, d); if (J.lines[i + 2] & 8) ok(d <= 75, `a ${d.toFixed()} m span of 240 V line`); }
  for (let i = 0; i < w.length; i += STEP) if (w[i + 9 - 1] < 1 && w[i + 5] > 8) low = Math.min(low, (w[i + 1] + w[i + 5]) / 2 - w[i + 3]);
  ok(low > 6.5, `a line hangs ${low.toFixed(1)} m over level ground`); ok(long <= 330, `a ${long} m span`); return `lowest ${low.toFixed(1)} m, longest ${long.toFixed()} m`;
}
/** The three wires on a crossarm stay side by side from pole to pole and never cross. */
export function wiresDoNotCross() {
  const d: WireData = { poles: [0, 0, 40, 0, 70, 30, 40, 70], lines: [0, 1, 2, 2, 1, 2, 2, 3, 2], drops: [], cans: [], guys: [] }, w = string(d, () => 0).wires, side = (a: number, b: number) => { const dx = w[a + 4] - w[a], dz = w[a + 6] - w[a + 2], s = (x: number, z: number) => Math.sign((x - w[a]) * dz - (z - w[a + 2]) * dx); return [s(w[b], w[b + 2]), s(w[b + 4], w[b + 6])]; };
  ok(w.length === 12 * STEP, `${w.length / STEP} wires`); for (let s = 0; s < 3; s++) for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) { const [p, q] = side((s * 4 + a) * STEP, (s * 4 + b) * STEP); ok(p === q && p !== 0, `span ${s}: wires ${a} and ${b} cross`); }
  ok(Math.abs(w[1] - UP.arm) < .4, 'not on the arm');
}
/** Drops end at a house wall, and only what is near is drawn. */
export function dropsReachHouses() {
  const B = new Map<number, BData>(); for (const c of C) for (const b of c.b ?? []) B.set(b.i, b); const g = new Map<string, number[][]>(); for (const b of B.values()) for (let i = 0; i < b.p.length; i += 2) { const j = (i + 2) % b.p.length, n = Math.ceil(Math.hypot(b.p[j] - b.p[i], b.p[j + 1] - b.p[i + 1]) / 8); for (let t = 0; t <= n; t++) { const k = Math.floor((b.p[i] + (b.p[j] - b.p[i]) * t / n) / 10) + '_' + Math.floor((b.p[i + 1] + (b.p[j + 1] - b.p[i + 1]) * t / n) / 10); (g.get(k) ?? g.set(k, []).get(k)!).push([b.p[i], b.p[i + 1], b.p[j], b.p[j + 1]]); } }
  let off = 0; for (let i = 0; i < J.drops.length; i += 4) { const x = J.drops[i + 1], z = J.drops[i + 3]; let d = 9; for (const a of [-10, 0, 10]) for (const c of [-10, 0, 10]) for (const [x0, z0, x1, z1] of g.get(Math.floor((x + a) / 10) + '_' + Math.floor((z + c) / 10)) ?? []) { const ex = x1 - x0, ez = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * ex + (z - z0) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(x0 + ex * t - x, z0 + ez * t - z)); } if (d > .3) off++; }
  ok(!off, `${off} drops end in the air`); const out = new Float32Array(flat.wires.length), t0 = performance.now(), n = near(flat.wires, -480, 352, out), ms = performance.now() - t0; ok(n > 300 && n < 4000 && BOLD < 3, `${n} wires near downtown`); return `${n} of ${flat.wires.length / STEP} wires near downtown, picked in ${ms.toFixed(1)} ms`;
}
