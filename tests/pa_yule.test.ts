// The Christmas tree downtown (src/regions/pa/yule.ts): when it is up and where it stands.
import fs from 'node:fs';
import { moment } from '../src/regions/pa/events/calendar';
import { december, reach, string, TREE } from '../src/regions/pa/yule';

const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

export function itIsUpAllDecember() { ok(december(moment(2026, 12, 1)) && december(moment(2026, 12, 31, 23, 59)) && !december(moment(2026, 11, 30, 23, 59)) && !december(moment(2027, 1, 1)) && !december(moment(2026, 7, 1)), 'December only, on the town clock'); }
/** On the lawn by the fountain, with its boughs clear of streets, walks, walls and what stands there. */
export function itStandsOnTheGrass() {
  const d = JSON.parse(fs.readFileSync('public/data-pa/c/-2_-1.json', 'utf8')) as { a: { k: string; p: number[] }[]; r: { w: number; p: number[] }[]; b: { p: number[] }[]; w: { p: number[] }[]; p: [string, number, number][] }, { x, z, r } = TREE;
  const inside = (p: number[]) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  const off = (p: number[]) => { let m = 1e9; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t)); } return m; };
  ok(d.a.some(a => a.k === 'L' && a.p.length < 20 && inside(a.p)), 'not on the lawn'); let near = 1e9; for (const q of d.r) near = Math.min(near, off(q.p) - q.w / 2); for (const q of [...d.b, ...d.w]) near = Math.min(near, off(q.p)); for (const q of d.p) near = Math.min(near, Math.hypot(q[1] - x, q[2] - z)); ok(near > r, `something is ${near.toFixed(1)} m away`); return `${near.toFixed(1)} m clear`;
}
export function theLightsHangOnTheBoughs() { const L = string(); ok(L.length > 500 && L.length < 1500, `${L.length} bulbs`); ok(L.every(b => { const r = Math.hypot(b.x, b.z), e = reach(b.y); return b.y > 1 && b.y < TREE.h && r < e + .35 && r > e * .7 - .1; }), 'a bulb in the air'); return `${L.length} bulbs`; }
