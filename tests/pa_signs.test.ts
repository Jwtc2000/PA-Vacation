// Port Angeles street-name and stop signs: what tools/pa/make_signs.py stands at the corners, and the lettering of src/regions/pa/names.ts.
import fs from 'fs';
import type { ChunkData } from '../src/world/types';
import { propKits } from '../src/world/props';
import { BLADE, faces, type NameData } from '../src/regions/pa/names';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', J = (f: string) => JSON.parse(fs.readFileSync(D + f, 'utf8')), C = fs.readdirSync(D + 'c').map(f => J('c/' + f) as ChunkData), N = J('names.json') as NameData;
const of = (k: string) => C.flatMap(c => (c.p ?? []).filter(p => p[0] === k)), FOOT = ['foo', 'pat', 'ste', 'ped', 'cyc'];
/** Every post has its lettering, and every name is a street's. */
export function namesBelongToPosts() {
  const at = new Set(of('nameplate').map(p => p.slice(1, 4).join())), n = N.at.length / 5; ok(!!propKits().nameplate, 'no model'); ok(n > 450 && at.size === n, `${at.size} posts, ${n} letterings`);
  for (let i = 0; i < N.at.length; i += 5) { ok(at.has(N.at.slice(i, i + 3).join()), 'lettering without a post'); ok(!!N.names[N.at[i + 3]] && !!N.names[N.at[i + 4]] && N.at[i + 3] !== N.at[i + 4], 'a blade without a name'); } return `${n} posts, ${N.names.length} names`;
}
/** Signs stand off the street and clear of each other and of trees. A failure means those moved: run tools/pa/make_signs.py, then make_boxes.py. */
export function signsStandClear() {
  let n = 0; for (const c of C) for (const p of c.p ?? []) if (p[0] === 'stop' || p[0] === 'nameplate') { n++; const [k, x, z] = p, at = `${k} at ${x}, ${z}`; ok(!(c.p ?? []).some(q => q !== p && Math.hypot(q[1] - x, q[2] - z) < .7), `${at} stands in something`); const t = c.t ?? []; for (let i = 0; i < t.length; i += 5) ok(Math.hypot(t[i] - x, t[i + 1] - z) > .85, `${at} stands in a tree`);
    for (const r of c.r ?? []) if (!FOOT.includes(r.c)) for (let i = 0; i + 3 < r.p.length; i += 2) { const [ax, az, bx, bz] = r.p.slice(i, i + 4), dx = bx - ax, dz = bz - az, s = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); ok(Math.hypot(ax + dx * s - x, az + dz * s - z) > r.w / 2 + .4, `${at} stands in a street`); } }
  ok(of('stop').length > 400, 'stop signs are missing'); return `${n} signs`;
}
/** A driver coming up to the corner reads the stop sign on the right, from the front. */
export function stopSignsFaceTheDriver() {
  const nav = J('nav.json').car as { n: number[]; e: { a: number; b: number; p: number[]; w: number }[] }; let good = 0; const S = of('stop');
  for (const [, x, z, r] of S) { const fx = -Math.sin(r), fz = -Math.cos(r); if (nav.e.some(e => [e.p, [...e.p].reduce<number[]>((o, _, i, a) => (i % 2 ? o : [...o, a[a.length - 2 - i], a[a.length - 1 - i]]), [])].some(p => { const k = p.length, X = p[k - 2], Z = p[k - 1]; if (Math.hypot(X - x, Z - z) > 22) return false; const l = Math.hypot(X - p[k - 4], Z - p[k - 3]) || 1, dx = (X - p[k - 4]) / l, dz = (Z - p[k - 3]) / l, side = (x - X) * -dz + (z - Z) * dx; return dx * fx + dz * fz > .8 && side > e.w / 2; }))) good++; }
  ok(good > S.length * .95, `${good} of ${S.length}`); return `${good} of ${S.length}`;
}
/** The lettering lies just off the blades and reads left to right from the side it faces. */
export function letteringFacesOut() {
  const { pos, nor, name } = faces({ names: ['a', 'b'], at: [10, 20, .4, 0, 1] }, () => 5); ok([...name].join() === '0,0,1,1', `${name}`);
  for (let f = 0; f < 4; f++) { const p = (i: number) => [...pos.slice(f * 12 + i * 3, f * 12 + i * 3 + 3)], [a, b, , d] = [p(0), p(1), p(2), p(3)], u = b.map((v, i) => v - a[i]), v = d.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = nor.slice(f * 12, f * 12 + 3); ok(n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0, `face ${f} is inside out`); ok(Math.abs((a[1] + d[1]) / 2 - 5 - BLADE.y[f >> 1]) < 1e-4, 'height'); }
}
