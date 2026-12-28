/** Where everything floats in Port Angeles harbour. The docks are OpenStreetMap's where it has them and traced from the USGS aerial photograph where it does not
 *  (the marina's west half). Plain data and functions, with no scene, so it can be tested. Metres: x east, z south, yaw as in the game (atan2(dx, dz)). */
import type { Kind } from './boats';
import { KINDS } from './boats';
import { hash } from '../../../world/types';
import MOORED from '../works/sheds.json';

export type XZ = [number, number];
/** A floating walkway between two points, and how wide it is. */
export interface Float { a: XZ; b: XZ; w: number }
/** Long docks with boats on both sides (+1 is the left of a to b), one side, or none. */
const ROWS: { a: XZ; b: XZ; sides: (1 | -1)[]; big?: boolean; skip?: number }[] = [
  // Boat Haven, east half: docks B/A, D/C, F/E and H/G
  { a: [-1478, -630.7], b: [-1639.4, -728.3], sides: [-1], skip: .25 }, { a: [-1454, -671], b: [-1615.9, -769.5], sides: [1, -1], big: true }, { a: [-1439.1, -707.1], b: [-1594.4, -804.2], sides: [1, -1], big: true }, { a: [-1414, -736.4], b: [-1536.9, -813.6], sides: [1, -1], big: true },
  // west half, traced
  { a: [-1886, -1012], b: [-1680, -895.2], sides: [1, -1] }, { a: [-1906, -970], b: [-1744, -872], sides: [1, -1] }, { a: [-1934, -926], b: [-1772, -829], sides: [1, -1] },
];
/** Gangways from the shore down to a dock: the shore end first. */
export const GANGWAYS: [XZ, XZ][] = [[[-1462.2, -625.1], [-1475.9, -633.5]], [[-1413, -693.1], [-1433.2, -704.3]], [[-1397.2, -723.6], [-1414, -734.3]], [[-1937, -986.7], [-1906, -970]], [[-1970, -940], [-1934, -926]], [[-1680.9, -722.9], [-1661.8, -753.5]]];
/** The covered moorage in the middle: two walkways with boathouses on both sides, all lying the way the docks run. */
const COVERED: { a: XZ; b: XZ }[] = [{ a: [-1725, -789], b: [-1672, -876] }, { a: [-1677, -762], b: [-1627, -848] }];
/** The marina's boathouses, each where the city's map has it and as big (tools/pa/make_waterfront.py): the open end looks away from the dock it is tied to. */
export interface Shed { x: number; z: number; w: number; l: number; h: number; yaw: number }
const off = (x: number, z: number, a: XZ, b: XZ) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
export const SHEDS: Shed[] = MOORED.map(([x, z, w, l, h, yaw]) => { const near = (s: number) => Math.min(...[...COVERED, ...ROWS].map(q => off(x + Math.sin(yaw) * s, z + Math.cos(yaw) * s, q.a, q.b))); return { x, z, w, l, h, yaw: near(l / 2) < near(-l / 2) ? yaw + Math.PI : yaw }; });
/** Whether a boat's middle would lie in or against a boathouse. */
const housed = (x: number, z: number, B: number) => SHEDS.some(s => { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw), q = Math.sin(s.yaw); return Math.abs(dx * c - dz * q) < (s.w + B) / 2 + .2 && Math.abs(dx * q + dz * c) < s.l / 2 + 5; });
/** Walkways that join the docks to each other and to the shore. */
const LINKS: Float[] = [
  { a: [-1475.1, -634.1], b: [-1479.4, -631.1], w: 2.4 },
  { a: [-1454, -671], b: [-1433.2, -704.3], w: 2.4 }, { a: [-1433.2, -704.3], b: [-1414, -736.4], w: 2.4 }, { a: [-1439.1, -707.1], b: [-1433.2, -704.3], w: 2.4 },
  { a: [-1934, -926], b: [-1906, -970], w: 2.4 }, { a: [-1906, -970], b: [-1886, -1012], w: 2.4 },
  ...COVERED.map(c => ({ a: c.a, b: c.b, w: 2.2 })), { a: [-1725, -789], b: [-1661.8, -753.5], w: 2.2 },
  // City Pier's visitor floats
  { a: [195.2, -284.6], b: [246.4, -296.9], w: 2.4 }, { a: [196.6, -284], b: [199.3, -273], w: 1.4 }, { a: [206.4, -286.6], b: [209.2, -275.2], w: 1.4 }, { a: [217, -289.2], b: [222.2, -264.4], w: 1.4 }, { a: [226.6, -291.4], b: [232, -266.3], w: 1.4 }, { a: [236.6, -293.8], b: [242.1, -268.4], w: 1.4 }, { a: [266, -289.4], b: [278.8, -281.6], w: 2.4 },
];
/** City Pier's guide piles, red with white caps: at the ends of the finger floats and along the arm. */
export const RED: XZ[] = [[198.7, -272.4], [208.9, -274.6], [221.6, -263.8], [231.5, -265.7], [241.8, -267.8], [201.9, -287.9], [211.6, -290.2], [222.4, -292.8], [233.6, -295.5], [244.6, -298.1], [264.9, -291.8], [279.3, -282.6]];
/** The piles that hold the main floats in place, along their left edge. */
export const piles = (floats: Float[]): XZ[] => floats.filter(f => f.w > 1.5 && f.a[0] < 0).flatMap(f => { const dx = f.b[0] - f.a[0], dz = f.b[1] - f.a[1], l = Math.hypot(dx, dz), n = Math.floor(l / 18), s = f.w / 2 + .2; return Array.from({ length: n + 1 }, (_, i): XZ => { const u = n ? i / n : .5; return [f.a[0] + dx * u + dz / l * s, f.a[1] + dz * u - dx / l * s]; }); });
export interface Slip { kind: Kind; x: number; z: number; yaw: number; tint: number }

const SMALL: Kind[] = ['sailWhite', 'sailBlue', 'sailGreen', 'cruiser', 'cruiser', 'dayboat', 'dayboat', 'flybridge', 'skiff', 'skiff', 'troller', 'trollerGreen'], WORK: Kind[] = ['troller', 'trollerGreen', 'trollerRed', 'trollerRed', 'seiner', 'cruiser', 'flybridge', 'sailBlue', 'troller', 'skiff'];
/** Everything tied up at the docks, and all the floats with their finger piers. The same for every player: what lies where comes from the place, not from chance. */
export function layout() {
  const boats: Slip[] = [], floats: Float[] = [...LINKS];
  for (const [n, r] of ROWS.entries()) {
    const dx = r.b[0] - r.a[0], dz = r.b[1] - r.a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; floats.push({ a: r.a, b: r.b, w: 2.4 });
    for (const s of r.sides) {
      const px = uz * s, pz = -ux * s; let u = 4.5, i = 0; // u runs along the dock; p points away from it
      while (u < L - 4) {
        const pick = (j: number) => { const h = hash(n * 97 + j * 13 + (s > 0 ? 5 : 0), j * 7 + n) ; return (r.big ? WORK : SMALL)[(h * (r.big ? WORK.length : SMALL.length)) | 0]; }, pair = [pick(i), pick(i + 1)], long = Math.max(...pair.map(k => KINDS[k].L)); let at = u + .5;
        for (const [j, kd] of pair.entries()) { const K = KINDS[kd], c = at + K.B / 2 + .25; at = c + K.B / 2 + .45; if (c + K.B / 2 > L - 1 || hash(i + j, n * 31 + s) < (r.skip ?? .14)) continue; const off = 1.2 + 1 + K.L / 2, x = r.a[0] + ux * c + px * off, z = r.a[1] + uz * c + pz * off, inn = hash(n + i, j + 3) < .7; if (housed(x, z, K.B)) continue; boats.push({ kind: kd, x, z, yaw: Math.atan2(px, pz) + (inn ? Math.PI : 0), tint: hash(i, j + n) }); }
        const f = at + .1; if (f < L) floats.push({ a: [r.a[0] + ux * f, r.a[1] + uz * f], b: [r.a[0] + ux * f + px * (long * .8 + 1.2), r.a[1] + uz * f + pz * (long * .8 + 1.2)], w: .95 }); u = f + .5; i += 2;
      }
    }
  }
  // visitors at City Pier, on the side of each float with room
  boats.push({ kind: 'sailWhite', x: 240.5, z: -287.7, yaw: Math.atan2(5.5, 25.4) + Math.PI, tint: .3 }, { kind: 'sailBlue', x: 233.4, z: -273.0, yaw: Math.atan2(5.4, 25.1) + Math.PI, tint: .6 }, { kind: 'cruiser', x: 271.0, z: -282.7, yaw: Math.atan2(12.8, 7.8), tint: .2 });
  return { boats, floats };
}
/** The big ones: the log ship at Terminal 3, the tug on the far side of Terminal 1, and a tanker at anchor inside the Hook. */
export const SHIPS = { log: { x: -949, z: -801.5, yaw: Math.atan2(134.5, 58) }, tug: { x: -697, z: -711, yaw: Math.atan2(-121, 29.6) }, tanker: { x: 330, z: -1590, yaw: 1.9 } } as const;
/** The log ship's pier, OpenStreetMap's outlines: the map's ground stops at the shore there, so its deck and piles are built with the docks. */
export const PIERS: XZ[][] = [[[-1045.9, -680.2], [-1005.9, -766.9], [-1010.4, -774.5], [-1013.0, -775.6], [-1018.4, -777.9], [-1017.1, -781.2], [-1010.3, -798.1], [-1016.2, -800.6], [-1011.8, -810.1], [-877.3, -752.1], [-880.6, -741.1], [-905.4, -752.1], [-896.4, -724.3], [-893.2, -719.8], [-905.1, -716.9], [-903.8, -721.6], [-908.0, -737.5], [-919.4, -752.9], [-925.3, -756.0], [-928.6, -748.8], [-931.8, -749.8], [-933.3, -742.4], [-941.3, -745.7], [-957.7, -704.8], [-970.6, -702.6], [-956.7, -734.2], [-964.4, -754.7], [-991.7, -766.2], [-998.2, -763.4], [-1009.8, -733.0], [-1024.6, -694.4], [-1032.9, -690.5]], [[-1018.4, -777.9], [-1028.4, -750.8], [-1020.7, -747.3], [-1018.3, -746.3], [-1013.5, -756.4], [-1017.8, -759.1], [-1013.0, -775.6]]];
