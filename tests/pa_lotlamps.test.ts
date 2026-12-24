import fs from 'node:fs';
import type { ChunkData } from '../src/world/types';
import { Kit } from '../src/world/kit';
import { FAR, POOL } from '../src/regions/pa/lamps';
import { LAMPS } from '../src/regions/pa/lotlamps';
import { POSTS } from '../src/regions/pa/posts';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData);
/** The lamps of make_lamps.py are on the map, off the streets, and not on top of one another. */
export function lampsStandClear() {
  const P = C.flatMap(c => c.p ?? []).filter(p => p[0] in LAMPS), seen = new Set<string>(); ok(P.length > 130, `${P.length}`); for (const p of P) seen.add(p[0]); ok(seen.size === Object.keys(LAMPS).length, [...seen].join());
  for (const [i, a] of P.entries()) for (const b of P.slice(i + 1)) ok(Math.hypot(a[1] - b[1], a[2] - b[2]) > 5.9, `${a} and ${b}`);
  let bad = 0; for (const c of C) for (const r of c.r ?? []) if (!['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c)) for (let i = 0; i + 3 < r.p.length; i += 2) { const [x, z, X, Z] = r.p.slice(i, i + 4), dx = X - x, dz = Z - z, l = dx * dx + dz * dz || 1; for (const p of P) { const t = Math.max(0, Math.min(1, ((p[1] - x) * dx + (p[2] - z) * dz) / l)); if (Math.hypot(p[1] - x - dx * t, p[2] - z - dz * t) < r.w / 2) bad++; } }
  ok(!bad, `${bad} on a street`); return `${P.length} lamps`;
}
/** Every kind has a model that reaches the ground, and a pool of light that is found from the next chunk. */
export function lampsShine() {
  const world = fs.readFileSync('src/world/world.ts', 'utf8'); for (const [n, f] of Object.entries(LAMPS)) { f(new Kit()); ok(POOL[n] && POOL[n][0] + POOL[n][1] <= FAR + .01, `${n} has no pool of light within reach`); ok(world.includes(`${n}: [`), `${n} is not solid`); } ok(POSTS.arclamp, 'arclamp does not break off');
}
