/** Where the Edmonds ferry dock lies on the map, in directions of its own: s runs from the sea (negative) to the shore, t runs south across the dock, both in metres.
 *  tools/edmonds/clear_terminal.py uses the same numbers. Heights are the map's own (metres above NAVD88). Everything was measured off the 2016 lidar. */
export const A = [.92192576, .38736661] as const;
/** Dock to map, and back. */
export const world = (s: number, t: number): [number, number] => [s * A[0] - t * A[1], s * A[1] + t * A[0]];
export const local = (x: number, z: number): [number, number] => [x * A[0] + z * A[1], z * A[0] - x * A[1]];
/** The turn that lays a group's x along s and its z along t. */
export const TURN = -Math.atan2(A[1], A[0]);
/** The game's yaw (atan2(dx, dz)) looking out to sea, and back to the shore. */
export const OUT = Math.atan2(-A[0], -A[1]), IN = Math.atan2(A[0], A[1]);
/** The boat's middle when it lies at the ramp, its far end out to sea. */
export const BERTH = { s: -188, t: 52 };
/** The dock's deck. */
export const DECK = 4.32;
/** The overhead walkway's floor: s, t of its middle, height. It drops from the boat's passenger deck to the waiting hall. */
export const WALK: [number, number, number][] = [[-131.5, 63.6, 10.12], [-126, 68, 10.2], [-78.7, 65.2, 9.6], [-41, 60, 8.2], [-3, 59, 6.4], [32, 60, DECK + .02]];
/** Where the boat's side gate is, for the walkway's last step aboard. */
export const GATE = { z: -57.6, w: 2.6 };
/** The covered rooms along the walkway: s from, to, t from, to, floor, roof. */
export const CABS: [number, number, number, number, number, number][] = [[-129, -122, 65, 72, 10.2, 14.2], [-82.5, -75, 61.4, 69, 9.6, 13.4], [-45, -37, 56, 64, 8.2, 11.6], [-7, 1, 55.2, 62.8, 6.4, 9.9]];
/** The waiting hall. */
export const HALL = { s0: 32, s1: 78, t0: 55.8, t1: 64, eave: 7.4, ridge: 8.9 };
