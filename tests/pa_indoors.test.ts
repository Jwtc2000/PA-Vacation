// The rooms behind the front doors of the houses (src/regions/pa/indoors): nearly every house has some, and they can be walked through.
import fs from 'node:fs';
import { readGrid } from '../server/grid.js';
import { foot, houseOf, runs, size, stepOf, toMap, walkable, type House } from '../src/regions/pa/indoors/plan';
import { entries } from '../src/regions/pa/indoors/entries';
import { rightTo, welcome } from '../src/regions/pa/indoors/rights';
import { PIECES } from '../src/regions/pa/trade/rooms';
import { Terrain, inPoly, type BData, type ChunkData, type Relief, type WorldMeta } from '../src/world/types';

const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
/** Every house of each fourth part of the map by default, which is some 2,500 of them; EVERY=1 checks them all. */
const EVERY = +(process.env.EVERY ?? 4);
function houses(id: string) {
  const D = `public/data-${id}/`, m = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')) as WorldMeta, T = new Terrain(m, readGrid(fs.readFileSync(D + 'terrain.bin')), readGrid(fs.readFileSync(D + 'outer.bin')), { at: () => 0 } as unknown as Relief), L: [BData, House | null][] = [];
  for (const f of fs.readdirSync(D + 'c').filter((_, i) => i % EVERY === 0)) { const d = JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData; entries(d); for (const b of d.b ?? []) if (b.s === 'house' && !b.bg) L.push([b, houseOf(b, T)]); }
  return { T, L };
}
function check(b: BData, H: House, T: Terrain) {
  const at = 'house ' + b.i, W = H.b - H.a; ok(H.a < -.5 && H.b > .5 && H.d > 1.6 && W <= 11.01 && H.d <= 9.41, at + ': the size of its floor'); ok(H.cells.length, at + ': no rooms'); ok(walkable(H), at + ': a room cannot be reached from the door');
  for (const [x, z] of [[H.a, 0], [H.b, 0], [H.a, H.d], [H.b, H.d]]) { const [X, Z] = toMap(H.f, x, z + (z ? -.05 : .05)); ok(inPoly(X, Z, b.p), at + ': the floor reaches outside the house'); }
  ok(H.f.y >= stepOf(b, T)!.y - .01, at + ': the floor is under the doorstep'); for (let z = .25; z < H.d; z += .5) for (let x = H.a + .25; x < H.b; x += .5) ok(T.at(...toMap(H.f, x, z)) <= H.f.y + .001, at + ': ground comes through the floor');
  const F = H.items.filter(q => !PIECES[q.k]?.flat && !PIECES[q.k]?.small && !PIECES[q.k]?.wall).map(q => [q, foot(q)] as const);
  for (const [q, [x0, x1, z0, z1]] of F) { ok(PIECES[q.k] || size(q)[0] > 0, at + ': unknown ' + q.k); ok(x0 > H.a - .02 && x1 < H.b + .02 && z0 > -.02 && z1 < H.d + .02, `${at}: the ${q.k} stands in a wall`); ok(!(x0 < .5 && x1 > -.5 && z0 < .9), `${at}: the ${q.k} blocks the front door`);
    for (const p of H.parts) for (const [a, e] of runs(p)) ok(!(p.way === 'x' ? x0 < e && x1 > a && z0 < p.at - .04 && z1 > p.at + .04 : z0 < e && z1 > a && x0 < p.at - .04 && x1 > p.at + .04), `${at}: the ${q.k} stands through a wall between rooms`); }
  for (let i = 0; i < F.length; i++) for (let j = 0; j < i; j++) { const a = F[i][1], c = F[j][1]; if ([F[i][0].k, F[j][0].k].sort().join() === 'chair,table') continue; /* pushed in under it */ ok(!(a[0] < c[1] - .03 && a[1] > c[0] + .03 && a[2] < c[3] - .03 && a[3] > c[2] + .03), `${at}: the ${F[i][0].k} stands in the ${F[j][0].k}`); }
  for (const w of H.wins) { const l = w.s % 2 ? H.d : W, o = w.s % 2 ? 0 : H.a; ok(w.at - w.w / 2 > o && w.at + w.w / 2 < o + l && w.lo < w.hi && w.hi < H.h, at + ': a window is off its wall'); ok(w.s || Math.abs(w.at) - w.w / 2 > .55, at + ': a window in the front door'); }
}
export function nearlyEveryHouseHasRooms() {
  const out: string[] = [];
  for (const id of ['pa', 'edmonds']) {
    const { T, L } = houses(id), made = L.filter(q => q[1]); ok(L.length > (id === 'pa' ? 1500 : 200) * 4 / EVERY / 1.4, `${id}: only ${L.length} houses`); ok(made.length > L.length * .985, `${id}: only ${made.length} of ${L.length} houses have rooms`);
    for (const [b, H] of made) check(b, H!, T); const has = (f: (H: House) => unknown) => made.filter(q => f(q[1]!)).length / made.length;
    ok(has(H => H.wins.length) > .97, id + ': houses without windows'); ok(has(H => H.items.some(q => q.k === 'bed')) > .9, id + ': houses without a bed'); ok(has(H => H.items.some(q => q.k === 'toilet')) > .8, id + ': houses without a bathroom'); ok(has(H => H.items.some(q => PIECES[q.k]?.sit)) > .97, id + ': nowhere to sit'); ok(new Set(made.map(q => q[1]!.type)).size >= 3, id + ': all houses are alike');
    out.push(`${id}: ${made.length} of ${L.length}`);
  } return out.join(', ');
}
/** Two players, and one player twice, find the same rooms: nothing is rolled at the door. */
export function roomsAreTheSameEachTime() { const a = houses('edmonds'), b = houses('edmonds'); ok(a.L.length && JSON.stringify(a.L.map(q => q[1])) === JSON.stringify(b.L.map(q => q[1])), 'the rooms changed'); const n = new Set(a.L.filter(q => q[1]).map(q => JSON.stringify([q[1]!.type, q[1]!.cells.length, q[1]!.items.map(i => i.k)]))).size; ok(n > a.L.length / 4, `only ${n} different homes`); }
/** Nobody is at home anywhere until something says so; an owner counts before a guest. */
export function whoMayComeIn() {
  ok(rightTo(5, 'pa') === undefined, 'welcome by default'); const mine = (id: number, r: string) => id === 5 && r === 'pa' ? 'own' as const : undefined, guest = (id: number) => id < 9 ? 'guest' as const : undefined; welcome.push(guest, mine);
  try { ok(rightTo(5, 'pa') === 'own' && rightTo(5, 'edmonds') === 'guest' && rightTo(6, 'pa') === 'guest' && rightTo(10, 'pa') === undefined, 'rights'); } finally { welcome.length = 0; }
}
