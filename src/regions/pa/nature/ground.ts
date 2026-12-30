/** Where the hikes run. Plain data and arithmetic: the chunk worker paints the trails on the ground with it, the edge of the map opens along them, and trails.ts
 *  follows the walker. The lines are real ones from OpenStreetMap (routes.ts, made by tools/pa/make_trails.py). */
import type { RData } from '../../../world/types';
import { ROUTES } from './routes';

export interface Hike { id: string; n: string; /** One line about it. */ t: string; hard: 'Easy' | 'Moderate' | 'Hard'; /** What it is made of where the town map does not already show it: pavement or gravel. */ made?: 'A' | 'D'; /** The line, x and z in turn, and its length in metres. */ p: number[]; len: number; box: [number, number, number, number] }
const hike = (id: string, n: string, hard: Hike['hard'], t: string, made?: 'A' | 'D'): Hike => {
  const p = ROUTES[id], X = p.filter((_, i) => i % 2 === 0), Z = p.filter((_, i) => i % 2); let len = 0; for (let i = 2; i < p.length; i += 2) len += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return { id, n, t, hard, made, p, len, box: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)] };
};
export const HIKES: Hike[] = [
  hike('living', 'Living Forest Trail', 'Easy', 'A level loop under tall firs, right behind the visitor center in town.'),
  hike('creek', 'Peabody Creek Loop', 'Easy', 'Down to the creek and back up, five minutes from downtown and a world away.'),
  hike('shore', 'Waterfront Trail', 'Easy', 'From City Pier east along the harbor. Watch for seals and herons.'),
  hike('forest', 'Heart of the Forest Trail', 'Moderate', 'Old forest from Heart O’ the Hills to a quiet creek. Nothing to see but trees, which is the point.', 'D'),
  hike('cirque', 'Cirque Rim Trail', 'Easy', 'Along the edge of Hurricane Ridge, with the strait and the town far below.', 'A'),
  hike('high', 'High Ridge Trail', 'Easy', 'A short climb over the meadow to the best seats on the ridge.', 'D'),
  hike('hill', 'Hurricane Hill Trail', 'Moderate', 'From the end of the road to a summit in the middle of everything.', 'A'),
  hike('switch', 'Switchback Trail', 'Hard', 'Up, and up, and up, to Klahhane Ridge. It does not kid around.', 'D'),
];
/** How far off a trail people may stray where the map would otherwise end, in metres. */
export const STRAY = 90;
/** The nearest point of a line to x, z: how far away, where, and how far along. */
export function onto(p: number[], x: number, z: number) {
  let d = Infinity, X = p[0], Z = p[1], at = 0, s = 0; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (l * l || 1))), a = p[i] + dx * t, b = p[i + 1] + dz * t, q = Math.hypot(a - x, b - z); if (q < d) { d = q; X = a; Z = b; at = s + l * t; } s += l; }
  return { d, x: X, z: Z, at };
}
/** The nearest hike within r metres, and the nearest point on it. */
export function nearTrail(x: number, z: number, r: number) {
  let b: (ReturnType<typeof onto> & { h: Hike }) | null = null; for (const h of HIKES) { if (x < h.box[0] - r || z < h.box[1] - r || x > h.box[2] + r || z > h.box[3] + r) continue; const q = onto(h.p, x, z); if (q.d < r && q.d < (b?.d ?? Infinity)) b = { ...q, h }; } return b;
}
/** A point s metres along a line, and the way it runs there. */
export function along(p: number[], s: number) {
  for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz); if (s <= l || i + 5 >= p.length) { const t = Math.min(1, s / (l || 1)); return { x: p[i] + dx * t, z: p[i + 1] + dz * t, ux: dx / (l || 1), uz: dz / (l || 1) }; } s -= l; } return { x: p[0], z: p[1], ux: 0, uz: 1 };
}
/** Places along a hike, evenly spaced from the trailhead to the far end, where friends who walk it together wait for each other. */
export const rests = (id: string, n: number) => { const h = HIKES.find(q => q.id === id)!; return Array.from({ length: n }, (_, i) => { const q = along(h.p, h.len * i / (n - 1)); return { x: q.x, z: q.z }; }); };
/** The trails of one square of open country, to be painted on its ground. In town the map has them already. */
export function paths(cx: number, cz: number, CH = 128): RData[] {
  const x0 = cx * CH - 3, z0 = cz * CH - 3, x1 = x0 + CH + 6, z1 = z0 + CH + 6, out: RData[] = [];
  for (const h of HIKES) if (h.made && h.box[0] < x1 && h.box[2] > x0 && h.box[1] < z1 && h.box[3] > z0) for (let i = 0; i + 3 < h.p.length; i += 2) {
    const [ax, az, bx, bz] = h.p.slice(i, i + 4); if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(az, bz) < z0 || Math.min(az, bz) > z1) continue;
    const l = out[out.length - 1]; if (l && l.p[l.p.length - 2] === ax && l.p[l.p.length - 1] === az) l.p.push(bx, bz); else out.push({ k: h.made, c: 'pat', w: h.made === 'A' ? 2 : 1.5, p: [ax, az, bx, bz] });
  } return out;
}
export interface View { id: string; n: string; x: number; z: number; /** What to look at. */ to: [number, number]; t: string }
export const VIEWS: View[] = [
  { id: 'hook', n: 'The Olympics from the Spit', x: 150, z: -2590, to: [-2406, 13659], t: 'The town, and the whole range standing up behind it.' },
  { id: 'canada', n: 'The strait from the Spit', x: -1035, z: -2522, to: [5004, -33752], t: 'Victoria is straight ahead, about twenty miles off. That is another country.' },
  { id: 'harbor', n: 'The harbor and the Spit', x: 990, z: 157, to: [0, -2600], t: 'Three miles of sand spit, holding back a whole strait.' },
  { id: 'lookout', n: 'Lookout Rock', x: 4405, z: 11812, to: [9000, -4000], t: 'The valley of Morse Creek, all the way down to salt water.' },
  { id: 'rim', n: 'North from Cirque Rim', x: -5035, z: 16296, to: [58, -76], t: 'Ridge after ridge, then town, then salt water.' },
  { id: 'olympus', n: 'Mount Olympus', x: -4635, z: 16286, to: [-21166, 35079], t: 'The highest of them all, under its glaciers.' },
  { id: 'sunrise', n: 'Mount Angeles from High Ridge', x: -4650, z: 16240, to: [-2406, 13659], t: 'The big gray one that watches over town.' },
  { id: 'bailey', n: 'The Bailey Range', x: -7643, z: 14493, to: [-16318, 24985], t: 'A wall of peaks with no road anywhere in it.' },
  { id: 'summit', n: 'The strait from Hurricane Hill', x: -7378, z: 14229, to: [-9368, -3693], t: 'The Elwha running out to sea, and ships like crumbs.' },
  { id: 'klahhane', n: 'Hurricane Ridge from Klahhane', x: -2230, z: 13885, to: [-5000, 16400], t: 'You were down there an hour ago.' },
];
/** Beside a trail: so far along it, and so many metres off to one side. */
const beside = (id: string, k: number, off: number): [number, number] => { const h = HIKES.find(q => q.id === id)!, q = along(h.p, h.len * k); return [q.x - q.uz * off, q.z + q.ux * off]; };
/** Small clearings where forest birds feed (birds.ts), so that they can be seen from the trail. */
export const GLADES = { jay: beside('living', .45, 7), thrush: beside('creek', .5, 6), deep: beside('forest', .35, 7), owl: beside('creek', .75, 6), camp: beside('high', .3, 4), rim: beside('cirque', .5, 5), hill: beside('hill', .35, 6), high: beside('high', .7, 7), raven: beside('cirque', .2, 9), top: beside('hill', .8, 9) } satisfies Record<string, [number, number]>;
const OPEN = Object.values(GLADES);
/** No wild tree stands around a photo point or in front of it. In the real places they are kept cut, or never grew. */
export const cleared = (x: number, z: number) => OPEN.some(g => Math.hypot(x - g[0], z - g[1]) < 9) || VIEWS.some(v => { const dx = x - v.x, dz = z - v.z, d = Math.hypot(dx, dz); if (d > 140) return false; if (d < 11) return true; const l = Math.hypot(v.to[0] - v.x, v.to[1] - v.z), a = (dx * (v.to[0] - v.x) + dz * (v.to[1] - v.z)) / l, b = Math.abs(dx * (v.to[1] - v.z) - dz * (v.to[0] - v.x)) / l; return a > 0 && b < 9 + a * .32; });
