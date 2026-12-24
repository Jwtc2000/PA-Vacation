/** Where the stores you can walk into are: which building of the map, which of its walls has the door, and the room behind it. Everything here is plain numbers,
 *  since the chunk workers use it too (they cut the doorway out of the wall) and the game levels the ground under each floor before anything is drawn.
 *  Each is a real store's building; its name is not (names.ts). */
import type { Terrain, WorldMeta } from '../../../world/types';
import type { Geo, Col } from '../../../world/geo';
import type { StoreId } from './names';

export interface Plan {
  id: StoreId; /** The building's number in the map data. */ b: number;
  /** The wall with the door: its two corners as in the map data, and how far along it from the first corner the middle of the door is. */ wall: [number, number, number, number]; at: number;
  /** The room, in metres from the door: to the left and right of someone walking in, and how deep it is. */ left: number; right: number; deep: number;
  /** Width of the opening. */ door: number; /** Highest the ceiling may be. */ high: number;
  /** Colours of the front and the sign. */ paint: string; ink: string;
  /** What this building's sign is called in the map data, where it stands for this store and takes its new name. */ was?: string;
  /** How far past the opening the shopfronts painted on the wall make way for it, where 3 m is not enough. */ clear?: number;
}
export const PLANS: Plan[] = [
  { id: 'grocery', b: 74, wall: [-318.2, 236.85, -355.58, 213.6], at: 20.3, left: 19, right: 21, deep: 34, door: 6, high: 4.6, paint: '#a8322c', ink: '#ffffff' },
  { id: 'natural', b: 22, wall: [-384.04, -130.2, -367.12, -158.05], at: 16, left: 15, right: 15.5, deep: 24, door: 5, high: 4.4, paint: '#4d6b3c', ink: '#f6edcf', was: 'Ridge Market', clear: 5.5 },
  { id: 'general', b: 107, wall: [450.9, 391.89, 510.9, 428.38], at: 35, left: 20, right: 20, deep: 30, door: 5.4, high: 4.4, paint: '#2d5b7c', ink: '#ffd95e', was: 'Otter Department Store' },
  { id: 'hardware', b: 1310, wall: [2048.47, 1141.2, 2079.22, 1149.17], at: 15.9, left: 15, right: 14.3, deep: 23, door: 5, high: 4.8, paint: '#c2571f', ink: '#fff6e0', was: 'Anchor Hardware' },
  { id: 'drugs', b: 1001, wall: [1053.59, 579.12, 1026.47, 562.45], at: 15, left: 14, right: 16, deep: 26, door: 5, high: 4, paint: '#2e7f86', ink: '#ffffff', was: 'Wallgreens', clear: 5.5 },
  { id: 'bigbox', b: 1369, wall: [2338.56, 1407.93, 2139.66, 1405.01], at: 102, left: 29, right: 29, deep: 38, door: 6.4, high: 5.4, paint: '#28409a', ink: '#ffffff' },
  { id: 'tools', b: 1369, wall: [2338.56, 1407.93, 2139.66, 1405.01], at: 28.7, left: 12, right: 12, deep: 24, door: 5, high: 4.8, paint: '#22262b', ink: '#ffb02e', was: 'Alder Yarn & Fabric' },
  { id: 'cafe', b: 498, wall: [-244.03, -90.26, -283.85, -114.65], at: 40.4, left: 6, right: 5.4, deep: 11, door: 3.6, high: 3.7, paint: '#33475c', ink: '#f2e3c2', was: 'Cormorant Espresso' },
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
export const within = (p: Plan, u: number, v: number) => Math.min(u + p.left, p.right - u, v, p.deep - v);
/** Height of the opening under a ceiling this far above the floor. */
export const doorH = (ceil: number) => Math.min(2.9, ceil - .4);

/** Levels the ground under every store to the height of its doorstep, in the height grid itself, so the drawn ground, the ground people stand on and the crowd all agree.
 *  Ground outside the building is only ever lowered, and only right beside the room. Notes the floor heights in the map's details, which the workers get. */
export function levelStores(T: Terrain, feet: Map<number, number[]>) {
  const m = T.m, c = m.cell, REACH = 4.3, step = PLANS.map(p => { const f = frame(p); return Math.round((T.at(f.x - f.vx * 1.2, f.z - f.vz * 1.2) - m.hmin) / m.hs); }), floors = step.map(h => m.hmin + m.hs * h);
  PLANS.forEach((p, k) => {
    const f = frame(p), foot = feet.get(p.b), h = step[k], q = [[-p.left, 0], [p.right, 0], [p.right, p.deep], [-p.left, p.deep]].map(([u, v]) => toWorld(f, u, v)), xs = q.map(e => e[0]), zs = q.map(e => e[1]);
    const i0 = Math.floor((Math.min(...xs) - 6 - m.x0) / c), i1 = Math.ceil((Math.max(...xs) + 6 - m.x0) / c), j0 = Math.floor((Math.min(...zs) - 6 - m.z0) / c), j1 = Math.ceil((Math.max(...zs) + 6 - m.z0) / c);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = m.x0 + (i + .5) * c, z = m.z0 + (j + .5) * c, [u, v] = toLocal(f, x, z); if (within(p, u, v) < -REACH) continue; const n = j * m.w + i;
      if (T.d[n] > h || !foot || inRing(x, z, foot)) T.d[n] = h;
    }
  });
  m.stores = floors;
}
function inRing(x: number, z: number, p: number[]) { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }

/** The doorways in the wall of building b from a to c: where each starts and ends along the wall, and the heights it is open between. */
export interface Gap { s: number; e: number; lo: number; hi: number }
export function gaps(W: WorldMeta, b: { i: number; g: number; e: number }, ax: number, az: number, bx: number, bz: number): Gap[] {
  if (!W.stores) return []; const o: Gap[] = [];
  PLANS.forEach((p, k) => { if (p.b !== b.i) return; const [x, z, X, Z] = p.wall, near = (a: number, c: number, d: number, e: number) => Math.abs(a - d) < .1 && Math.abs(c - e) < .1, same = near(x, z, ax, az) && near(X, Z, bx, bz), back = near(x, z, bx, bz) && near(X, Z, ax, az); if (!same && !back) return;
    const L = Math.hypot(bx - ax, bz - az), t = same ? p.at : L - p.at, lo = W.stores![k]; o.push({ s: t - p.door / 2, e: t + p.door / 2, lo, hi: lo + doorH(ceilOf(p, lo, b)) }); });
  return o.sort((a, c) => a.s - c.s);
}
/** Height of the ceiling over the floor: under the building's own roof. */
export const ceilOf = (p: Plan, floor: number, b: { g: number; e: number }) => Math.min(p.high, b.g + b.e - floor - .25);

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
