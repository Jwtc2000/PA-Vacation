/** Trails the map lacks and what stands beside them. The Waterfront Trail's benches and the Peabody Creek Trail come from the city's own park map (gis.cityofpa.us, positions only), the footbridge
 *  and tower at the mouth of Valley Creek from the 2017 USGS lidar. The path through Webster's Woods is a guess: it keeps to gentle ground between the arts center and the meadow. No three.js here. */
import type { P2 } from './lots';

/** A smooth line through a few points, one every two metres or so. */
export function bend(q: P2[]): number[] {
  const o: number[] = []; for (let i = 0; i + 1 < q.length; i++) { const [a, b, c, d] = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(q.length - 1, i + 2)]], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2)); for (let k = 0; k < n; k++) { const t = k / n; for (const e of [0, 1]) o.push(Math.round(50 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t)) / 100); } } o.push(...q[q.length - 1]); return o;
}
export interface Way { name: string; w: number; p: number[] }
/** The creek flat below 8th Street, along the west bank: the city's line, moved onto the level ground the lidar shows. */
export const WAYS: Way[] = [
  { name: 'Peabody Creek Trail, down from 8th Street', w: 1.7, p: bend([[141, 395.4], [128, 396], [114, 396], [103.4, 397.6]]) },
  { name: 'Peabody Creek Trail', w: 1.7, p: bend([[90.6, 401.6], [90.6, 411], [95, 427], [97.4, 441], [96.4, 454], [97.6, 468], [102, 485], [107.6, 500], [113.4, 515], [118, 530], [119.8, 545], [121.4, 558], [121.6, 570], [121.4, 580], [125, 588.6], [132, 595.5], [140, 603.5]]) },
  { name: 'Webster’s Woods, the loop', w: 1.6, p: bend([[935.5, 1588], [927, 1580], [917, 1569], [903, 1562], [889, 1553], [886, 1540], [893, 1529], [907, 1526], [920, 1530], [930, 1522], [937, 1508], [950, 1500], [968, 1499], [985, 1502], [999, 1512], [1003, 1527], [998, 1541], [985, 1549], [968, 1549.5], [952, 1552], [941, 1561], [934, 1575], [931, 1586]]) },
  { name: 'Webster’s Woods, across the meadow', w: 1.4, p: bend([[937, 1509], [943, 1521], [950, 1533], [953, 1544], [952, 1552]]) },
  { name: 'Webster’s Woods, to the house', w: 1.6, p: bend([[907, 1526], [901, 1521], [898, 1516]]) },
  { name: 'Lincoln Park, from the west', w: 1.8, p: bend([[-3752, 229.3], [-3735, 232.5], [-3716, 236], [-3697, 239.6]]) },
  { name: 'Lincoln Park, from the south', w: 1.8, p: bend([[-3691, 319], [-3688.5, 308], [-3684, 290], [-3680, 272]]) },
  { name: 'Lincoln Park, from the east', w: 1.8, p: bend([[-3654, 248.4], [-3636, 251.6], [-3618, 254.6], [-3606, 256.6], [-3597, 258]]) },
  { name: 'Lincoln Park, between the east fields', w: 1.4, p: bend([[-3555.5, 351], [-3553, 342], [-3549, 330], [-3544.5, 314], [-3540, 298]]) },
];
const D = (dx: number, dz: number): P2 => { const l = Math.hypot(dx, dz); return [dx / l, dz / l]; };
/** Benches of the city's list which the map lacks: x, z, and the way a sitter looks, over the water. */
export const BENCHES: { x: number; z: number; to: P2 }[] = [
  ...[[302.3, -25.5], [328.3, -9.5], [374.5, 19.4], [450, 60], [493, 65.2], [503.3, 66.8], [513.6, 68.5], [541.5, 72.3], [554.6, 73.6], [566.5, 75], [600.6, 79.6], [661.6, 86], [674.4, 86.5], [720.8, 90.8], [1107.8, 195.8], [1120, 200.7], [1164.1, 218.5], [1176.1, 223.6], [1224, 242.2], [1236.2, 246.9], [1281.5, 264.1], [1293.9, 268.1]].map(([x, z]) => ({ x, z, to: x < 400 ? D(.5, -.86) : x < 1000 ? D(.13, -1) : D(.38, -.92) })),
  ...[[-1653, -707.4], [-1709.9, -742.5], [-1793.1, -794.1]].map(([x, z]) => ({ x, z, to: D(.5, -.86) })), ...[[349.8, -2580.1], [357.3, -2579.7], [364, -2579]].map(([x, z]) => ({ x, z, to: D(0, 1) })), ...[[-1723.6, -2347.7], [-1710.6, -2349], [-1784.5, -2331.1], [-1798.8, -2327.1], [-1811.5, -2324.2]].map(([x, z]) => ({ x, z, to: D(.2, 1) })),
  { x: -3088, z: -1489, to: D(-.5, -.86) }, { x: 472, z: 593.5, to: D(-.86, -.5) },
];
/** The covered footbridge over the mouth of Valley Creek, "Friendship Bridge": its ends, the height of its deck above the sea, and its roof in three pieces, the middle one higher. */
export const FOOTBRIDGE = { a: [-611.32, -417.04] as P2, b: [-603.17, -402.83] as P2, y: 6.02, roofs: [{ s0: 1.6, s1: 5.4, eave: 9.25, top: 9.8, half: 2.2 }, { s0: 5, s1: 10.6, eave: 9.85, top: 10.35, half: 1.75 }, { s0: 10.2, s1: 14, eave: 9.25, top: 9.8, half: 2.2 }] };
/** Planks over the creek where it leaves its pipe under 8th Street: the game's creek runs open there. */
export const PLANKS: { a: P2; b: P2 } = { a: [90.2, 400.6], b: [103.2, 397.8] };
/** The lookout at the end of the estuary's spit: a round deck, its railing and a stair up from the south. */
export const LOOKOUT = { x: -422.7, z: -452.4, r: 2.35, h: 2.94, rail: 1.08 };
/** Boards with pictures of the wildlife by the estuary, and others along the way. */
export const BOARDS: { x: number; z: number; to: P2 }[] = [[-461, -400], [-457, -400], [-452, -400], [-446, -400]].map(([x, z]) => ({ x, z: z + .6, to: D(.1, 1) })).concat([{ x: 929.4, z: 1588, to: D(.6, .8) }, { x: 141, z: 394.4, to: D(.8, -.6) }]);
/** The city's white reservoir beside the arts center, which the map took for a shop. */
export const TANK = { x: 868.7, z: 1606.9, r: 16.7, y: 5.1, top: 8.2 };
/** Works along the paths of Webster's Woods. All are made up for the game: the real ones belong to their artists. */
export type Work = 'ring' | 'cairn' | 'leaves' | 'frame' | 'spiral' | 'poles' | 'nest' | 'wrap' | 'chimes' | 'fern';
export const WORKS: { k: Work; x: number; z: number; yaw: number; s: number }[] = [
  { k: 'frame', x: 927, z: 1580, yaw: .77, s: 2.6 }, { k: 'cairn', x: 910, z: 1569, yaw: 0, s: 1.7 }, { k: 'poles', x: 893.5, z: 1561, yaw: .4, s: 3.4 }, { k: 'wrap', x: 882, z: 1546, yaw: 0, s: 3 }, { k: 'nest', x: 899.6, z: 1533, yaw: 0, s: 2 }, { k: 'fern', x: 924, z: 1533.5, yaw: .5, s: 2.2 }, { k: 'chimes', x: 933, z: 1511, yaw: 1.2, s: 2.6 },
  { k: 'ring', x: 957.5, z: 1530, yaw: .3, s: 2.9 }, { k: 'spiral', x: 962, z: 1540.5, yaw: 0, s: 2.4 }, { k: 'leaves', x: 961, z: 1495, yaw: .2, s: 3.1 }, { k: 'cairn', x: 990, z: 1500, yaw: 1, s: 1.2 }, { k: 'poles', x: 1006.5, z: 1520, yaw: 1.5, s: 3 }, { k: 'ring', x: 1001.4, z: 1546, yaw: 1.9, s: 1.8 }, { k: 'wrap', x: 976, z: 1553.4, yaw: 0, s: 2.6 }, { k: 'leaves', x: 945.4, z: 1565.8, yaw: 2, s: 2.5 },
];
/** How far x, z is from the nearest of the new trails, less half its width. */
export function offWay(x: number, z: number) {
  let m = 1e9; for (const { p, w } of WAYS) for (let i = 0; i + 3 < p.length; i += 2) { const a = p[i], b = p[i + 1]; if (Math.abs(a - x) + Math.abs(b - z) > 12) continue; const dx = p[i + 2] - a, dz = p[i + 3] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - a - dx * t, z - b - dz * t) - w / 2); } return m;
}
