/** Where things stand in the city's parks: ball fields, courts, play equipment and benches. Positions, turns and heights are read from the 2017 USGS lidar (fences, dugouts, nets and swings
 *  all show in it) and the outlines of the bare ground from its echo (pads.ts). No three.js here: the ground worker reads this too. */
import type { AData, ChunkData, Prop, RData } from '../../../world/types';
import { PADS } from './pads';
import { BENCHES, offWay, WAYS } from './ways';

export type P2 = [number, number];
/** A roofed bench: middle, the way its open side looks, length, depth, height. */
export interface Dugout { x: number; z: number; to: P2; w: number; d: number; h: number }
export interface Field { id: string; home: P2; /** Along the two foul lines. */ a: P2; b: P2; base: number; line: number; pitch: number; /** Fence behind home plate, and how high. */ back: P2[]; h: number; /** Low fences on from there. */ low: P2[][]; lowH: number; dug: Dugout[]; hood?: { front: P2[]; h: number } }
/** Map "buildings" that are really dugouts, a backstop, play equipment, a reservoir and a lookout: left out, and built here as what they are. */
export const STAND_INS: Record<number, P2> = { 3841901: [-2477, -632], 3677249: [-2482, -657], 3308652: [-1650, 715], 3774012: [-1646, 737], 1269562: [-1675, 708], 541: [800, 770], 906: [786, 792], 693: [838, 779], 1203033: [1156, 522], 3627002: [-3551, 321], 3664079: [-3542.5, 322], 3572544: [-3578.6, 336], 15: [868.7, 1607], 3940302: [-422.6, -450] };

const u = (x: number, z: number): P2 => { const l = Math.hypot(x, z); return [x / l, z / l]; };
export const FIELDS: Field[] = [
  { id: 'shaneWest', home: [-2481, -646], a: u(.47, -.88), b: u(.87, .49), base: 18.3, line: 58, pitch: 12.2, h: 3.5, back: [[-2484.8, -654.2], [-2486.9, -651.6], [-2489.5, -646.5], [-2490, -643.6], [-2489.1, -640.3], [-2485.6, -637.6], [-2480.6, -634.5]], low: [[[-2471.8, -630.2], [-2466, -627], [-2444, -615]]], lowH: 1.2, dug: [{ x: -2482, z: -656.2, to: u(.88, .47), w: 6.6, d: 2.4, h: 2.3 }, { x: -2475.8, z: -632.1, to: u(.49, -.87), w: 7.6, d: 2.3, h: 2.3 }] },
  { id: 'shaneEast', home: [-2319, -689.5], a: u(-.83, -.55), b: u(-.56, .83), base: 18.3, line: 58, pitch: 12.2, h: 3.4, back: [[-2321.1, -697.4], [-2317.8, -696.3], [-2313.1, -694], [-2311.8, -691.6], [-2311, -688], [-2311.3, -686], [-2313.8, -682.1], [-2315.8, -680.1], [-2318.2, -678.9]], low: [[[-2321.1, -697.4], [-2332.6, -705.2]], [[-2322.9, -669], [-2326, -664.4]]], lowH: 1.2, dug: [{ x: -2320.3, z: -673.2, to: u(-.86, -.5), w: 7.8, d: 2.2, h: 2.3 }, { x: -2319, z: -700.1, to: u(-.55, .83), w: 7, d: 2, h: 2.3 }] },
  { id: 'elks', home: [-1648, 724.6], a: u(.527, -.85), b: u(.85, .527), base: 18.3, line: 60, pitch: 12.2, h: 4, back: [[-1651.7, 720.6], [-1653.6, 724], [-1654.1, 726.8], [-1652.7, 730.4], [-1648.4, 733.4]], hood: { front: [[-1650.4, 721.4], [-1649.6, 723.8], [-1649.2, 726.4], [-1649.2, 728.8], [-1648, 731.6]], h: 5.6 }, low: [[[-1675, 723.2], [-1664, 730.5], [-1633, 749.5], [-1606, 766]], [[-1598, 756], [-1595, 749], [-1593, 742], [-1592, 735], [-1591, 727], [-1592, 719], [-1593, 712], [-1595, 705]]], lowH: 1.5, dug: [{ x: -1650, z: 715.2, to: u(.9, .42), w: 7, d: 1.9, h: 2.2 }, { x: -1644.7, z: 737.5, to: u(.6, -.8), w: 6, d: 1.9, h: 2.2 }] },
  { id: 'civic', home: [809.6, 775.4], a: u(-.53, .85), b: u(.85, .53), base: 27.4, line: 84, pitch: 18.4, h: 7.6, back: [[789.3, 785.6], [797, 779], [802.9, 770.4], [809.5, 768.2], [816.7, 766.6], [825, 771.8], [834.3, 773.2]], hood: { front: [[797.5, 780.5], [802.5, 777.4], [809.4, 775.9], [819.6, 773.4], [826, 773]], h: 9.5 }, low: [[[834.3, 773.2], [842, 777.6], [850, 783.3]]], lowH: 3.6, dug: [{ x: 838.6, z: 780, to: u(-.47, .88), w: 8.6, d: 2.6, h: 2.4 }, { x: 787.4, z: 792, to: u(.88, .42), w: 10, d: 2.7, h: 2.4 }] },
  // Lincoln Park: four back to back round the snack stand, two more to the east. The two southern ones of the four have grass infields.
  { id: 'lincolnNW', home: [-3681, 233.8], a: u(-.986, -.164), b: u(.164, -.986), base: 18.3, line: 60, pitch: 13.1, h: 5.8, back: [[-3698.2, 235.2], [-3680.3, 238.6], [-3678.3, 237.5], [-3676.9, 235.9], [-3676.3, 230.9], [-3674.8, 223.4]], low: [[[-3703.4, 234], [-3743.9, 227.2], [-3741.6, 215.8], [-3736.7, 204.5], [-3730.6, 195.2], [-3723.3, 187.2], [-3714.3, 180.6], [-3697.7, 173.4], [-3680.9, 172.5], [-3665.8, 176.8], [-3669, 194]]], lowH: 1.2, dug: [{ x: -3700.5, z: 236.3, to: u(.164, -.986), w: 5.5, d: 2.4, h: 2.8 }] },
  { id: 'lincolnNE', home: [-3665.5, 237.2], a: u(.164, -.986), b: u(.986, .164), base: 18.3, line: 58, pitch: 13.1, h: 5.8, back: [[-3667.4, 223.6], [-3668.5, 228.6], [-3669.6, 236], [-3670, 239.5], [-3668.5, 241.8], [-3653.8, 244.4]], low: [[[-3648, 245.4], [-3609.7, 252], [-3608.1, 242.2], [-3607.4, 233.7], [-3608.2, 225], [-3612.3, 212.5], [-3617.6, 203.7], [-3625, 194.6], [-3634.7, 187], [-3659.9, 178.5], [-3663.3, 194]]], lowH: 1.2, dug: [{ x: -3650.9, z: 246.4, to: u(.164, -.986), w: 5.5, d: 2.3, h: 2.8 }] },
  { id: 'lincolnSW', home: [-3687.4, 252.3], a: u(-.986, -.164), b: u(-.164, .986), base: 18.3, line: 58, pitch: 14, h: 5.8, back: [[-3697.1, 244.3], [-3684.2, 246.6]], low: [[[-3704.9, 242], [-3745.6, 234.7], [-3747.5, 245.1], [-3747.9, 256.6], [-3746.7, 265], [-3743.1, 276.7], [-3737.4, 286.1], [-3729.7, 295.4], [-3720.3, 302.3], [-3711.4, 307.2], [-3702.4, 310], [-3693.2, 312], [-3691.6, 306], [-3684.8, 274.4]]], lowH: 1.2, dug: [{ x: -3701, z: 242, to: u(-.164, .986), w: 7.7, d: 2.5, h: 2.8 }, { x: -3682.4, z: 270.3, to: u(-.986, -.164), w: 7.6, d: 2.5, h: 2.8 }] },
  { id: 'lincolnSE', home: [-3666.5, 256.5], a: u(.986, .164), b: u(-.164, .986), base: 18.3, line: 58, pitch: 14, h: 5.8, back: [[-3653.2, 252.4], [-3668.9, 249.5], [-3671.2, 251.4], [-3673.5, 261.8], [-3674.7, 267.2]], low: [[[-3645, 253.9], [-3606.8, 261], [-3608.9, 273], [-3611.6, 280.6], [-3616.3, 289.6], [-3625, 299.6], [-3633.8, 306.8], [-3642.5, 311.3], [-3650.5, 314.3], [-3658, 315.8], [-3666.2, 316.2], [-3676, 315.4], [-3686.2, 312.8], [-3677.4, 275.2]]], lowH: 1.2, dug: [{ x: -3649.1, z: 252, to: u(-.164, .986), w: 7.9, d: 2.5, h: 2.8 }, { x: -3676.8, z: 271.2, to: u(.986, .164), w: 7.6, d: 2.5, h: 2.8 }] },
  { id: 'lincolnWest', home: [-3562.8, 330.5], a: u(-.966, -.257), b: u(.257, -.966), base: 18.3, line: 58, pitch: 13.1, h: 5.8, back: [[-3573.2, 336.4], [-3563.2, 339.1], [-3555.5, 335], [-3554.6, 333], [-3552.3, 324.9]], low: [[[-3582, 334], [-3624.4, 321.3], [-3622, 311.5], [-3618.5, 303.3], [-3612.7, 294.2], [-3605.7, 285], [-3598, 279.4], [-3588, 273.8], [-3579.8, 270.6], [-3571.2, 269.4], [-3561, 268.7], [-3550.3, 270.4], [-3538.8, 273.6], [-3550.6, 316]]], lowH: 1.2, dug: [{ x: -3577.5, z: 336.4, to: u(.257, -.966), w: 8.5, d: 2.5, h: 2.8 }, { x: -3550.2, z: 320.5, to: u(-.966, -.257), w: 8.5, d: 2.5, h: 2.8 }] },
  { id: 'lincolnEast', home: [-3536.6, 336.5], a: u(.257, -.966), b: u(.966, .257), base: 18.3, line: 58, pitch: 13.1, h: 5.8, back: [[-3541.6, 326.4], [-3542.7, 330], [-3544.5, 336], [-3540.2, 344], [-3534, 346.2], [-3532.2, 346.8]], low: [[[-3539.2, 317.6], [-3527.7, 275.4], [-3511.5, 280.1], [-3497.6, 289], [-3488.7, 297.9], [-3482.2, 307], [-3477.6, 318.3], [-3475.3, 329.9], [-3475.5, 341.5], [-3477, 350.6], [-3480.5, 361.2], [-3522, 349.6]]], lowH: 1.2, dug: [{ x: -3541.5, z: 322, to: u(.966, .257), w: 8.5, d: 2.5, h: 2.8 }] },
];
/** Rows of aluminium benches: middle, the way they look, length, rows. */
export const STANDS: { x: number; z: number; to: P2; w: number; n: number }[] = [{ x: -1658, z: 715.6, to: u(.85, .53), w: 14, n: 6 }, ...([[-3690.4, 238.9, .164, -.986], [-3690.6, 243.2, -.164, .986], [-3674.6, 234.1, -.986, -.164], [-3670.5, 230.9, .986, .164], [-3658.3, 245.6, .164, -.986], [-3659.8, 249.1, -.164, .986], [-3679.7, 259.1, -.986, -.164], [-3675.7, 261.2, .986, .164], [-3566, 340.6, .257, -.966], [-3551.6, 332, -.966, -.257], [-3545.9, 333.4, .966, .257], [-3538, 347.2, .257, -.966]] as const).map(([x, z, a, b]) => ({ x, z, to: u(a, b), w: 4.6, n: 3 }))];
/** Roofs on posts over the seats behind home plate: middle, the way they face, width, depth, height. */
export const ROOFS: { x: number; z: number; to: P2; w: number; d: number; h: number }[] = [{ x: -3557.5, z: 339.5, to: u(-.57, -.82), w: 5.6, d: 5.4, h: 4 }, { x: -3545, z: 342, to: u(.42, -.9), w: 5.6, d: 5.4, h: 4 }];

/** Courts with a net: middle, along the court, half the net's length and its height. */
export interface Court { x: number; z: number; to: P2; half: number; h: number }
const net = (x: number, z: number, to: P2, half = 6.4, h = .99): Court => ({ x, z, to, half, h }), E = u(-.52, .85);
/** The Elks Playfield's pickleball courts (6.1 by 13.4 m), two rows of three. */
export const PICKLE: Court[] = [[-1650, 645.8], [-1641.8, 651], [-1633.5, 656.2], [-1659.4, 661.3], [-1651.2, 666.5], [-1642.9, 671.7]].map(([x, z]) => net(x, z, u(.52, -.85), 3.35, .9));
export const COURTS: Court[] = [net(643.6, 811, E), net(657.1, 819.6, E), net(672.8, 829.3, E), net(686.5, 837.5, E), net(-2379.1, -544, u(-.5, .87)), net(-2392, -551, u(-.5, .87)), net(-942, 1016.2, u(-.52, .85)), ...[-596, -582, -568.7, -555].map(x => net(x, 1950.6, [0, 1])), ...[-608.8, -591.9].map(x => net(x, 1884.4, [0, 1])), net(-3419.6, 388.2, u(-.24, .97)), net(-3404.4, 392.1, u(-.24, .97))];
/** Tall chain link round the courts, with the gaps to walk in by. */
export const CAGES: { p: P2[]; h: number; gate: P2[] }[] = [
  { p: [[-2409, -540], [-2378.6, -522.7], [-2360.7, -554.1], [-2391.2, -571.4], [-2409, -540]], h: 3.05, gate: [[-2371, -536], [-2400, -555.6]] },
  { p: [[-957, 1027], [-939, 997], [-924, 1006], [-942, 1036], [-957, 1027]], h: 3.05, gate: [[-946, 1008.6]] },
  { p: [[640, 799], [645.2, 790.5], [712.7, 831.8], [693.3, 863.5], [625.7, 822.2], [640, 799]], h: 3.05, gate: [[675, 808.7], [660, 843.2], [632, 811.9]] },
  { p: [[-1652, 632], [-1620, 651], [-1642, 689], [-1677, 668], [-1652, 632]], h: 1.2, gate: [[-1636, 641.5], [-1631, 670], [-1664.5, 650]] },
  { p: [[-3422.6, 370.9], [-3393.9, 378.3], [-3401.7, 409.2], [-3430.1, 401.9], [-3422.6, 370.9]], h: 3.4, gate: [[-3397.8, 393.8]] },
];
/** Basketball hoops: foot of the post and the way the board looks. */
export const HOOPS: { x: number; z: number; to: P2 }[] = [{ x: -1240.5, z: 92.8, to: u(-.5, .87) }];
/** Playing fields as rectangles (four corners), with a goal at each short end: soccer goals, or the tall posts of football. */
export const PITCHES: { q: number[]; post?: boolean }[] = [[-2456, -672, -2381.8, -618, -2345.9, -667.3, -2420.1, -721.4], [-1632.9, 699.8, -1575, 735, -1551.2, 696, -1609, 660.7], [841.8, 915.4, 895, 829.2, 850.6, 801.8, 797.4, 888], [1187, 1927.5, 1075.2, 1932, 1079.5, 2039.4, 1191.3, 2034.8], [-883.5, 2192.2, -779.3, 2197.5, -776.6, 2145.4, -880.8, 2140.1]].map(q => ({ q }));
PITCHES.push({ q: [782.1, 910.2, 840, 816.4, 797.9, 790.5, 740.1, 884.2], post: true });
export interface Goal { x: number; z: number; to: P2; post: boolean }
export const GOALS: Goal[] = PITCHES.flatMap(({ q, post }) => { const c = [0, 2, 4, 6].map(i => [q[i], q[i + 1]] as P2), len = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]), [a, b, e, f] = len(c[0], c[1]) > len(c[1], c[2]) ? [c[1], c[2], c[3], c[0]] : c, m1: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m2: P2 = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2], to = u(m2[0] - m1[0], m2[1] - m1[1]), k = .04 * len(m1, m2); return [{ x: m1[0] + to[0] * k, z: m1[1] + to[1] * k, to, post: !!post }, { x: m2[0] - to[0] * k, z: m2[1] - to[1] * k, to: [-to[0], -to[1]] as P2, post: !!post }]; });

export type Kind = 'tower' | 'swing' | 'round' | 'climber' | 'spring' | 'ship' | 'tree' | 'zip' | 'kiosk';
/** One piece of play equipment. `yaw` turns it, `s` is its length or height in metres, `slide` says which ways its slides run (compass of the piece, quarter turns), `to` leads a bridge to the next deck. */
export interface Play { k: Kind; x: number; z: number; yaw: number; s: number; c: number; slide?: number[]; to?: P2 }
export interface Yard { name: string; pad: string; play: Play[] }
const p = (k: Kind, x: number, z: number, yaw: number, s: number, c = 0, o: Partial<Play> = {}): Play => ({ k, x, z, yaw, s, c, ...o });
export const YARDS: Yard[] = [
  { name: 'Shane Park playground', pad: 'shanePlay', play: [p('tower', -2313.4, -619.9, .1, 4.6, 0, { slide: [0], to: [-2308, -620.6] }), p('tower', -2308, -620.6, .1, 5.2, 1, { slide: [2, 1] }), p('tower', -2318.4, -621.9, .1, 3.6, 2, { slide: [2], to: [-2313.4, -619.9] }), p('climber', -2319.4, -616, 0, 2.4, 1), p('swing', -2295, -619.8, 1.4, 8.4, 0), p('round', -2301.5, -627, 0, 1.5, 1), p('spring', -2304, -615.6, .5, 1, 2)] },
  { name: 'Dream Playground', pad: 'dream', play: [p('tree', 706, 804.5, -.5, 5.4, 0), p('tower', 709.6, 797.6, -.5, 4.2, 1, { slide: [0], to: [706, 804.5] }), p('tower', 703.6, 811.8, -.5, 4, 2, { slide: [1, 2], to: [706, 804.5] }), p('round', 696.8, 809.4, 0, 2.1, 1), p('zip', 690.6, 800.8, -1, 13, 0), p('swing', 712.8, 813, 1.05, 7, 2), p('climber', 700.6, 800.2, .4, 2.2, 0), p('spring', 699, 816, .3, 1, 1), p('spring', 702, 817.6, 1.1, 1, 0), p('kiosk', 715.5, 815.4, .5, 3.6, 0)] },
  { name: 'Kintner playground', pad: 'kintner', play: [p('swing', 1156, 526, 1.09, 6.4, 0), p('tower', 1147.6, 519, .5, 3.6, 1, { slide: [1] }), p('climber', 1143, 513.4, 0, 1.8, 2), p('spring', 1150.6, 524.5, .5, 1, 0)] },
  { name: 'Crown Park playground', pad: 'crownPlay', play: [p('tower', -3151.6, -1517, .2, 3.2, 0, { slide: [1] }), p('spring', -3148.6, -1513.6, .4, 1, 2)] },
  { name: 'Kiel playground', pad: 'kielPlay', play: [p('swing', -965, 998.2, -.08, 6, 1), p('tower', -961.6, 1002.4, -.1, 2.8, 2, { slide: [3] })] },
  { name: 'Rains Park playground', pad: 'rainsPlay', play: [p('tower', 554.6, 1293.4, -.6, 3, 1, { slide: [0] }), p('climber', 551.4, 1290.6, 0, 1.6, 0)] },
  { name: 'Oak Street playground', pad: 'oakPlay', play: [p('tower', -588.3, 265.2, -.5, 3.2, 0, { slide: [0] }), p('climber', -590.6, 263.6, 0, 1.6, 1)] },
  { name: 'City Pier playground', pad: 'pierPlay', play: [p('ship', 99.6, -162.8, .35, 7, 0)] },
  { name: 'Elks playground', pad: 'elksPlay', play: [p('tower', -1677, 701.7, .5, 4.4, 0, { slide: [0], to: [-1678.9, 707.2] }), p('tower', -1678.9, 707.2, .5, 4.4, 1, { slide: [2] }), p('climber', -1672.6, 705.6, 0, 2.4, 2), p('swing', -1670.6, 697.4, .55, 6, 1)] },
];

/** Raised planting beds in the pier's car park, from the lidar's echo. */
export const BEDS: number[][] = [[107.4, -194, 108.2, -197.6, 110, -201.8, 111.2, -201.4, 112.2, -197, 112.9, -194, 111.6, -191.4, 109.2, -191, 107.9, -192], [81, -194.2, 82.4, -196, 84.2, -195.6, 84.8, -193.6, 83.6, -192, 81.6, -192.3], [77.3, -188.8, 79.2, -190.2, 81.2, -188.6, 82, -184.8, 81.8, -182.2, 79.6, -181.8, 78.4, -184]];

const OWN: Record<string, [string, number[], ...number[][]]> = {
  dream: ['N', [677, 806, 699.6, 819.4, 704.3, 820.2, 707.4, 818.3, 712.8, 821.9, 717.5, 820.9, 723.3, 811.7, 721.5, 805, 723.5, 801.7, 716.1, 795.9, 715.9, 793, 707.2, 787.9, 704.6, 789, 700.6, 795.7, 697, 796, 690.4, 792.6, 688.3, 788, 684, 788.7, 680.6, 786.7, 678.4, 787.2, 674.7, 793.4, 674.9, 796.4, 677, 797.6, 674.7, 801.1]],
  kintner: ['N', [1133, 519, 1156, 534, 1164, 521, 1145, 510, 1138, 510]],
  elksPlay: ['D', [-1682, 696, -1688, 705, -1673, 714, -1667, 705, -1671, 702, -1666, 693, -1673, 689, -1678, 698]],
};
export const pad = (id: string) => PADS[id] ?? OWN[id];
export const inside = (q: number[], x: number, z: number) => { let r = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > z !== q[j + 1] > z && x < (q[j] - q[i]) * (z - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) r = !r; return r; };

const box = (x: number, z: number, d: P2, l: number, w: number): number[] => { const [a, b] = [d[0] * l / 2, d[1] * l / 2], [c, e] = [-d[1] * w / 2, d[0] * w / 2]; return [x - a - c, z - b - e, x + a - c, z + b - e, x + a + c, z + b + e, x - a + c, z - b + e]; };
/** A painted line from a to b. */
const line = (a: P2, b: P2, w = .1): [0, number[]] => [0, box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, u(b[0] - a[0], b[1] - a[1]), Math.hypot(b[0] - a[0], b[1] - a[1]), w)];
const at = (o: P2, a: P2, s: number, b: P2 = a, t = 0): P2 => [o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t];
/** The four bases, home first. */
export const bases = (f: Field): P2[] => [f.home, at(f.home, f.a, f.base), at(f.home, f.a, f.base, f.b, f.base), at(f.home, f.b, f.base)];
export const mid = (f: Field) => u(f.a[0] + f.b[0], f.a[1] + f.b[1]);
const paint = (): [0, number[]][] => {
  const o: [0, number[]][] = [];
  for (const f of FIELDS) { const m = mid(f), n: P2 = [-m[1], m[0]]; for (const d of [f.a, f.b]) o.push(line(at(f.home, d, .8), at(f.home, d, f.line), .16));
    for (const k of [-1, 1]) { const c = at(f.home, n, k * 1.05); for (const e of [-.6, .6]) o.push(line(at(c, m, -.9, n, e), at(c, m, .9, n, e), .12)); for (const e of [-.9, .9]) o.push(line(at(c, m, e, n, -.6), at(c, m, e, n, .6), .12)); } }
  for (const c of PICKLE) { const n: P2 = [-c.to[1], c.to[0]], o0: P2 = [c.x, c.z], q = (l: number, w: number) => at(o0, c.to, l, n, w); for (const s of [-1, 1]) { o.push(line(q(-6.7, s * 3.05), q(6.7, s * 3.05), .06), line(q(s * 6.7, -3.05), q(s * 6.7, 3.05), .06), line(q(s * 2.13, -3.05), q(s * 2.13, 3.05), .06), line(q(s * 2.13, 0), q(s * 6.7, 0), .06)); } }
  { const d = HOOPS[0].to, h = at([HOOPS[0].x, HOOPS[0].z], d, 1.6), n: P2 = [-d[1], d[0]]; for (const s of [-1, 1]) o.push(line(at(h, d, -1.2, n, s * 1.83), at(h, d, 4.2, n, s * 1.83), .06)); o.push(line(at(h, d, 4.2, n, -1.83), at(h, d, 4.2, n, 1.83), .06)); let a = 0; const arc = (i: number) => at(h, d, Math.sin(i) * 6, n, Math.cos(i) * 6); for (; a < 3.1; a += .2) o.push(line(arc(a), arc(a + .2), .06)); }
  return o;
};
const ring = (x: number, z: number, r: number, n = 24) => Array.from({ length: n * 2 }, (_, i) => i % 2 ? z + Math.sin((i - 1) / n * Math.PI) * r : x + Math.cos(i / n * Math.PI) * r);
const quad = (x: number, z: number, d: P2, l: number, w: number, k: string): AData => ({ k, p: box(x, z, d, l, w) });
/** Hard ground under the courts, laid before their lines; and everything that lies on top of the lawns. */
const UNDER: AData[] = [{ k: 'A', p: [-2409, -540, -2378.6, -522.7, -2360.7, -554.1, -2391.2, -571.4] }, { k: 'A', p: [-957, 1027, -939, 997, -924, 1006, -942, 1036] }, { k: 'A', p: [640, 799, 645.2, 790.5, 712.7, 831.8, 693.3, 863.5, 625.7, 822.2] }, { k: 'A', p: [-3422.6, 370.9, -3393.9, 378.3, -3401.7, 409.2, -3430.1, 401.9] }];
const OVER: AData[] = [
  { k: 'A', p: [-1652, 632, -1620, 651, -1642, 689, -1677, 668] }, ...FIELDS.map(f => { const [, q, ...h] = pad(f.id); return { k: 'I', p: q, h } as AData; }), { k: 'I', p: ring(809.6, 775.4, 4) }, ...FIELDS.filter(f => f.pitch === 14).flatMap(f => [{ k: 'I', p: ring(...f.home, 3.6) }, { k: 'I', p: ring(...at(f.home, mid(f), f.pitch), 2.1) }, ...[f.a, f.b].map(d => quad(...at(f.home, d, 10.5), d, 16, .9, 'I'))]) /* dirt round home, the mound and the base lines of a grass infield */, ...YARDS.map(y => { const [k, q, ...h] = pad(y.pad); return { k, p: q, h } as AData; }),
  { k: 'A', p: pad('willsonCourt')[1] }, ...FIELDS.flatMap(f => f.dug.map(d => quad(d.x, d.z, d.to, d.d + .6, d.w + .4, 'C'))), ...STANDS.map(s => quad(s.x, s.z, s.to, s.n * .62 + .8, s.w + .8, 'C')), { k: 'P', p: [80, -211, 101, -215, 109, -212, 116, -206, 117, -200, 113, -186, 109, -179, 81, -173, 77, -181, 77, -204] }, ...BEDS.map(b => ({ k: 'S', p: b })),
  ...COURTS.slice(-2).map(c => { const p = box(c.x, c.z, c.to, 23.77, 10.97); return { k: 'N', sp: 'tennis', p, fr: p } as AData; }), { k: 'D', p: [-3683.6, 237.6, -3678.8, 238.8, -3675.8, 236.4, -3673.6, 223.8, -3668.4, 224.4, -3670.6, 239, -3668.6, 242.6, -3653, 245.4, -3652.6, 251.6, -3669, 249.2, -3672, 251.4, -3676, 274, -3683.6, 273, -3680.4, 251, -3683, 246, -3697, 243.6, -3698, 236] }, // the ground between the four fields
  { k: 'D', p: [-645, 1270.6, -644, 1267.4, -622, 1273.6, -624, 1282.6, -646, 1278] },
];
const near = (q: number[], x0: number, z0: number, x1: number, z1: number) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < q.length; i += 2) { a = Math.min(a, q[i]); c = Math.max(c, q[i]); b = Math.min(b, q[i + 1]); d = Math.max(d, q[i + 1]); } return a < x1 && c > x0 && b < z1 && d > z0; };
/** Where no tree may stand: on play ground, courts and infields, and in the way of what is built. */
/** On a ball field: in fair ground, or near home. */
const inPlay = (f: Field, x: number, z: number) => { const dx = x - f.home[0], dz = z - f.home[1], L = Math.hypot(dx, dz), m = mid(f); return L < 11 || L < f.line && (dx * m[0] + dz * m[1]) / L > .7; };
export const bare = (x: number, z: number) => FIELDS.some(f => inPlay(f, x, z)) || OVER.some(a => a.k !== 'S' && a.k !== 'P' && inside(a.p, x, z)) || UNDER.some(a => inside(a.p, x, z));
const offLine = (q: P2[], x: number, z: number) => { let m = 1e9; for (let i = 0; i + 1 < q.length; i++) { const [a, b] = q[i], dx = q[i + 1][0] - a, dz = q[i + 1][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - a - dx * t, z - b - dz * t)); } return m; };
let lines: [0, number[]][] | undefined;
/** Lays the parks' ground into a square of the map: once per load, in the worker. */
export function lay(d: ChunkData, cx: number, cz: number, size: number) {
  const x0 = cx * size, z0 = cz * size, x1 = x0 + size, z1 = z0 + size, mine = (q: number[]) => near(q, x0 - 2, z0 - 2, x1 + 2, z1 + 2), over = OVER.filter(a => mine(a.p)), under = UNDER.filter(a => mine(a.p)), ways = WAYS.filter(w => mine(w.p)), seats = BENCHES.filter(b => b.x >= x0 && b.x < x1 && b.z >= z0 && b.z < z1); if (!over.length && !under.length && !ways.length && !seats.length && !d.d) return;
  let a = d.a ?? []; a = a.map(q => q.fr && (q.sp === 'baseball' && FIELDS.some(f => inside(q.p, ...f.home) || Math.hypot(q.p[0] - f.home[0], q.p[1] - f.home[1]) < 95) || q.sp === 'pickleball') ? { ...q, fr: undefined } : q); // the map's own guess at the lines is a box round the whole field
  const i = a.findIndex(q => q.k === 'N'); d.a = i < 0 ? [...a, ...under, ...over] : [...a.slice(0, i), ...under, ...a.slice(i), ...over];
  const pt = (lines ??= paint()).filter(q => mine(q[1])); if (pt.length) d.pt = [...d.pt ?? [], ...pt];
  if (ways.length) d.r = [...d.r ?? [], ...ways.map(w => ({ k: 'D', c: 'pat', w: w.w, p: w.p }) as RData)]; if (seats.length) d.p = [...d.p ?? [], ...seats.map(b => ['bench', b.x, b.z, Math.atan2(b.to[0], b.to[1])] as Prop)];
  if (d.d) d.d = d.d.filter(b => !(b.c === 'cyc' && Math.hypot(b.p[0] + 604.07, b.p[2] + 404.4) < .5)); // the map took the roof of the footbridge for its deck
  if (d.t && (over.length || under.length || ways.length)) { const t = d.t, keep: number[] = []; for (let k = 0; k < t.length; k += 5) if (!bare(t[k], t[k + 1]) && offWay(t[k], t[k + 1]) > .7) keep.push(...t.slice(k, k + 5)); d.t = keep; }
  if (d.w) d.w = d.w.filter(w => w.k !== 'fence' || !CAGES.some(c => c.h > 2 && w.p.every((_, i) => i % 2 || offLine(c.p, w.p[i], w.p[i + 1]) < 1))); // the courts' fences are built with their gates
}
