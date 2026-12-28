/** Takes one house out of the streets around it, while the player is in its rooms, and puts it back. Its walls would otherwise be in front of the windows and its solid outline around the furniture. */
import { G } from '../../../core/ctx';
import { CG, grp } from '../../../world/world';

export type Chunk = NonNullable<ReturnType<typeof G.world.chunkOf>>;
/** Where a house is in the lists of its chunk: its number, then where its triangles and its solid parts start and how many. */
const at = (c: Chunk, id: number) => { for (let i = 0; i < c.ranges.length; i += 5) if (c.ranges[i] === id) return c.ranges.slice(i + 1, i + 5); return null; };
export const stands = (c: Chunk, id: number) => !!at(c, id);
/** The chunk's buildings are its second solid shape, after the ground (World.collide). */
function solid(c: Chunk, idx: Uint32Array) {
  if (!c.res.col?.i.length || c.bodies.length < 2) return; G.phys.removeCollider(c.bodies[1], false);
  c.bodies[1] = G.phys.createCollider((idx.length ? G.R.ColliderDesc.trimesh(c.res.col.v, idx) : G.R.ColliderDesc.ball(.01).setTranslation(0, -900, 0)).setCollisionGroups(grp(CG.BUILD, 0xffff)).setFriction(.9));
}
/** Returns what puts the house back, for as long as this copy of the chunk is there. */
export function hollow(c: Chunk, id: number): () => void {
  const r = at(c, id), index = c.arch?.geometry.index; if (!r || !index) return () => { }; const [i, n, k, m] = r, a = index.array as Uint32Array, was = a.slice(i, i + n), show = () => { index.clearUpdateRanges(); index.addUpdateRange(i, n); index.needsUpdate = true; };
  a.fill(a[i], i, i + n); show(); if (c.res.col) { const all = c.res.col.i, left = new Uint32Array(all.length - m); left.set(all.subarray(0, k)); left.set(all.subarray(k + m), k); solid(c, left); }
  return () => { if (G.world.chunks.get(c.key) !== c) return; a.set(was, i); show(); if (c.res.col) solid(c, c.res.col.i); };
}
