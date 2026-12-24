// Joke campaign signs: src/regions/pa/campaign.ts, stood by tools/pa/make_campaign.py.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { build, type Campaign, cell, flatten, RUNNERS } from '../src/regions/pa/campaign';
import type { ChunkData } from '../src/world/types';

const D = 'public/data-pa/', C = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData), S = JSON.parse(fs.readFileSync(D + 'campaign.json', 'utf8')) as Campaign, ALL = [...S.yard, ...S.big];
/** Both sides of a race get as many signs, and every race has two sides. */
export function bothSidesGetAsMany() {
  const n = RUNNERS.map((_, k) => ALL.filter(q => q[3] === k).length); for (let r = 0; r <= RUNNERS.at(-1)!.race; r++) { const k = RUNNERS.flatMap((q, i) => q.race === r ? [i] : []); ok(k.length === 2, `race ${r}`); ok(Math.abs(n[k[0]] - n[k[1]]) <= 1 && n[k[0]] > 10, `race ${r}: ${n[k[0]]} and ${n[k[1]]}`); } return `${ALL.length} signs`;
}
/** A failure means streets or houses moved: run tools/pa/make_campaign.py. */
export function signsKeepOffTheRoad() {
  for (const r of C.flatMap(c => c.r ?? []).filter(r => r.w > 3)) for (let i = 0; i + 3 < r.p.length; i += 2) { const [a, b, c, d] = r.p.slice(i, i + 4), l = (c - a) ** 2 + (d - b) ** 2 || 1;
    for (const [x, z] of ALL) { if (Math.abs(x - a) > 200 || Math.abs(z - b) > 200) continue; const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); ok(Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) > r.w / 2 + .5, `a sign in the street at ${x}, ${z}`); } }
}
export function theBoardsAreSound() {
  const q = build(S, () => 0), v = (a: number[], i: number) => a.slice(i * 3, i * 3 + 3); ok([...q.pos, ...q.uv].every(Number.isFinite)); ok(q.uv.every(u => u >= 0 && u <= 1));
  for (let i = 0; i < q.ix.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => v(q.pos, q.ix[i + k])), n = v(q.nor, q.ix[i]), e = b.map((t, k) => t - a[k]), d = c.map((t, k) => t - a[k]); ok((e[1] * d[2] - e[2] * d[1]) * n[0] + (e[0] * d[1] - e[1] * d[0]) * n[2] > 0, 'a face looks the wrong way'); }
  const boxes = RUNNERS.flatMap((_, k) => [cell(k, false), cell(k, true)]); ok(boxes.every((a, i) => boxes.every((b, j) => i === j || a[0] >= b[2] || b[0] >= a[2] || a[1] >= b[3] || b[1] >= a[3])), 'two signs share a picture'); return `${q.ix.length / 3} triangles`;
}
/** A sign that was hit lies on the ground, whichever way it fell. */
export function aHitSignLiesFlat() {
  for (const way of [1, -1]) { const q = build(S, () => 7); q.at.forEach(a => flatten(q.pos, a, 7, way)); for (let i = 1; i < q.pos.length; i += 3) ok(q.pos[i] > 6.9 && q.pos[i] < 7.2, `${q.pos[i]}`); }
}
