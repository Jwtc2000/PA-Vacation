/** Finding the way on the road up to Hurricane Ridge, which has no junction for 22 km (src/regions/pa/longroad.ts). */
import fs from 'node:fs';
import { Router } from '../src/game/route';
import { graph } from '../src/vehicles/vehicles';
import { REACH } from '../src/regions/pa/reach';
import { inside } from '../src/world/bounds';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); }, J = (f: string) => JSON.parse(fs.readFileSync('public/data-pa/' + f, 'utf8'));
type E = [number, number, number[], number, number, string];
/** Port Angeles's streets with the ridge road joined on, as src/vehicles/vehicles.ts city() does. */
const map = () => { const n = J('nav.json').car, w = J('roads_wide.json') as { n: number[]; e: E[] }, k = (x: number, z: number) => Math.round(x) + '_' + Math.round(z), at = new Map<string, number>(); for (let i = 0; i < n.n.length; i += 2) at.set(k(n.n[i], n.n[i + 1]), i / 2);
  const id: number[] = []; for (let i = 0; i < w.n.length; i += 2) { let m = at.get(k(w.n[i], w.n[i + 1])); if (m === undefined) { m = n.n.length / 2; n.n.push(w.n[i], w.n[i + 1]); } id.push(m!); } for (const [a, b, p, l, wd, c] of w.e) n.e.push({ a: id[a], b: id[b], p, l, w: wd, c }); return { r: new Router(graph(n)), road: w.e }; };
const steps = (p: [number, number][]) => Math.max(...p.slice(1).map((v, i) => Math.hypot(v[0] - p[i][0], v[1] - p[i][1])));

export function snapFindsTheRidgeRoad() {
  const { r, road } = map(); let n = 0; for (const [, , p] of road) for (let i = 0; i < p.length; i += 30) { const [a, b] = r.snap(p[i] + 60, p[i + 1]); ok(Math.hypot(a - p[i] - 60, b - p[i + 1]) < 121, `from ${p[i] + 60}, ${p[i + 1]}: ${a.toFixed(0)}, ${b.toFixed(0)}`); n++; } return `${n} points`;
}
export function routesReachTheTopFromTown() {
  const { r, road } = map(), top: [number, number] = [-4700, 16480], q = r.find(-52, -165, ...top)!; ok(q && q.l > 25000 && q.l < 40000, `length ${q?.l}`); const s = r.snap(...top); ok(q.p.some(v => Math.hypot(v[0] - s[0], v[1] - s[1]) < 1), 'does not end on the road'); ok(steps(q.p.slice(0, -1)) < 420, `jumps ${steps(q.p.slice(0, -1)).toFixed(0)} m`);
  const back = r.find(...top, -52, -165)!; ok(Math.abs(back.l - q.l) < 60, `up ${q.l.toFixed(0)}, down ${back.l.toFixed(0)}`);
  const p = road[0][2], i = 300, j = 700, a = r.find(p[i], p[i + 1], p[j], p[j + 1])!; let l = 0; for (let k = i; k < j; k += 2) l += Math.hypot(p[k + 2] - p[k], p[k + 3] - p[k + 1]); ok(Math.abs(a.l - l) < 1, `along one stretch: ${a.l.toFixed(0)} instead of ${l.toFixed(0)}`); ok(Math.abs(r.find(p[j], p[j + 1], p[i], p[i + 1])!.l - l) < 1, 'the other way');
  return `${(q.l / 1000).toFixed(1)} km from Gateway to the top`;
}
export function townRoutesAreUntouched() { const { r } = map(), t = performance.now(), q = r.find(-52, -165, 950, 202)!; ok(q.l > 1000 && q.l < 2500, `${q.l}`); return `${q.l.toFixed(0)} m, ${(performance.now() - t).toFixed(0)} ms`; }
/** Someone who steps off the band along the mountain road goes back to the road beside them, not to another bend of it. */
export async function edgeReturnStaysCloseUpTheMountain() {
  const { home } = await import('../src/regions/pa/longroad'), R = REACH.pa, { r } = map(); let far = 0, n = 0;
  for (let i = 1; i < R.length; i += 5) { const [ax, az] = R[i - 1], [bx, bz] = R[i], L = Math.hypot(bx - ax, bz - az) || 1; if (az < 2700) continue; for (const s of [6, -6]) { const x = (ax + bx) / 2 - (bz - az) / L * s, z = (az + bz) / 2 + (bx - ax) / L * s; if (inside(x, z, R) >= 0) continue; const h = home(r.g, x, z); if (!h && x > 2000) continue; /* round Lawson Airpark, straight back toward town is right */ ok(h, `no way back from ${x}, ${z}`); ok(inside(...h, R) > 0, `${h} is outside`); far = Math.max(far, Math.hypot(h[0] - x, h[1] - z)); n++; } }
  ok(n > 50 && far < 300 /* what home() accepts; the farthest is past the barricade on US 101 */, `${n} places, farthest ${far.toFixed(0)} m`); return `${n} places, farthest ${far.toFixed(0)} m`;
}
