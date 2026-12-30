// Port Angeles: what the game (src/regions/pa/work.ts, races.ts) and the server (crew.js) both need to know about odd jobs and races.

/** Fixed places to stop: the middle of the ring, its name, and where the person waiting stands. */
export const SPOT = {
  sail: { x: -1008.9, z: -2517, n: 'Sail and Paddle Park', who: [-1008.4, -2514.6] }, hook: { x: 159.1, z: -2601, n: 'Harborview Park, Ediz Hook', who: [159.1, -2598.3] },
  court: { x: -216.6, z: 254.5, n: 'Clallam County Courthouse', who: [-214.2, 256] }, veterans: { x: -165.1, z: 172.1, n: 'Veterans Memorial Park', who: [-162.7, 173.6] },
  salmon: { x: -279.3, z: 36.9, n: 'Salmonberry Inn', who: [-281.7, 35.4] }, otter: { x: -165, z: -152.4, n: 'Sea Otter Hotel', who: [-167.2, -153.8] },
  college: { x: 1291.4, z: 1956.2, n: 'Peninsula College', who: [1292.4, 1958.8] }, park: { x: -3321.7, z: 407, n: 'Lincoln Park', who: [-3321, 404.4] },
};
/** Each job: the ring where it starts, dollars a stop and a kilometre, what must carry you, and the most people who can share it. */
export const JOBS = {
  pizza: { at: [-28.6, -75], each: 12, km: 14, most: 4 }, flowers: { at: [-99.8, 40.4], each: 12, km: 14, most: 4 }, parts: { at: [-1362.2, -682.3], each: 20, km: 14, need: 'wheels', most: 2 },
  ride: { at: [-96.3, -242.9], each: 25, km: 16, need: 'car', most: 4 }, beach: { at: [119, -147], each: 2, km: 0, need: 'foot', most: 4 },
};
/** Metres to a ring's edge, and from a bit of litter to whoever bags it. */
export const RING = 6, BAG = 1.3;
/** Speeds the time limit is worked out from, in m/s along the streets: easy to beat without racing. */
export const PACE = { car: 11, scooter: 8, bike: 6.5, board: 6, foot: 3.6 };
/** Seconds added to every limit, the share of the pay that a perfect run earns on top, and the extra for a job that at least two people helped with. */
export const SLACK = 25, TIP = .6, TEAM = .25;
/** The pay for the work itself, and a tip that shrinks with lateness and bumps. t: seconds taken, T: the limit. */
export function pay(each, n, perKm, km, t, T, bumps) { const base = Math.round(each * n + perKm * km), late = Math.max(0, t - T) / T; return { base, tip: Math.round(base * TIP * Math.max(0, 1 - late * 4) * .75 ** bumps) }; }
/** Metres between a race's checkpoints, and most people in one race. */
export const GATE = 120, FIELD = 8;
/** Races on foot; all the others are on wheels. */
export const AFOOT = ['pa-dash'];
/** A hike with friends: places to gather along the trail with the trailhead first, metres from one that count as there, seconds the rest wait there for somebody far behind, the longest it can last, the most people, and dollars for coming along and for each kilometre. */
export const HIKE = { rests: 6, near: 22, wait: 90, ms: 60 * 60000, most: 8, base: 25, km: 30 };
/** How long others can join before a race or job begins, and the count at the line. */
export const OPEN_MS = 60000, COUNT_MS = 5000;
