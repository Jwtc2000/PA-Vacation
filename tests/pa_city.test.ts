// What tools/place_city.py brings in from the city's own maps: street widths, sidewalks, lights, poles and buildings.
import fs from 'fs';
import type { ChunkData, RData } from '../src/world/types';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', C = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData), FOOT = ['foo', 'pat', 'ste', 'ped', 'cyc'];
const P = C.flatMap(c => c.p ?? []), roads = new Map<string, RData>(); for (const c of C) for (const r of c.r ?? []) roads.set(r.c + r.p.join(), r);
const E = (JSON.parse(fs.readFileSync(D + 'nav.json', 'utf8')) as { car: { e: { c: string; p: number[]; w: number; pk?: number }[] } }).car.e;
const gap = (x: number, z: number, q: number[]) => { let d = 1e9; for (let i = 0; i + 3 < q.length; i += 2) { const dx = q[i + 2] - q[i], dz = q[i + 3] - q[i + 1], t = Math.max(0, Math.min(1, ((x - q[i]) * dx + (z - q[i + 1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - q[i] - dx * t, z - q[i + 1] - dz * t)); } return d; };

/** Utility poles and street lights stand beside the streets, never on them. */
export function polesStandOffTheRoad() {
  const g = new Map<string, RData[]>(), K = (x: number, z: number) => Math.floor(x / 40) + '_' + Math.floor(z / 40);
  for (const r of roads.values()) if (!FOOT.includes(r.c)) { const s = new Set<string>(); for (let i = 0; i + 3 < r.p.length; i += 2) for (let t = 0, n = Math.ceil(Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]) / 15) || 1; t <= n; t++) for (const a of [-14, 0, 14]) for (const b of [-14, 0, 14]) s.add(K(r.p[i] + (r.p[i + 2] - r.p[i]) * t / n + a, r.p[i + 1] + (r.p[i + 3] - r.p[i + 1]) * t / n + b)); for (const k of s) (g.get(k) ?? g.set(k, []).get(k)!).push(r); }
  const q = P.filter(p => ['pole', 'polelamp', 'streetlamp'].includes(p[0])), bad = q.filter(p => (g.get(K(p[1], p[2])) ?? []).some(r => gap(p[1], p[2], r.p) < r.w / 2 - .25));
  ok(q.filter(p => p[0] === 'pole').length > 3000 && q.filter(p => p[0] === 'polelamp').length > 1200, 'poles are missing'); ok(bad.length < 5, `${bad.length} on the road, first ${bad[0]}`); return `${q.length} posts`;
}
/** A street is as wide for traffic as it is drawn, and a parking lane leaves room to drive. */
export function trafficKnowsTheWidth() {
  const by = new Map<string, RData[]>(); for (const r of roads.values()) for (let i = 0; i < r.p.length; i += 2) { const k = r.p[i] + ',' + r.p[i + 1]; (by.get(k) ?? by.set(k, []).get(k)!).push(r); }
  let off = 0, n = 0; for (const e of E) { if (!['res', 'ter', 'pri', 'sec'].includes(e.c)) continue; const a = by.get(e.p[0] + ',' + e.p[1]) ?? [], b = new Set(by.get(e.p[2] + ',' + e.p[3]) ?? []), r = a.filter(q => b.has(q) && q.c === e.c); if (r.length !== 1) continue; n++; if (Math.abs(r[0].w - e.w) > 1.5 || (r[0].pk ?? 0) !== (e.pk ?? 0)) off++; }
  ok(n > 1000 && off < n * .03, `${off} of ${n} differ`); const tight = [...roads.values()].filter(r => r.pk && r.w - 2 * r.pk < 3); ok(!tight.length, `${tight.length} streets are all parking`); return `${n} streets, ${[...roads.values()].filter(r => r.pk).length} with parking lanes`;
}
/** The paved sidewalks are there and every one is a real outline. */
export function sidewalksArePaved() { const a = new Set(C.flatMap(c => c.a ?? []).filter(q => (q as { cy?: number }).cy).map(q => q.p.join())); ok(a.size > 800, `${a.size} sidewalk areas`); ok([...a].every(p => p.split(',').length >= 6 && !p.includes('NaN')), 'a broken outline'); return `${a.size} areas`; }
