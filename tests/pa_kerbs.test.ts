// Painted curbs and the raised one in the middle of Lincoln Street: tools/pa/make_kerbs.py writes them, src/regions/pa/kerbs.ts draws them.
import fs from 'node:fs';
import { equal, ok } from 'node:assert/strict';
import { crumbs, divide, NEAR, painted } from '../src/regions/pa/kerbs';
import { Geo } from '../src/world/geo';
import type { ChunkData } from '../src/world/types';

const D = 'public/data-pa/', C = fs.readdirSync(D + 'c').map(f => ({ k: f.slice(0, -5).split('_').map(Number), d: JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData })), K = [...new Map(C.flatMap(c => c.d.kp ?? []).map(k => [k.join(), k])).values()];
const R = [...new Map(C.flatMap(c => c.d.r ?? []).filter(r => !['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c)).map(r => [r.p.join(), r])).values()];
const off = (p: number[], x: number, z: number) => { let b = 1e9; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], s = Math.min(1, Math.max(0, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(x - p[i] - dx * s, z - p[i + 1] - dz * s)); } return b; };
/** Nearly all the paint finds a curb of the game to go on. A failure means streets moved: read the curbs again or shift them. */
export function paintFindsItsCurb() {
  const P = K.filter(k => k[0] === 'r' || k[0] === 'y'), hit = P.filter(([, ax, az, bx, bz]) => R.some(r => Math.abs(off(r.p, (ax + bx) / 2, (az + bz) / 2) - r.w / 2) < NEAR)); ok(P.length > 100 && hit.length / P.length > .85, `${hit.length} of ${P.length}`); return `${hit.length} of ${P.length} pieces`;
}
export function noCarParksOnRed() {
  for (const { d } of C) for (const v of d.v ?? []) for (const [k, ax, az, bx, bz] of d.kp ?? []) { if (k !== 'r') continue; const L = Math.hypot(bx - ax, bz - az), t = ((v[0] - ax) * (bx - ax) + (v[1] - az) * (bz - az)) / L; if (t > 0 && t < L && Math.abs(Math.sin(v[2]) * (bx - ax) + Math.cos(v[2]) * (bz - az)) / L > .8) ok(Math.abs((v[0] - ax) * (bz - az) - (v[1] - az) * (bx - ax)) / L >= 2.7, `a car at ${v[0]}, ${v[1]}: run tools/pa/make_kerbs.py`); }
}
/** The raised curb follows the middle of the street, whole, and no length is built twice. */
export function theMiddleCurbIsInTheMiddle() {
  const M = K.filter(k => k[0] === 'c'); ok(M.length > 60, `${M.length}`); for (const [, x, z] of M) ok(R.some(r => r.c === 'pri' && off(r.p, x, z) < .1), `off the middle at ${x}, ${z}`);
  let n = 0; for (const { k, d } of C) if (d.kp) { const g = new Geo(); divide(d, g, () => 0, (x, z) => Math.floor(x / 128) === k[0] && Math.floor(z / 128) === k[1]); n += g.idx.length / 6; ok(g.pos.every(Number.isFinite)); } ok(n === M.length * 7, `${n} faces for ${M.length} lengths`); return `${M.length} lengths`;
}
export function paintKeepsToItsStretch() {
  const at: NonNullable<ChunkData['kp']> = [['r', 0, 0, 10, 0], ['c', 0, 1, 10, 1]]; ok(painted(at, 5, 1, 1, 0) === 'r'); ok(!painted(at, 5, 3, 1, 0) && !painted(at, 12, 0, 1, 0) && !painted(at, 5, 0, 0, 1));
}
/** Streets without a curb: each such line lies on a street's edge, gives bare soil there and takes the curb away on that side only. */
export function someStreetsHaveNoCurb() {
  const N = K.filter(k => k[0] === 'n'); let m = 0, hit = 0; for (const [, ax, az, bx, bz] of N) { const L = Math.hypot(bx - ax, bz - az); m += L; if (R.some(r => Math.abs(off(r.p, (ax + bx) / 2, (az + bz) / 2) - r.w / 2) < .5)) hit += L; } ok(m > 1300 && hit / m > .97, `${hit} of ${m}`);
  const at: NonNullable<ChunkData['kp']> = [['n', 0, 0, 10, 0]]; equal(painted(at, 5, .1, 1, 0), 'n'); equal(painted(at, 5, 5, 1, 0), undefined); const q = crumbs(at); ok(q.length > 60 && q.every(Number.isFinite)); for (let i = 2; i < q.length; i += 3) ok(q[i] > .1 && q[i] < 1); return `${Math.round(m)} m`;
}
