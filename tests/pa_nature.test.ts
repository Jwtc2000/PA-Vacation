// The Field Guide of Port Angeles (src/regions/pa/nature/): hikes, photo points, tide pools and the orca log.
import fs from 'node:fs';
import { readGrid } from '../server/grid.js';
import { LAKE, ground, mapped, street, wall } from './pa_ground';
import { Patch } from '../src/regions/pa/ridge';
import { REACH } from '../src/regions/pa/reach';
import { Terrain, type Relief } from '../src/world/types';
import { inside } from '../src/world/bounds';
import { HIKES, STRAY, VIEWS, along, nearTrail, onto, paths } from '../src/regions/pa/nature/ground';
import { CREW, NAMES, whereabouts } from '../src/regions/pa/nature/whales';
import { WILD, here, shape, spots } from '../src/regions/pa/nature/birds';
import { ANIMALS, BIRDS, WIDE, aim, stars } from '../src/regions/pa/nature/photos';
import { CREATURES, PER, POOLS, TIDE, left, living, pools, tideNo } from '../src/regions/pa/nature/pools';
import { FISHING, MOUNDS, edges } from '../src/regions/pa/nature/critters';
import { PASS, POSTS, posts, trails } from '../src/regions/pa/nature/trails';
import { PODS } from '../src/regions/pa/shore/orcas';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const O = 'public/data-pa/', J = (f: string) => JSON.parse(fs.readFileSync(O + f, 'utf8')), B = (f: string) => readGrid(fs.readFileSync(O + f)), M = J('world.json');
const T = new Terrain(M, B('terrain.bin'), B('outer.bin'), { at: () => 0 } as unknown as Relief, new Patch(M.ridge, B('ridge.bin'))), allowed = (x: number, z: number) => inside(x, z, REACH.pa) > 0 || !!nearTrail(x, z, STRAY);

/** Every hike can be walked: dry, not too steep, inside the map or within its own opening, and no gap between its posts and its line. */
export function hikesCanBeWalked() {
  const out: string[] = []; for (const h of HIKES) {
    let steep = 0, n = 0, py = T.at(h.p[0], h.p[1]); for (let s = 2; s < h.len; s += 2) { const q = along(h.p, s), y = T.at(q.x, q.z); ok(y > LAKE + .3, `${h.n} is under water at ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`); ok(allowed(q.x, q.z), `${h.n} leaves the map`); if (Math.abs(y - py) / 2 > .75) steep++; py = y; n++; }
    ok(steep / n < .03, `${h.n}: ${steep} of ${n} steps are too steep`); ok(posts(h) <= 30 && posts(h) >= 5, `${h.n}: ${posts(h)} posts`); out.push(`${h.n} ${(h.len / 1609).toFixed(1)} mi`);
  }
  for (const p of POSTS) ok(onto(p.h.p, p.x, p.z).d < .1 && PASS > 5, `${p.h.n}: post ${p.i} is off the trail`); return out.join(', ');
}
/** The edge of the map opens beside a trail, not far from it, and the ground is painted only where the town map has no path. */
export function theMapOpensAlongTrails() {
  const h = HIKES.find(q => q.id === 'hill')!, q = along(h.p, h.len * .6); ok(inside(q.x, q.z, REACH.pa) < 0 && nearTrail(q.x, q.z, STRAY), 'the hill trail is not opened'); ok(!nearTrail(q.x + 2000, q.z, STRAY), 'open far from any trail');
  const cx = Math.floor(q.x / 128), cz = Math.floor(q.z / 128), L = paths(cx, cz); ok(L.length && L.every(r => r.c === 'pat' && r.p.length >= 4), 'no path on the ground'); const t = along(HIKES.find(e => e.id === 'creek')!.p, 100); ok(!paths(Math.floor(t.x / 128), Math.floor(t.z / 128)).length, 'a town path would be painted twice');
}
/** Photo points are on dry ground people may stand on, and nothing nearby stands between them and their view: ground at 60 m is not above the line of sight. */
export function photoPointsHaveAView() {
  for (const v of VIEWS) { ok(allowed(v.x, v.z), `${v.n} is off the map`); const y = T.at(v.x, v.z); const l = Math.hypot(v.to[0] - v.x, v.to[1] - v.z), ux = (v.to[0] - v.x) / l, uz = (v.to[1] - v.z) / l; ok(y > LAKE + .3 && T.at(v.x + ux * 1.8, v.z + uz * 1.8) > LAKE + .3, `${v.n} is in the water`); for (const d of [15, 40, 80, 160, 320]) { const g = T.at(v.x + ux * d, v.z + uz * d); ok(g - y - 1.6 < d * .12, `${v.n}: the ground ${d} m on is ${(g - y).toFixed(0)} m higher`); } if (y < 60) ok(street(v.x, v.z) > 0 && wall(v.x, v.z) > 1, `${v.n} is on a street or in a wall`); }
  ok(aim(0, 1, 0, 5) < .01 && Math.abs(aim(0, 1, 5, 0) - 90) < .01 && Math.abs(aim(0, 1, 1, 1) - 45) < .01 && WIDE < 45, 'aim'); ok(stars(1.5, 200, 75) === 0 && stars(1.5, 30, 50) < stars(1.5, 10, 20) && stars(1.5, 10, 14) === 3, 'stars'); ok(new Set(ANIMALS.map(a => a.id)).size === ANIMALS.length, 'ids');
}
/** Pools lie on dry shore beside the sea, clear of streets and walls. Each tide has four different creatures in each, and in a year of tides all of them come by, rare ones rarely. */
export function everyTideBringsOthers() {
  for (const p of POOLS) { const y = ground(p.x, p.z) - LAKE; ok(y > .3 && y < 1.6 && street(p.x, p.z) > 4 && wall(p.x, p.z) > 4 && inside(p.x, p.z, REACH.pa) > 10, `pool at ${p.n}: ${y.toFixed(1)} m up`); }
  const n = new Map<string, number>(); let all = 0; for (let t = 40000; t < 40706; t++) for (let i = 0; i < POOLS.length; i++) { const L = living(t, i); ok(L.length === PER && new Set(L).size === PER, 'four different ones'); ok(L.map(c => c.id).join() === living(t, i).map(c => c.id).join(), 'not the same for everyone'); for (const c of L) { n.set(c.id, (n.get(c.id) ?? 0) + 1); all++; } }
  const rare = CREATURES.filter(c => c.r === 2).reduce((a, c) => a + (n.get(c.id) ?? 0), 0) / all; ok(CREATURES.every(c => n.get(c.id)), 'one never comes'); ok(rare > .015 && rare < .06, `rare ${rare}`); ok(tideNo(TIDE * 5 - 1) === 4 && tideNo(TIDE * 5) === 5, 'tide'); return `rare ${(rare * 100).toFixed(1)}%`;
}
/** Herons have water to stand beside, and marmots a meadow within reach. */
export function animalsHaveSomewhereToBe() {
  const at = (x: number, z: number) => T.at(x, z), out = FISHING.map(f => { const L = edges(f.x, f.z, at, LAKE); ok(L.length >= 3, `heron at ${f.x}, ${f.z}: ${L.length} spots`); return L.length; });
  for (const [x, z] of MOUNDS) { ok(allowed(x, z) && T.at(x, z) > 1400, `mound at ${x}, ${z}`); const t = nearTrail(x, z, 70); ok(t && t.d > 3, `mound at ${x}, ${z} is ${t?.d.toFixed(0)} m from a trail`); } return out.join();
}
/** Every whale has a name, and the log always knows where to look or how long to wait. */
export function theLogKnowsEveryWhale() {
  ok(NAMES.length === PODS.length && NAMES.every((p, i) => p.length === PODS[i].size.length) && new Set(CREW.map(c => c.n)).size === CREW.length, 'names'); let gone = 0; for (let t = 1.79e9; t < 1.79e9 + 40000; t += 97) { ok(whereabouts(0, t).at, 'the family is always about'); const w = whereabouts(1, t); if (!w.at) { gone++; ok(/about \d+ minutes/.test(w.t), w.t); } } ok(gone > 100 && gone < 330, `the pair was gone ${gone} times of 413`);
}
/** Walking past every post finishes a hike once and pays; passing in a car, or standing at one post, does not; a pool's creatures are met once a tide. */
export async function theGuideFillsUp() {
  const { G } = await import('../src/core/ctx'), g = G as unknown as Record<string, unknown>, keys = ['s', 'net', 'econ', 'ui', 'snd', 'game', 'player', 'veh', 'world', 'ss', 'scene'], was = keys.map(k => g[k]), stats: Record<string, number> = {}, said: string[] = [], p = { x: 0, y: 0, z: 0 }, veh = { cur: null as unknown }; let money = 0, ms = Date.UTC(2026, 11, 24, 20);
  Object.assign(g, { s: { stats }, net: { on: true, now: () => ms }, econ: { money: (n: number) => { money += n; }, xp() {} }, ui: { toast: (t: string, _k = '', h = '') => said.push(`${h}|${t}`), banner: (t: string) => said.push(t), redial() {} }, snd: { ui() {} }, game: { scene: false, save: async () => true }, player: { p, mode: 'foot', ground: true, noclip: false }, ss: { flying: false }, veh, world: { T, meta: { lake: LAKE } }, scene: { add() {} } });
  try {
    const h = HIKES[0], go = (s: number) => { const q = along(h.p, s); p.x = q.x; p.z = q.z; p.y = T.at(q.x, q.z); trails.update(1); };
    veh.cur = {}; for (let s = 0; s <= h.len; s += 5) go(s); ok(!stats['ng:b:living'], 'driving counted'); veh.cur = null; for (let i = 0; i < 20; i++) go(0); ok(!stats['ng:t:living'], 'standing still finished it');
    for (let s = h.len; s >= 0; s -= 5) go(s); ok(stats['ng:t:living'] === 1 && stats['ng:b:living'] !== undefined && said.includes(h.n), `after walking it backwards: ${JSON.stringify(stats)}`); const once = money; ok(once > 40, `paid ${once}`); for (let s = 0; s <= h.len; s += 5) go(s); ok(stats['ng:t:living'] === 2 && money === once, `paid ${money} after a second walk the same day`);
    ok(left(0).length === PER, 'a new pool'); for (let i = 0; i < 9; i++) pools.look(0); const seen = CREATURES.filter(c => stats['ng:c:' + c.id]).length; ok(seen === PER && !left(0).length, `met ${seen}`); ms += TIDE; ok(left(0).length === PER, 'the tide brought nobody');
  } finally { keys.forEach((k, i) => { g[k] = was[i]; }); }
}
/** Every wild bird has room at each of its places, for its whole flock, off the streets and out of the walls; and at any time of the year most of them are about. */
export function birdsHaveSomewhereToBe() {
  const at = (x: number, z: number) => T.at(x, z), out: string[] = []; for (const b of WILD) for (const s of b.sites) {
    ok(allowed(s[0], s[1]) || s[2], `${b.n} at ${s[0].toFixed()}, ${s[1].toFixed()} is off the map`); const L = spots(b, s, at, LAKE); ok(L.length >= b.many, `${b.n} at ${s[0].toFixed()}, ${s[1].toFixed()}: ${L.length} spots for ${b.many}`);
    if (b.on === 'land' && mapped(s[0], s[1])) for (const [x, z] of L.slice(0, b.many)) ok(street(x, z) > 1 && wall(x, z) > .6, `${b.n} at ${x.toFixed()}, ${z.toFixed()}: street ${street(x, z).toFixed(1)}, wall ${wall(x, z).toFixed(1)}`); out.push(`${b.id} ${L.length}`);
  }
  for (let m = 1; m < 13; m++) ok(WILD.filter(b => here(b, m, true) === b.many).length >= 10, `month ${m}`); ok(WILD.every(b => [1, 6, 9].every(m => here(b, m, false) >= 1)), 'a bird that has to be waited for'); ok(new Set(BIRDS.map(b => b.id)).size === BIRDS.length && BIRDS.length === WILD.length + 3, 'two of one kind'); return out.join(', ');
}
/** Each is one solid little model of a sensible size, sitting and flying. */
export function birdsAreBuilt() { for (const b of WILD) for (const p of ['sit', 'fly'] as const) { const g = shape(b, p); g.computeBoundingBox(); const s = g.boundingBox!, z = Math.hypot(s.max.z - s.min.z, p === 'sit' ? s.max.y : 0); ok(g.attributes.position.count < 4000 && z > b.L && z < b.L * 2.6 && Number.isFinite(s.max.y) && (p === 'fly' || b.on === 'post' || s.min.y > -b.L * .2), `${b.n} ${p}: ${z.toFixed(2)} long, feet ${s.min.y.toFixed(3)}`); } }
