/** Where the boats and buses go: the trip there is now, and the day trips planned next (docs/DAY_TRIPS.md). A planned one is only a line on the lounge's notice board.
 *  To open one: build its map (tools/regions/README.md), add the region to src/core/region.ts and server/regions.js, then set `region` here. */
export interface DayTrip { id: string; /** What the board calls it. */ n: string; /** How you would get there. */ by: string; about: string; /** The map to load (src/core/region.ts), once there is one. */ region?: string }
export const TRIPS: DayTrip[] = [
  { id: 'pa', n: 'Port Angeles', by: 'This ferry, then the 123 bus', about: 'Harbor, mountains and a downtown to get lost in. Everyone aboard arrives together.', region: 'pa' },
  { id: 'victoria', n: 'Victoria, B.C.', by: 'Ferry from Port Angeles across the Strait', about: 'The Inner Harbour on foot, and the last boat home to catch.' },
  { id: 'hoh', n: 'Hoh Rain Forest', by: 'Bus west from Port Angeles', about: 'Moss, big trees and a quiet trail for a small group.' },
];
export const open = () => TRIPS.filter(t => t.region), planned = () => TRIPS.filter(t => !t.region);
