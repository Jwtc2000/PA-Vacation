/** The place this page plays. One region is loaded at a time; `?region=pa` picks one, and the campus is the default.
 *  A region's map data is built by tools/ into its own folder under public/ (see tools/regions/README.md). */
import type { Place } from '../regions/live';
/** A bus loop: the centre of the street at each of its four corners in driving order, each side's half width and how far from its centre the bus drives, and the stops (name, nearest point). */
export interface BusLine { buses: number; corners: [number, number][]; sides: [number, number][]; stops: [string, number, number][] }
export interface Region {
  id: string; /** What players call it. */ name: string; /** Folder of map data, with a trailing slash. */ data: string;
  /** The campus: its jobs, missions, landmarks, bus route and events only exist there. */ uw: boolean;
  /** Where a new visitor stands: x, z, facing. */ spawn: [number, number, number]; /** What the title screen circles. */ title: [number, number];
  /** Middle of the close aerial photograph, and of the square of finer relief over the region's mountain (far.json's rn). */ photoA: [number, number]; peak: [number, number];
  /** Sea level water: where the lake level is not the only water. Regions on the coast are all sea. */ sea: (x: number, z: number) => boolean;
  /** Everywhere a player can go, and the middle of it. */ zone: [number, number][]; center: [number, number];
  /** Its bus line, where it is not the campus loop. */ transit?: BusLine;
  /** Parked cars that are always there, beyond the ones the map data places: x, z, heading. */ parked?: [number, number, number][];
  /** The build makes WebP copies of the photographs. */ webp: boolean;
  /** A real place: its clock, sun and weather follow real life (src/regions/live.ts). The campus keeps its own short day. */ live?: Place;
}
const UW: Region = { id: 'uw', name: 'campus', data: 'data/', uw: true, spawn: [-300, 222, Math.PI / 2], title: [-161, 464], photoA: [-256, 1280], peak: [42367.9, 89023], sea: (x, z) => z > 3600 && x < -1700, zone: [], center: [-4, 224], webp: true };
const PA: Region = { id: 'pa', name: 'Port Angeles', data: 'data-pa/', uw: false, spawn: [-55, -165, Math.PI], title: [-120, -60], photoA: [0, 0], peak: [-2481, 13691.8], sea: () => true, zone: [[-3079, 1795], [-3050, -2873], [2453, -2842], [2429, 1826]], center: [-100, -60], webp: false, /* the open lot west of the Gateway garage, a short walk from where a visitor starts */ parked: [[-90.0, -178.0, 1.02], [-88.4, -180.6, 1.02], [-86.9, -183.1, 1.02], [-85.3, -185.7, 1.02], [-83.7, -188.2, 1.02]], live: { lat: 48.1181, lon: -123.4307, tz: 'America/Los_Angeles', station: 'KCLM' } };
const all: Record<string, Region> = { uw: UW, pa: PA };
/** Workers have no page address, so the page hands them its region id. */
export const regionOf = (id: string | null | undefined): Region => all[id ?? ''] ?? UW;
export const REGION: Region = regionOf(typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('region'));
