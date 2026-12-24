// What stands where on the Port Angeles map, for the tests that check a spot is open ground.
import fs from 'fs';
import { readGrid } from '../server/grid.js';
import { graph, type NavEdge } from '../src/vehicles/vehicles';
const D = 'public/data-pa/', J = (f: string) => JSON.parse(fs.readFileSync(D + f, 'utf8')), m = J('world.json') as { x0: number; z0: number; w: number; h: number; cell: number; hmin: number; hs: number; lake: number }, h = readGrid(fs.readFileSync(D + 'terrain.bin'));
export const LAKE = m.lake, NAV = J('nav.json') as { car: { n: number[]; e: { a: number; b: number; p: number[]; l: number; w: number; c: string; n?: string; o?: number }[] } };
/** On the detailed town map (the road up to Hurricane Ridge leaves it). */
export const mapped = (x: number, z: number) => x > m.x0 && z > m.z0 && x < m.x0 + (m.w - 1) * m.cell && z < m.z0 + (m.h - 1) * m.cell;
export const ground = (x: number, z: number) => m.hmin + h[Math.round((z - m.z0) / m.cell) * m.w + Math.round((x - m.x0) / m.cell)] * m.hs;
export const seg = (x: number, z: number, a: number, b: number, c: number, d: number) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - t * dx, z - b - t * dz); };
export const within = (x: number, z: number, p: number[]) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
type Chunk = { b?: { p: number[] }[] };
const chunks = new Map<string, Chunk>();
function chunk(k: string): Chunk { let c = chunks.get(k); if (!c) chunks.set(k, c = fs.existsSync(`${D}c/${k}.json`) ? J(`c/${k}.json`) as Chunk : {}); return c; }
/** Metres to the nearest building wall, negative inside a building. */
export function wall(x: number, z: number) {
  let d = 1e9;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const { p } of chunk(`${Math.floor(x / 128) + i}_${Math.floor(z / 128) + j}`).b ?? []) { let q = 1e9; for (let k = 0; k < p.length; k += 2) q = Math.min(q, seg(x, z, p[k], p[k + 1], p[(k + 2) % p.length], p[(k + 3) % p.length])); d = Math.min(d, within(x, z, p) ? -q : q); }
  return d;
}
/** Metres to the edge of the nearest street, negative on it. */
export function street(x: number, z: number, not: string[] = []) { let d = 1e9; for (const e of NAV.car.e) if (!not.includes(e.c)) for (let i = 0; i + 3 < e.p.length; i += 2) d = Math.min(d, seg(x, z, e.p[i], e.p[i + 1], e.p[i + 2], e.p[i + 3]) - e.w / 2); return d; }
/** The town's streets joined to the wider roads, as the game joins them (Vehicles.city). */
export function roads() {
  const n = [...NAV.car.n], e = NAV.car.e.map(q => ({ ...q })) as unknown as NavEdge[], key = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`, at = new Map<string, number>(); for (let i = 0; i < n.length; i += 2) at.set(key(n[i], n[i + 1]), i / 2);
  const o = JSON.parse(fs.readFileSync('public/data-pa/roads_wide.json', 'utf8')) as { n: number[]; e: [number, number, number[], number, number, string, number][] }, id: number[] = []; for (let i = 0; i < o.n.length; i += 2) { const k = key(o.n[i], o.n[i + 1]); let m = at.get(k); if (m === undefined) { m = n.length / 2; n.push(o.n[i], o.n[i + 1]); at.set(k, m); } id.push(m); }
  for (const [a, b, p, l, w, c, one] of o.e) e.push({ a: id[a], b: id[b], p, l, w, c, ...one ? { o: 1 } : {} } as NavEdge); return graph({ n, e });
}
