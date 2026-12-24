/** Shapes ships' hulls out of a few numbers. The bow points along +z, y 0 is the waterline, and everything goes into a world/kit.ts Kit,
 *  so a whole vessel is one mesh with the game's shared colour material. */
import * as THREE from 'three';
import type { Kit, PO } from '../../../world/kit';

export interface Hull {
  /** Length, beam, and how far the hull goes below the water. */ L: number; B: number; draft: number;
  /** Colour bands from the keel up: the height each one reaches amidships, and its colour. The last one ends at the deck. */ bands: [number, string][];
  /** How much higher the deck is at the bow and at the stern than amidships. */ bow: number; stern?: number;
  /** Length of the bow's taper and of the stern's, as shares of L, and the stern's width as a share of B. */ taper?: number; aft?: number; tran?: number;
  /** How far the stem leans forward, in metres. */ rake?: number; /** Deck colour. */ deck: string; /** Height of the rail above the deck. */ rail?: number; /** Gloss: lower is shinier. */ g?: number;
}
/** Where the sheer lifts the deck: 0 amidships, 1 at the end. */
const lift = (h: Hull, t: number) => t > .55 ? h.bow * ((t - .55) / .45) ** 2 : t < .3 ? (h.stern ?? 0) * ((.3 - t) / .3) ** 2 : 0;
/** Deck height above the water, `z` metres forward of the middle. */
export const deckAt = (h: Hull, z: number) => h.bands[h.bands.length - 1][0] + lift(h, z / h.L + .5);
/** Half the hull's width at t (0 stern, 1 stem) and k (0 keel, 1 deck). */
export function half(h: Hull, t: number, k: number) {
  const tp = h.taper ?? .35, af = h.aft ?? .2, tr = h.tran ?? .8, up = Math.min(1, .62 + .38 * Math.min(1, k * 2.4)); let w = 1;
  if (t > 1 - tp) { const u = (t - 1 + tp) / tp; w *= Math.max(0, 1 - u ** (1.5 + k * 1.3)); } // fuller at the deck than at the water
  if (t < af) w *= tr + (1 - tr) * Math.sin(t / af * Math.PI / 2);
  return h.B / 2 * w * up;
}
export function hull(k: Kit, h: Hull, n = 22) {
  const D = h.bands[h.bands.length - 1][0], rake = h.rake ?? h.L * .06, H = D + h.draft, at = (t: number, y: number): [number, number, number] => { const q = (y + h.draft) / H; return [half(h, t, q), y + lift(h, t) * Math.max(0, y) / D, -h.L / 2 + t * (h.L - rake * (1 - q))]; };
  const T = Array.from({ length: n + 1 }, (_, i) => 1 - (1 - i / n) ** 1.35); // closer together towards the bow, where the shape turns
  T[n] = 1; let y0 = -h.draft;
  for (const [y1, c] of h.bands) {
    const p: number[] = [], ix: number[] = []; for (const s of [1, -1]) { const o = p.length / 3; for (const t of T) for (const y of [y0, y1]) { const [x, yy, z] = at(t, y); p.push(x * s, yy, z); } for (let i = 0; i < n; i++) { const a = o + i * 2; s > 0 ? ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); k.add(g, { c, g: h.g ?? .45 });
    { const [a, ya] = at(0, y0), [b, yb] = at(0, y1), z = -h.L / 2; quad(k, [a, ya, z], [-a, ya, z], [-b, yb, z], [b, yb, z], { c, g: h.g ?? .45 }); } y0 = y1; // the flat stern
  }
  const p: number[] = [], ix: number[] = []; T.forEach((t, i) => { const [x, y, z] = at(t, D); p.push(x, y - (h.rail ?? 0), z, -x, y - (h.rail ?? 0), z); if (i) { const a = i * 2 - 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); k.add(up(g), { c: h.deck, g: .85 });
  if (h.rail) { // the inside of the bulwark
    const q: number[] = [], jx: number[] = []; for (const s of [1, -1]) { const o = q.length / 3; for (const t of T) { const [x, y, z] = at(t, D), i = Math.max(0, x - .06) * s; q.push(i, y - h.rail!, z, i, y, z); } for (let i = 0; i < n; i++) { const a = o + i * 2; s > 0 ? jx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : jx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); b.setIndex(jx); b.computeVertexNormals(); k.add(b, { c: h.bands[h.bands.length - 1][1], g: .6 });
  }
}
/** Turns a flat face so that it looks upwards. */
function up(g: THREE.BufferGeometry) { const N = g.attributes.normal; if (N.getY(Math.floor(N.count / 2)) >= 0) return g; const i = Array.from(g.index!.array); for (let j = 0; j < i.length; j += 3) [i[j + 1], i[j + 2]] = [i[j + 2], i[j + 1]]; g.setIndex(i); g.computeVertexNormals(); return g; }
type P3 = [number, number, number];
/** One flat face, corners in order; seen from the side they go round anticlockwise. */
export function quad(k: Kit, a: P3, b: P3, c: P3, d: P3, o: PO) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); k.add(g, o); }
/** A straight pole between two points. */
export function pole(k: Kit, a: P3, b: P3, r: number, o: PO = {}, n = 6) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, n, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); k.add(g, o); }
/** A deckhouse whose sides follow the hull: from z0 to z1, `inset` metres in from the hull's side, between two heights. Its front and back can lean (metres at the top). */
export function house(k: Kit, h: Hull, z0: number, z1: number, inset: number, y0: number, y1: number, o: PO, lean: [number, number] = [0, 0]) {
  const w = (z: number) => Math.max(.4, half(h, z / h.L + .5, 1) - inset), n = Math.max(1, Math.round((z1 - z0) / (h.L * .06))), Z = Array.from({ length: n + 1 }, (_, i) => z0 + (z1 - z0) * i / n), top = (z: number) => z + (z === z0 ? lean[0] : z === z1 ? lean[1] : 0);
  for (let i = 0; i < n; i++) { const a = Z[i], b = Z[i + 1], wa = w(a), wb = w(b), A = top(a), B = top(b); quad(k, [wa, y0, a], [wa, y1, A], [wb, y1, B], [wb, y0, b], o); quad(k, [-wa, y0, a], [-wb, y0, b], [-wb, y1, B], [-wa, y1, A], o); quad(k, [wa, y1, A], [-wa, y1, A], [-wb, y1, B], [wb, y1, B], o); }
  const a = w(z0), b = w(z1), A = top(z0), B = top(z1); quad(k, [a, y0, z0], [-a, y0, z0], [-a, y1, A], [a, y1, A], o); quad(k, [b, y0, z1], [b, y1, B], [-b, y1, B], [-b, y0, z1], o); return w;
}
/** Dark glass that glows warm at night (Kit's e is the glow). */
export const GLASS: PO = { c: '#2b2723', g: .12, e: 14 };
/** A row of windows down both sides of a house, standing a finger's width off it. */
export function windows(k: Kit, w: (z: number) => number, z0: number, z1: number, y0: number, y1: number, size: number, gap: number) {
  const n = Math.max(1, Math.floor((z1 - z0 + gap) / (size + gap))), step = (z1 - z0 + gap) / n; for (let i = 0; i < n; i++) { const a = z0 + i * step, b = a + step - gap, A = w(a) + .04, B = w(b) + .04; quad(k, [A, y0, a], [A, y1, a], [B, y1, b], [B, y0, b], GLASS); quad(k, [-A, y0, a], [-B, y0, b], [-B, y1, b], [-A, y1, a], GLASS); }
}
/** Rails along both sides: posts and two bars. */
export function rails(k: Kit, w: (z: number) => number, z0: number, z1: number, y: (z: number) => number, h = 1.1, c = '#f0f1ee', every = 3) {
  const n = Math.max(1, Math.round((z1 - z0) / every)); for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, x = w(z) * s; pole(k, [x, y(z), z], [x, y(z) + h, z], .035, { c }, 4); if (i < n) { const q = z0 + (z1 - z0) * (i + 1) / n, X = w(q) * s; for (const f of [1, .55]) pole(k, [x, y(z) + h * f, z], [X, y(q) + h * f, q], .03, { c }, 4); } }
}
