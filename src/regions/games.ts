/** Where the original's mog ring would stand on our maps, instead of its Red Square: open, level ground with nothing within 7 m. Nobody can start a mog battle there (src/net/duel.ts).
 *  Chess tables: src/regions/pa/chess/tables.ts. */
import { REGION } from '../core/region';

export interface At { x: number; z: number }
/** Port Angeles: the open ground behind Valley Creek's shore. Edmonds: Civic Center Field. */
export const GROUNDS: Record<string, { ring: At }> = { pa: { ring: { x: -611, z: -498 } }, edmonds: { ring: { x: 778, z: 118 } } };
/** The middle of the mog ring. */
export const ring = (campus: At): At => GROUNDS[REGION.id]?.ring ?? campus;
