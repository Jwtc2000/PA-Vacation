/** The log yards on the harbour between the marina and the old mill, and what floats and stands in the water beside them. Traced from the USGS aerial photograph,
 *  heights from the 2017 lidar. Plain numbers with no scene, so they can be tested. Metres: x east, z south, y above the sea level the map counts from. */
export type XZ = [number, number];
/** A deck of logs: its middle line from a to b, how long the logs are that lie across it, and how high it is stacked. */
export interface Deck { a: XZ; b: XZ; w: number; h: number }
const D = (ax: number, az: number, bx: number, bz: number, w: number, h: number): Deck => ({ a: [ax, az], b: [bx, bz], w, h });
export const DECKS: Deck[] = [
  // the long rows of the north yard, in pieces so that only the near ones are drawn log by log
  ...[[-2370, -1641, -2313, -1541], [-2352, -1654, -2303, -1553]].flatMap(([x0, z0, x1, z1]) => [0, 1, 2, 3].map(i => { const at = (t: number): XZ => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]; return { a: at(i / 4 + .004), b: at((i + 1) / 4 - .004), w: 11, h: [4.6, 5.2, 4.8, 5][i] }; })),
  D(-2355, -1588, -2330, -1541, 9, 4.2), D(-2334, -1655, -2321, -1631, 9, 3.4),
  // the decks by the wharf
  D(-2279, -1561, -2248, -1577, 10, 4.6), D(-2282, -1544, -2241, -1565, 11, 5.4), D(-2266, -1529, -2236, -1546, 11.5, 5.2), D(-2262, -1509, -2234, -1525, 11.5, 5.4), D(-2311, -1482, -2288, -1493, 9.5, 4.4), D(-2309, -1504, -2302, -1516, 9, 3.6),
  // the port's yard
  // the row behind the beach by the boatyard
  D(-1250, -703, -1204, -691.3, 7.5, 3), D(-1203, -691, -1159, -679.7, 7.5, 3),
  D(-2191, -1333, -2172, -1347, 10.5, 5), D(-2140, -1255.5, -2121, -1267, 9.5, 5.2), D(-2131, -1242, -2108, -1255, 11, 5.6), D(-2112, -1223, -2092, -1236, 9, 5), D(-2096, -1212, -2083, -1226, 7.5, 4.2),
  D(-2014, -1085, -2000, -1108, 11, 6), D(-1996, -1094, -1986, -1110, 9, 4.6), D(-1983, -1075, -1967, -1102, 8.5, 5.8), D(-2320, -1174, -2288, -1152, 12.5, 5.6), D(-2153, -1179, -2145, -1185, 8, 3.4), D(-2148, -1154, -2141, -1165, 8, 3.4), D(-2101, -1157, -2092, -1163, 8, 3.6), D(-2032, -1114, -2026, -1123, 8, 3.4),
];
/** Strings of boomsticks: logs chained end to end that pen in the log rafts. */
export const BOOMS: XZ[][] = [
  [[-2171, -1533], [-2155, -1509], [-2138, -1489], [-2126, -1465], [-2135, -1445], [-2157, -1434], [-2190, -1431], [-2212, -1440]],
  [[-2056, -1434], [-2031, -1412], [-2014, -1385], [-2006, -1357], [-2014, -1324], [-2042, -1305], [-2075, -1296], [-2108, -1296], [-2127, -1311]], [[-2168, -1377], [-2080, -1385], [-2058, -1429]], [[-2080, -1385], [-2025, -1355]],
  [[-2061, -2100], [-2064, -2050], [-2070, -1998], [-2069, -1957]], [[-1936, -2221], [-1900, -2190], [-1868, -2140], [-1838, -2085], [-1838, -2020], [-1842, -1987]], [[-2082, -2182], [-2030, -2162], [-1980, -2168], [-1936, -2221]],
  [[-1445, -879], [-1402, -912]], [[-1348, -940], [-1310, -974]],
];
/** Clusters of piles standing alone in the water, that ships and rafts tie up to. */
export const DOLPHINS: XZ[] = [[-2012, -1250], [-1992.5, -1248], [-2006, -1258], [-1874, -1174], [-1890.5, -1185], [-2063, -1267], [-2094, -1298], [-2056, -1434]];
/** The marina's breakwaters: a wall of piles and planks out from each shore, with the way in between them. */
export const WALLS: { a: XZ; b: XZ; top: number }[] = [{ a: [-1895, -1052], b: [-1634, -900], top: 4.6 }, { a: [-1594, -932], b: [-1566, -884], top: 4.6 }];
/** The chip and rock loader: a covered belt that climbs from the shore to a tower on the wharf, and the arm that hangs over the barge. */
export const BELT = { a: [-2054, -1189, 7.6], b: [-1934, -1184.8, 29.2], wide: 3.2, legs: [[-2020, -1188], [-1991, -1187], [-1960, -1186]] as XZ[] } as const;
export const TOWER = { x: -1928, z: -1190, yaw: .52, w: 8.5, l: 14, deck: 3.96, belt: 29.2, top: 34.5, mast: 50 } as const;
export const ARM = { a: [-1922, -1195.5, 27], b: [-1895, -1181, 17.5] } as const;
/** The barge that lies along the wharf's outside, deck height above the water. */
export const BARGE = { x: -1922.5, z: -1220, yaw: 1.088, L: 74, B: 16.5, deck: 2.9 } as const;
/** Another at the old mill's pier, where the lidar and the photograph both have one. */
export const BARGE2 = { x: -2279, z: -2003, yaw: .402, L: 70, B: 14.5, deck: 2.6 } as const;
/** The port's log stackers, where they stand between two loads: x, z and the way they face. */
export const STACKERS: [number, number, number][] = [[-2289, -1590, 2.6], [-2148, -1230, -.9], [-2030, -1096, 1.1]];
