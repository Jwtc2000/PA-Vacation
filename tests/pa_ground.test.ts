// The ground that tools/pa/photo_ground.py corrects from street photos: the lists in tools/regions/pa-ground-<name>.json against the chunks.
import fs from 'fs';
import type { AData, ChunkData } from '../src/world/types';
type List = { alleys: { p: number[]; w: number }[]; lawn: { p: number[] }[]; add: { k: string; p: number[] }[]; walks: { p: number[] }[] };
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, RUN = 'run tools/pa/photo_ground.py';
const L = fs.readdirSync('tools/regions').filter(f => /^pa-ground-\w+\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync('tools/regions/' + f, 'utf8')) as List), C = new Map<string, ChunkData>();
const at = (x: number, z: number) => { const k = `${Math.floor(x / 128)}_${Math.floor(z / 128)}`; if (!C.has(k)) C.set(k, JSON.parse(fs.readFileSync(`public/data-pa/c/${k}.json`, 'utf8')) as ChunkData); return C.get(k)!; };
const inside = (x: number, z: number, p: number[]) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }, on = (a: AData, x: number, z: number) => inside(x, z, a.p) && !a.h?.some(h => inside(x, z, h));
const mid = (p: number[]) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x / p.length * 2, z / p.length * 2]; };
const off = (x: number, z: number, p: number[]) => { let d = 1e9; for (let i = 0; i + 3 < p.length; i += 2) { const [ax, az, bx, bz] = p.slice(i, i + 4), dx = bx - ax, dz = bz - az, u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * u, z - az - dz * u)); } return d; };
/** Every alley lies on its surveyed line, with its own width, and the old line beside it is gone. */
export function alleysLieOnTheirLine() {
  let n = 0; for (const a of L.flatMap(l => l.alleys)) for (let i = 0; i + 3 < a.p.length; i += 2) { const x = (a.p[i] + a.p[i + 2]) / 2, z = (a.p[i + 1] + a.p[i + 3]) / 2, r = (at(x, z).r ?? []).filter(r => r.sv === 'all' && r.p.length > 3), here = r.filter(r => off(x, z, r.p) < .1); ok(here.some(r => Math.abs(r.w - a.w) < .3), `no alley at ${x.toFixed(1)}, ${z.toFixed(1)}: ${RUN}`); n++; }
  ok(n > 140, `${n}`); return `${n} places`;
}
/** What is lawn in the photos has no pavement on it, and what is paved there is paved here. */
export function lawnsAndDrivewaysAreWhereThePhotosShowThem() {
  const hard = (x: number, z: number) => (at(x, z).a ?? []).some(a => 'ADP'.includes(a.k) && !a.rs && on(a, x, z)); let n = 0, bad = 0, m = 0, no = 0;
  for (const q of L.flatMap(l => l.lawn)) { const [x, z] = mid(q.p); if (!inside(x, z, q.p)) continue; n++; if (hard(x, z)) bad++; }
  for (const q of L.flatMap(l => l.add)) { const [x, z] = mid(q.p); if (!inside(x, z, q.p)) continue; m++; if (!(at(x, z).a ?? []).some(a => a.k === q.k && on(a, x, z))) no++; }
  ok(n > 250 && bad <= n * .03, `${bad} of ${n} lawns are paved: ${RUN}`); ok(m > 350 && no <= m * .03, `${no} of ${m} driveways and beds are missing: ${RUN}`); return `${n} lawns, ${m} driveways and beds`;
}
