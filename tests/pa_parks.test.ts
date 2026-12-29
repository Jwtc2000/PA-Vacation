// Ball fields, courts and playgrounds of the city's parks (src/regions/pa/parks), measured in the 2017 lidar.
import fs from 'fs';
import { inside as edge } from '../src/world/bounds';
import { REACH } from '../src/regions/pa/reach';
import type { ChunkData } from '../src/world/types';
import { bare, bases, COURTS, FIELDS, inside, lay, pad, PICKLE, STAND_INS, YARDS } from '../src/regions/pa/parks/lots';
import { gear, PARKS } from '../src/regions/pa/parks/parks';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, D = 'public/data-pa/c/', CH = 128;
let C: { x: number; z: number; d: ChunkData }[] | undefined; const chunks = () => C ??= fs.readdirSync(D).map(f => { const [x, z] = f.slice(0, -5).split('_').map(Number); return { x, z, d: JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData }; });
const T = { at: (x: number, z: number) => 20 + Math.sin(x / 40) + z / 200 };
/** The map's buildings that are left out are still the dugouts and nets they were. A failure means the buildings were numbered anew. */
export function standInsAreWhereTheyWere() {
  const all = new Map(chunks().flatMap(c => c.d.b ?? []).map(b => [b.i, b])); for (const [i, [x, z]] of Object.entries(STAND_INS)) { const b = all.get(+i); ok(!!b, `no building ${i}`); const n = b!.p.length / 2; let a = 0, e = 0; for (let k = 0; k < n; k++) { a += b!.p[k * 2] / n; e += b!.p[k * 2 + 1] / n; } ok(Math.hypot(a - x, e - z) < 6, `building ${i} is at ${a}, ${e}`); }
}
/** Nets, fences and play sets stand clear of the buildings that stay and of the streets. */
export function nothingStandsInAHouseOrAStreet() {
  const B = chunks().flatMap(c => c.d.b ?? []).filter(b => !STAND_INS[b.i]), R = chunks().flatMap(c => c.d.r ?? []).filter(r => r.k === 'A' && r.c !== 'ser' && !r.sv); let n = 0;
  PARKS.forEach((P, i) => { const G = gear(T, i); ok(G.k.parts.length > 0, `${P.name} is empty`); for (const [x, , z] of G.posts) { n++; const b = B.find(q => inside(q.p, x, z)); ok(!b, `${P.name}: post at ${x.toFixed(1)}, ${z.toFixed(1)} in building ${b?.i}`); for (const r of R) for (let k = 0; k + 3 < r.p.length; k += 2) { const [x0, z0, x1, z1] = r.p.slice(k, k + 4), l = (x1 - x0) ** 2 + (z1 - z0) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / l)); ok(Math.hypot(x - x0 - t * (x1 - x0), z - z0 - t * (z1 - z0)) > r.w / 2, `${P.name}: post at ${x.toFixed(1)}, ${z.toFixed(1)} in a street`); } } }); return `${n} posts`;
}
export function theModelsAreSoundAndLight() {
  let all = 0; PARKS.forEach((P, i) => { const G = gear(T, i), g = G.k.geo(), p = g.attributes.position.array, t = p.length / 9 + G.net.length / 9; all += t; ok([...p].every(Number.isFinite) && G.net.every(Number.isFinite) && G.col.v.every(Number.isFinite) && G.posts.flat().every(Number.isFinite), `${P.name}: broken numbers`); ok(t < 70000, `${P.name}: ${t} triangles`); const r = g.boundingSphere!; ok(r.radius < P.r * 2.2 + 40, `${P.name} reaches ${r.radius} m`); }); return `${Math.round(all)} triangles`;
}
export function fieldsHaveTheirRealMeasures() {
  for (const f of FIELDS) { const b = bases(f); for (let i = 0; i < 4; i++) { const p = b[i], q = b[(i + 1) % 4]; ok(Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - f.base) < f.base * .03, `${f.id}: base path ${Math.hypot(p[0] - q[0], p[1] - q[1])}`); } ok(Math.abs(f.a[0] * f.b[0] + f.a[1] * f.b[1]) < .06, `${f.id}: foul lines not square`); for (const d of f.dug) ok((f.home[0] - d.x) * d.to[0] + (f.home[1] - d.z) * d.to[1] > -9, `${f.id}: dugout looks away`); }
  for (const y of YARDS) for (const q of y.play) ok(inside(pad(y.pad)[1], q.x, q.z), `${y.name}: ${q.k} off its ground at ${q.x}, ${q.z}`);
}
/** Trees the map had on the infields are gone, courts lie on asphalt and under their lines, and the maps own box round a ball field is off. */
export function theGroundIsLaid() {
  let gone = 0; for (const { x, z, d } of chunks()) { const before = d.t?.length ?? 0, q = { ...d }; lay(q, x, z, CH); gone += (before - (q.t?.length ?? 0)) / 5; for (let i = 0; i < (q.t?.length ?? 0); i += 5) ok(q.a === d.a || !bare(q.t![i], q.t![i + 1]), 'a tree left on a field'); }
  const k = (x: number, z: number) => { const c = chunks().find(q => q.x === Math.floor(x / CH) && q.z === Math.floor(z / CH))!, q = { ...c.d }; lay(q, c.x, c.z, CH); let r = ''; for (const a of q.a!) if (inside(a.p, x, z)) r = a.k; return r; };
  for (const f of FIELDS) ok(k(f.home[0] + 1, f.home[1]) === 'I', `${f.id}: ${k(f.home[0] + 1, f.home[1])} at home plate`); for (const c of COURTS) ok(k(c.x, c.z + .4) === 'N', `court at ${c.x} on ${k(c.x, c.z + .4)}`); for (const c of PICKLE) ok(k(c.x, c.z) === 'N', 'pickleball off its painted ground'); ok(gone > 5 && gone < 120, `${gone} trees gone`); return `${gone} trees gone`;
}
/** Every ball field, fence to fence, lies where a player may go. */
export function fieldsCanBeReached() {
  let least = 1e9; for (const f of FIELDS) for (const p of [f.home, ...f.back, ...f.low.flat()]) { const m = edge(p[0], p[1], REACH.pa); ok(m > 5, `${f.id}: ${m.toFixed(0)} m from the edge of the map at ${p}`); least = Math.min(least, m); } return `at least ${least.toFixed(0)} m inside`;
}
