/** The road up to Hurricane Ridge as built: tunnels over the road, rails where the ground drops, signs beside it (src/regions/pa/ridgeroad.ts, ridgesigns.ts). */
import fs from 'node:fs';
import { readGrid } from '../server/grid.js';
import { Patch } from '../src/regions/pa/ridge';
import { ARCH, HALF, RAIL, TUNNELS, beside, plan, tidy } from '../src/regions/pa/ridgeroad';
import { signs } from '../src/regions/pa/ridgesigns';
import { Terrain, type Relief } from '../src/world/types';
const O = 'public/data-pa/', J = (f: string) => JSON.parse(fs.readFileSync(O + f, 'utf8')), B = (f: string) => readGrid(fs.readFileSync(O + f)), ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const M = J('world.json'), T = new Terrain(M, B('terrain.bin'), B('outer.bin'), { at: () => 0 } as unknown as Relief, new Patch(M.ridge, B('ridge.bin'))), W = J('roads_wide.json') as { e: [number, number, number[]][]; a: { p: number[] }[]; ridge: { e: number; to?: number } };
const roads = W.e.slice(W.ridge.e, W.ridge.to).map(e => e[2]), lots = W.a.map(a => a.p), P = plan((x, z) => T.at(x, z), roads, lots);
const off = (x: number, z: number) => { let b = 1e9; for (const p of roads) for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t)); } return b; };

export function threeTunnelsUnderRealHills() {
  ok(P.bores.length === TUNNELS.length, `${P.bores.length} tunnels found on the road`); const out: string[] = [];
  for (const { l, a, b } of P.bores) { const L = l[b].s - l[a].s; let cover = -1e9; for (let i = a; i <= b; i++) cover = Math.max(cover, T.coarse(l[i].x, l[i].z) - T.at(l[i].x, l[i].z)); ok(L > 60 && L < 180, `${L.toFixed(0)} m long`); ok(cover > 8, `only ${cover.toFixed(1)} m of hill over the road`); out.push(`${L.toFixed(0)} m under ${cover.toFixed(0)} m`); }
  ok(Math.max(...ARCH.map(q => q[1])) > 5 && ARCH[0][0] < -HALF - 1, 'too tight for a bus'); return out.join(', ');
}
export function railsGuardTheDrops() {
  let bare = 0, drops = 0, on = 0; for (const l of P.lines) l.forEach((q, i) => { ok(!(q.tunnel && (q.rail[0] || q.rail[1])), 'a rail inside a tunnel'); for (const s of [0, 1] as const) { const o = s ? 1 : -1; if (q.rail[s]) { on++; const [x, z] = beside(q, o * RAIL); ok(off(x, z) > HALF, `rail in the road at ${x.toFixed(0)}, ${z.toFixed(0)}`); } if (!q.tunnel && T.at(q.x, q.z) - T.at(...beside(q, o * 12)) > 6) { drops++; if (!q.rail[s] && l[i - 3]?.rail[s] === false && l[i + 3]?.rail[s] === false) bare++; } } });
  ok(on * 4 > 8000 && on * 4 < 26000, `${on * 4} m of rail`); ok(bare / drops < .06, `${bare} of ${drops} steep places have no rail`); return `${(on * 4 / 1000).toFixed(1)} km of rail, ${bare} of ${drops} steep places open (lots, junctions, tunnel mouths)`;
}
export function railRunsDoNotFlicker() { const r = tidy([0, 1, 0, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1].map(Boolean), 3, 4); ok(r.map(Number).join('') === '0111111111110000000', r.map(Number).join('')); }
export function signsStandBesideTheRoad() {
  const S = signs(roads, lots), n: Record<string, number> = {}; for (const s of S) { n[s.k.split(' ')[0]] = (n[s.k.split(' ')[0]] ?? 0) + 1; ok(off(s.x, s.z) > HALF + .8, `${s.k} stands ${off(s.x, s.z).toFixed(1)} m from the centre line at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`); }
  ok(n.mile >= 17 && n.mile <= 19 && S.some(s => s.k === 'park Hurricane Ridge 17') && n.tunnel === 2 && n.limit > 8 && n.park === 7, JSON.stringify(n)); ok(S.length < 700, `${S.length} signs`); return `${S.length}: ${JSON.stringify(n)} ${S.filter(s => s.k[0] === 'p').map(s => s.k.slice(5)).join(' | ')}`;
}
