/** The place this page plays. One region is loaded at a time; `?region=pa` picks one, and an address without it opens HOME.
 *  A region's map data is built by tools/ into its own folder under public/ (see tools/regions/README.md). */
import type { Place } from '../regions/live';
/** A bus loop: the centre of the street at each of its four corners in driving order, each side's half width and how far from its centre the bus drives, and the stops (name, nearest point). */
export interface BusLine { buses: number; corners: [number, number][]; sides: [number, number][]; stops: [string, number, number][] }
export interface Region {
  id: string; /** What players call it. */ name: string; /** Folder of map data, with a trailing slash. */ data: string;
  /** The campus: its jobs, missions, landmarks, bus route and events only exist there. */ uw: boolean;
  /** Where a new visitor stands: x, z, facing. */ spawn: [number, number, number]; /** What the title screen circles, and the middle of the light it is seen in. Port Angeles has a camera path of its own (src/pa/titleCam.ts). */ title: [number, number];
  /** The title camera's circle, for a region without a path of its own: radius, height above the ground, height it looks at, and the angle it starts at (0 looks north, pi looks south). The campus uses 44, 19, 11, 2.2. */ orbit?: [number, number, number, number];
  /** Middle of the close aerial photograph, and of the square of finer relief over the region's mountain (far.json's rn). */ photoA: [number, number]; peak: [number, number];
  /** Sea level water: where the lake level is not the only water. Regions on the coast are all sea. */ sea: (x: number, z: number) => boolean;
  /** Whether the sea's water sheet is drawn around a camera here. Left out, the campus rule: only near Puget Sound. */ seaNear?: (x: number, z: number) => boolean;
  /** Everywhere a player can go, and the middle of it. */ zone: [number, number][]; center: [number, number];
  /** Its bus line, where it is not the campus loop. */ transit?: BusLine;
  /** The route line follows streets, where the map has few footpaths of its own. */ roadRoutes?: boolean;
  /** Traffic keeps to a lane on one-way streets wide enough for two. */ oneWayLanes?: boolean;
  /** Parked cars that are always there, beyond the ones the map data places: x, z, heading, and for one of a certain kind also 1, null, the kind and its paint. */ parked?: [number, number, number, number?, null?, string?, number?][];
  /** Real buses from a timetable (transit.json in its data folder), drawn by src/regions/pa/buses.ts. */ timetable?: boolean;
  /** Creeks to draw, from streams.json in its data folder (src/world/streams.ts). */ streams?: boolean;
  /** Salt water with waves, shallows and foam (src/regions/pa/sea.ts), and haze in the colour of the sky. */ realSea?: boolean;
  /** Trees past the view distance (src/regions/pa/farwoods.ts); needs farwoods.bin. */ farWoods?: boolean;
  /** The build makes WebP copies of the photographs. */ webp: boolean;
  /** A real place: its clock, sun and weather follow real life (src/regions/live.ts). The campus keeps its own short day. */ live?: Place;
  /** Where the phone's car service drops you, where the campus has its own list (STOPS in src/game/game.ts). The first is by the start point; a place name the map does not know falls back to it. */ stops?: { x: number; z: number; n: string }[];
}
const UW: Region = { id: 'uw', name: 'campus', data: 'data/', uw: true, spawn: [-300, 222, Math.PI / 2], title: [-161, 464], photoA: [-256, 1280], peak: [42367.9, 89023], sea: (x, z) => z > 3600 && x < -1700, zone: [], center: [-4, 224], webp: true };
const PA: Region = { id: 'pa', name: 'Port Angeles', data: 'data-pa/', uw: false, spawn: [-52, -165, 2.62 /* beside the transit center, facing along its canopy: the canopy and the bus shelter are both more than 4 m away and the 7 m behind the camera is clear */], title: [-120, -60], photoA: [0, 0], peak: [-2481, 13691.8], sea: () => true, seaNear: () => true, realSea: true, farWoods: true, streams: true, zone: [[-3604, 2347], [-3571, -2876], [3420, -2837], [3394, 2386]], center: [-100, -60], webp: false, roadRoutes: true, oneWayLanes: true, /* the open lot west of the Gateway garage, a short walk from where a visitor starts */ parked: [[-80.3, -164.7, 1.02], [-78.7, -167.2, 1.02], [-77.2, -169.8, 1.02], [-75.6, -172.3, 1.02], [-74.0, -174.9, 1.02, 1, null, 'taxi', 0], [-84.4, -160.4, -.56, 1, null, 'rentaltruck', 0]] /* in the rental yard beside the old garage, its truck by the way in as in a street view of 2015 */, live: { lat: 48.1181, lon: -123.4307, tz: 'America/Los_Angeles', station: 'KCLM' },
  /* places from public/data-pa/world.json near a footpath; Ediz Hook has no footpaths in the map yet, so the car service could not set you down there */
  stops: [{ x: -52, z: -165, n: 'Gateway Transit Center' }, { x: 128, z: -217, n: 'City Pier' }, { x: -214, z: -63, n: 'Conrad Dyar Fountain Park' }, { x: -150, z: 198, n: 'Veterans Memorial Park' }, { x: 253, z: 51, n: 'Haynes Viewpoint' }, { x: -554, z: -441, n: 'Valley Creek Estuary Park' }, { x: 950, z: 202, n: '9/11 Memorial Waterfront Park' }], timetable: true };
/* Edmonds: where a PA-Vacation trip starts, at the ferry dock. It looks down the lanes at the boat, with the waiting hall on the left. */
const EDMONDS: Region = { id: 'edmonds', name: 'Edmonds', data: 'data-edmonds/', uw: false, spawn: [59.6, 85.4, -1.968], title: [-70, 20], orbit: [230, 62, 14, 1.1], photoA: [0, 0], peak: [-55805, 4661.3], sea: () => true, seaNear: () => true, realSea: true, zone: [[-764, 1046], [-779, -843], [1279, -859], [1294, 1030]], center: [250, 100], webp: false, roadRoutes: true, live: { lat: 47.8129, lon: -122.3846, tz: 'America/Los_Angeles', station: 'KPAE' },
  stops: [{ x: 59.6, z: 85.4, n: 'Ferry terminal' }, { x: 540, z: 208, n: 'Centennial Plaza' }, { x: -272, z: 338, n: 'Fishing pier' }] };
const all: Record<string, Region> = { uw: UW, pa: PA, edmonds: EDMONDS };
/** Every region in the game, for the build (vite.config.ts), which leaves the campus's map out. */
export const REGIONS: readonly Region[] = [PA, EDMONDS];
/** Workers have no page address, so the page hands them its region id. */
export const regionOf = (id: string | null | undefined): Region => all[id ?? ''] ?? UW;
/** The map an address without `?region=` opens: PA-Vacation starts at the Edmonds ferry. The original game's campus is not part of this one: its row above only serves upstream's own tests, which run without a page. */
export const HOME = 'edmonds';
/** The region a page address asks for. Anything that is not a region of this game, the campus included, opens HOME. */
export const pageRegion = (search: string): Region => { const id = new URLSearchParams(search).get('region'); return REGIONS.find(r => r.id === id) ?? all[HOME]; };
export const REGION: Region = typeof location === 'undefined' ? UW : pageRegion(location.search ?? '');
/** The save slot of a region's player. The campus keeps the slot saves have always used; each other region has its own, so progress in one never shows up in another. */
export const slotOf = (id: string) => id === 'uw' ? 'me' : 'region:' + id;
/** A slot that belongs to one of the other regions. */
export const regionSlot = (k: unknown) => String(k).startsWith('region:');
