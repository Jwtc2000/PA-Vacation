import fs from 'fs';
import { HOME, regionOf, regionSlot, slotOf } from '../src/core/region';
import { REGIONS } from '../server/regions.js';
import { readGrid } from '../server/grid.js';
import { NAMES } from '../src/regions/edmonds/names';
import { boatGeo, boatSolids, CAR, half, PAX, SEATS, SUN } from '../src/regions/edmonds/boat';
import { BERTH, local, world } from '../src/regions/edmonds/dock';
import { clock12, next, sails, sister } from '../src/regions/edmonds/sailing';
import { PIER } from '../src/regions/edmonds/pier';
import { address } from '../src/regions/travel';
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
/** An address without a map opens Edmonds, and the campus and Port Angeles still open by name. */
export function theGameOpensInEdmonds() { ok(regionOf(HOME).id === 'edmonds', `opens ${HOME}`); for (const r of ['uw', 'pa']) ok(regionOf(r).id === r, r); }
/** Going between maps keeps the site's address, without a room code. */
export function tripAddress() { ok(address('pa', 'https://x.test/play/?region=edmonds#a') === 'https://x.test/play/?region=pa', address('pa', 'https://x.test/play/?region=edmonds#a')); ok(address('pa', 'https://x.test/ABCDEF') === 'https://x.test/?region=pa', address('pa', 'https://x.test/ABCDEF')); ok(address('uw', 'https://x.test/?region=pa') === 'https://x.test/?region=uw', 'campus'); }
/** Made-up names only: nothing in the ferry's words or on the Edmonds map is the real line, one of its boats or a shop by its real name. */
export function madeUpNames() {
  const real = /washington state ferr|wsdot|\bwsf\b|walla walla|spokane|puyallup|sounder|amtrak|bnsf|starbucks|arnies|anthony'?s/i; for (const v of Object.values(NAMES)) ok(!real.test(String(v)), `${v} is a real name`);
  for (const f of ['world.json', 'pois.json', 'registry.json']) { const m = fs.readFileSync(D + f, 'utf8').match(real); ok(!m, `${f} still says ${m?.[0]}`); }
}
