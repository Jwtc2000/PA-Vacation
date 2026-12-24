/** The map has the marina's gangways as level footbridges hanging in the air at the height of the shore. The harbour (harbour.ts) builds them as ramps down to the floats,
 *  so the world builder leaves these out. Kept apart from the rest of the harbour because it runs in the world builder's worker. */
const AT = [[-1471, -626.3], [-1426, -700.4], [-1404.3, -728], [-1918.9, -977.2], [-1946.9, -929.2], [-1669.5, -758.2]];
/** Whether a deck from the map is one of them. p is x, y, z triples. */
export const isRamp = (d: { p: number[]; c: string }) => { if (d.c !== 'foo') return false; for (let i = 0; i < d.p.length; i += 3) if (AT.some(a => Math.hypot(a[0] - d.p[i], a[1] - d.p[i + 2]) < 1)) return true; return false; };
