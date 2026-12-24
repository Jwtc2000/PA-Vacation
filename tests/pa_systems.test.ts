// Checks that the parts of Port Angeles written in different places agree: the server's rooms and the game's regions, the weather the
// game asks and the hosts the server lets the page reach, and the bus stops drawn on the map and the streets their buses drive.
import fs from 'fs';
import { REGIONS as GAME, regionOf } from '../src/core/region';
import { REGIONS as SERVER, DATA, WEATHER_HOSTS, cleanRegion } from '../server/regions.js';
import { livePlace, sharedSky } from '../src/regions/live';
import { busesAt, departures, pointAt, stopName, type TransitData } from '../src/regions/pa/transit';
import { readGrid } from '../server/grid.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const PA = regionOf('pa'), UW = regionOf('uw');

/** The server has a room list for every region the game can load, and each points at that region's own built map. */
export function serverRoomsMatchGameRegions() {
  ok(GAME.map(r => r.id).sort().join() === [...SERVER].sort().join(), `game ${GAME.map(r => r.id)} vs server ${SERVER}`);
  for (const r of GAME) { const d = DATA[r.id as keyof typeof DATA]; ok(`${d}/` === r.data, `${r.id}: server reads ${d}/, game ${r.data}`); for (const f of ['terrain.bin', 'world.json']) ok(fs.existsSync(`public/${d}/${f}`), `${r.id} has no public/${d}/${f}`); }
}
/** A room request for anything but a region of the game is Edmonds: no campus, no paths, no prototype keys, no other casing. */
export function unknownRegionsAreEdmonds() { for (const r of ['pa', 'edmonds']) ok(cleanRegion(r) === r, r); for (const r of ['uw', 'PA', ' pa', '../data-pa', '__proto__', 'constructor', '', null, undefined, 7, {}, ['pa']]) ok(cleanRegion(r) === 'edmonds', `"${String(r)}" became ${cleanRegion(r)}`); }
/** Every weather service live.ts calls is one the server's CSP lets the page reach. */
export function weatherHostsAreAllowed() {
  const hosts = [...new Set([...fs.readFileSync('src/regions/live.ts', 'utf8').matchAll(/https:\/\/[a-z0-9.-]+/g)].map(m => m[0]))];
  ok(hosts.length >= 2, `found ${hosts}`); for (const h of hosts) ok(WEATHER_HOSTS.includes(h), `${h} is not in the server's WEATHER_HOSTS`);
}
/** Real time and weather only where the region is real and the setting is on; the campus keeps its own day either way. */
export function liveOnlyInARealRegionWithTheSettingOn() {
  ok(livePlace(PA, true) === PA.live && livePlace(PA, false) === null && livePlace(UW, true) === null && livePlace(UW, false) === null, 'livePlace');
  ok(PA.live!.lat > 48.08 && PA.live!.lat < 48.16 && PA.live!.lon > -123.5 && PA.live!.lon < -123.38, `PA is at ${PA.live!.lat}, ${PA.live!.lon}`);
}
/** Going online or back to playing alone tells the sky to change once, not every frame. */
export function joiningAndLeavingChangesTheSkyOnce() { sharedSky(false); ok(sharedSky(true) && !sharedSky(true) && sharedSky(false) && !sharedSky(false), 'sharedSky'); }

const D: TransitData = JSON.parse(fs.readFileSync('public/data-pa/transit.json', 'utf8')), m = JSON.parse(fs.readFileSync('public/data-pa/world.json', 'utf8'));
const h = readGrid(fs.readFileSync('public/data-pa/terrain.bin')), ground = (x: number, z: number) => m.hmin + h[Math.round((z - m.z0) / m.cell) * m.w + Math.round((x - m.x0) / m.cell)] * m.hs;

/** Each stop flag stands where its buses stop: on dry land on the map (a few are past the edge of the play area, along the routes out of town), and within a few metres of the path every bus that serves it drives. */
export function stopFlagsStandBesideTheirBuses() {
  const used = new Set<number>(), far: string[] = [];
  for (const r of D.routes) for (const p of r.pats) for (const [i, s] of p.stops) { if (i < 0) continue; used.add(i); const q = pointAt(p, s), [, n, x, z] = D.stops[i]; if ((!q || Math.hypot(q.x - x, q.z - z) > 25)) far.push(`${r.n} ${n} ${q ? Math.hypot(q.x - x, q.z - z).toFixed(0) + ' m' : 'off the path'}`); }
  ok(!far.length, `stops away from their route: ${far.join('; ')}`);
  for (const i of used) { const [, n, x, z] = D.stops[i]; ok(x >= m.x0 && z >= m.z0 && x < m.x0 + m.w * m.cell && z < m.z0 + m.h * m.cell, `${n} is off the map`); ok(ground(x, z) > m.lake, `${n} is in the water`); }
  return `${used.size} stops`;
}
/** Every stop on the map has a readable name and is served by some route (no flags with nothing on their board but "No more buses"). */
export function everyStopHasANameAndABus() {
  const served = new Set(D.routes.flatMap(r => r.pats.flatMap(p => p.stops.slice(0, -1).map(([i]) => i))));
  for (let i = 0; i < D.stops.length; i++) { const n = stopName(D.stops[i][1]); ok(n.length > 2 && !/^[A-Z]{2,5}$/.test(n), `stop ${i} is called "${n}"`); }
  const none = D.stops.map((s, i) => [s[1], i] as const).filter(([, i]) => served.has(i) && !departures(D, i, Date.UTC(2027, 0, 13, 17), 1).length).map(([n]) => n);
  ok(!none.length, `no departures all day from ${none.join(', ')}`);
}
/** Route 26's short West Side trips start at Lauridsen & C, but the feed's path for them starts 137 m south at West 16th. fetch_transit.py draws
 *  the path back along Lauridsen and C Street to the stop, so the bus waits at its flag and then drives the street south, never cutting across a block. */
export function route26ShortTripsStartAtTheirFlag() {
  const C = D.stops.findIndex(s => s[1] === 'Lauridsen & C'), [, , x, z] = D.stops[C], r = D.routes.find(q => q.n === '26')!, p = r.pats.find(q => q.stops[0][0] === C)!;
  ok(!!p, 'no route 26 pattern starts at Lauridsen & C'); const q = pointAt(p, 0)!; ok(Math.hypot(q.x - x, q.z - z) < 15, `the path starts ${Math.hypot(q.x - x, q.z - z).toFixed(0)} m from the flag`);
  // along the lead-in to West 16th, the path never runs more than a street's half width off a road
  const segs: [number, number, number, number, number][] = []; for (const f of fs.readdirSync('public/data-pa/c')) for (const rd of JSON.parse(fs.readFileSync('public/data-pa/c/' + f, 'utf8')).r ?? [] as { c: string; w: number; p: number[] }[]) if (['pri', 'sec', 'ter', 'res', 'ser', 'tru'].includes(rd.c)) for (let i = 2; i < rd.p.length; i += 2) { const [ax, az, bx, bz] = rd.p.slice(i - 2, i + 2); if (Math.abs(ax - x) < 400 && Math.abs(az - z) < 400) segs.push([ax, az, bx, bz, rd.w]); }
  const off = (px: number, pz: number) => Math.min(...segs.map(([ax, az, bx, bz, w]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - ax - t * dx, pz - az - t * dz) - w / 2; }));
  const next = p.stops[1][1]; for (let s = 0; s <= next; s += 2) { const o = pointAt(p, s)!, d = off(o.x, o.z); ok(d < 1, `${s} m along, the path is ${d.toFixed(1)} m off the street`); }
  // the first such trip of a weekday: just before it leaves, the bus stands at the flag
  const tr = p.trips.filter(t => t[0].startsWith('Regular_service-Weekday')).sort((a, b) => a[1] - b[1])[0], at = (sec: number) => busesAt(D, Date.UTC(2027, 0, 13, 8) + sec * 1000).find(b => b.pat === p && b.key.endsWith(':' + p.trips.indexOf(tr)));
  const b0 = at(tr[1] - 5)!; ok(!!b0 && b0.s < 1 && Math.hypot(b0.x - x, b0.z - z) < 15, `waiting bus: ${b0 && [b0.s, Math.hypot(b0.x - x, b0.z - z).toFixed(0)]}`);
  return `waits ${Math.hypot(b0.x - x, b0.z - z).toFixed(0)} m from the flag`;
}
