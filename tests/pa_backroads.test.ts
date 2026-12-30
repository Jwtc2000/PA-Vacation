/** Little River Road and the roads that lead to it: where it runs, the ground beside it, the gravel, the people on it and target practice (src/regions/pa/backroads, tools/pa/back_roads.py). */
import fs from 'node:fs';
import { readGrid } from '../server/grid.js';
import { Router } from '../src/game/route';
import { back, cutAt, gravelOf, onGravel } from '../src/regions/pa/backroads/roads';
import { backWoods, wooded } from '../src/regions/pa/backroads/gravel';
import { pace } from '../src/regions/pa/backroads/riders';
import { puffs } from '../src/regions/pa/backroads/dust';
import { ARMS, BENCH, TARGETS, fly, lead, points, safe, toMap, toPad, type V3 } from '../src/regions/pa/backroads/range';
import { trailSigns } from '../src/regions/pa/backroads/trail';
import { REACH } from '../src/regions/pa/reach';
import { Patch } from '../src/regions/pa/ridge';
import { HOLD, ease, hold, road, suits } from '../src/regions/pa/slick';
import { graph } from '../src/vehicles/vehicles';
import { inside } from '../src/world/bounds';
import { Terrain, type Relief } from '../src/world/types';
const D = 'public/data-pa/', J = (f: string) => JSON.parse(fs.readFileSync(D + f, 'utf8')), B = (f: string) => readGrid(fs.readFileSync(D + f)), ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const M = J('world.json'), T = new Terrain(M, B('terrain.bin'), B('outer.bin'), { at: () => 0 } as unknown as Relief, new Patch(M.ridge, B('ridge.bin'))), W = J('roads_wide.json'), WOODS = J('woods_back.json') as Record<string, string>;
back.info = W.back; const R = back.gravel = gravelOf(W)!, at = (x: number, z: number) => T.at(x, z), BACK = W.e.slice(8) as [number, number, number[], number, number, string][];

export function itIsAsLongAsTheRealRoad() { ok(R.length > 11800 && R.length < 12400, `${R.length.toFixed(0)} m`); ok(R.w >= 5 && R.w <= 6.2, `${R.w} m wide: two cars must just fit`); return `${(R.length / 1000).toFixed(1)} km, ${R.w} m wide`; }
/** It climbs from the valley to the mountain road, winds, and has a drop on one side now and then. */
export function itWindsAndClimbsPastDrops() {
  const h = (s: number) => { const q = R.at(s); return at(q.x, q.z); }; ok(h(5) > 60 && h(5) < 80 && h(R.length - 5) > 540 && h(R.length - 5) < 560, `from ${h(5)} to ${h(R.length - 5)} m`);
  let turned = 0, steep = 0, drops = 0, both = 0, n = 0, step = 0; for (let s = 20; s < R.length - 20; s += 10) { const a = R.at(s), b = R.at(s + 10); turned += Math.abs(Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz)); steep = Math.max(steep, Math.abs(h(s + 10) - h(s)) / 10); step = Math.max(step, Math.abs(h(s + 1) - h(s)));
    const y = h(s), l = at(a.x - a.dz * 14, a.z + a.dx * 14) - y, r = at(a.x + a.dz * 14, a.z - a.dx * 14) - y; n++; if (Math.min(l, r) < -4) { drops++; if (Math.max(l, r) < -4) both++; } }
  ok(turned > 25, `turns ${turned.toFixed(0)} rad in all`); ok(steep < .2 && step < .4, `${steep}, step ${step}`); const k = drops / n; ok(k > .08 && k < .6, `a drop beside ${(k * 100).toFixed(0)}% of it`); ok(both < drops * .1, 'on both sides'); return `a drop beside ${(k * 100).toFixed(0)}%, steepest ${(steep * 100).toFixed(0)}%`;
}
/** The road is level from side to side, so that nothing stands on air and no wheel hangs. */
export function theSurfaceIsLevelAcross() { let worst = 0; for (let s = 10; s < R.length - 10; s += 7) { const q = R.at(s); worst = Math.max(worst, Math.abs(at(q.x - q.dz * 2.4, q.z + q.dx * 2.4) - at(q.x + q.dz * 2.4, q.z - q.dx * 2.4))); } ok(worst < .9, `${worst.toFixed(2)} m from edge to edge`); return `${worst.toFixed(2)} m at most`; }
export function theForestIsOnBothSides() {
  let n = 0, trees = 0; for (let s = 0; s < R.length; s += 20) for (const o of [14, -14]) { const q = R.at(s), x = q.x - q.dz * o, z = q.z + q.dx * o, k = Math.floor(x / 128) + '_' + Math.floor(z / 128); n++; if (WOODS[k] && wooded(WOODS[k], Math.floor(x / 128), Math.floor(z / 128), x, z)) trees++; } ok(trees / n > .7, `${trees} of ${n}`);
  const F = backWoods(WOODS); ok(F.length % 4 === 0 && F.length / 4 > 20000 && F.length / 4 < 60000 && F.every(Number.isFinite), `${F.length / 4} far trees`); return `${(trees / n * 100).toFixed(0)}% wooded, ${F.length / 4} far trees`;
}
/** Out by US 101, up Little River Road and home by the mountain road, without leaving the map. */
export function theLoopIsConnected() {
  const n = J('nav.json').car, w = J('roads_wide.json'), k = (x: number, z: number) => Math.round(x) + '_' + Math.round(z), m = new Map<string, number>(); for (let i = 0; i < n.n.length; i += 2) m.set(k(n.n[i], n.n[i + 1]), i / 2);
  const id: number[] = []; for (let i = 0; i < w.n.length; i += 2) { let q = m.get(k(w.n[i], w.n[i + 1])); if (q === undefined) { q = n.n.length / 2; n.n.push(w.n[i], w.n[i + 1]); } id.push(q!); } for (const [a, b, p, l, wd, c] of w.back.cut ? cutAt(w.e, w.back.cut) : w.e) n.e.push({ a: id[a], b: id[b], p, l, w: wd, c });
  const r = new Router(graph(n)), low = R.at(400), high = R.at(R.length - 400), a = r.find(-52, -165, low.x, low.z), up = r.find(low.x, low.z, high.x, high.z), c = r.find(high.x, high.z, -52, -165); ok(a && a.l > 12000 && a.l < 22000, `to the foot: ${a?.l}`); ok(up && Math.abs(up.l - R.length + 800) < 30, `up it: ${up?.l}`); ok(c && c.l > 6000 && c.l < 16000, `home: ${c?.l}`);
  for (const q of [a!, up!, c!]) q.p.forEach(([bx, bz], i) => { const [ax, az] = q.p[Math.max(0, i - 1)]; for (let t = 0; t <= 1; t += .02) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; ok(inside(x, z, REACH.pa) > 12, `${x.toFixed(0)}, ${z.toFixed(0)} is past the edge of the map`); } }); return `${((a!.l + up!.l + c!.l) / 1000).toFixed(1)} km round`;
}
export function theNewRoadsLieOnTheGround() { for (const [, , p] of BACK) for (let i = 0; i < p.length; i += 2) { const y = at(p[i], p[i + 1]); ok(y > 15 && y < 700, `${y} at ${p[i]}, ${p[i + 1]}`); } ok(back.info!.shut!.length === 2, 'both ends of the highways are closed off'); }
export function gravelIsWhereTheRoadIs() { const q = R.at(3000); ok(onGravel(q.x, q.z) && !onGravel(q.x - q.dz * 6, q.z + q.dx * 6) && !onGravel(-52, -165), 'gravel in the wrong place'); for (const s of back.info!.spots) { const [x, z] = toMap(s, 0, 15); ok(onGravel(x, z), 'no gravel on a pull-off'); } }
/** Dry gravel lets go sooner than asphalt and later than snow, and a dirt bike likes it better than a car. */
export function gravelIsLoose() { const G = { ...road(0, 0), g: 1 }, S = road(0, 1), wet = { ...road(1, 0), g: 1 }; for (const k of ['bend', 'brake', 'pull'] as const) ok(hold(HOLD[k], G) < Infinity && hold(HOLD[k], G) > hold(HOLD[k], S) && hold(HOLD[k], wet) < hold(HOLD[k], G), k); ok(ease(G) < 1 && ease(G) > ease(S) && suits('dirtbike', 2.1, G) > suits('car1', 4.5, G), 'ease'); ok(puffs(1, 0, 0, 0) === 0 && puffs(15, 0, 0, 0) > 10 && puffs(15, 0, 1, 0) === 0 && puffs(15, 0, 0, 1) === 0, 'dust'); }
export function ridersSlowForBends() { let lo = 99, hi = 0; for (let s = 80; s < R.length - 80; s += 25) for (const d of [1, -1]) { const v = pace(R, s, d); lo = Math.min(lo, v); hi = Math.max(hi, v); } ok(lo >= 3.5 && lo < 9 && hi > 14, `${lo} to ${hi}`); return `${(lo * 2.237).toFixed(0)} to ${(hi * 2.237).toFixed(0)} mph`; }
export function signsStandClearOfTheRoad() { const S = trailSigns(R); for (const s of S) { const q = R.near(s.x, s.z); ok(q && q.d > R.w / 2 + .5, `${s.k} stands ${q?.d.toFixed(1)} m from the middle`); } ok(S.length > 10 && S.length < 120, `${S.length} signs`); return `${S.length}`; }
/** Every pull-off is level, with a bank behind the targets that stops what misses, and nobody shoots toward the road. */
export function thePullOffsAreSafe() {
  const P = back.info!.spots; ok(P.length === 4, `${P.length}`); for (const s of P) {
    const Y = at(...toMap(s, 0, BENCH)); for (const t of TARGETS) { const [x, z] = toMap(s, t.u, t.v), y = at(x, z); ok(Math.abs(y - Y) < 3, `${t.k} ${(y - Y).toFixed(1)} m off the bench`); ok(Math.abs(toPad(s, x, z)[0] - t.u) < 1e-6, 'round trip'); }
    let bank = 0; for (const u of [-7, 0, 7]) { let top = -99; for (let v = 32; v < 90; v += 2) top = Math.max(top, at(...toMap(s, u, v)) - Y); bank += top > 2.5 ? 1 : 0; } ok(bank === 3, `no bank behind ${s.x}, ${s.z}`); const f: V3 = [Math.sin(s.yaw), 0, Math.cos(s.yaw)]; ok(safe(s, f) && !safe(s, [-f[0], 0, -f[2]]) && !safe(s, [f[2], 0, -f[0]]) && !safe(s, [f[0] * .8, .6, f[2] * .8]), 'which ways are safe');
    let off = 1e9; for (let v = 40; v < 200; v += 5) { const q = R.near(...toMap(s, 0, v)); if (q && q.d < 6) off = Math.min(off, v); } ok(off > 90, `the road is ${off} m behind the targets`);
  }
}
export function shotsHitWhatIsAimedAt() {
  for (const s of back.info!.spots) for (const k of ['rifle', 'bow'] as const) TARGETS.forEach((t, i) => { const [ax, az] = toMap(s, 0, BENCH + 1), [bx, bz] = toMap(s, t.u, t.v), a: V3 = [ax, at(ax, az) + 1.5, az], q = { p: [...a] as V3, d: [0, 0, 0] as V3 }, d = lead(a, [bx, at(bx, bz) + t.y, bz], ARMS[k].v); q.d = [d[0] * ARMS[k].v, d[1] * ARMS[k].v, d[2] * ARMS[k].v]; let h = null; for (let n = 0; n < 400 && !h; n++) h = fly(s, q, 1 / 60, at, j => j === i); ok(h && h.i === i && h.off < .05, `${k} misses ${t.k} ${i}: ${JSON.stringify(h)}`); });
  ok(points(TARGETS[0], 0) === 10 && points(TARGETS[0], .31) === 1 && points(TARGETS[0], .4) === 0 && points(TARGETS[5], .01) === 5, 'points');
}
export function theSoundsAreThere() { const S = JSON.parse(fs.readFileSync('public/assets/snd/ours/sounds.json', 'utf8')); void S; for (const f of ['gravel', 'rifle0', 'bow0', 'plate0', 'can0', 'paper_hit0', 'arrow_hit0', 'step_gravel5']) ok(fs.statSync(`public/assets/snd/ours/${f}.mp3`).size > 800, f); }
