// Curb ramps and the islands on Lauridsen Boulevard: tools/pa/make_ramps.py finds them in the city's lines, src/regions/pa/ramps.ts builds them.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { ears, ramps } from '../src/regions/pa/ramps';
import { Geo } from '../src/world/geo';
import type { ChunkData } from '../src/world/types';

const D = 'public/data-pa/', C = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData), FOOT = ['foo', 'pat', 'ste', 'ped', 'cyc'], I = C.flatMap(c => c.ti ?? []);
const inside = (p: number[], x: number, z: number) => { let inn = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) inn = !inn; return inn; };
const off = (p: number[], x: number, z: number) => { let b = 1e9; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], s = Math.min(1, Math.max(0, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(p[i] + dx * s - x, p[i + 1] + dz * s - z)); } return b; };

/** Each ramp starts at a kerb, and its pad lies on the sidewalk side. A failure means streets changed: run tools/pa/make_ramps.py again. */
export function rampsMeetTheStreet() {
  const roads = C.flatMap(c => c.r ?? []).filter(r => !FOOT.includes(r.c)); let n = 0, pads = 0;
  for (const [x, z, r, pad] of C.flatMap(c => c.cr ?? [])) { n++; pads += pad; const near = roads.map(q => off(q.p, x, z) - q.w / 2); ok(near.some(d => Math.abs(d - .08) < .15), `no kerb at ${x}, ${z}`); const X = x - Math.sin(r) * .45, Z = z - Math.cos(r) * .45; ok(roads.every(q => off(q.p, X, Z) > q.w / 2), `pad at ${x}, ${z} lies in a street`); }
  ok(n > 1000 && pads > 250, `${n} ramps, ${pads} pads`); return `${n} ramps, ${pads} with a pad`;
}
/** Cars pass every island on their own side: the line they drive never crosses one, nor does half a car's width beside it. */
export function carsPassTheIslands() {
  const E = (JSON.parse(fs.readFileSync(D + 'nav.json', 'utf8')) as { car: { e: { p: number[]; w: number; ln?: number; n?: string; c: string }[] } }).car.e; ok(I.length === 10, `${I.length}`);
  for (const t of I) for (const e of E) { if (e.c === 'ser' || off(e.p, t[0], t[1]) > 20) continue; const l = e.ln ?? e.w / 4;
    for (let i = 0; i + 3 < e.p.length; i += 2) { const [ax, az, bx, bz] = e.p.slice(i, i + 4), L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L; for (let s = 0; s <= L; s += .5) for (const g of [1, -1]) for (const w of [-.85, 0, .85]) { const o = g * l + w; ok(!inside(t, ax + ux * s - uz * o, az + uz * s + ux * o), `cars on ${e.n} drive over the island at ${t[0]}, ${t[1]}`); } } }
}
export function islandsAreWhole() {
  ok(ears([[0, 0], [4, 0], [4, 4], [2, 1], [0, 4]]).length === 3); const area = (q: number[][]) => Math.abs(q.reduce((s, p, i) => { const o = q[(i + 1) % q.length]; return s + p[0] * o[1] - o[0] * p[1]; }, 0)) / 2;
  for (const t of I) { const q: number[][] = []; for (let i = 0; i < t.length; i += 2) q.push([t[i], t[i + 1]]); const e = ears(q); ok(e.length === q.length - 2, 'a hole in an island'); ok(Math.abs(e.reduce((s, k) => s + area(k.map(i => q[i])), 0) - area(q)) < .05, 'triangles overlap'); }
  const g = new Geo(); for (const c of C.filter(c => c.cr || c.ti)) ramps(c, g, () => 0); ok(g.pos.every(Number.isFinite), 'bad numbers'); return `${g.idx.length / 3} triangles in all`;
}
