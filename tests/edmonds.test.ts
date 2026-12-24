import fs from 'fs';
import * as THREE from 'three';
import { G } from '../src/core/ctx';
import { landing, unstick } from '../src/regions/stand';
import { HOME, pageRegion, regionOf, regionSlot, slotOf } from '../src/core/region';
import { REGIONS } from '../server/regions.js';
import { readGrid } from '../server/grid.js';
import { NAMES } from '../src/regions/edmonds/names';
import { boatGeo, boatSolids, CAR, half, PAX, SEATS, SUN } from '../src/regions/edmonds/boat';
import { BERTH, local, world } from '../src/regions/edmonds/dock';
import { clock12, next, sails, sister } from '../src/regions/edmonds/sailing';
import { PIER } from '../src/regions/edmonds/pier';
import { address, good } from '../src/regions/travel';
import { FERRY } from '../server/ferry.js';
import { COLS, Jigsaw, PIECES, REST, ROWS } from '../server/jigsaw.js';
import { shuffle, tabs } from '../src/regions/edmonds/jigsaw';
import { CHAIRS } from '../src/regions/edmonds/lounge';
import { open, planned } from '../src/regions/trips';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const E = regionOf('edmonds'), D = 'public/' + E.data, json = (f: string) => JSON.parse(fs.readFileSync(D + f, 'utf8'));
function inside(x: number, z: number, p: [number, number][]) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }

/** The map exists, the server knows it, it keeps its own save, and you start on dry land inside it. */
export function edmondsIsARegion() {
  ok(E.id === 'edmonds', `asked for edmonds, got ${E.id}`); ok(REGIONS.includes('edmonds'), 'the server does not know it'); ok(regionSlot(slotOf('edmonds')) && slotOf('edmonds') !== slotOf('pa'), 'its save slot is shared');
  const m = json('world.json'), h = readGrid(fs.readFileSync(D + 'terrain.bin')), at = (x: number, z: number) => m.hmin + h[Math.round((z - m.z0) / m.cell) * m.w + Math.round((x - m.x0) / m.cell)] * m.hs;
  ok(at(E.spawn[0], E.spawn[1]) > m.lake + .5, 'you start in the water'); ok(inside(E.spawn[0], E.spawn[1], E.zone), 'you start outside the play area');
  const [x, z] = world(BERTH.s, BERTH.t); ok(at(x, z) < m.lake - 1.5, `only ${(m.lake - at(x, z)).toFixed(1)} m of water under the ferry`);
  ok(at(...PIER.line[2]) < m.lake - 1, 'the fishing pier ends on land');
  for (const s of E.stops ?? []) ok(inside(s.x, s.z, E.zone) && at(s.x, s.z) > m.lake + .3, `${s.n} is in the water or outside`);
}
/** Dock coordinates and map coordinates turn into each other. */
export function dockFrameRoundTrip() { for (const [s, t] of [[-188, 52], [60, 59], [0, 0]]) { const [x, z] = world(s, t), [a, b] = local(x, z); ok(Math.hypot(a - s, b - t) < .001, `${s},${t} came back as ${a},${b}`); } }
/** The timetable: a first and last boat, the odd ones only on their days, and tomorrow's after the last. */
export function sailingTimes() {
  ok(clock12(5 * 3600 + 35 * 60) === '5:35 AM' && clock12(86400 + 60) === '12:01 AM' && clock12(43200) === '12:00 PM', 'clock words'); const mon = sails('edmonds', 0), sun = sails('edmonds', 6);
  ok(clock12(mon[0]) === '5:35 AM' && clock12(sun[0]) === '7:10 AM', 'first boats'); ok(mon.every((t, i) => !i || t > mon[i - 1]), 'out of order'); const n = next(23.9 * 3600, 6, 3); ok(n.length === 3 && n.every(t => t > 86400) && clock12(n[0]) === '5:35 AM', `after Sunday's last boat comes ${n.map(clock12)}`);
  let away = 0; for (let t = 0; t < 86400; t += 60) { const s = sister(t, 2); if (!s) continue; away++; ok(Math.abs(s.x) < 9000 && Number.isFinite(s.yaw), 'lost at sea'); const [ds] = local(s.x, s.z); ok(ds < -380, `the second boat is ${ds.toFixed(0)} m from the ramp's end, on top of the first`); } ok(away > 600, `the second boat sails only ${away} minutes a day`);
}
/** The ferry's size, its decks, and a floor under every seat. */
export function ferryIsSolid() {
  const g = boatGeo(); g.computeBoundingBox(); const b = g.boundingBox!; ok(Math.abs(b.max.z - b.min.z - 134.1) < 3 && Math.abs(half(0) * 2 - 26.5) < .5, `${(b.max.z - b.min.z).toFixed(1)} m long, ${(half(0) * 2).toFixed(1)} m wide`);
  const S = boatSolids(), floor = (x: number, z: number, y: number) => S.some(s => !s.yaw && !s.pitch && Math.abs(x - s.p[0]) <= s.h[0] && Math.abs(z - s.p[2]) <= s.h[2] && Math.abs(s.p[1] + s.h[1] - y) < .02);
  for (const s of SEATS) ok(floor(s.x, s.z, PAX), `no floor under the seat at ${s.x},${s.z}`); for (let z = -45; z <= 45; z += 5) { ok(floor(0, z, CAR), `a hole in the car deck at ${z}`); ok(floor(11, z, SUN), `a hole in the sun deck at ${z}`); }
  for (const s of S) ok([...s.p, ...s.h].every(Number.isFinite) && s.h.every(v => v > 0), 'a broken solid'); return `${g.attributes.position.count / 3} triangles`;
}
/** An address without a map opens Edmonds, and so does the original's campus, which is not in this game. Port Angeles opens by name. */
export function theGameOpensInEdmonds() { ok(regionOf(HOME).id === 'edmonds', `opens ${HOME}`); for (const [q, id] of [['', 'edmonds'], ['?region=pa', 'pa'], ['?region=edmonds&x=1', 'edmonds'], ['?region=uw', 'edmonds'], ['?region=nowhere', 'edmonds']]) ok(pageRegion(q).id === id, `${q} opens ${pageRegion(q).id}`); }
/** Going between maps keeps the site's address, without a room code. */
export function tripAddress() { ok(address('pa', 'https://x.test/play/?region=edmonds#a') === 'https://x.test/play/?region=pa', address('pa', 'https://x.test/play/?region=edmonds#a')); ok(address('pa', 'https://x.test/ABCDEF') === 'https://x.test/?region=pa', address('pa', 'https://x.test/ABCDEF')); }
/** A trip survives the page reloading while the new map loads, but neither for ever nor for long. */
export function tripTries() { const t = 1e6; ok(good(t, 0, t + 1000) && good(t, 1, t + 60e3) && good(t, 2, t + 120e3), 'a reload loses the trip'); ok(!good(t, 3, t + 1000), 'it never gives up'); ok(!good(t, 0, t + 6 * 60e3), 'an old trip still counts'); }
/** Made-up names only: nothing in the ferry's words or on the Edmonds map is the real line, one of its boats or a shop by its real name. */
export function madeUpNames() {
  const real = /washington state ferr|wsdot|\bwsf\b|walla walla|spokane|puyallup|sounder|amtrak|bnsf|starbucks|arnies|anthony'?s/i; for (const v of Object.values(NAMES)) ok(!real.test(String(v)), `${v} is a real name`);
  for (const f of ['world.json', 'pois.json', 'registry.json']) { const m = fs.readFileSync(D + f, 'utf8').match(real); ok(!m, `${f} still says ${m?.[0]}`); }
}
/** The server and the game agree where the boat lies, and the walkway and the whole boat count as near it. */
export function sharedFerryIsWhereTheBoatIs() { const [x, z] = world(BERTH.s, BERTH.t); ok(Math.hypot(x - FERRY.BERTH[0], z - FERRY.BERTH[1]) < .1, `the boat is at ${x.toFixed(2)}, ${z.toFixed(2)}`); ok(FERRY.NEAR > 67.05 && FERRY.GAP > 70000, 'too tight'); }
/** Every piece has one place in the tray, straight sides only at the edge, and a tab for every hole. */
export function jigsawFitsTogether() {
  for (let n = 0; n < 40; n++) { ok(new Set(shuffle(n)).size === PIECES, `puzzle ${n} loses a piece`); for (let i = 0; i < PIECES; i++) { const [t, r, b, l] = tabs(n, i), x = i % COLS, y = Math.floor(i / COLS); ok(!t === !y && !l === !x && !r === (x === COLS - 1) && !b === (y === ROWS - 1), `piece ${i} has the wrong straight sides`); if (r) ok(r === -tabs(n, i + 1)[3], `piece ${i} does not fit the next one`); if (b) ok(b === -tabs(n, i + COLS)[0], `piece ${i} does not fit the one below`); } }
}
/** Pieces go in once, helpers are counted, and a new puzzle follows a finished one. */
export function jigsawKeepsCount() { const j = new Jigsaw(3); ok(j.put('a', 'Ann', 0, 1) && !j.put('b', 'Ben', 0, 1) && !j.put('b', 'Ben', PIECES, 1) && !j.put('b', 'Ben', 1.5, 1), 'a bad piece went in'); for (let i = 1; i < PIECES; i++) ok(j.put('b', 'Ben', i, 100), `piece ${i}`); const s = j.state(); ok(s.full === 100 && s.by.a[1] === 1 && s.by.b[1] === PIECES - 1, 'the count is off'); ok(!j.tick(99 + REST) && j.tick(100 + REST) && j.n === 4 && !j.state().on.length, 'no next puzzle'); }
/** Four chairs at the lounge table, and only trips with a map can be sailed to. */
export function loungeAndTrips() { ok(CHAIRS.length === 4 && CHAIRS.every(i => Math.abs(SEATS[i].z - 45) < 1.3), 'chairs'); for (const t of open()) ok(regionOf(t.region).id === t.region, `${t.n} has no map`); ok(planned().length >= 2 && planned().every(t => !t.region), 'planned trips'); }
/** No two differently coloured faces of the ferry lie in one plane: they would flicker through each other, as the passenger floor and the corner decks did. Faces that look down are left out. */
export function noFlickeringFloors() {
  const g = boatGeo(), P = g.attributes.position, C = g.attributes.color, by = new Map<string, { a: THREE.Vector3[]; n: THREE.Vector3; d: number; c: string }[]>();
  for (let i = 0; i < P.count; i += 3) { const a = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(P, i + j)), n = a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0])); if (n.length() < 2e-4) continue; n.normalize(); if (n.y < -.9) continue; const k = n.toArray().map(v => Math.round(v * 50)).join(), t = { a, n, d: n.dot(a[0]), c: [C.getX(i), C.getY(i), C.getZ(i)].map(v => v.toFixed(2)).join() }; by.get(k)?.push(t) ?? by.set(k, [t]); }
  let area = 0, where = ''; for (const L of by.values()) { L.sort((p, q) => p.d - q.d); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length && L[j].d - L[i].d < .0025; j++) {
    const A = L[i], B = L[j]; if (A.c === B.c || A.n.dot(B.n) < .9998) continue; const u = A.a[1].clone().sub(A.a[0]).normalize(), v = A.n.clone().cross(u), flat = (q: THREE.Vector3): [number, number] => [u.dot(q), v.dot(q)], Q = A.a.map(flat); let p = B.a.map(flat);
    for (let e = 0; e < 3; e++) { const [x0, y0] = Q[e], [x1, y1] = Q[(e + 1) % 3], side = (q: [number, number]) => (x1 - x0) * (q[1] - y0) - (y1 - y0) * (q[0] - x0), r: [number, number][] = []; p.forEach((q, k) => { const w = p[(k + 1) % p.length], s = side(q), t = side(w); if (s >= 0) r.push(q); if (s * t < 0) { const f = s / (s - t); r.push([q[0] + (w[0] - q[0]) * f, q[1] + (w[1] - q[1]) * f]); } }); p = r; }
    const s = Math.abs(p.reduce((m, q, k) => { const w = p[(k + 1) % p.length]; return m + q[0] * w[1] - w[0] * q[1]; }, 0)) / 2; if (s > .02) { area += s; where ||= A.a[0].toArray().map(v => v.toFixed(1)).join(); }
  } } ok(area === 0, `${area.toFixed(2)} square metres of faces in the same place, first near ${where}`);
}
/** Whoever is put down on the dock lands on it, not at the height of the ground under it, and someone sunk into a floor is lifted out. */
export function landsOnTheFloor() {
  const w = G.world, p = G.player, at = { x: 0, y: 3.4, z: 0 }; let up = NaN; try {
    G.world = { T: { at: () => 3.8 }, meta: { lake: 1.3 } } as never; G.player = { p: at, floor: (_x: number, y: number, _z: number, d: number) => y >= 4.6 && y - d <= 4.6 ? 4.6 : 3.8, teleport: (_x: number, y: number) => { up = y; } } as never;
    ok(Math.abs(landing(0, 0) - 4.7) < .01, `a new arrival lands at ${landing(0, 0)}`); ok(Math.abs(landing(0, 0, 4.6) - 4.7) < .01 && Math.abs(landing(0, 0, -20) - 4.7) < .01, 'a saved height is misread'); unstick(1); ok(Math.abs(up - 4.62) < .01, `stuck: lifted to ${up}`); up = NaN; at.y = 4.6; unstick(1); ok(Number.isNaN(up), 'someone standing on the floor was moved');
  } finally { G.world = w; G.player = p; }
}
