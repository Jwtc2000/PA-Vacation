/** The shore pine of Port Angeles's waterfront: a short trunk that leans a little, bare for a third of its height, a few heavy limbs, and a dense dark crown in rounded lumps,
 *  wider than a fir's and flat on top where the wind keeps it down. Drawn from street photos of Marine Drive and the estuary (Mapillary, CC BY-SA 4.0). Tree kind 5.
 *  Unit height, foot on the origin; the needles are the fir's sprays of plants/leaves.ts, set in tufts that point out and up. */
import * as THREE from 'three';
import { Rng } from '../../../world/types';
import { SPRAY } from './leaves';
import type { Conifer } from '../conifers';

const V = THREE.Vector3, WIDE = .43;
const mk = ([p, n, u, i]: number[][]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); return g; };
export function shorePine(seed = 61): Conifer {
  const R = new Rng(seed), W: number[][] = [[], [], [], []], L: number[][] = [[], [], [], []], Y = new V(0, 1, 0);
  /** A round limb through the points, r0 thick at its foot and r1 at its end. */
  const limb = (P: THREE.Vector3[], r0: number, r1: number, n = 7) => {
    const k = W[0].length / 3; P.forEach((p, j) => { const t = j / (P.length - 1), r = r0 + (r1 - r0) * t, d = (P[Math.min(j + 1, P.length - 1)]).clone().sub(P[Math.max(j - 1, 0)]).normalize(), a = new V().crossVectors(d, Math.abs(d.y) > .9 ? new V(1, 0, 0) : Y).normalize(), b = new V().crossVectors(d, a); for (let i = 0; i <= n; i++) { const w = i / n * Math.PI * 2, o = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); W[0].push(p.x + o.x * r, p.y + o.y * r, p.z + o.z * r); W[1].push(o.x, o.y, o.z); W[2].push(i / n, t * 3); } });
    for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < n; i++) { const a = k + j * (n + 1) + i, b = a + n + 1; W[3].push(a, a + 1, b, a + 1, b + 1, b); }
  };
  /** The dark inside of a lump: a ball of needles that faces down, so no light reaches it and no sky shows through the crown. */
  const [s0, s1, t0, t1] = SPRAY[0], ball = (c: THREE.Vector3, r: number) => { const k = L[0].length / 3, n = 7, m = 4; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const b = j / m * Math.PI, a = i / n * Math.PI * 2, d = new V(Math.sin(b) * Math.sin(a), Math.cos(b) * .62, Math.sin(b) * Math.cos(a)); L[0].push(c.x + d.x * r, c.y + d.y * r, c.z + d.z * r); L[1].push(d.x * .2, -.95, d.z * .2); L[2].push(s0 + (s1 - s0) * (.42 + .16 * (i % 2)), t0 + (t1 - t0) * (.4 + .2 * (j % 2))); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = k + j * (n + 1) + i, b = a + n + 1; L[3].push(a, b, a + 1, a + 1, b, b + 1); } };
  const lean = new V(.075, 0, -.04), bend = (y: number) => new V(lean.x * y * (2 - y) + Math.sin(y * 7) * .014, y - .02, lean.z * y * (2 - y) + Math.cos(y * 5) * .012), stem = [0, .12, .26, .4, .54, .68, .8].map(bend); limb(stem, .036, .012, 9);
  const lumps = Array.from({ length: 15 }, (_, i) => { const t = (i + .5) / 15, a = i * 2.4 + R.r(-.35, .35), y = .44 + t * .43 + R.r(-.02, .02), r = i > 12 ? R.r(0, .09) : WIDE * R.r(.5, .72) * Math.sin(Math.PI * Math.min(1, .34 + t * .58)), top = bend(1); return { c: new V(top.x + Math.sin(a) * r, y, top.z + Math.cos(a) * r), r: R.r(.15, .2) - t * .03 }; });
  for (const q of lumps) {
    const from = stem[2 + Math.min(4, Math.max(0, Math.floor((q.c.y - .36) / .13)))], mid = from.clone().lerp(q.c, .55); mid.y -= .04; limb([from, mid, q.c.clone().add(new V(0, -.02, 0))], .016, .005, 5); ball(q.c, q.r * .66);
    for (let i = 0; i < 130; i++) {                                                                                    // tufts all over the lump, fewer underneath
      const u = 1 - 1.8 * (i + .5) / 130, a = i * 2.39996 + R.r(-.25, .25), s = Math.sqrt(1 - u * u), d = new V(Math.sin(a) * s, u, Math.cos(a) * s), p = q.c.clone().add(new V(d.x, d.y * .66, d.z).multiplyScalar(q.r * R.r(.62, .98))), e = Math.hypot(p.x - lean.x, p.z - lean.z); if (e > WIDE) { p.x = lean.x + (p.x - lean.x) * WIDE / e; p.z = lean.z + (p.z - lean.z) * WIDE / e; } p.y = Math.min(.985, p.y);
      const out = d.clone().lerp(Y, .3).add(new V(R.r(-.3, .3), R.r(-.2, .2), R.r(-.3, .3))).normalize(), side = new V().crossVectors(out, new V(R.r(-1, 1), R.r(-1, 1), R.r(-1, 1))).normalize(), l = R.r(.042, .064), w = l * R.r(.8, 1.05), [u0, u1, v0, v1] = SPRAY[i % 3 ? 0 : 1], k = L[0].length / 3, m = d.clone().multiplyScalar(.7).add(new V(p.x, p.y - .5, p.z)).normalize().lerp(Y, .2).normalize();
      for (const [f, g] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { L[0].push(p.x + side.x * f * w + out.x * (g - .25) * l, Math.min(1, p.y + side.y * f * w + out.y * (g - .25) * l), p.z + side.z * f * w + out.z * (g - .25) * l); L[1].push(m.x, m.y, m.z); L[2].push(f > 0 ? u1 : u0, g ? v1 : v0); } L[3].push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
  return { wood: mk(W), leaf: mk(L), cr: WIDE + .03 };
}
