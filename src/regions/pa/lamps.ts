/** Lamp light on the ground is painted chunk by chunk, from the chunk's own lamps. This finds the lamps just outside a chunk too, so that a pool of light carries on over the edge and is not cut off in a straight line. */
import type { ChunkData } from '../../world/types';

type Prop = NonNullable<ChunkData['p']>[number];
const KINDS = new Set(['streetlamp', 'polelamp', 'lamp', 'avelamp', 'busstop']);
/** The farthest a lamp's light reaches from its post: 15 m around a head that hangs 2.2 m out (masks() in src/world/gen.worker.ts). */
export const FAR = 17.2;

/** has: the chunks there are data for. load: fetches one. Each chunk is only read once. */
export function lampsAround(has: ReadonlySet<string>, load: (cx: number, cz: number) => Promise<ChunkData>, size = 128) {
  const got = new Map<string, Promise<Prop[]>>();
  const of = (cx: number, cz: number) => { const k = cx + '_' + cz; let p = got.get(k); if (!p) { p = load(cx, cz).then(d => (d.p ?? []).filter(q => KINDS.has(q[0]))).catch(() => { got.delete(k); return []; }); got.set(k, p); } return p; };
  return async (cx: number, cz: number): Promise<Prop[]> => {
    const l: Promise<Prop[]>[] = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if ((i || j) && has.has(cx + i + '_' + (cz + j))) l.push(of(cx + i, cz + j));
    return (await Promise.all(l)).flat().filter(q => q[1] > cx * size - FAR && q[1] < (cx + 1) * size + FAR && q[2] > cz * size - FAR && q[2] < (cz + 1) * size + FAR);
  };
}
