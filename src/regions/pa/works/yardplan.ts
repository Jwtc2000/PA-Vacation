/** The boatyard and Terminal 1, where the 2017 lidar and the USGS aerial photograph have them: boats standing on the land, the travel lifts that carry them, and the terminal's deck.
 *  Plain numbers with no scene, so they can be tested. Which boat is of which kind, and which way its bow points, is a guess from its shape. */
import type { Kind } from '../fleet/boats';
import type { XZ } from './yard';
/** Middle, length, the way the bow points (x, z), kind. */
export type Dry = [number, number, number, number, number, Kind];
export const DRY: Dry[] = [
  // out on the spit beside the marina
  [-1460.5, -824.5, 17.5, -.15, -1, 'seiner'], [-1453, -817, 7, -.15, -1, 'skiff'], [-1446, -814.5, 7.5, -.15, -1, 'dayboat'], [-1432.5, -796, 13, -.25, -1, 'flybridge'], [-1423, -790, 12, -.05, -1, 'troller'], [-1414.5, -785.5, 11, -.15, -1, 'sailBlue'], [-1407, -779.5, 11.5, -.2, -1, 'cruiser'],
  [-1399, -778.5, 12.5, -.15, -1, 'trollerGreen'], [-1391.7, -772, 11, -.05, -1, 'sailWhite'], [-1384, -766.5, 10, -.2, -1, 'cruiser'], [-1373, -759.5, 14, -.15, -1, 'sailBlue'], [-1364, -755.5, 12, -.4, -1, 'troller'], [-1356, -749.5, 10, -.4, -1, 'sailGreen'], [-1344, -741.5, 12.6, -.5, -.87, 'flybridge'],
  // the row in the middle of the yard
  [-1331.5, -672.5, 14.5, .46, -.89, 'trollerRed'], [-1326, -667, 14, .46, -.89, 'troller'], [-1319.5, -665, 14, .46, -.89, 'flybridge'], [-1311, -661, 19, .5, -.87, 'seiner'], [-1304.5, -657.5, 12.5, .46, -.89, 'sailBlue'], [-1299.5, -650.5, 15.5, .4, -.92, 'sailWhite'], [-1299, -669, 10, .4, -.92, 'cruiser'], [-1340, -693.5, 8.4, .5, -.87, 'dayboat'],
  // by the haul-out and along the road
  [-1433, -652.5, 13, -.86, -.5, 'troller'], [-1443.5, -638, 12, -.88, -.47, 'sailWhite'], [-1422, -634.5, 8, .35, -.93, 'dayboat'], [-1418, -630.8, 8.6, .4, -.92, 'sailGreen'], [-1411.5, -628.5, 13, .6, -.8, 'trollerRed'], [-1399, -621.5, 13, .55, -.83, 'flybridge'], [-1381.5, -597.5, 17.4, .75, .65, 'seiner'], [-1371, -598, 10.4, .8, .6, 'cruiser'], [-1352, -603, 12, .87, .5, 'flybridge'],
  [-1429.5, -591.5, 9, .35, -.93, 'cruiser'], [-1421.5, -590, 10.5, .3, -.95, 'trollerGreen'], [-1413.5, -588, 11.6, .45, -.9, 'sailBlue'], [-1405.5, -587.5, 8.6, .4, -.92, 'sailGreen'], [-1394, -589, 10, .65, .75, 'cruiser'],
  // the big yard by the halls
  [-997, -605.5, 22, .85, .5, 'seiner'], [-1006, -592.5, 24.5, .82, .57, 'seiner'], [-969, -666.5, 14.5, -1, .05, 'trollerRed'],
];
/** The long white yacht that stands beside the hall: middle, length, beam, bow. */
export const YACHT = { x: -1008.5, z: -650, L: 43, B: 7.6, dx: .5, dz: -.87 } as const;
/** Travel lifts, which straddle a boat and carry it in slings: middle, the way they roll, width, length, top above the map's zero. */
export const LIFTS: { x: number; z: number; dx: number; dz: number; w: number; l: number; top: number }[] = [{ x: -1058, z: -629.5, dx: -.4, dz: .92, w: 13.5, l: 21, top: 20.2 }, { x: -933, z: -620, dx: -.5, dz: .87, w: 11, l: 15, top: 18.2 }, { x: -969, z: -666.2, dx: 1, dz: -.05, w: 11, l: 9, top: 14.4 }];
/** Terminal 1: a concrete deck on piles, its outline and height, from the map and the lidar. tools/pa/make_waterfront.py digs the sea in under its edges. */
export const TERMINAL: { p: XZ[]; top: number } = { p: [[-888.5, -720.9], [-766, -750.9], [-688, -770], [-638, -782.2], [-560.4, -801.2], [-556.9, -790.4], [-638, -770.9], [-677.9, -761.4], [-669.5, -728.4], [-766, -704.9], [-818.3, -692.2], [-817.4, -687.2], [-887.7, -670.4]], top: 5.02 };
/** The barge that lies inside the terminal's long arm. */
export const LIGHTER = { x: -634, z: -756.5, yaw: 1.8, L: 74, B: 21, deck: 4 } as const;
/** Tall lamp masts on the terminal, a harbour crane, and containers: x, z, yaw, length, paint. */
export const LAMPS: XZ[] = [[-854.5, -702], [-760.3, -724.2], [-683.8, -742.8]];
export const CRANE = { x: -741, z: -731.5, yaw: 1.8, top: 18.2 } as const;
export const STACK: [number, number, number, number, string][] = [[-766, -721, 1.8, 6.1, '#8a4a35'], [-757, -729.5, 1.8, 12.2, '#4f6f80'], [-757.8, -732.6, 1.8, 12.2, '#9a9c96'], [-747.5, -724, 1.8, 6.1, '#5d7a62'], [-689, -752, 1.8, 12.2, '#7f8587'], [-690, -741, 1.8, 6.1, '#8a4a35'], [-808, -717, 1.8, 12.2, '#a7a99f'], [-796, -712.5, 1.8, 12.2, '#54707c']];
const inside = (p: XZ[], x: number, z: number) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
/** The terminal's deck under a wheel, or nothing. */
export const terminalAt = (x: number, z: number) => x > -889 && x < -556 && z > -802 && z < -670 && inside(TERMINAL.p, x, z) ? TERMINAL.top : undefined;
