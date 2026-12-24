/** Where two players who challenge each other play. The original's chess tables stand on its Quad and its mog ring on Red Square; each of our maps has its own
 *  open, level ground for both, picked from the map data: nothing within 7 m of the ring or of the middle of the tables. */
import { REGION } from '../core/region';
import { SPOTS } from '../chess/cast';

export interface At { x: number; z: number }
/** Port Angeles: the lawn beside the fountain park, and the open ground behind Valley Creek's shore. Edmonds: the beach plaza south of Brackett's Landing, and Civic Center Field. */
export const GROUNDS: Record<string, { chess: At; ring: At }> = {
  pa: { chess: { x: -274, z: -39 }, ring: { x: -611, z: -498 } },
  edmonds: { chess: { x: 15, z: 60 }, ring: { x: 778, z: 118 } },
};
/** The middle of the mog ring. */
export const ring = (campus: At): At => GROUNDS[REGION.id]?.ring ?? campus;
/** Moves the chess tables, a little closer together than on the Quad. Before the game is set up. */
export function moveTables(id = REGION.id, L: At[] = SPOTS) {
  const to = GROUNDS[id]?.chess; if (!to) return; const n = L.length, x = L.reduce((a, s) => a + s.x, 0) / n, z = L.reduce((a, s) => a + s.z, 0) / n;
  for (const s of L) { s.x = to.x + (s.x - x) * .75; s.z = to.z + (s.z - z) * .75; }
}
