/** Where someone who ends up in the water goes back to when they were on a boat just before. Without a boat, or for anyone who fell in from the shore, it says nothing and the
 *  last dry land is used, as before. The Edmonds ferry fills it in (src/regions/edmonds/crossing.ts). */
export interface Dry { x: number; y: number; z: number; /** What to tell them. */ say: string }
export const overboard: { back(): Dry | null } = { back: () => null };
