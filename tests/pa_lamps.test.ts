import { FAR, lampsAround } from '../src/regions/pa/lamps';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
/** Lamps within reach of the edge come from every neighbour that exists, each read once; benches and distant lamps do not. */
export async function lightCrossesChunkEdges() {
  const map: Record<string, unknown[]> = { '0_0': [['lamp', 5, 5, 0]], '1_0': [['streetlamp', 130, 60, 0], ['bench', 129, 60, 0], ['lamp', 128 + FAR + 1, 60, 0]], '-1_-1': [['polelamp', -3, -3, 0]] }; let n = 0;
  const f = lampsAround(new Set([...Object.keys(map), '0_1']), async (x, z) => { n++; const p = map[x + '_' + z]; if (!p) throw new Error('offline'); return { p } as never; });
  const a = await f(0, 0); ok(a.length === 2 && a.some(q => q[1] === 130) && a.some(q => q[1] === -3), JSON.stringify(a)); ok(n === 3, `${n} read`); await f(0, 0); ok(n === 4, 'only the one that failed is asked for again'); ok((await f(1, 0)).length === 0 && n === 6, 'the other side');
}
