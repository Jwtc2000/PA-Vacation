/** Who may walk into which house. Everybody can open every door, in every way of playing; without a yes from here it is trespassing, which the police treat like taking a car (visit.ts).
 *  The hook for owning a house: whatever sells, rents or shares houses adds one rule, `welcome.push((id, region) => mine.has(id) ? 'own' : undefined)`. Numbers of houses are those of the map data (BData.i) and differ from region to region. */
export type Right = 'own' | 'guest';
export const welcome: ((id: number, region: string) => Right | undefined)[] = [];
export function rightTo(id: number, region: string): Right | undefined { let r: Right | undefined; for (const f of welcome) { const q = f(id, region); if (q === 'own') return q; r ??= q; } return r; }
