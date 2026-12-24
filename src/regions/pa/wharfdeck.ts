/** Where the surface of The Wharf's upper parking level and its two ramps is. Kept apart from the drawing (wharf.ts) because driving asks for it on every step.
 *  Numbers come from wharf.json, which the 2017 lidar gave. */
import { REGION } from '../../core/region';
import W from './wharf.json';

export type Spot = [x: number, z: number];
const [X0, Z0] = W.at, [AX, AZ] = W.along, BX = -AZ, BZ = AX;
export const LONG = W.outline[2][0], END = W.outline[3][0], WEST = W.outline[0][1], EAST = W.outline[1][1], TIP = W.outline[3][1], UP: Spot = [AX, AZ], OUT: Spot = [BX, BZ];
/** From the deck's own directions to the map, and back. */
export const place = (s: number, o: number): Spot => [X0 + AX * s + BX * o, Z0 + AZ * s + BZ * o];
export const local = (x: number, z: number): [s: number, o: number] => [(x - X0) * AX + (z - Z0) * AZ, (x - X0) * BX + (z - Z0) * BZ];
/** How far out the deck reaches at s: its north-east corner is cut off. */
export const edge = (s: number) => s <= LONG ? EAST : EAST + (TIP - EAST) * (s - LONG) / (END - LONG);
export const onDeck = (x: number, z: number, more = 0) => { const [s, o] = local(x, z); return s >= -more && s <= END + more && o >= WEST - more && o <= edge(Math.min(END, Math.max(0, s))) + more; };
const span = (k: number[], v: number): [number, number] => { let i = 0; while (i < k.length - 2 && k[i + 1] < v) i++; return [i, Math.min(1, Math.max(0, (v - k[i]) / (k[i + 1] - k[i])))]; };
export function deckY(s: number, o: number) { const [i, a] = span(W.s, s), [j, b] = span(W.o, o), r = (k: number) => W.y[k][j] * (1 - b) + W.y[k][j + 1] * b; return r(i) * (1 - a) + r(i + 1) * a; }

/** A place along a ramp: middle, height, the way to its right, and how far it reaches to the left (negative) and right. */
export interface Cut { x: number; z: number; y: number; nx: number; nz: number; l: number; r: number }
function cuts(p: number[][], step = .5): Cut[] {
  const o: number[][] = [], at = (i: number) => p[Math.min(p.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < p.length; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n; o.push(b.map((v, j) => j < 2 ? .5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t + (3 * v - a[j] - 3 * c[j] + d[j]) * t * t * t) : v + (c[j] - v) * t)); } }
  return o.map(([x, z, y, l, r], i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x, z, y, nx: -(b[1] - a[1]) / L, nz: (b[0] - a[0]) / L, l, r }; });
}
export const RAMPS = { up: { cuts: cuts(W.ramps.up.p), solid: W.ramps.up.solid }, down: { cuts: cuts(W.ramps.down.p), solid: W.ramps.down.solid } };
/** The height of a ramp at a place on it. `in`: how far inside its edges the place must be. */
export function rampY(c: Cut[], x: number, z: number, inside = 0): number | undefined {
  for (let i = 0; i + 1 < c.length; i++) { const a = c[i], b = c[i + 1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz, t = ((x - a.x) * dx + (z - a.z) * dz) / L2; if (t < -.6 || t > 1.6) continue; const off = (x - a.x) * a.nx + (z - a.z) * a.nz; if (off > a.l + inside && off < a.r - inside && Math.hypot(x - a.x, z - a.z) < 5) return a.y + (b.y - a.y) * Math.min(1, Math.max(0, t)); }
  return undefined;
}
/** The top of the structure over a place, if it reaches there. */
export function topAt(x: number, z: number): number | undefined {
  if (x < 20 || x > 72 || z < -302 || z > -216) return undefined; if (onDeck(x, z)) return deckY(...local(x, z)); return rampY(RAMPS.up.cuts, x, z) ?? rampY(RAMPS.down.cuts, x, z);
}
/** The ground for something at height y: the upper level or a ramp if that is what it stands on, else the land. */
export function footing<T extends { at(x: number, z: number): number }>(T: T, y: number): { at(x: number, z: number): number } {
  if (REGION.id !== 'pa') return T; return { at: (x, z) => { const t = topAt(x, z); return t !== undefined && y > t - 1.2 ? t : T.at(x, z); } };
}

/** Painted stalls of the upper level: middle, the way a parked car faces, and whether one stands there. Those by the shops face the wall, the others the water. */
export const STALL = 2.65, DEEP = 4.8, ROWS = [{ o: 1.7, from: 1.6, n: 19, out: false }, { o: 17.1, from: 1.6, n: 9, out: true }, { o: 17.1, from: 36.4, n: 4, out: true }];
const TAKEN = '1101110110111010110' + '110110111' + '1011';
export const STALLS = ROWS.flatMap(r => Array.from({ length: r.n }, (_, k) => { const [x, z] = place(r.from + (k + .5) * STALL, r.o); return { x, z, y: deckY(r.from + (k + .5) * STALL, r.o), rot: Math.atan2(BX, BZ) + (r.out ? 0 : -Math.PI) }; })).map((s, i) => ({ ...s, car: TAKEN[i] === '1' }));
/** Cars that stand on the upper level, for the chunk they are in. */
export const deckCars = (key: string) => REGION.id !== 'pa' ? [] : STALLS.filter(s => s.car && `${Math.floor(s.x / 128)}_${Math.floor(s.z / 128)}` === key).map(s => [s.x, s.z, s.rot, 1, s.y + .02] as [number, number, number, number, number]);
