/** The paper mill at the foot of Ediz Hook, closed since 2024: its blocks, tanks, stacks and conveyors as the 2017 lidar measured them. Plain numbers with no scene, so they can be tested.
 *  Inside the works, u runs along the long machine hall to the east-north-east and v across it towards the harbour; tops are metres above the map's zero. */
import type { XZ } from './yard';
const A = -28.5 * Math.PI / 180, C = Math.cos(A), S = Math.sin(A);
export const YAW = -A;
export const place = (u: number, v: number): XZ => [-2600 + u * C - v * S, -1900 + u * S + v * C];
/** u from and to, v from and to, top, paint, and what it stands on when that is a roof. */
export type Block = [number, number, number, number, number, number, number?];
export const PAINT = ['#a3a196', '#8d9592', '#7f8a89', '#969080', '#6f7b7d', '#5c686b', /* the machine halls */ '#c0c6cd', /* the boiler side: blue-grey sheet with a blue band */ '#8798a0', /* grey block sheds */ '#8b8c88'];
/** Roofs, one letter a block: light, grey or dark, as the aerial photograph has them. */
export const ROOFS = 'LLLLLLLLLGLGLGGLLGLLLLLGGL' + 'GGDDGLLGLLDLLLLGD' + 'GGGGGGG' + 'LDDGGDDDLD';
export const BLOCKS: Block[] = [
  // the wood yard and the pulp side
  [-193, -169, -48, -40, 20.3, 1], [-198, -180, -25.5, -7.5, 14.5, 3], [-180, -135.5, -25.5, -7.5, 11.2, 0], [-176.5, -135.5, -7.5, 21.5, 11.5, 0], [-135.5, -92, -26, 21.5, 23, 0], [-135.4, -105.5, 4.5, 21.4, 29, 1, 23],
  [-85.5, -74.5, -60, -40, 32, 2], [-82.5, -77.5, -59.9, -40.1, 38, 2, 32], [-85.5, -33, -40, -23, 23.4, 0], [-68, -31.5, -60, -40, 19.2, 1], [-64, -56, -54, -46, 25, 2, 19.2], [-31.5, -25.5, -60.5, -38, 15, 4], [-73, -38, -23, -16.5, 10, 3],
  [-62, -39, 20, 29, 14.8, 1], [-39, -25, 21.5, 32, 22, 7], [-48, -38.5, 34, 46.5, 33, 7], [-38.5, -24.5, 31.5, 54, 35.6, 7], [-24.5, -17, 25, 46.5, 24.5, 7], [-73, -58, 34.5, 46.5, 22.6, 3], [-58, -48, 36, 46, 14.8, 4], [-60, -28.5, 54.5, 72, 16.7, 7], [-28.5, -17, 54.5, 72, 14.3, 7], [-94, -73.5, 57.5, 66, 8.7, 3],
  [2, 10, -24, -12, 9.3, 1], [-160, -143, -50, -43, 8.7, 4], [-145, -138, -71, -61, 8.6, 4],
  // the boiler house and the machine halls
  [21.5, 28, -57, -22, 16.6, 4], [28, 108, -59, 3.5, 17.4, 6], [35, 98, 3.5, 10, 17.5, 6], [108, 218.5, -59, -38, 19.3, 6], [108, 212, -38, -12, 19.3, 6], [212, 218.5, -38, -12, 14.6, 6], [218.5, 270, -59, -12, 14.6, 6],
  [26, 39, -59, -43.5, 25, 2, 16], [71, 84, -48, -43.5, 25.2, 4, 17.4], [52.5, 90, -44.5, -37.5, 22.3, 2, 17.4], [41, 52.5, -32, -18, 20.1, 4, 17.4], [52.5, 60, -32, -18, 22.1, 2, 17.4], [108.1, 127, -38, -22.5, 20.6, 4, 19.3], [144, 149, -38, -31, 22.5, 5, 19.3], [206, 211.5, -39, -32, 22.6, 5, 19.3], [40.5, 60, 9.5, 24, 25.5, 2], [58.5, 78.5, -13, -6, 30.6, 5, 17.4],
  ...[151, 163.5, 176, 188.5].map((u): Block => [u, u + 6, -49, -46.5, 21.6, 5, 19.3]), ...[170, 182, 194].map((u): Block => [u, u + 6, -33, -30.5, 21.6, 5, 19.3]),
  [28.5, 35.5, -71, -59, 15.7, 4], [59, 72, -67.5, -59, 9.6, 3], [41, 53, -64.5, -59, 9, 3], [120.5, 132, -67.5, -59, 14, 4], [140, 149, -67.5, -59, 15.2, 1], [149, 169, -66, -59, 14.9, 4], [169, 183.5, -67.5, -59, 14.5, 1], [22, 33.5, -1.5, 13, 12.2, 4], [60, 73, 15, 33, 9.4, 8], [17, 32.5, 15, 25, 16.5, 5],
];
/** Upright tanks: middle, radius, top, and colour where a street photo shows it. */
export const TANKS: [number, number, number, number, string?][] = [[-36.5, -66.5, 6.5, 23.6], [-15.5, -50, 9.8, 13.1], [7.5, -50, 9.8, 13.1], [-2.5, -33.5, 6.7, 27.2], [-80, -14.5, 6, 21.5], [-100.5, -56, 4, 14.6], [-100.5, -46.5, 4, 14.6], [-92, -57, 3.5, 11.2], [-121, -60, 3, 11.1], [-127, -48, 2.5, 8.7], [-121, -48, 2.5, 8.6], [78.5, -64.7, 4.8, 16.5], [97, -63.3, 3.4, 16], [108.5, -65.5, 6.3, 23.2], [118, -64.8, 3, 13.1], [114.7, -.5, 3.8, 18.2, '#9a5a34'], [123, -4.5, 2.9, 21.2, '#bfc5ca'], [49.5, 33, 7.8, 10.9, '#a7adb5'], [31, 30, 2.5, 18]];
/** The white tanks east of the halls, on the map itself: x, z, radius, top. */
export const FARM: [number, number, number, number][] = [[-2345.3, -2090.4, 19.1, 16], [-2312.5, -2114.4, 12.8, 15.8], [-2289.3, -2130.8, 10.1, 16.2], [-2273.2, -2142.3, 6.4, 15.5], [-2260.4, -2151.9, 6.4, 15.6], [-2251.6, -2161.5, 3.2, 14.9], [-2244.9, -2165.2, 3.7, 14.9]];
/** Chimneys: middle, radius at the top, top. */
export const STACKS: [number, number, number, number][] = [[56.4, -5, 1.3, 51], [18.7, 21, .8, 42.5], [-79.2, 35.4, .9, 42.5], [26.4, 11.1, .55, 33.6], [45.3, 11.2, .55, 32.6]];
/** The tall round-shouldered silo: radius and height, from the ground up. */
export const SILO = { u: -110, v: 47, wall: [[15.4, 2], [15.2, 6], [14.2, 12], [12.6, 18.5], [10.8, 25], [8.6, 31], [6.4, 34.4], [3, 36], [.01, 36.6]] as [number, number][] };
/** Covered conveyors: from and to (u, v, top), width. */
export const BELTS: [[number, number, number], [number, number, number], number][] = [[[-238, -21, 7.6], [-209, -21, 14.6], 3], [[-206, -31, 9], [-60, -31, 31.5], 3.4], [[-199, 16, 11], [-110, 47.5, 39], 3.4], [[-198.5, 20, 13.2], [-198.5, 50, 8], 2.8], [[-80, 30, 11.5], [-26, 30, 25.6], 2.8], [[-10, 26, 9], [58, 26, 23], 2.8]];
/** Where conveyors change direction. */
export const JUNCTIONS: Block[] = [[-210, -204, -34, -17, 15.4, 4], [-204, -195.5, 12, 20.5, 14, 4], [-206, -196, 45, 51, 9.5, 4], [-64, -52, -34, -29.5, 32.5, 4, 23.4]];
/** Pipe bridges on frames, corner by corner, and the height of their top. */
export const PIPES: { p: XZ[]; top: number; w: number }[] = [{ p: [[-25.5, -44], [28, -44]], top: 15.8, w: 6 }, { p: [[-91, -22], [-91, 41], [-80, 53.3], [-13, 53.7], [-13, -9]], top: 13, w: 3.2 }, { p: [[-11.5, 16.5], [17, 16.5]], top: 13.2, w: 3 }, { p: [[-132, -61], [-132, -33]], top: 9.5, w: 2.4 }, { p: [[-92, -22], [-26, -21.5]], top: 12.5, w: 2.4 }];
/** Sheds on the harbour side: outline on the map, top. */
export const HALLS: { p: XZ[]; top: number }[] = [
  { p: [[-2406.3, -1997], [-2377.1, -1941.6], [-2380.7, -1926.3], [-2367.9, -1933], [-2346.4, -1930.1], [-2340.5, -1921], [-2323.3, -1919.5], [-2322.8, -1925], [-2330.2, -1925.6], [-2357.7, -1977.9], [-2348.1, -1982.9], [-2366.6, -2018.7]], top: 13.4 },
  { p: [[-2324, -1940.6], [-2320.1, -1880.8], [-2271, -1884.1], [-2274.7, -1943.8]], top: 9.6 }, { p: [[-2489.8, -1911.8], [-2503.2, -1861.3], [-2488, -1857.3], [-2474.6, -1907.8]], top: 9.3 }, { p: [[-2309, -1961.5], [-2308.2, -1949.3], [-2276.2, -1951.6], [-2277, -1963.7]], top: 13.5 }, { p: [[-2327.3, -1962.3], [-2326.3, -1948], [-2308.2, -1949.3], [-2309, -1961.5]], top: 10.6 }, { p: [[-2369.2, -1893.2], [-2366.8, -1888.2], [-2360.8, -1891.1], [-2363.1, -1896.1]], top: 12.5 }];
/** The covered bridge that runs from the machine hall over the paper store to the wharf. */
export const BRIDGE = { a: [-2404, -2052, 16.2], b: [-2337.5, -1927, 15.9], w: 6.4 } as const;
/** The walls that face Ediz Hook Road, from street photos of March 2015: u from and to, v of the wall, top. White above a ledge of pipes, grey below it. */
export const FACES: [number, number, number, number][] = [[35, 98, 10, 17.5], [98, 108, 3.5, 17.4], [108, 212, -12, 19.3], [212, 270, -12, 14.6]];
