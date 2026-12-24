import fs from 'node:fs';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
import { graph, type NavEdge } from '../src/vehicles/vehicles';
import { mergeWalks, room, spread, type Walks } from '../src/regions/pa/walks';

const J = (f: string) => JSON.parse(fs.readFileSync('public/data-pa/' + f, 'utf8'));
const load = () => { const n = J('nav.json'); const before = n.ped.e.length; mergeWalks(n.ped, J('walks.json') as Walks); return { car: n.car.e as NavEdge[], g: graph(n.ped), before }; };

/** The town's sidewalks join the mapped paths, so that people can walk from the Gateway to the houses up the hill. */
export function sidewalksJoinTheTown() {
  const { g, before } = load(); ok(g.e.length > before + 3000, 'few sidewalks');
  for (const e of g.e) ok(e.p.length >= 4 && e.p.every(Number.isFinite) && e.l > 0 && e.w > 0 && Math.abs(e.p[0] - g.n[e.a * 2]) < .2 && Math.abs(e.p[e.p.length - 1] - g.n[e.b * 2 + 1]) < .2, 'bad path');
  const near = (x: number, z: number) => { let b = 0, d = 1e9; for (let i = 0; i < g.n.length; i += 2) { const q = Math.hypot(g.n[i] - x, g.n[i + 1] - z); if (q < d && g.adj[i / 2].length) { d = q; b = i / 2; } } return b; };
  const seen = new Set<number>([near(-52, -165)]), q = [...seen]; while (q.length) for (const i of g.adj[q.pop()!]) for (const v of [g.e[i].a, g.e[i].b]) if (!seen.has(v)) { seen.add(v); q.push(v); }
  for (const [x, z] of [[-150, 198], [700, 500], [250, 50]]) ok(seen.has(near(x, z)), `no way on foot to ${x}, ${z}`);
}
/** Sidewalks run beside the traffic; only a crossing goes over a street. */
export function sidewalksKeepOffTheStreet() {
  const { car, g, before } = load(), S = car.filter(e => e.c !== 'ser'), C = 40, cell = new Map<string, [number, number, number][]>();
  for (const e of S) for (let i = 2; i < e.p.length; i += 2) { const dx = e.p[i] - e.p[i - 2], dz = e.p[i + 1] - e.p[i - 1], l = Math.hypot(dx, dz); for (let s = 0; s < l; s++) { const x = e.p[i - 2] + dx * s / l, z = e.p[i - 1] + dz * s / l, k = Math.floor(x / C) + '_' + Math.floor(z / C); (cell.get(k) ?? cell.set(k, []).get(k)!).push([x, z, e.w / 2]); } }
  let n = 0, bad = 0; for (const e of g.e.slice(before)) if (e.k !== 2) for (let i = 2; i < e.p.length; i += 2) { const x = (e.p[i] + e.p[i - 2]) / 2, z = (e.p[i + 1] + e.p[i - 1]) / 2; n++; let hit = false; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of cell.get(Math.floor(x / C) + a + '_' + (Math.floor(z / C) + b)) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < q[2] - .5) hit = true; if (hit) bad++; }
  ok(n > 2000 && bad / n < .01, `${bad} of ${n} stretches are in the street`);
}
/** A full crowd downtown, a handful of people in a quiet street, nobody where there is no path. */
export function quietPlacesAreQuiet() {
  const { g } = load(), at = (x: number, z: number) => room(g, x, z, 300); const town = at(-100, 0), homes = at(700, 900), sea = at(0, -3000);
  ok(town > .7, `downtown ${town}`); ok(homes > .05 && homes < .5, `homes ${homes}`); ok(sea === 0, `sea ${sea}`);
}
/** Every path can be picked, a long one more often than a short one, and nobody starts out on a crossing. */
export function peopleSpreadByLength() {
  const { g } = load(), cells = new Map<string, number[]>(), n = new Map<number, number>(); spread(g, 48, cells); for (const l of cells.values()) for (const i of l) n.set(i, (n.get(i) ?? 0) + 1);
  g.e.forEach((e, i) => { const k = n.get(i) ?? 0; if (e.k === 2) ok(!k, 'a crossing'); else { ok(k > 0, 'left out'); ok(Math.abs(k - e.l / (e.k === 1 || e.s ? 45 : 8)) <= 1.01, `${k} for ${e.l} m`); } });
}
