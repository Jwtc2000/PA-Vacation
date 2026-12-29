/** Port Angeles' ferry, marina and traffic mix (src/regions/pa/fleet). */
import fs from 'fs';
import * as THREE from 'three';
import { BERTH, calls, shipAt } from '../src/regions/pa/fleet/sailing';
import { GANGWAYS, layout, SHEDS } from '../src/regions/pa/fleet/berths';
import { KINDS, logShip, tanker, tug, type Kind } from '../src/regions/pa/fleet/boats';
import { FERRY, ferryGeo } from '../src/regions/pa/fleet/ferry';
import { LOG, TRAIL, logTrailerGeo, logTruckGeo } from '../src/regions/pa/fleet/logtruck';
import { FOLD, behind, hitch, middle, pull } from '../src/regions/pa/fleet/trailer';
import { haulRoads, hauls, LOGS, PA_DRIVING, PA_MODELS, PA_PARKED, PA_WIRE } from '../src/regions/pa/fleet/mix';
import { isRamp } from '../src/regions/pa/fleet/ramps';
import { graph } from '../src/vehicles/vehicles';
import { kindOf } from '../src/regions/pa/traffic';
import { WIRE } from '../src/vehicles/models';
import { PATROL, PATROL_NO, TRUCK, TAXI, TAXI_NO, TRUCK_NO } from '../server/fares.js';
import { readGrid } from '../server/grid.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const H = (h: number, m = 0) => h * 3600 + m * 60, turn = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

/** The ferry is tied up in the published port calls and away between them. */
export function ferryKeepsItsTimetable() {
  for (const [md, t, here] of [[1223, H(13), true], [1223, H(15), false], [1223, H(23), true], [1223, H(3), true], [1223, H(8, 19), true], [1223, H(10), false], [1001, H(12, 30), true], [1001, H(13, 30), false], [820, H(8), true], [820, H(23), false], [101, H(2), true]] as const) { const s = shipAt(t, md); ok(!!s?.docked === here, `${md} at ${t / 3600} h: ${here ? 'not at' : 'still at'} the berth`); if (here) ok(s!.x === BERTH.x && s!.z === BERTH.z, 'tied up somewhere else'); }
}
/** Second by second it never jumps, turns on the spot too fast, or runs through dry land. */
export function ferrySailsSmoothly() {
  const D = 'public/data-pa/', m = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')), h = readGrid(fs.readFileSync(D + 'terrain.bin')), at = (x: number, z: number) => { const i = Math.floor((x - m.x0) / m.cell), j = Math.floor((z - m.z0) / m.cell); return i < 0 || j < 0 || i >= m.w || j >= m.h ? -9 : m.hmin + h[j * m.w + i] * m.hs; };
  for (const md of [1223, 1001, 820]) { let p = shipAt(0, md), dry = 0, seen = 0; for (let t = 1; t < 86400; t++) { const s = shipAt(t, md); if (s && p) { ok(Math.hypot(s.x - p.x, s.z - p.z) < 9, `jumps at ${t} on ${md}`); ok(turn(s.yaw - p.yaw) < .06, `spins at ${t} on ${md}: ${turn(s.yaw - p.yaw)}`); } if (!!s !== !!p) { const e = (s ?? p)!; ok(Math.hypot(e.x - BERTH.x, e.z - BERTH.z) > 4500, `appears close to shore at ${t}`); } if (s) { seen++; if (at(s.x, s.z) > m.lake) dry++; } p = s; } ok(seen > 9000, 'hardly ever there'); ok(!dry, `${dry} seconds on dry land on ${md}`); ok(calls(md).length > 1, 'too few calls'); }
}
/** Boats lie in the water, clear of each other, of the docks and of the boathouses. */
export function boatsFitTheirSlips() {
  const { boats, floats } = layout(); ok(boats.length > 350 && boats.length < 600, `${boats.length} boats`); const box = (x: number, z: number, yaw: number, l: number, w: number) => ({ x, z, f: [Math.sin(yaw), Math.cos(yaw)], l: l / 2, w: w / 2 }); type B = ReturnType<typeof box>;
  const over = (a: B, b: B) => { let least = 9; for (const q of [a, b]) for (const ax of [q.f, [q.f[1], -q.f[0]]]) { const ex = (o: B) => Math.abs(o.f[0] * ax[0] + o.f[1] * ax[1]) * o.l + Math.abs(o.f[1] * ax[0] - o.f[0] * ax[1]) * o.w; least = Math.min(least, ex(a) + ex(b) - Math.abs((a.x - b.x) * ax[0] + (a.z - b.z) * ax[1])); } return least; };
  const L = boats.map(b => box(b.x, b.z, b.yaw, KINDS[b.kind].L, KINDS[b.kind].B)), F = floats.map(f => box((f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2, Math.atan2(f.b[0] - f.a[0], f.b[1] - f.a[1]), Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), f.w)), bad: string[] = [];
  for (const [i, a] of L.entries()) { for (let j = i + 1; j < L.length; j++) if (Math.hypot(a.x - L[j].x, a.z - L[j].z) < 30 && over(a, L[j]) > .3) bad.push(`${boats[i].kind} and ${boats[j].kind} at ${a.x | 0}, ${a.z | 0}: ${over(a, L[j]).toFixed(1)}`); for (const f of F) if (over(a, f) > .35) bad.push(`${boats[i].kind} on a float at ${a.x | 0}, ${a.z | 0}: ${over(a, f).toFixed(1)}`); for (const s of SHEDS) if (over(a, box(s.x, s.z, s.yaw, s.l, s.w)) > .3) bad.push(`${boats[i].kind} in a boathouse at ${s.x | 0}, ${s.z | 0}`); }
  ok(!bad.length, `${bad.length} overlaps: ${bad.slice(0, 12).join('; ')}`); ok(JSON.stringify(layout()) === JSON.stringify({ boats, floats }), 'the layout changes from call to call');
}
/** Port Angeles parks every kind of car the campus list pools, and the numbers players send each other for cars have not moved. */
export function carListsAreSafe() {
  const campus = ['sedan', 'wagon', 'hatch', 'hatch', 'hatch2', 'hatch2', 'hatch2', 'compact', 'compact', 'pickup', 'van', 'car0', 'car0', 'car1', 'car2', 'car2', 'car3', 'car4', 'car5', 'car6', 'car8', 'car8', 'car9', 'car9', 'sedan2', 'hatch2', 'car2', 'car8', 'car3', 'boxtruck', 'van', 'car7'];
  ok(WIRE.indexOf(TRUCK) === TRUCK_NO, 'the server knows the tow truck by another number'); ok(WIRE.indexOf(TAXI) === TAXI_NO, 'the server knows the taxi by another number'); ok(WIRE.indexOf(PATROL) === PATROL_NO, 'the server knows the patrol car by another number'); ok(campus.every((c, i) => WIRE[i] === c), 'the order of WIRE changed'); for (const c of new Set(campus.slice(0, 25))) ok(PA_PARKED.includes(c), `no ${c} parked`); for (const c of PA_DRIVING) ok(WIRE.includes(c), `${c} cannot be sent to other players`); ok(WIRE.slice(-PA_WIRE.length).join() === PA_WIRE.join(), 'the Port Angeles cars are not at the end of WIRE'); ok(WIRE.length < 256, 'more cars than fit in a byte');
}
export function logTrucksKeepToMainRoads() {
  const W = JSON.parse(fs.readFileSync('public/data-pa/nav.json', 'utf8')), E: Parameters<typeof kindOf>[0][] = W.car?.e ?? W.e; ok(E.length > 1000, 'no streets'); let main = 0; for (const e of E) { ok(hauls(e, 0) === (kindOf(e) === 0), 'a log truck on a side street'); if (kindOf(e) === 0) main++; ok(!hauls(e, LOGS), 'more than its share'); } ok(main > 50, 'no main roads');
}
/** From wherever a log truck starts it can drive on for good on main roads: every way it may take leads to another. */
export function logTrucksStayOnMainRoads() {
  const g = graph(JSON.parse(fs.readFileSync('public/data-pa/nav.json', 'utf8')).car), ok2 = haulRoads(g); let ways = 0, main = 0;
  g.e.forEach((e, i) => { if (kindOf(e) === 0) main += e.o ? 1 : 2; for (const d of [1, -1] as const) if (ok2(i, d)) { ways++; ok(kindOf(e) === 0, 'a side street'); ok(!(e.o && d < 0), 'against a one-way street'); const n = d > 0 ? e.b : e.a; ok(g.adj[n].some(j => j !== i && ok2(j, g.e[j].a === n ? 1 : -1)), 'nowhere to go on ' + e.n); } });
  ok(ways > main * .6, `only ${ways} of ${main} ways`); const at = (re: RegExp) => g.e.some((e, i) => re.test(e.n ?? '') && (ok2(i, 1) || ok2(i, -1))); ok(at(/Front Street/) && at(/1st Street/) && at(/Marine Drive/) && at(/Lincoln Street/), 'a main road without log trucks');
}
/** Every shape is whole (no broken numbers) and stays within its budget. */
export function shapesAreSound() {
  const see = (n: string, g: THREE.BufferGeometry, tris: number) => { for (const a of ['position', 'normal']) for (const v of g.attributes[a].array as Float32Array) if (!Number.isFinite(v)) throw new Error(`${n}: broken ${a}`); const t = (g.index?.count ?? g.attributes.position.count) / 3; ok(t > 20 && t <= tris, `${n}: ${t} triangles, budget ${tris}`); g.computeBoundingBox(); return g.boundingBox!.getSize(new THREE.Vector3()); };
  for (const k of Object.keys(KINDS) as Kind[]) { const K = KINDS[k], s = see(k, K.make().geo(), 1700); ok(s.z >= K.L * .95 && s.x >= K.B * .9 && s.x < K.B * 1.5, `${k} is ${s.x.toFixed(1)} by ${s.z.toFixed(1)} m`); see(k + ' far', K.far().geo(), 170); }
  ok(Math.abs(see('ferry', ferryGeo(), 12000).z - FERRY.L) < 4, 'the ferry has the wrong length'); see('log ship', logShip(), 30000); see('tanker', tanker(), 12000); see('tug', tug(), 8000); ok(Math.abs(see('log truck', logTruckGeo(), 9000).z - LOG.L) < .6, 'the log truck has the wrong length'); see('log truck far', logTruckGeo(false), 3500); ok(Math.abs(see('log trailer', logTrailerGeo(), 9000).z - TRAIL.L) < .3, 'the trailer has the wrong length'); see('log trailer far', logTrailerGeo(false), 3500);
}
/** Each gangway starts on land and ends on a float, and the level footbridges the map has in their place are left out of the world. */
export function gangwaysReachTheShore() {
  const D = 'public/data-pa/', m = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')), h = readGrid(fs.readFileSync(D + 'terrain.bin')), at = (x: number, z: number) => m.hmin + h[Math.floor((z - m.z0) / m.cell) * m.w + Math.floor((x - m.x0) / m.cell)] * m.hs, { floats } = layout();
  for (const [a, b] of GANGWAYS) { ok(at(...a) > m.lake + .8, `no shore at ${a}: ${at(...a).toFixed(1)} m`); ok(floats.some(f => { const dx = f.b[0] - f.a[0], dz = f.b[1] - f.a[1], l = Math.hypot(dx, dz), u = ((b[0] - f.a[0]) * dx + (b[1] - f.a[1]) * dz) / l; return u > -.5 && u < l + .5 && Math.abs((b[0] - f.a[0]) * dz - (b[1] - f.a[1]) * dx) / l < f.w / 2 + .1; }), `the gangway to ${b} ends in the water`); }
  let n = 0; for (const f of fs.readdirSync(D + 'c')) for (const d of JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')).d ?? []) if (isRamp(d)) n++; ok(n === 6, `${n} of the map's footbridges match, not 6`);
}
/** Every downloaded vehicle is there, rolls on two axles, has a plain shape for the distance and a credit in the game. */
export function downloadedVehiclesAreComplete() {
  const X = 'public/assets/models/x/', info = JSON.parse(fs.readFileSync(X + 'info.json', 'utf8')), credits = fs.readFileSync('public/assets/credits.json', 'utf8'), bake = JSON.parse(fs.readFileSync('tools/bake.json', 'utf8')), src = JSON.parse(fs.readFileSync('tools/models.json', 'utf8')) as { id: string; uid: string }[];
  for (const id of Object.keys(PA_MODELS)) { ok(fs.statSync(`${X}${id}.glb`).size < 300e3, `${id} is too big`); ok(info[id]?.ax?.length === 3 && info[id].ax[0] > info[id].ax[1], `${id} has no axles`); ok(bake[id].lod > 0, `${id} has no plain shape`); const m = src.find(q => q.id === (bake[id].src ?? id)); ok(!!m && credits.includes(m.uid), `${id} is not credited`); }
}
/** Every vehicle's lamps are lit by a rule about where they are (bakedMat in src/core/assets.ts). On the log truck only its lamps may be there, or its tyres and bumper glow at night. */
export function onlyLampsGlowOnTheLogTruck() {
  for (const near of [true, false]) for (const [what, g, want] of [['tractor', logTruckGeo(near), 2], ['trailer', logTrailerGeo(near), 1]] as const) {
    const p = g.getAttribute('position'), u = g.getAttribute('uv'); g.computeBoundingBox(); const half = (g.boundingBox!.max.z - g.boundingBox!.min.z) / 2, lit = new Set<string>(); ok(Math.abs(g.boundingBox!.max.z + g.boundingBox!.min.z) < .5, `the ${what} is not centred`);
    for (let i = 0; i < p.count; i += 3) { const [x, y, z] = [0, 1, 2].map(a => (p.getComponent(i, a) + p.getComponent(i + 1, a) + p.getComponent(i + 2, a)) / 3); if (Math.abs(z) > half - .26 && y > .5 && y < .86 && Math.abs(x) > .42) lit.add(u.getX(i).toFixed(3)); }
    ok(lit.size === want, `${lit.size} materials glow on the ${what}, not ${want} (${near ? 'near' : 'far'})`);
  }
}
/** A tractor that drives round a circle: the trailer stays on its hitch, its wheels run inside the tractor's, and it settles at one angle. */
export function theTrailerFollowsItsHitch() {
  const R = 14, t = behind(R, 0, 0, 0); let fold = 0, last = 9; for (let a = 0; a < 9; a += .004) { const x = R * Math.cos(a), z = R * Math.sin(a), yaw = Math.atan2(-Math.sin(a), Math.cos(a)); pull(t, x, z, yaw); const [hx, hz] = hitch(x, z, yaw); ok(Math.abs(Math.hypot(hx - t.x, hz - t.z) - TRAIL.base) < 1e-6, 'it came off the hitch'); last = fold; fold = Math.atan2(Math.sin(t.yaw - yaw), Math.cos(t.yaw - yaw)); }
  const [hx, hz] = hitch(R, 0, 0), want = Math.sqrt(hx * hx + hz * hz - TRAIL.base ** 2), got = Math.hypot(t.x, t.z); ok(Math.abs(got - want) < .05, `its wheels run at ${got} m, not ${want}`); ok(got < R - 1, 'it does not cut the corner'); ok(Math.abs(fold - last) < 1e-4 && Math.abs(fold) > .3 && Math.abs(fold) < 1, `folded ${fold}`);
  const m = middle(t); ok(Math.abs(Math.hypot(m.x - t.hx, m.z - t.hz) - TRAIL.pin) < 1e-6, 'its middle'); return `folds ${(Math.abs(fold) * 57.3).toFixed(0)}° on a ${R} m circle, wheels ${(R - got).toFixed(1)} m inside`;
}
/** Straight ahead it straightens out, and backing up with the smallest angle folds it, but never through the cab. */
export function theTrailerStraightensAndJackknifes() {
  const t = behind(0, 0, 0, .5); for (let z = 0; z < 60; z += .05) pull(t, 0, z, 0); ok(Math.abs(t.yaw) < .01 && Math.abs(t.x) < .05, `after 60 m it is at ${t.yaw}`);
  const b = behind(0, 0, 0, .03); let most = 0; for (let z = 0; z > -40; z -= .05) { pull(b, 0, z, 0); most = Math.max(most, Math.abs(b.yaw)); ok(Math.abs(b.yaw) <= FOLD + 1e-9, 'folded through the cab'); } ok(most > 1, `backing up only folded it ${most}`);
  const q = behind(0, 0, 0, 0); for (let i = 0; i < 200; i++) pull(q, 0, 0, i * .02); ok(Math.abs(Math.atan2(Math.sin(q.yaw - 3.98), Math.cos(q.yaw - 3.98))) <= FOLD + 1e-9, 'a tractor spinning on the spot'); // knocked round by a crash
}
