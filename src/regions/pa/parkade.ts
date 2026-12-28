/** The two-level parking garage on Front Street: where its upper level is, how high, and which cars stand on it. Kept apart from the model (landmarks/garage.ts) because driving asks for the height on every step.
 *  Measured from the 2017 lidar and street photos. The top level is entered from Front Street, where it is level with the sidewalk; the covered one from Railroad Avenue, 3.4 m lower.
 *  u runs along Front Street from left to right for somebody who drives in there, reversed: towards the transit center. v runs from Railroad Avenue up to Front Street. */
import { REGION } from '../../core/region';
import { LOTS, place as spot } from './landmarks/lots';

export const U0 = -7.2, U1 = 10.6, V0 = -44.4, V1 = 44.6, /** One concrete pillar to the next. */ BAY = 5.5, /** The covered level ends here, against the hill. */ END = 11.7, L = LOTS.garage;
const V = [-45, 9, 13, 16, 19, 22, 25, 28, 31, 34, 37, 40, 43, 46], H = [3.38, 3.38, 3.32, 3.2, 3.05, 2.91, 2.77, 2.64, 2.52, 2.39, 2.23, 2.1, 1.97, 1.88];
/** The deck over the lot's zero: level at the water end, then down to the street, and a little lower on the left than on the right. */
export function deckH(u: number, v: number) { let i = 0; while (i < V.length - 2 && V[i + 1] < v) i++; const t = Math.min(1, Math.max(0, (v - V[i]) / (V[i + 1] - V[i]))), y = H[i] + (H[i + 1] - H[i]) * t; return y + u * .021 * Math.min(1, Math.max(.2, 1 - (v - 10) / 34 * .8)); }
/** Garage to map and back. */
export const place = (u: number, v: number) => spot(L, -u, -v);
export const local = (x: number, z: number): [u: number, v: number] => { const a = x - L.x, b = z - L.z; return [-(a * L.dx + b * L.dz), -(-a * L.dz + b * L.dx)]; };
export function garageTop(x: number, z: number): number | undefined { if (Math.abs(x - L.x) > 50 || Math.abs(z - L.z) > 50) return undefined; const [u, v] = local(x, z); return u > U0 && u < U1 && v > V0 && v < V1 ? L.y + deckH(u, v) : undefined; }

/** Painted stalls along both sides of the top level: middle, how a parked car faces, and whether one stands there. */
export const STALL = 2.75, DEEP = 5.2, ROWS = [{ u: -4.2, from: -38.5, n: 28 }, { u: 7.4, from: -33, n: 25 }];
const TAKEN = '0000001000010110111011110110' + '0010000100001101111011010';
export const STALLS = ROWS.flatMap((r, side) => Array.from({ length: r.n }, (_, k) => { const v = r.from + (k + .5) * STALL, [x, z] = place(r.u, v); return { u: r.u, v, x, z, y: L.y + deckH(r.u, v), rot: Math.atan2(-L.dx, -L.dz) + (side ? 0 : Math.PI) }; })).map((s, i) => ({ ...s, car: TAKEN[i] === '1' }));
export const garageCars = (key: string) => REGION.id !== 'pa' ? [] : STALLS.filter(s => s.car && `${Math.floor(s.x / 128)}_${Math.floor(s.z / 128)}` === key).map(s => [s.x, s.z, s.rot, 1, s.y + .02] as [number, number, number, number, number]);
