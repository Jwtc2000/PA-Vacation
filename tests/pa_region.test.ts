import fs from 'fs'; import { spawnSync } from 'child_process';
import { regionOf, regionSlot, slotOf } from '../src/core/region';
import { migrate } from '../src/core/state';
import { readGrid } from '../server/grid.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const PA = regionOf('pa'), UW = regionOf('uw');
function inside(x: number, z: number, p: [number, number][]) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }

/** The car service in Port Angeles goes to real places on the map, on dry land, beside a footpath (the drop-off snaps to one), starting at the start point. */
export function portAngelesStopsAreRealPlaces() {
  const S = PA.stops ?? [], m = JSON.parse(fs.readFileSync('public/data-pa/world.json', 'utf8')), h = readGrid(fs.readFileSync('public/data-pa/terrain.bin')), ped: number[] = JSON.parse(fs.readFileSync('public/data-pa/nav.json', 'utf8')).ped.n;
  const at = (x: number, z: number) => m.hmin + h[Math.round((z - m.z0) / m.cell) * m.w + Math.round((x - m.x0) / m.cell)] * m.hs;
  ok(S.length >= 5, `${S.length} stops`); ok(Math.hypot(S[0].x - PA.spawn[0], S[0].z - PA.spawn[1]) < 5 && /Gateway/.test(S[0].n), `first stop ${S[0].n} is not the start`);
  for (const s of S) {
    ok(inside(s.x, s.z, PA.zone), `${s.n} is outside the play area`); ok(at(s.x, s.z) > m.lake + .5, `${s.n} is in the water (${at(s.x, s.z).toFixed(1)} m)`);
    let d = 1e9; for (let i = 0; i < ped.length; i += 2) d = Math.min(d, Math.hypot(ped[i] - s.x, ped[i + 1] - s.z)); ok(d < 40, `${s.n} is ${d.toFixed(0)} m from a footpath`);
    if (s !== S[0]) { const q = m.places.find((p: { n: string; x: number; z: number }) => Math.hypot(p.x - s.x, p.z - s.z) < 5); ok(!!q, `${s.n} is not a place in world.json`); }
  }
  return S.map(s => s.n).join(', ');
}
/** The campus keeps its own list (STOPS in game.ts). */
export function campusHasNoRegionStops() { ok(!UW.stops, 'the campus should use STOPS'); }
/** Each region keeps its own save; the campus slot is the one saves have always used. */
export function saveSlotPerRegion() {
  ok(slotOf('uw') === 'me', `campus slot ${slotOf('uw')}`); ok(slotOf('pa') !== 'me' && slotOf('pa') !== slotOf('uw'), `pa slot ${slotOf('pa')}`);
  ok(regionSlot(slotOf('pa')) && !regionSlot('me') && !regionSlot('story1'), 'region slots are not told apart from campus ones');
  const s = migrate({ name: 'Ana', look: { shape: 'f0' }, slot: 'whatever' }); ok(s?.slot === 'me', `campus save went to ${s?.slot}`);
}
/** On the campus, switching off campus-only systems leaves everything as it was. */
export async function campusKeepsItsSystems() {
  const [{ offCampus }, { STOPS }, { CAST, DUCKS, PHOTO_SPOTS }, { APPS }, { Jobs }, { Races }] = await Promise.all([import('../src/regions/campus'), import('../src/game/game'), import('../src/game/data'), import('../src/ui/phone'), import('../src/game/jobs'), import('../src/game/race')]);
  const was = [STOPS.length, DUCKS.length, PHOTO_SPOTS.length, Object.keys(CAST).length], p = Jobs.prototype.prompts, t = Races.prototype.toggle; offCampus();
  ok(STOPS[0].n === 'Red Square' && was.join() === [STOPS.length, DUCKS.length, PHOTO_SPOTS.length, Object.keys(CAST).length].join() && was.every(n => n > 0), `lists changed: ${was} now ${[STOPS.length, DUCKS.length, PHOTO_SPOTS.length, Object.keys(CAST).length]}`);
  ok(!!APPS.jobs && Jobs.prototype.prompts === p && Races.prototype.toggle === t, 'campus systems were switched off');
}
/** Port Angeles, in a process of its own: no campus lists, prompts, marks or bell, its own stops and save slot (tests/pa_offcampus.mjs). */
export function portAngelesSwitchesOffCampusSystems() { const r = spawnSync(process.execPath, ['tests/pa_offcampus.mjs'], { encoding: 'utf8' }); ok(r.status === 0, (r.stdout + r.stderr).trim()); }

/** Leaving the map on the road to Hurricane Ridge puts you back on that road (src/game/edge.ts snaps to the nearest road when a straight line back toward town misses the winding band): so every point of the ridge road must be inside where players may go. */
export async function ridgeRoadIsInsideTheReach() {
  const { REACH } = await import('../src/regions/pa/reach'), w = JSON.parse(fs.readFileSync('public/data-pa/roads_wide.json', 'utf8')) as { e: [number, number, number[]][]; ridge: { e: number } }, R = REACH.pa; let n = 0;
  for (const [, , p] of w.e.slice(w.ridge.e)) for (let k = 0; k < p.length; k += 2) { ok(inside(p[k], p[k + 1], R), `ridge road point ${p[k]}, ${p[k + 1]} is outside the reach`); n++; }
  ok(n > 100, `${n} ridge road points`); return `${n} points`;
}

/** The map's search finds Port Angeles's school and college campuses by name (src/ui/map.ts searches world.json places outside the campus), so each must be a place inside the play area. */
export function schoolCampusesAreSearchablePlaces() {
  const m = JSON.parse(fs.readFileSync('public/data-pa/world.json', 'utf8')) as { places: { n: string; x: number; z: number }[] };
  for (const n of ['Peninsula College', 'Port Angeles High School', 'Stevens Middle School', 'Roosevelt Elementary School', 'Hamilton Elementary School']) { const p = m.places.find(q => q.n === n); ok(!!p, `${n} is not a place`); ok(inside(p!.x, p!.z, PA.zone), `${n} is outside the play area`); }
  return `${m.places.length} places`;
}

/** The return from the map's edge finds the ridge road from anywhere along it (src/game/edge.ts road()), not a spot in town: the playtest of 2026-12-21 left the road 9.6 km up and was sent to west town. */
export async function edgeReturnFindsTheRidgeRoad() {
  const { road } = await import('../src/game/edge'), { REACH } = await import('../src/regions/pa/reach'), nav = JSON.parse(fs.readFileSync('public/data-pa/nav.json', 'utf8')), w = JSON.parse(fs.readFileSync('public/data-pa/roads_wide.json', 'utf8'));
  const g = { n: [], adj: [], e: [...nav.car.e, ...w.e.map(([a, b, p]: [number, number, number[]]) => ({ a, b, p, l: 0, w: 7, c: 'pri' }))] }, R = REACH.pa; let n = 0;
  for (const [, , p] of w.e.slice(w.ridge.e)) for (let k = 0; k < p.length; k += 40) { const x = p[k] + 150, z = p[k + 1], [a, b] = road(x, z, g as never); ok(Math.hypot(a - x, b - z) <= 150.01, `from ${x}, ${z} the road was ${Math.hypot(a - x, b - z).toFixed(0)} m away at ${a.toFixed(0)}, ${b.toFixed(0)}`); ok(inside(a, b, R), `${a}, ${b} is outside the reach`); n++; }
  return `${n} points up the ridge`;
}
