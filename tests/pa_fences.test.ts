// Back-yard fences in Port Angeles (tools/pa/make_fences.py, src/regions/pa/fences.ts).
import fs from 'fs';
import { drawn, GIVE, gives, touched } from '../src/regions/pa/fencecrash';
import { PANEL, toned, yardFence } from '../src/regions/pa/fences';
import { Geo } from '../src/world/geo';
import { inPoly, type ChunkData } from '../src/world/types';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData), K = ['board', 'link', 'picket'];
const mids = (d: ChunkData) => (d.w ?? []).filter(w => K.includes(w.k)).flatMap(w => { const o: [number, number][] = []; for (let i = 0; i + 3 < w.p.length; i += 2) for (const t of [.05, .5, .95]) o.push([w.p[i] + (w.p[i + 2] - w.p[i]) * t, w.p[i + 1] + (w.p[i + 3] - w.p[i + 1]) * t]); return o; });
const near = (x: number, z: number, p: number[]) => { let m = 1e9; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.min(1, Math.max(0, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t)); } return m; };

/** No fence stands on a street, an alley, a driveway or a path, or runs through a building. */
export function fencesKeepClear() {
  let n = 0; for (const d of C) for (const [x, z] of mids(d)) { n++; const at = `${x.toFixed(0)}, ${z.toFixed(0)}`; for (const r of d.r ?? []) ok(near(x, z, r.p) > r.w / 2, `fence on a road at ${at}`); for (const b of d.b ?? []) ok(!inPoly(x, z, b.p), `fence through building ${b.i} at ${at}`); for (const a of d.a ?? []) if (a.dw) ok(!inPoly(x, z, a.p), `fence across a driveway at ${at}`); }
  ok(n > 10000, `only ${n} places with a fence`); return `${n} places looked at`;
}
/** Each kind is drawn and stops people, and far away it costs a fraction. */
export function fencesAreSolidAndCheap() {
  for (const k of K as ('board' | 'link' | 'picket')[]) { const near = new Geo(0, 0), far = new Geo(0, 0), list: number[] = []; yardFence(k, near, list, true, 5, 5, 1, 0, 2.4, 1.5, 0, 3); yardFence(k, far, null, false, 5, 5, 1, 0, 2.4, 1.5, 0, 3); ok(near.idx.length > 0 && list.length === PANEL && list[10] === near.idx.length, `${k}: nothing there`); ok(far.idx.length <= 36, `${k}: ${far.idx.length / 3} triangles far away`); }
}
/** A car touches the lengths in front of it and no others, whichever way the fence runs; chain link holds longer than boards. */
export function carsTouchWhatTheyHit() {
  const f: number[] = [], g = new Geo(); for (let i = 0; i < 6; i++) yardFence('board', g, f, true, i * 2.4, 5, 1, 0, 2.4, 1.8, 0, 1); for (let i = 0; i < 6; i++) yardFence('board', g, f, true, -5, i * 2.4, 0, 1, 2.4, 1.8, 0, 1);
  const hit = (x: number, z: number, yaw: number) => touched(f, { x, y: .3, z, yaw, l: 2.2, w: .9 }).map(i => i / PANEL).join();
  ok(hit(4.8, 3.2, 0) === '2', `head on: ${hit(4.8, 3.2, 0)}`); ok(hit(6, 3.2, 0) === '2,3', `between two: ${hit(6, 3.2, 0)}`); ok(hit(4.8, 0, 0) === '', 'too far away'); ok(hit(-3.2, 2.4, Math.PI / 2) === '7', `sideways: ${hit(-3.2, 2.4, Math.PI / 2)}`); ok(GIVE.link.v > GIVE.board.v && GIVE.board.v > GIVE.picket.v, 'order');
}
/** A slow car is stopped by a whole fence, but one that is already breaking through is not caught by the length beside the gap. */
export function breakingThroughGoesOn() {
  ok(!gives('link', 5, 1e9) && gives('link', 5, .2), 'chain link beside the gap'); ok(!gives('board', 3, 1e9) && gives('board', 3, .2), 'boards beside the gap'); ok(!gives('picket', 1, .2) && !gives('board', 4, 2), 'a crawl never breaks one');
}
/** The mesh is drawn around the lengths that are gone, with nothing else missing and no empty part. */
export function brokenLengthsAreSkipped() {
  const f: number[] = [], g = new Geo(); for (let i = 0; i < 4; i++) yardFence('board', g, f, true, i * 2.4, 5, 1, 0, 2.4, 1.8, 0, 1); const all = g.idx.length, n = f[10], parts = (...k: number[]) => JSON.stringify(drawn(f, k.map(i => i * PANEL), all));
  ok(parts() === `[[0,${all}]]`, 'whole'); ok(parts(2, 1) === `[[0,${f[PANEL + 9]}],[${f[3 * PANEL + 9]},${n}]]`, `two side by side: ${parts(2, 1)}`); ok(parts(0, 1, 2, 3) === '[]', 'all gone'); ok(parts(0) === `[[${n},${all - n}]]`, 'the first');
}
/** Fences measured from photos stand in the chunks, and places that photos show open have no made-up fence. */
export function fencesStandWherePhotosShowThem() {
  const J = JSON.parse(fs.readFileSync('tools/regions/pa-fences.json', 'utf8')) as { open: number[]; fences: number[][] }, all = C.flatMap(d => (d.w ?? []).filter(w => K.includes(w.k) || (w as { q?: number }).q)), G = new Map<string, typeof all>();
  for (const w of all) { const seen = new Set<string>(); for (let i = 0; i + 3 < w.p.length; i += 2) for (let t = 0; t <= 1; t += .1) seen.add(`${Math.floor((w.p[i] + (w.p[i + 2] - w.p[i]) * t) / 16)}_${Math.floor((w.p[i + 1] + (w.p[i + 3] - w.p[i + 1]) * t) / 16)}`); for (const k of seen) G.set(k, [...G.get(k) ?? [], w]); }
  const far = (x: number, z: number, q: number) => { let m = 99; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const w of G.get(`${Math.floor(x / 16) + i}_${Math.floor(z / 16) + j}`) ?? []) if (((w as { q?: number }).q ?? 0) === q) m = Math.min(m, near(x, z, w.p)); return m; };
  let there = 0, n = 0; for (const [a, b, c, d] of J.fences) for (const t of [.2, .5, .8]) { n++; if (far(a + (c - a) * t, b + (d - b) * t, 1) < 2.5) there++; }
  let shut = 0; for (let i = 0; i < J.open.length; i += 2) if (far(J.open[i], J.open[i + 1], 0) < 1) shut++;
  ok(there / n > .75, `only ${(there / n * 100).toFixed(0)}% of the measured fences are there`); ok(shut < J.open.length / 2 * .01, `${shut} made-up fences where photos show none`); return `${(there / n * 100).toFixed(0)}% of ${n} places`;
}
/** A fence with a colour from photos is painted in it; the others keep the colour of their place. */
export function photoColoursAreUsed() {
  const paint = (seed: number) => { const g = new Geo(0, 0); yardFence('board', g, null, false, 5, 5, 1, 0, 2.4, 1.8, 0, seed); return g.col.slice(0, 3).join(); };
  ok(new Set([0, 1, 2, 3, 4, 5].map(t => paint(toned(t)))).size === 6, 'six colours');
}
