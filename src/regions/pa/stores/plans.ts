/** Where the stores you can walk into are: which building of the map, which of its walls has the door, and the room behind it. Everything here is plain numbers,
 *  since the chunk workers use it too (they cut the doorway out of the wall) and the game levels the ground under each floor before anything is drawn.
 *  Each is a real store's building; its name is not (names.ts). */
import type { Terrain, WorldMeta } from '../../../world/types';
import type { Geo, Col } from '../../../world/geo';
import type { StoreId } from './names';
import { LOTS, place, SHELLS, WAYS } from '../landmarks/lots';
import { ENTRY, floorOf, place as spot, SHELL, TEMPLE } from '../temple_lot';
import { FUEL, fuelId } from './fuel';

export interface Plan {
  id: StoreId; /** The building's number in the map data. */ b: number;
  /** The wall with the door: its two corners as in the map data, and how far along it from the first corner the middle of the door is. */ wall: [number, number, number, number]; at: number;
  /** The room, in metres from the door: to the left and right of someone walking in, and how deep it is. */ left: number; right: number; deep: number;
  /** Width of the opening. */ door: number; /** Highest the ceiling may be. */ high: number;
  /** Colours of the front and the sign. */ paint: string; ink: string;
  /** What this building's sign is called in the map data, where it stands for this store and takes its new name. */ was?: string;
  /** How far past the opening the shopfronts painted on the wall make way for it, where 3 m is not enough. */ clear?: number;
  /** Corners of the box above that are not part of the room: u from and to, v from and to. */ out?: [number, number, number, number][];
  /** The building has a doorway of its own here (a landmark, the movie house), so only the doors are hung in it. */ bare?: boolean; /** Height of the opening, where it is not up to the ceiling. */ head?: number;
  /** A lit sign that hangs out over the sidewalk: how far to the right of the door, how high its foot is, how wide, high and thick it is. */ blade?: [number, number, number, number, number];
  /** The walls of a hand-made landmark, which stands in for the map's building. */ shell?: number[];
  /** The floor lies this high instead of level with the ground at the door, which stays as it is under it. */ floor?: (T: Terrain) => number;
  /** How far round the room the ground is brought down to the floor, where the usual 4.3 m would dig a pit into the slope next door. */ reach?: number;
  /** Real windows: the wall each is in (its two corners as in the map data), from where to where along it, and from which to which height over the floor. */ views?: { wall: [number, number, number, number]; s: number; e: number; lo: number; hi: number }[];
  /** Other ways out: open holes down to the floor, in the wall given, from where to where along it, and how high. */ outs?: { wall: [number, number, number, number]; s: number; e: number; hi: number }[];
  /** Other buildings of the map the room runs on into: the walls between them are open inside. */ through?: number[];
  /** An open archway with no doors or glass in it: how high its arch is, and the colour of the wall round it; where there are several arches side by side, from where to where each goes. */ arch?: [rise: number, tint: string, spans?: [number, number][]];
}
/** The corner block that stood at Front and Laurel until 2019 (tools/pa/old_corner.py): the walls of the hotel and of the garage beside it that have windows. */
const FRONT: Plan['wall'] = [-127.4, -182.1, -114.14, -173.87], LAUREL: Plan['wall'] = [-109.89, -210.31, -127.4, -182.1], YARD: Plan['wall'] = [-109.89, -210.31, -96.64, -202.08], TILED: Plan['wall'] = [-109.22, -170.82, -94.69, -161.8], DOUGH: Plan['wall'] = [-114.14, -173.87, -109.22, -170.82];
const views = (wall: Plan['wall'], lo: number, hi: number, ...at: [number, number][]) => at.map(([s, e]) => ({ wall, s, e, lo, hi }));
/** The wall and door of a landmark's way in, and the landmark's outline, in game metres. */
const way = (k: keyof typeof WAYS): Pick<Plan, 'b' | 'wall' | 'at' | 'door' | 'head' | 'bare' | 'shell'> => { const l = LOTS[k], w = WAYS[k], s = k === 'library' ? -1 : 1, [a, b] = [-3, 3].map(e => place(l, w.x + e * s, w.z)); return { b: l.id, wall: [a[0], a[1], b[0], b[1]], at: 3, door: w.half * 2, head: w.top, bare: true, shell: SHELLS[k].flatMap(([x, z]) => place(l, x, z)) }; };
export const PLANS: Plan[] = [
  { id: 'grocery', b: 74, wall: [-318.2, 236.85, -355.58, 213.6], at: 20.3, left: 19, right: 21, deep: 34, door: 6, high: 4.6, paint: '#a8322c', ink: '#ffffff' },
  { id: 'natural', b: 22, wall: [-384.04, -130.2, -367.12, -158.05], at: 16, left: 15, right: 15.5, deep: 24, door: 5, high: 4.4, paint: '#4d6b3c', ink: '#f6edcf', was: 'Ridge Market', clear: 5.5 },
  { id: 'general', b: 107, wall: [450.9, 391.89, 510.9, 428.38], at: 35, left: 20, right: 20, deep: 30, door: 5.4, high: 4.4, paint: '#2d5b7c', ink: '#ffd95e', was: 'Otter Department Store' },
  { id: 'hardware', b: 1310, wall: [2048.47, 1141.2, 2079.22, 1149.17], at: 15.9, left: 15, right: 14.3, deep: 23, door: 5, high: 4.8, paint: '#c2571f', ink: '#fff6e0', was: 'Anchor Hardware' },
  { id: 'drugs', b: 1001, wall: [1053.59, 579.12, 1026.47, 562.45], at: 15, left: 14, right: 16, deep: 26, door: 5, high: 4, paint: '#2e7f86', ink: '#ffffff', was: 'Aisle Nine Drugs', clear: 5.5 },
  { id: 'bigbox', b: 1369, wall: [2338.56, 1407.93, 2139.66, 1405.01], at: 102, left: 29, right: 29, deep: 38, door: 6.4, high: 5.4, paint: '#28409a', ink: '#ffffff' },
  { id: 'tools', b: 1369, wall: [2338.56, 1407.93, 2139.66, 1405.01], at: 28.7, left: 12, right: 12, deep: 24, door: 5, high: 4.8, paint: '#22262b', ink: '#ffb02e', was: 'Alder Yarn & Fabric' },
  { id: 'cafe', b: 498, wall: [-244.03, -90.26, -283.85, -114.65], at: 40.4, left: 6, right: 5.4, deep: 11, door: 3.6, high: 3.7, paint: '#33475c', ink: '#f2e3c2', was: 'Cormorant Espresso' },
  { id: 'diner', b: 423, wall: [-37.68, -96.85, -50.24, -104.46], at: 7.3, left: 6.9, right: 6.9, deep: 16, door: 3.6, high: 3.6, paint: '#1f6c7a', ink: '#ffe9b8', was: 'Rain Barrel Diner', clear: 5.5 },
  { id: 'theater', b: 246, wall: [-97.15, .63, -108.81, -6.68], at: 6.88, left: 6.4, right: 6.4, deep: 37, door: 3.6, high: 5.6, paint: '#2e487a', ink: '#ffffff', out: [[4.1, 6.4, 9.4, 37]], bare: true, head: 2.35, reach: 2.8 },
  { id: 'grocery2', b: 9000197, wall: [3759.71, 1418.07, 3773.19, 1418.37], at: 6.74, left: 23, right: 12.2, deep: 42, door: 6, high: 5, paint: '#1f6a54', ink: '#ffffff', was: 'Probablysafe', out: [[-23, -6.5, 0, 3.6], [6.5, 12.2, 0, .9]] },
  // the bars. The night club's room is the size its owners gave a newspaper, 2,900 square feet with the pool room at the back; the other two are as wide as their fronts on Lincoln Street
  { id: 'nightbar', b: 247, wall: [-457.84, -250.92, -444.95, -242.73], at: 2.95, left: 2.46, right: 11.8, deep: 19.5, out: [[-2.46, 1.2, 14.1, 19.5], [7.4, 11.8, 14.1, 19.5]], door: 1.9, high: 3.5, paint: '#1f4157', ink: '#ffb3e6', was: 'Tidewater Diner', bare: true, head: 2.3, reach: 2.8, blade: [1.35, 2.55, 1.1, .7, .08] },
  { id: 'tavern', b: 231, wall: [-47.22, -52.66, -24.96, -89.13], at: 23.03, left: 4.4, right: 3.3, deep: 12.8, door: 1.9, high: 3.2, paint: '#23453c', ink: '#ffe08a', was: "Sou'wester Pub", bare: true, head: 2.3, reach: 2.8, blade: [-1.76, 3.42, 1.08, 2.16, .16] },
  { id: 'taproom', b: 268, wall: [-132.64, 86.06, -109.97, 50.18], at: 4.8, left: 2.6, right: 7.4, deep: 14.5, door: 1.9, high: 3.4, paint: '#7d3727', ink: '#bfe8ff', was: 'Ferry Dock Lounge', bare: true, head: 2.3, reach: 4.2, blade: [1.2, 2.16, .92, 1.42, .52] },
  // the ballroom of the Masonic Temple: 78 by 73 feet, with a lobby 40 feet wide before it and a stage 39 feet wide behind it (National Register form 89000400)
  { id: 'temple', b: TEMPLE.id, wall: [...spot(-3, 0), ...spot(3, 0)], at: 3, door: ENTRY.half * 2, head: ENTRY.top, bare: true, shell: SHELL.flatMap(([x, z]) => spot(x, z)), floor: floorOf, left: 12.2, right: 12.2, deep: 30, high: 4.4, paint: '#1f3c94', ink: '#e8edf4', out: [[-12.2, -6.5, 0, 4.3], [6.5, 12.2, 0, 4.3], [-12.2, -6.95, 25.8, 30], [6.95, 12.2, 25.8, 30]] },
  { id: 'library', ...way('library'), left: 17.8, right: 9.2, deep: 34, high: 3.7, paint: '#2f4a4b', ink: '#dfe0da', out: [[-17.8, -3.6, 0, 5.4], [3.6, 9.2, 0, 5.4]] },
  { id: 'sealife', ...way('sealife'), left: 23.2, right: 7.4, deep: 11.5, high: 3.15, paint: '#24494d', ink: '#d9b25a', out: [[-23.2, -14.5, 0, 5.3], [1.5, 7.4, 5.3, 11.5], [-1.9, 1.5, 8.4, 11.5]] },
  // the corner restaurant under the old hotel, and the old garage next door. The hotel's street door and stairs take the corner cut out of the restaurant
  { id: 'corner', b: 2019101, wall: FRONT, at: 3.92, left: 3.62, right: 11.38, deep: 32.9, out: [[9.28, 11.38, 0, 7.5]], door: 1.8, high: 3.3, paint: '#3c6763', ink: '#e6e2d8', bare: true, head: 2.25, reach: 2.8, clear: .1, views: [...views(FRONT, .6, 2.55, [.94, 2.89], [4.9, 6.17], [7.15, 8.55], [9.5, 12.8]), ...views(LAUREL, .8, 2.7, [28.1, 29.6], [30.8, 32.3]), ...views(LAUREL, 2.6, 3.2, [17.15, 21.48])], outs: [{ wall: LAUREL, s: .17, e: 1.15, hi: 2.55 }, { wall: YARD, s: .1, e: 1.5, hi: 2.55 }] /* the covered corner at the top of the back ramp (backramp.ts) */ },
  { id: 'rental', b: 2019102, through: [2019112, 2019122], wall: TILED, at: 8.25, left: 13.75, right: 8.55, deep: 42.9, out: [[-13.75, -7.95, 0, 6.5]], door: 15.5, high: 4.45, paint: '#4c382c', ink: '#f2e3c2', bare: true, arch: [.75, '#4c382c', [[-7.75, -1.35], [.65, 7.75]]], head: 4, reach: 2.8, clear: .1 },
  { id: 'donuts', b: 2019132, wall: DOUGH, at: 3.55, left: 3.25, right: 1.95, deep: 5.9, door: 1.8, high: 3.4, paint: '#c3282c', ink: '#f6e7a8', bare: true, head: 2.25, reach: 1.6, clear: .1, views: views(DOUGH, .97, 3.1, [1.02, 2.6]) },
  // the shop at each fuel station (fuel.ts)
  ...FUEL.map((f, i): Plan => ({ id: fuelId(i), ...f, door: 2.2, high: 3.2, paint: '#2f5d50', ink: '#ffe9a8', bare: true, head: 2.3, reach: 2.8 })),
];
/** Thickness of the front wall: the room's own front wall stands this far in. */
export const SKIN = .3;

/** A store's own directions: u to the right of someone walking in, v into the building, both from the middle of the doorway. */
export interface Frame { x: number; z: number; ux: number; uz: number; vx: number; vz: number }
export function frame(p: Plan): Frame { const [ax, az, bx, bz] = p.wall, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; return { x: ax + ux * p.at, z: az + uz * p.at, ux, uz, vx: uz, vz: -ux }; }
export const toWorld = (f: Frame, u: number, v: number): [number, number] => [f.x + f.ux * u + f.vx * v, f.z + f.uz * u + f.vz * v];
export const toLocal = (f: Frame, x: number, z: number): [number, number] => { const dx = x - f.x, dz = z - f.z; return [dx * f.ux + dz * f.uz, dx * f.vx + dz * f.vz]; };
/** Yaw (0 looks along +z) of somebody who looks along (u, v). */
export const yawOf = (f: Frame, u: number, v: number) => Math.atan2(f.ux * u + f.vx * v, f.uz * u + f.vz * v);
/** Metres inside the room's outline, negative outside. */
export const within = (p: Plan, u: number, v: number) => Math.min(u + p.left, p.right - u, v, p.deep - v, ...(p.out ?? []).map(([a, b, c, d]) => Math.max(a - u, u - b, c - v, v - d)));
/** The room cut into strips from the door to the back, each as wide as the room is there. */
export function strips(p: Plan): { a: number; b: number; v0: number; v1: number }[] { const c = [...new Set([0, p.deep, ...(p.out ?? []).flatMap(o => [o[2], o[3]])])].sort((x, y) => x - y); return c.slice(1).map((v1, i) => { const v0 = c[i], m = (v0 + v1) / 2, h = (p.out ?? []).filter(o => o[2] < m && o[3] > m); let a = -p.left, b = p.right; for (const _ of h) for (const o of h) { if (o[0] <= a && o[1] > a) a = o[1]; if (o[1] >= b && o[0] < b) b = o[0]; } return { a, b, v0, v1 }; }); }
/** The room's walls: which way each looks (0 toward the door, 1 right, 2 away from it, 3 left), where it stands and from where to where it runs. The one with the door is whole here. */
export function roomWalls(p: Plan): { r: 0 | 1 | 2 | 3; at: number; a: number; b: number }[] {
  const O = p.out ?? [], L: { r: 0 | 1 | 2 | 3; at: number; a: number; b: number }[] = [{ r: 0, at: p.deep, a: -p.left, b: p.right }, { r: 1, at: -p.left, a: 0, b: p.deep }, { r: 3, at: p.right, a: 0, b: p.deep }, { r: 2, at: 0, a: -p.left, b: p.right }];
  for (const [a, b, c, d] of O) { if (c > 0) L.push({ r: 0, at: c, a, b }); if (d < p.deep) L.push({ r: 2, at: d, a, b }); if (a > -p.left) L.push({ r: 3, at: a, a: c, b: d }); if (b < p.right) L.push({ r: 1, at: b, a: c, b: d }); }
  return L.flatMap(w => { let s = [[w.a, w.b]]; const in_ = w.at + (w.r === 1 || w.r === 2 ? .01 : -.01); for (const [a, b, c, d] of O) { const [x0, x1, y0, y1] = w.r % 2 ? [a, b, c, d] : [c, d, a, b]; if (in_ > x0 && in_ < x1) s = s.flatMap(([e, f]) => [[e, Math.min(f, y0)], [Math.max(e, y1), f]]).filter(([e, f]) => f - e > .01); } return s.map(([a, b]) => ({ ...w, a, b })); });
}
/** Height of the opening under a ceiling this far above the floor. */
export const doorH = (ceil: number, p?: Plan) => p?.head ?? Math.min(2.9, ceil - .4);

/** Levels the ground under every store to the height of its doorstep, in the height grid itself, so the drawn ground, the ground people stand on and the crowd all agree.
 *  Ground outside the building is only ever lowered, and only right beside the room. Notes the floor heights in the map's details, which the workers get. */
export function levelStores(T: Terrain, feet: Map<number, number[]>) {
  const m = T.m, c = m.cell, tiled = PLANS.map(p => { const { x, z } = frame(p); return Math.min(x - m.x0, m.x0 + m.w * c - x, z - m.z0, m.z0 + m.h * c - z) < 90; }), step = PLANS.map((p, k) => { const f = frame(p), y = T.at(f.x - f.vx * 1.2, f.z - f.vz * 1.2); return tiled[k] ? (y - m.hmin) / m.hs : Math.round((y - m.hmin) / m.hs); }), floors = step.map((h, k) => PLANS[k].floor?.(T) ?? m.hmin + m.hs * h);
  PLANS.forEach((p, k) => {
    if (p.floor) return; const f = frame(p), feetOf = p.shell ? [p.shell] : [p.b, ...(p.through ?? [])].flatMap(b => feet.get(b) ? [feet.get(b)!] : []), REACH = p.reach ?? 4.3, h = step[k], q = [[-p.left, 0], [p.right, 0], [p.right, p.deep], [-p.left, p.deep]].map(([u, v]) => toWorld(f, u, v)), xs = q.map(e => e[0]), zs = q.map(e => e[1]);
    if (tiled[k]) return T.p?.level([Math.min(...xs) - 6, Math.min(...zs) - 6, Math.max(...xs) + 6, Math.max(...zs) + 6], (x, z, y) => { const [u, v] = toLocal(f, x, z); return within(p, u, v) >= -REACH && (y > floors[k] || !feetOf.length || feetOf.some(q => inRing(x, z, q))) ? floors[k] : y; }); // outside the town's own grid, in one of the outlying districts
    const i0 = Math.floor((Math.min(...xs) - 6 - m.x0) / c), i1 = Math.ceil((Math.max(...xs) + 6 - m.x0) / c), j0 = Math.floor((Math.min(...zs) - 6 - m.z0) / c), j1 = Math.ceil((Math.max(...zs) + 6 - m.z0) / c);
    const next = PLANS.map((q, i) => [q, frame(q), step[i] < h] as const).filter(([q]) => q.b !== p.b).filter(([, g]) => Math.hypot(g.x - f.x, g.z - f.z) < 60); // a neighbor's floor is its own, and between two the lower one wins
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = m.x0 + (i + .5) * c, z = m.z0 + (j + .5) * c, [u, v] = toLocal(f, x, z); if (within(p, u, v) < -REACH || next.some(([q, g, lower]) => { const w = within(q, ...toLocal(g, x, z)); return w > 0 && (lower || within(p, u, v) < -1.5 * c) /* right behind a shared wall the lower floor wins */ || (w > -1.5 * c && lower); })) continue; const n = j * m.w + i;
      if (T.d[n] > h || !feetOf.length || feetOf.some(q => inRing(x, z, q))) T.d[n] = h;
    }
  });
  m.stores = floors;
}
function inRing(x: number, z: number, p: number[]) { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }

/** The doorways in the wall of building b from a to c: where each starts and ends along the wall, and the heights it is open between. */
export interface Gap { s: number; e: number; lo: number; hi: number; /** A window, with wall under it. */ sill?: boolean }
export function gaps(W: WorldMeta, b: { i: number; g: number; e: number }, ax: number, az: number, bx: number, bz: number): Gap[] {
  if (!W.stores) return []; const o: Gap[] = [];
  const L = Math.hypot(bx - ax, bz - az), near = (a: number, c: number, d: number, e: number) => Math.abs(a - d) < .1 && Math.abs(c - e) < .1, side = ([x, z, X, Z]: Plan['wall']) => near(x, z, ax, az) && near(X, Z, bx, bz) ? 1 : near(x, z, bx, bz) && near(X, Z, ax, az) ? -1 : 0;
  PLANS.forEach((p, k) => { const on = p.b === b.i; if (!on && !p.through?.includes(b.i)) return; const lo = W.stores![k], way = on ? side(p.wall) : 0, put = (d: number, s: number, e: number, y0: number, y1: number, sill?: boolean) => o.push({ s: d > 0 ? s : L - e, e: d > 0 ? e : L - s, lo: y0, hi: y1, ...(sill && { sill }) });
    if (way) put(way, p.at - p.door / 2, p.at + p.door / 2, lo, lo + doorH(ceilOf(p, lo, b), p));
    if (on) for (const v of p.views ?? []) { const d = side(v.wall); if (d) put(d, v.s, v.e, lo + v.lo, lo + v.hi, true); }
    if (on) for (const v of p.outs ?? []) { const d = side(v.wall); if (d) put(d, v.s, v.e, lo, lo + v.hi, true); }
    if (p.through && within(p, ...toLocal(frame(p), (ax + bx) / 2, (az + bz) / 2)) > 1) put(1, 0, L, lo, lo + p.high); });
  return o.sort((a, c) => a.s - c.s);
}
/** Height of the ceiling over the floor: under the building's own roof. */
export const ceilOf = (p: Plan, floor: number, b: { g: number; e: number }) => p.shell ? p.high : Math.min(p.high, b.g + b.e - floor - .25);

/** A wall with its doorways left open, painted as if it were whole (the windows are drawn by distance along the wall). */
export function openWall(g: Geo, G: Gap[], ax: number, az: number, bx: number, bz: number, y0: number, y1: number, nx: number, nz: number, base: number) {
  const L = Math.hypot(bx - ax, bz - az), part = (s: number, e: number, lo: number, hi: number) => { if (e - s < .01 || hi - lo < .01) return; const p = (t: number, y: number): [number, number, number] => [ax + (bx - ax) * t / L, y, az + (bz - az) * t / L]; g.quad(p(s, lo), p(e, lo), p(e, hi), p(s, hi), [nx, 0, nz], [s, lo - base, e, lo - base, e, hi - base, s, hi - base]); };
  let at = 0; for (const q of G) { part(at, q.s, y0, y1); part(q.s, q.e, y0, q.lo); part(q.s, q.e, q.hi, y1); at = q.e; } part(at, L, y0, y1);
}
export function openCol(c: Col, G: Gap[], ax: number, az: number, bx: number, bz: number, y0: number, y1: number) {
  const L = Math.hypot(bx - ax, bz - az), part = (s: number, e: number, lo: number, hi: number) => { if (e - s > .01 && hi - lo > .01) c.wall(ax + (bx - ax) * s / L, az + (bz - az) * s / L, ax + (bx - ax) * e / L, az + (bz - az) * e / L, lo, hi); };
  let at = 0; for (const q of G) { part(at, q.s, y0, y1); part(q.s, q.e, y0, q.lo - .1); part(q.s, q.e, q.hi, y1); at = q.e; } part(at, L, y0, y1);
}
/** Whether a painted shopfront at x, z would cover a real doorway. */
export const atDoor = (W: WorldMeta, b: number, x: number, z: number) => !!W.stores && PLANS.some(p => { if (p.b !== b) return false; const f = frame(p), [u, v] = toLocal(f, x, z); return Math.abs(v) < 1 && Math.abs(u) < p.door / 2 + (p.clear ?? 3); });
/** Whether x, z is inside one of the stores, where no grass grows. */
export const indoors = (W: WorldMeta, x: number, z: number) => !!W.stores && PLANS.some(p => { if (Math.abs(x - p.wall[0]) + Math.abs(z - p.wall[1]) > 260) return false; const [u, v] = toLocal(frame(p), x, z); return within(p, u, v) > -.6; });
/** Places along a building's front that awnings should leave clear, in the form the worker keeps its signs. */
export const doorSigns = (W: WorldMeta, b: { i: number }[] = []) => (W.stores ? PLANS : []).filter(p => b.some(e => e.i === p.b)).flatMap(p => { const f = frame(p), n = Math.ceil(p.door / 4) + 1; return Array.from({ length: n }, (_, i) => { const [x, z] = toWorld(f, (i / (n - 1) - .5) * (p.door + 3), 0); return { b: p.b, x, z, nx: -f.vx, nz: -f.vz, c: '#000000', i: -1 }; }); });
