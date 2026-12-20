/** The place this page plays. One region is loaded at a time; `?region=pa` picks one, and the campus is the default.
 *  A region's map data is built by tools/ into its own folder under public/ (see tools/regions/README.md). */
/** A bus loop: the centre of the street at each of its four corners in driving order, each side's half width and how far from its centre the bus drives, and the stops (name, nearest point). */
export interface BusLine { buses: number; corners: [number, number][]; sides: [number, number][]; stops: [string, number, number][] }
export interface Region {
  id: string; /** What players call it. */ name: string; /** Folder of map data, with a trailing slash. */ data: string;
  /** The campus: its jobs, missions, landmarks, bus route and events only exist there. */ uw: boolean;
  /** Where a new visitor stands: x, z, facing. */ spawn: [number, number, number]; /** What the title screen circles. */ title: [number, number];
  /** The title camera's circle: radius, height above the ground, height it looks at, and the angle it starts at (0 looks north, pi looks south). The campus uses 44, 19, 11, 2.2. */ orbit?: [number, number, number, number];
  /** Middle of the close aerial photograph, and of the square of finer relief over the region's mountain (far.json's rn). */ photoA: [number, number]; peak: [number, number];
  /** Sea level water: where the lake level is not the only water. Regions on the coast are all sea. */ sea: (x: number, z: number) => boolean;
  /** Whether the sea's water sheet is drawn around a camera here. Left out, the campus rule: only near Puget Sound. */ seaNear?: (x: number, z: number) => boolean;
  /** Everywhere a player can go, and the middle of it. */ zone: [number, number][]; center: [number, number];
  /** Its bus line, where it is not the campus loop. */ transit?: BusLine;
  /** The build makes WebP copies of the photographs. */ webp: boolean;
}
const UW: Region = { id: 'uw', name: 'campus', data: 'data/', uw: true, spawn: [-300, 222, Math.PI / 2], title: [-161, 464], photoA: [-256, 1280], peak: [42367.9, 89023], sea: (x, z) => z > 3600 && x < -1700, zone: [], center: [-4, 224], webp: true };
/* Port Angeles: wide and high enough to look over downtown and the harbour, and to face the Olympic Mountains to the south as it starts. */
const ORB_R = 260, ORB_UP = 110, ORB_LOOK = 40, ORB_A0 = 3;
const PA: Region = { id: 'pa', name: 'Port Angeles', data: 'data-pa/', uw: false, spawn: [-55, -165, Math.PI], title: [-120, -60], orbit: [ORB_R, ORB_UP, ORB_LOOK, ORB_A0], photoA: [0, 0], peak: [-2481, 13691.8], sea: () => true, seaNear: () => true, zone: [[-3079, 1795], [-3050, -2873], [2453, -2842], [2429, 1826]], center: [-100, -60], webp: false };
const all: Record<string, Region> = { uw: UW, pa: PA };
/** Workers have no page address, so the page hands them its region id. */
export const regionOf = (id: string | null | undefined): Region => all[id ?? ''] ?? UW;
export const REGION: Region = regionOf(typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('region'));
