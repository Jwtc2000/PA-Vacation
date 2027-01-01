/** Gets the walk-in stores ready while the map loads. Apart from the rest (stores.ts), since the world is loaded before the game it belongs to. */
import type { Terrain } from '../../../world/types';
import { LAYOUTS, type Layout } from './layout';
import { STORE_NAMES } from './names';
import { ceilOf, frame, levelStores, PLANS, toWorld, type Frame } from './plans';

/** The stores of this map: empty until it is read, and in every region but Port Angeles. */
export const OPEN: { L: Layout; f: Frame; y: number; ceil: number; walls: unknown[]; open: number; staffed: boolean }[] = [];
/** Called as soon as the map is read, before the ground is drawn: levels the ground under the floors, and gives the shop signs that stand for these stores their names. */
export async function readyStores(T: Terrain, pois: { n: string; b: number }[], data: string) {
  const feet = new Map<number, number[]>(), tall = new Map<number, { g: number; e: number }>(), W = T.m;
  // the building's outline is in the data of the chunk it belongs to, which is one of those around its door
  await Promise.all([...new Set(PLANS.flatMap(p => { const f = frame(p), o: string[] = []; for (const [u, v] of [[0, 5], [0, p.deep], [p.right, p.deep], [-60, 20], [60, 20], [0, 60], [-100, 20], [100, 20]]) { const [x, z] = toWorld(f, u, v); o.push(`${Math.floor(x / W.chunk)}_${Math.floor(z / W.chunk)}`); } return o; }))].filter(k => W.chunks.some(c => c.join('_') === k)).map(async k => { const d = await (await fetch(`${data}c/${k}.json`)).json() as { b?: { i: number; p: number[]; g: number; e: number }[] }; for (const b of d.b ?? []) if (PLANS.some(p => p.b === b.i || p.through?.includes(b.i))) { feet.set(b.i, b.p); tall.set(b.i, b); } }));
  if (PLANS.some(p => !p.shell && !feet.has(p.b))) { console.warn('stores: a building is missing from the map, so none open'); return; }
  levelStores(T, feet); for (const p of PLANS) if (p.was) for (const q of pois) if (q.b === p.b && q.n === p.was) q.n = STORE_NAMES[p.id].name;
  OPEN.splice(0, OPEN.length, ...PLANS.map((p, i) => ({ L: LAYOUTS[i], f: frame(p), y: W.stores![i], ceil: ceilOf(p, W.stores![i], tall.get(p.b) ?? { g: 0, e: 0 }), walls: [], open: 0, staffed: false })));
}
