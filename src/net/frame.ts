/** Moving decks. Everyone aboard a boat under way sends positions as if it still lay at its dock, so a late packet never drags them through the seats, and the server's checks (speed,
 *  who hears whom) work as on land. This says how far a boat has carried someone since. Nothing moves until a map's boat fills these in (src/regions/edmonds/crossing.ts). */
export type Off = readonly [number, number];
const NONE: Off = [0, 0];
export const frame: { /** For a place on the map: is it on the player's own boat? */ at(x: number, y: number, z: number): Off; /** Where the player stands now. */ here(): Off; /** For another player. */ of(pid: string): Off } = { at: () => NONE, here: () => NONE, of: () => NONE };
