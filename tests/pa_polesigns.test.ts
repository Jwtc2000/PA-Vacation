// The shop signs on poles: tools/pa/make_shopsigns.py stands them where street photos show them, src/regions/pa/polesigns.ts builds and letters them.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { build, emblem, tones, wrap, LETTERS, prices, type PoleSign } from '../src/regions/pa/polesigns';
import { propKits } from '../src/world/props';
import type { ChunkData } from '../src/world/types';

const D = 'public/data-pa/', C = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData), S = (JSON.parse(fs.readFileSync(D + 'shopsigns.json', 'utf8')) as { at: PoleSign[] }).at, FOOT = ['foo', 'pat', 'ste', 'ped', 'cyc'];
const inside = (p: number[], x: number, z: number) => { let inn = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) inn = !inn; return inn; };

/** No post stands in a street or a wall, no low sign lies across a street, no sign runs into a building. A failure means one of those moved: run tools/pa/make_shopsigns.py again. */
export function signsStandClear() {
  ok(S.length > 90, `${S.length} signs`); ok(!!propKits().signfoot, 'no model'); const feet = C.flatMap(c => (c.p ?? []).filter(p => p[0] === 'signfoot')), roads = C.flatMap(c => c.r ?? []).filter(r => !FOOT.includes(r.c)), walls = C.flatMap(c => c.b ?? []);
  for (const [x, z, r, w, , foot, k] of S) {
    const at = `${k} at ${x}, ${z}`, posts = 'DMBWVN'.includes(k[0]) ? [-.36 * w, .36 * w] : k[0] === 'E' ? [-w / 2 - .24] : [0], P = (a: number) => [x + Math.cos(r) * a, z - Math.sin(r) * a];
    for (const a of posts) { const [X, Z] = P(a); ok(feet.some(f => Math.hypot(f[1] - X, f[2] - Z) < .05), `${at} has no footing`); }
    for (const a of [...(foot < 4.6 ? [-w / 2, 0, w / 2] : []), ...posts]) { const [X, Z] = P(a); for (const q of roads) for (let i = 0; i + 3 < q.p.length; i += 2) { const [ax, az, bx, bz] = q.p.slice(i, i + 4), dx = bx - ax, dz = bz - az, s = Math.min(1, Math.max(0, ((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz || 1))); ok(Math.hypot(ax + dx * s - X, az + dz * s - Z) > q.w / 2, `${at} stands in a street`); } }
    for (const a of [-w / 2, 0, w / 2]) { const [X, Z] = P(a); for (const b of walls) ok(!inside(b.p, X, Z), `${at} runs into building ${b.i}`); }
  } return `${S.length} signs, ${feet.length} posts`;
}
/** Both faces can be read from their own side: the picture is not mirrored, and corners turn the way their normals point. */
export function facesReadTheRightWay() {
  const g = build(S, () => 0); ok(g.pos.every(Number.isFinite) && g.uv.every(v => v >= 0 && v <= 1), 'bad numbers'); let lit = 0; const V = (i: number) => g.pos.slice(i * 3, i * 3 + 3), N = (i: number) => g.nor.slice(i * 3, i * 3 + 3);
  for (let t = 0; t < g.ix.length; t += 3) { const [a, b, c] = g.ix.slice(t, t + 3), [A, B, X] = [V(a), V(b), V(c)], u = B.map((v, i) => v - A[i]), w = X.map((v, i) => v - A[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], n = N(a);
    if (Math.hypot(...m) > 1e-6) ok(m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > 0, `triangle ${t / 3} faces inwards`);
    if (g.glow[a] > 0 && Math.abs(g.uv[b * 2] - g.uv[a * 2]) > .05) { lit++; const right = [n[2], 0, -n[0]]; ok((g.uv[b * 2] - g.uv[a * 2]) * (u[0] * right[0] + u[2] * right[2]) > 0, `sign ${t} is mirrored`); } }
  ok(lit > S.length * 1.8, `${lit} faces`); return `${g.ix.length / 3} triangles`;
}
export function lettersAndColours() {
  ok(wrap('Sandpiper Motors', 2).join('|') === 'Sandpiper|Motors'); ok(wrap('Inn', 3).length === 1); ok(emblem('Barnacle Burgers') === 'burger' && emblem('Ridge Lodge') === 'moon' && emblem('Buoy Print Shop') === 'book');
  for (let i = 0; i < 120; i++) { const p = prices(i); ok(p.length === 3 && p.every(q => /^\d\.\d9$/.test(q)) && +p[0] < +p[1] && +p[1] < +p[2], p.join()); }
  for (const [, , , , , , , col, ...n] of S) { const t = tones(col, n[0] ?? '', 3); ok(/^#[0-9a-f]{6}$/i.test(t.bg) && t.bg !== t.ink, col); } ok(LETTERS.every(l => l[1].every(s => s.length <= 3 && s.every(q => q.length < 18))), 'a line too long for the board');
}
