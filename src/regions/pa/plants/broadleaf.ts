/** Port Angeles's broadleaf trees in leaf: a bigleaf maple, a red alder and an ornamental cherry. The limbs are those of the bare winter tree (seasons.ts), so a street keeps its trees all year;
 *  leaves grow where its twigs are. Unit height, trunk on the origin. */
import * as THREE from 'three';
import { Rng } from '../../../world/types';
import { type Bare, bare } from '../seasons';
import { alderPic, blossomPic, cherryPic, maplePic } from './leaves';

const V = THREE.Vector3;
/** How big a card of leaves is to the twigs it covers, and how far the crown reaches from the trunk, to its height. That is about what the laser survey found in town, so that a tree is hardly stretched to fit its place, nor its leaves. */
const HABIT = { maple: { size: 1.25, reach: .37 }, alder: { size: 1.05, reach: .3 }, cherry: { size: 1.1, reach: .43 } };
export type Leafy = keyof typeof HABIT;
/** Leaves out the cards that hardly touch the crown (fewer than two others within one and a half times their half width): such a card reads as a green disc hanging in the air beside the tree. `p` holds four corners a card, `ix` six entries; only `ix` changes. */
export function attached(p: number[], ix: number[]) {
  const n = p.length / 12, mid = (i: number, k: number) => (p[i * 12 + k] + p[i * 12 + 6 + k]) / 2, far = (i: number, j: number) => Math.hypot(mid(i, 0) - mid(j, 0), mid(i, 1) - mid(j, 1), mid(i, 2) - mid(j, 2)), keep: number[] = [];
  for (let i = 0; i < n; i++) { const o = i * 12, r = Math.hypot(p[o] - p[o + 3], p[o + 1] - p[o + 4], p[o + 2] - p[o + 5]) * .75; let near = 0; for (let j = 0; j < n && near < 2; j++) if (j !== i && far(i, j) < r) near++; if (near > 1) keep.push(...ix.slice(i * 6, i * 6 + 6)); }
  ix.splice(0, ix.length, ...keep);
}
export function inLeaf(kind: Leafy, seed: number): Bare {
  const H = HABIT[kind], b = bare(seed), R = new Rng(seed + 5), P = b.leaf.attributes.position, p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = [], slim = H.reach / b.cr, at = (i: number) => new V().fromBufferAttribute(P, i).multiply(new V(slim, 1, slim)), mid = new V(0, .56, 0); b.wood.scale(slim, 1, slim);
  for (let i = 0; i < P.count; i += 4) {
    const foot = at(i).add(at(i + 1)).multiplyScalar(.5), d = at(i + 3).add(at(i + 2)).multiplyScalar(.5).sub(foot), s = d.length() * H.size;
    for (let k = 0; k < 2; k++) {
      const c = foot.clone().addScaledVector(d, .3 + k * .5).add(new V(R.r(-1, 1), R.r(-1, 1), R.r(-1, 1)).multiplyScalar(s * .3)), out = c.clone().sub(mid).multiply(new V(1, .8, 1)).normalize();
      const f = out.clone().lerp(new V(R.r(-1, 1), R.r(-.2, 1), R.r(-1, 1)), .5).normalize(), x = new V().crossVectors(f, new V(R.r(-1, 1), R.r(-1, 1), R.r(-1, 1))).normalize(), y = new V().crossVectors(f, x), o = p.length / 3, m = out.clone().lerp(new V(0, 1, 0), .35).normalize(), w = s * R.r(.38, .56);
      for (const [e, g] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(c.x + (x.x * e + y.x * g) * w, c.y + (x.y * e + y.y * g) * w, c.z + (x.z * e + y.z * g) * w); n.push(m.x, m.y, m.z); u.push(e / 2 + .5, g / 2 + .5); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }
  attached(p, ix);
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); leaf.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); leaf.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); leaf.setIndex(ix);
  let top = 0; for (const i of ix) top = Math.max(top, p[i * 3 + 1]); const r: number[] = []; for (const g of [b.wood, leaf]) g.scale(1 / top, 1 / top, 1 / top); const q = leaf.attributes.position; for (const i of ix) r.push(Math.hypot(q.getX(i), q.getZ(i))); r.sort((a, c) => a - c); return { wood: b.wood, leaf, cr: r[(r.length * .95) | 0] };
}
let maple: THREE.Texture | undefined;
/** For src/world/trees.ts: the tree at place `i` in its list (two maples with an alder between them, and the cherry), on the limbs wear() gives it in winter. */
export function grown(i: number, blossom: boolean): Bare & { wt: null; lt: THREE.Texture } {
  const kind: Leafy = i === 1 ? 'alder' : i > 2 ? 'cherry' : 'maple', lt = kind === 'alder' ? alderPic() : kind === 'maple' ? maple ??= maplePic() : blossom ? blossomPic() : cherryPic(); return { ...inLeaf(kind, 101 + i * 7), wt: null, lt };
}
