/** Port Angeles' shore: driftwood, rocks, shingle, gulls and orcas (src/regions/pa/shore). */
import fs from 'node:fs';
import { shipAt } from '../src/regions/pa/fleet/sailing';
import { layout, piles, SHIPS } from '../src/regions/pa/fleet/berths';
import { beach, shingle } from '../src/regions/pa/shore/beach';
import { beachBeds, floatBeds, HAULS } from '../src/regions/pa/shore/seals';
import { CYCLE, PODS, whaleAt } from '../src/regions/pa/shore/orcas';
import { KINDS, LOGS, readShore } from '../src/regions/pa/shore/things';
import { readGrid } from '../server/grid.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, D = 'public/data-pa/';
const M = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')), H = readGrid(fs.readFileSync(D + 'terrain.bin')), at = (x: number, z: number) => { const i = Math.round((x - M.x0) / M.cell), j = Math.round((z - M.z0) / M.cell); return i < 0 || j < 0 || i >= M.w || j >= M.h ? -9 : M.hmin + H[j * M.w + i] * M.hs; };
const things = () => { const b = fs.readFileSync(D + 'shore.bin'); return readShore(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); };

/** Everything lies on the shore, in a sane size, and off the streets and paths. */
export function shoreThingsLieOnTheShore() {
  const L = things(), logs = L.filter(t => t.k < LOGS); ok(L.length > 15000 && L.length < 40000 && logs.length > 600, `${L.length} things, ${logs.length} logs`);
  for (const t of L) { const y = at(t.x, t.z) - M.lake; ok(t.k >= 0 && t.k < KINDS, `kind ${t.k}`); ok(t.k < LOGS ? t.size >= 1.7 && t.size <= 10.1 && y > -.6 && y < 5 : t.size > .2 && t.size < 2.9 && y > -2.5 && y < 4.5, `kind ${t.k}, ${t.size} m, ${y.toFixed(1)} m over the sea at ${t.x}, ${t.z}`); }
  const grid = new Map<string, typeof L>(); for (const t of L) { const k = Math.floor(t.x / 32) + ',' + Math.floor(t.z / 32); (grid.get(k) ?? grid.set(k, []).get(k)!).push(t); } let on = 0, seen = 0;
  for (const f of fs.readdirSync(D + 'c')) for (const r of (JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')).r ?? []) as { w: number; p: number[] }[]) for (let i = 0; i + 3 < r.p.length; i += 2) {
    const [ax, az, bx, bz] = r.p.slice(i, i + 4), l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1; for (let u = Math.floor((Math.min(ax, bx) - 8) / 32); u <= Math.floor((Math.max(ax, bx) + 8) / 32); u++) for (let v = Math.floor((Math.min(az, bz) - 8) / 32); v <= Math.floor((Math.max(az, bz) + 8) / 32); v++) for (const t of grid.get(u + ',' + v) ?? []) { seen++; const k = Math.max(0, Math.min(1, ((t.x - ax) * (bx - ax) + (t.z - az) * (bz - az)) / l2)); if (Math.hypot(t.x - ax - (bx - ax) * k, t.z - az - (bz - az) * k) < r.w / 2) on++; }
  }
  ok(seen > 1000 && on === 0, `${on} on a street or path`); return `${L.length} things, ${logs.length} logs`;
}
/** Whales keep to deep water, move smoothly, come up to breathe, and every player works out the same ones. */
export function orcasSwimInDeepWater() {
  let up = 0, leaps = 0, there = 0, n = 0; const T0 = 1.79e9;
  for (const [k, p] of PODS.entries()) for (let i = 0; i < p.size.length; i++) {
    let was = whaleAt(k, i, T0); for (let t = T0 + .25; t < T0 + 7200; t += .25) { const w = whaleAt(k, i, t); n++; if (w) { there++; ok(at(w.x, w.z) < M.lake - 2, `pod ${k} whale ${i} over ground at ${at(w.x, w.z).toFixed(1)} m: ${w.x | 0}, ${w.z | 0}`); ok(Math.hypot(w.x - SHIPS.tanker.x, w.z - SHIPS.tanker.z) > 130, `pod ${k} swims through the tanker at ${w.x | 0}, ${w.z | 0}`); if (w.y > -.6) up++; if (w.y > 1.5) leaps++; if (was) { ok(Math.hypot(w.x - was.x, w.z - was.z) < 1.6, `whale ${i} of ${k} jumps ${Math.hypot(w.x - was.x, w.z - was.z).toFixed(1)} m`); ok(Math.abs(w.y - was.y) < 2.2, `whale ${i} of ${k} moves ${Math.abs(w.y - was.y).toFixed(1)} m up or down in a quarter second`); } else ok(w.y < -3, 'appears at the surface'); } else if (was) ok(was.y < -3, 'vanishes at the surface'); was = w; }
  }
  const a = whaleAt(0, 2, T0 + 1234.5), b = whaleAt(0, 2, T0 + 1234.5); ok(JSON.stringify(a) === JSON.stringify(b), 'two players see two different whales'); ok(up / there > .04 && up / there < .3, `at the surface ${(up / there * 100).toFixed(0)}% of the time`); ok(leaps > 0, 'none ever leaps'); ok(CYCLE > 30, 'no long dive'); void shipAt; return `${(up / there * 100).toFixed(0)}% at the surface, ${(there / n * 100).toFixed(0)}% of the time there`;
}
/** Grass gives way to shingle at the water and up steep banks, and streets keep their asphalt. */
export function shingleMeetsTheSea() {
  ok(shingle(.2, 0) === 1 && shingle(3, 0) === 0, 'flat shore'); ok(shingle(2, .5) > .9 && shingle(2, .02) === 0 && shingle(4, 1) === 0, 'steep bank');
  const n = 64, N = 32, t1 = new Uint8Array(n * n * 4), t2 = new Uint8Array(N * N * 4); for (let j = 0; j < n; j++) for (let i = 0; i < 20; i++) t1[(j * n + i) * 4] = 255; beach(t1, t2, n, N, 0, 0, { at: (_x, z) => z / 32 }, 1); const g = (i: number, j: number) => t2[(j * N + i) * 4 + 1];
  ok(g(20, 2) === 255 && g(20, 30) === 0, `shingle ${g(20, 2)} by the sea and ${g(20, 30)} inland`); ok(g(4, 2) === 0, 'shingle on a street'); const c = t2.slice(); beach(t1, t2, n, N, 0, 0, { at: () => 30 }, 1); ok(t2.every((v, i) => v === c[i]), 'touched ground far from the sea');
}
export function gullsHavePilesToStandOn() { const P = piles(layout().floats); ok(P.length > 60 && P.some(p => Math.hypot(p[0] - 217, p[1] + 290) < 40), `${P.length} piles`); return `${P.length} piles`; }
/** Small enough to load at once, and credited both in the game and in the repository. */
export function shoreModelsAreSmallAndCredited() {
  const docs: { use: string; license: string; source: string }[] = JSON.parse(fs.readFileSync('docs/assets.json', 'utf8')), shown = fs.readFileSync('public/assets/credits.json', 'utf8'); let kb = 0;
  for (const [f, tri] of [['shore', 5000], ['orca', 2700], ['gull', 2100], ['seal', 1400]] as const) { const b = fs.readFileSync(`public/assets/models/pa/${f}.glb`), d = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) as { nodes: { name?: string }[]; meshes: { primitives: { indices: number }[] }[]; accessors: { count: number }[] }, t = d.meshes.reduce((a, m) => a + d.accessors[m.primitives[0].indices].count / 3, 0); kb += b.length / 1024; ok(t <= tri, `${f}: ${t} triangles`); if (f === 'shore') for (let k = 0; k < KINDS; k++) for (const s of ['', '_far']) { const n = (k < LOGS ? 'log' + k : 'rock' + (k - LOGS)) + s; ok(d.nodes.some(q => q.name === n), 'no ' + n); } }
  ok(kb < 700, `${kb | 0} KB`); for (const s of ['polyhaven.com/a/dead_tree_trunk', 'polyhaven.com/a/dead_tree_trunk_02', 'polyhaven.com/a/dead_quiver_trunk', 'polyhaven.com/a/rock_moss_set_01', 'killer-whale-63b680d7e58f463a9868ed7bf163094a', 'low-poly-seagull-animated-bff3cd3d48e249e8b5afa7416c6c39f8', 'sealbaikal-fb79ae1e6021481f819f34ebc2dcaecd']) { ok(docs.some(d => d.source.endsWith(s)), `${s} is not in docs/assets.json`); ok(shown.includes(s), `${s} is not on the Credits page`); } return `${kb | 0} KB`;
}
/** Seals lie on a float, or on dry ground with deep water to flee to. */
export function sealsLieByTheWater() {
  const L = layout(), F = floatBeds(L.floats); ok(F.length > 8 && F.length < 80, `${F.length} beds on floats`); ok(F.some(b => b.x > 180 && b.x < 250), 'none at City Pier');
  for (const b of F) { ok(L.floats.some(f => { const dx = f.b[0] - f.a[0], dz = f.b[1] - f.a[1], l = Math.hypot(dx, dz), u = ((b.x - f.a[0]) * dx + (b.z - f.a[1]) * dz) / l, v = Math.abs((b.x - f.a[0]) * dz - (b.z - f.a[1]) * dx) / l; return u > 0 && u < l && v < f.w / 2; }), 'a seal beside its float'); }
  let n = 0; for (const [x, z, k] of HAULS) { const B = beachBeds(x, z, k, at, M.lake); n += B.length; ok(B.length >= 3, `${B.length} beds on a beach`); for (const b of B) ok(at(b.x, b.z) > M.lake + .2 && at(b.x + b.dx * 9, b.z + b.dz * 9) < M.lake - .3, 'no water to flee to'); } return `${F.length} on floats, ${n} on beaches`;
}
