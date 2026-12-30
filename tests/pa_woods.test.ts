import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import type { ChunkData, RData } from '../src/world/types';

const DIR = 'public/data-pa/c/', files = readdirSync(DIR).filter(f => /^-?\d+_-?\d+\.json$/.test(f)), at = new Map(files.map(f => [f.slice(0, -5), JSON.parse(readFileSync(DIR + f, 'utf8')) as ChunkData]));
/** Trees that tools/pa/fill_woods.py added: their crown radius ends in a 1. Planted up to 38 m high; photo_trees.py gives some of them their measured height, up to 52 m. */
const mine = (r: number) => Math.round(r * 100) % 10 === 1, WALK = new Set(['foo', 'pat', 'ste', 'ped', 'cyc']);
const trees = (c: ChunkData) => { const t = c.t ?? [], o: number[][] = []; for (let i = 0; i < t.length; i += 5) o.push(t.slice(i, i + 5)); return o; };
const inside = (x: number, z: number, p: number[]) => { let k = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) k = !k; return k; };
const off = (r: RData, x: number, z: number) => { let b = 1e9; for (let i = 0; i + 3 < r.p.length; i += 2) { const [a, c, d, e] = r.p.slice(i, i + 4), dx = d - a, dz = e - c, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - c) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(x - a - dx * t, z - c - dz * t)); } return b; };

export function addedTreesStandClear() {
  let n = 0; for (const [k, c] of at) for (const [x, z, h, kind, r] of trees(c)) { if (!mine(r)) continue; n++;
    assert.equal(`${Math.floor(x / 128)}_${Math.floor(z / 128)}`, k, 'in the wrong chunk'); assert.ok(h >= 5 && h <= 52 && [0, 1, 4, 7].includes(kind), `${h} m, kind ${kind}`);
    for (const b of c.b ?? []) assert.ok(!inside(x, z, b.p), `a tree in a building at ${x}, ${z}`); for (const s of c.r ?? []) assert.ok(off(s, x, z) > s.w / 2 + (WALK.has(s.c) ? 0 : .5), `a tree in a street at ${x}, ${z}`); }
  assert.ok(n > 15000, `${n} trees`); return `${n} trees`;
}
/** The far trees share one pool of 9,000, and what does not fit is not drawn. */
export function noViewHoldsTooManyTrees() {
  const count = new Map([...at].map(([k, c]) => [k, (c.t?.length ?? 0) / 5])); let most = 0; for (const k of at.keys()) { const [x, z] = k.split('_').map(Number); let n = 0; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (Math.hypot(i, j) < 4.3) n += count.get(`${x + i}_${z + j}`) ?? 0; most = Math.max(most, n); }
  assert.ok(most < 8000, `${most} trees in one view`); return `at most ${most}`;
}
