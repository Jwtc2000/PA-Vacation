// Port Angeles's school and college grounds as place names (tools/regions/pa.json place_tags): the on-screen area, the GPS and the helper find them,
// and walking onto one for the first time is a "New place" (src/ui/ui.ts area(): the nearest place within 46 m names the spot, within 30 m it counts as found).
import { REACH } from '../src/regions/pa/reach';
import fs from 'fs';
import { regionOf } from '../src/core/region';
import { readGrid } from '../server/grid.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
type P = { n: string; x: number; z: number };
const PA = regionOf('pa'), m = JSON.parse(fs.readFileSync('public/data-pa/world.json', 'utf8')) as { places: P[]; x0: number; z0: number; w: number; cell: number; hmin: number; hs: number; lake: number }, P = m.places;
const h = readGrid(fs.readFileSync('public/data-pa/terrain.bin')), ground = (x: number, z: number) => m.hmin + h[Math.round((z - m.z0) / m.cell) * m.w + Math.round((x - m.x0) / m.cell)] * m.hs;
function inside(x: number, z: number, p: [number, number][]) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
/** What the on-screen area says at x, z, as ui.ts works it out from places (streets aside). */
const area = (x: number, z: number) => { let n = '', bd = 46; for (const p of P) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; n = p.n; } } return { n, d: bd }; };
/** The town's schools and its college, by their OpenStreetMap names. */
const SCHOOLS = ['Peninsula College', 'Port Angeles High School', 'Stevens Middle School', 'Hamilton Elementary School', 'Jefferson Elementary School', 'Franklin Elementary School', 'Roosevelt Elementary School', 'Queen of Angels School'];

/** Every school and the college is a place, exactly once (a ground mapped twice used to be listed twice). */
export function everySchoolIsOnePlace() { for (const s of SCHOOLS) { const n = P.filter(p => p.n === s).length; ok(n === 1, `${s} is listed ${n} times`); } return `${SCHOOLS.length} schools`; }
/** No name stands twice at one spot anywhere in the town. */
export function noPlaceIsListedTwice() { const k = P.map(p => `${p.n}|${p.x}|${p.z}`), d = k.filter((v, i) => k.indexOf(v) !== i); ok(!d.length, `listed twice: ${d.join('; ')}`); }
/** Each school's name point is on dry land inside the play area, so the GPS and the car service never send you into the harbour or off the map. */
export function schoolsAreOnDryLandInThePlayArea() { for (const s of SCHOOLS) { const p = P.find(q => q.n === s)!; ok(inside(p.x, p.z, PA.zone), `${s} is outside the play area`); ok(ground(p.x, p.z) > m.lake + .5, `${s} is in the water`); } }
/** Standing on a school's name point, the screen names that school and it counts as found: no other place is nearer. */
export function standingAtASchoolNamesIt() { for (const s of SCHOOLS) { const p = P.find(q => q.n === s)!; for (const [dx, dz] of [[0, 0], [20, 0], [0, -20], [-14, 14]]) { const a = area(p.x + dx, p.z + dz); ok(a.n === s && a.d < 30, `${dx},${dz} m from ${s} the screen says "${a.n}" (${a.d.toFixed(0)} m)`); } } }
/** Every place name the town has is somewhere a player can stand: inside the play area. */
export function placesAreInThePlayArea() { const out = P.filter(p => !inside(p.x, p.z, REACH.pa)).map(p => p.n); ok(!out.length, `outside the play area: ${out.join(', ')}`); return `${P.length} places`; }
