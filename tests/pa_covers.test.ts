// Port Angeles manhole lids and storm drains: where tools/pa/make_covers.py puts them, and how src/regions/pa/covers.ts lays them on the road.
import fs from 'fs';
import type { ChunkData } from '../src/world/types';
import { HALF, squares } from '../src/regions/pa/covers';
import { WEAR } from '../src/regions/pa/wear';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', d = JSON.parse(fs.readFileSync(D + 'covers.json', 'utf8')) as number[], C = new Map(fs.readdirSync(D + 'c').map(f => [f.slice(0, -5), JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData]));
const inside = (x: number, z: number, p: number[]) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
/** Thousands, all on a street, a lot or a driveway. A failure means those moved: run tools/pa/make_covers.py again. */
export function coversLieOnTheTarmac() {
  let lids = 0, off = 0; ok(d.length % 4 === 0, 'broken list');
  for (let i = 0; i < d.length; i += 4) {
    const [x, z, , k] = d.slice(i, i + 4), near = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => C.get(`${Math.floor(x / 128) + a}_${Math.floor(z / 128) + b}`))).filter(c => !!c); /* a street is listed in one chunk only */ if (!k) lids++; ok(k === 0 || k === 1 || k === 2, 'unknown kind');
    const road = near.flatMap(c => c.r ?? []).some(r => { if (['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c)) return false; for (let j = 0; j + 3 < r.p.length; j += 2) { const [ax, az, bx, bz] = r.p.slice(j, j + 4), dx = bx - ax, dz = bz - az, s = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * s - x, az + dz * s - z) < r.w / 2 - .2) return true; } return false; });
    if (!road && !near.flatMap(c => c.a ?? []).some(a => 'AP'.includes(a.k) && inside(x, z, a.p))) off++;
  }
  const n = d.length / 4; ok(lids > 500 && n - lids > 1800, `${lids} lids, ${n - lids} drains`); ok(off < n * .01, `${off} of ${n} off the tarmac`); return `${lids} lids, ${n - lids} drains`;
}
/** Each lies on the slope of the road, face up, and is the size it should be. */
export function coversFollowTheRoad() {
  const g = (x: number) => x * .1, { pos, nor, ix } = squares([10, 20, .7, 1], g), p = (i: number) => [...pos.slice(ix[i] * 3, ix[i] * 3 + 3)], [a, b, c] = [p(0), p(1), p(2)], u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  ok(u[2] * v[0] - u[0] * v[2] > 0, 'face down'); for (let i = 0; i < 4; i++) ok(Math.abs(pos[i * 3 + 1] - g(pos[i * 3]) - .02) < 1e-4, 'off the road'); ok(nor[1] > .99 && nor[0] < -.05, 'the slope'); ok(Math.abs(Math.hypot(u[0], u[2]) - HALF[1][1] * 2) < 1e-4, 'length');
}
/** The wear only touches asphalt, and its brackets match. */
export function wearIsWhole() { const s = WEAR('mat2(1.)'); for (const [a, b] of ['{}', '()']) ok(s.split(a).length === s.split(b).length, `unmatched ${a}${b}`); ok(s.startsWith('if(a.r>'), 'it must ask for asphalt first'); }
