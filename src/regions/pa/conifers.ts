/** Port Angeles's evergreens: a Douglas fir with open, level boughs and a western red cedar, broad, dense and drooping, down to the ground. Street photos show
 *  both dark and hard to see through, so a dark core stands inside the boughs. Trees of unit height; the needles are pictures from the pine model. */
import * as THREE from 'three';
import { U } from '../../world/materials';
import { dust } from './snow';
import { type ChunkData, Rng } from '../../world/types';

export interface Conifer { wood: THREE.BufferGeometry; leaf: THREE.BufferGeometry; cr: number }
/** A large and a small spray in the pine model's picture, as left, right, stem end and tip. */
const SPRAY = [[.525, .94, .025, .59], [.715, .945, .64, .955]];
const V = THREE.Vector3;
interface Shape { seed: number; /** Lowest bough, and rows of them. */ foot: number; rows: number; /** Boughs in the lowest row and the highest. */ n: [number, number]; r: number; /** How the outline tapers: 1 is a cone, less is rounder. */ taper: number; /** Slope of the boughs at foot and top (down is negative). */ droop: [number, number]; wide: number; core: number }
export const FIR: Shape = { seed: 11, foot: .13, rows: 28, n: [10, 4], r: .19, taper: .8, droop: [-.42, .3], wide: .8, core: .2 }, CEDAR: Shape = { seed: 23, foot: .045, rows: 30, n: [11, 5], r: .215, taper: .62, droop: [-.75, -.35], wide: .85, core: .34 };

const mk = ([p, n, u, i]: number[][]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); return g; };
export function conifer(S: Shape): Conifer {
  const R = new Rng(S.seed), W: number[][] = [[], [], [], []], L: number[][] = [[], [], [], []], edge = (t: number) => S.r * Math.pow(1 - t, S.taper) + .008;
  const ring = (n: number, rows: [number, number][], uv: number, down: number, rough: number) => {      // a turned shape: trunk and core
    const k = W[0].length / 3; rows.forEach(([r, y], j) => { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = r * (1 + (i % n ? Math.sin(i * 5.3 + j * 2.1) : 0) * rough); W[0].push(Math.sin(a) * q, y, Math.cos(a) * q); W[1].push(Math.sin(a) * (1 - down), -down, Math.cos(a) * (1 - down)); W[2].push(i / n * uv, y * uv * 3); } });
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const a = k + j * (n + 1) + i, b = a + n + 1; W[3].push(a, a + 1, b, a + 1, b + 1, b); }
  };
  ring(9, [[.024, -.02], [.017, .06], [.013, .3], [.002, .99]], 1, 0, 0);
  const core: [number, number][] = [[.012, S.foot + .015]]; for (let j = 0; j <= 7; j++) { const t = j / 7; core.push([edge(t * .93) * S.core * (1 - t * .8), S.foot + .035 + t * (.88 - S.foot)]); } core.push([.002, .975]); ring(9, core, 3, .8, .16);
  /** One spray from p along d, `side` lying across it. */
  const spray = (p: THREE.Vector3, d: THREE.Vector3, side: THREE.Vector3, l: number, w: number, small = 0) => {
    const [u0, u1, v0, v1] = SPRAY[small], k = L[0].length / 3, flip = R.n() < .5, up = new V().crossVectors(side, d); if (up.y < 0) up.negate();
    for (const [a, b] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) {
      const q = p.clone().addScaledVector(side, a * w).addScaledVector(d, b * l); if (b) q.y -= l * .07; L[0].push(q.x, q.y, q.z);
      const n = new V(q.x, 0, q.z).normalize().multiplyScalar(.75).addScaledVector(up, .45).add(new V(0, .12, 0)).normalize(); L[1].push(n.x, n.y, n.z); L[2].push((a > 0) === flip ? u0 : u1, b ? v1 : v0);
    } L[3].push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const Y = new V(0, 1, 0); for (let i = 0; i < S.rows; i++) {
    const t = i / (S.rows - 1), y = S.foot + Math.pow(t, .93) * (.955 - S.foot), n = Math.round(S.n[0] + (S.n[1] - S.n[0]) * t), r = edge(t), sl = S.droop[0] + (S.droop[1] - S.droop[0]) * t;
    for (let k = 0; k < n; k++) {
      const a = (k + R.r(-.3, .3)) / n * Math.PI * 2 + i * 2.4, l = r * R.r(.78, 1.16), d = new V(Math.sin(a), sl + R.r(-.12, .12), Math.cos(a)).normalize(), s = new V().crossVectors(d, Y).normalize(), o = new V(0, y + R.r(-.012, .012) - sl * l * .35, 0), roll = R.r(-.45, .45); s.applyAxisAngle(d, roll);
      spray(o.clone().addScaledVector(d, l * .12), d, s, l * .92, l * S.wide); if (t > .86) continue;
      const e = R.n() < .5 ? 1 : -1, d2 = d.clone().applyAxisAngle(Y, e * R.r(.3, .55)); d2.y -= .1; d2.normalize(); spray(o.clone().addScaledVector(d, l * .42), d2, new V().crossVectors(d2, Y).normalize().applyAxisAngle(d2, e * .5), l * .66, l * .56, 1);
    }
  }
  spray(new V(0, .9, 0), Y, new V(1, 0, 0), .1, .05, 1); spray(new V(0, .9, 0), Y, new V(0, 0, 1), .1, .05, 1);
  return { wood: mk(W), leaf: mk(L), cr: S.r };
}
/** A broad garden evergreen: holly, laurel, a rounded yew or a wide old juniper. Leaves down to the ground, about as wide as high, lumpy, and dark inside.
 *  Unit height, like the conifers. Most of the small green trees in Port Angeles's yards look like this, not like a small fir (tools/pa/read_small_trees.py). */
export function shrubTree(seed = 41): Conifer {
  const R = new Rng(seed), W: number[][] = [[], [], [], []], L: number[][] = [[], [], [], []], WIDE = .36, lobes = Array.from({ length: 9 }, (_, i) => { const t = (i + .5) / 9, a = i * 2.4 + R.r(-.3, .3), y = .22 + t * .52, r = WIDE * .42 * Math.sin(Math.PI * Math.min(1, .25 + t * .72)); return { c: new V(Math.sin(a) * r, y, Math.cos(a) * r), r: .27 - t * .06 }; });
  const ball = (c: THREE.Vector3, r: number, foot = false) => { const k = W[0].length / 3, n = 8, m = 5; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const b = j / m * Math.PI, a = i / n * Math.PI * 2, d = new V(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)); W[0].push(c.x + d.x * r, foot && d.y < 0 ? Math.max(-.02, c.y + d.y * r * 1.4) : c.y + d.y * r, c.z + d.z * r); W[1].push(d.x * .3, -.8, d.z * .3); W[2].push(i / n * 2, j / m * 2); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = k + j * (n + 1) + i, b = a + n + 1; W[3].push(a, b, a + 1, a + 1, b, b + 1); } };
  ball(new V(0, .26, 0), .17, true); for (const q of lobes) { ball(q.c, q.r * .52);
    for (let i = 0; i < 78; i++) { const u = 1 - 2 * (i + .5) / 78, a = i * 2.39996 + R.r(-.2, .2), s = Math.sqrt(1 - u * u), d = new V(Math.sin(a) * s, u, Math.cos(a) * s), p = q.c.clone().addScaledVector(d, q.r * R.r(.62, .96)); p.y = Math.max(.05, p.y); const e = Math.hypot(p.x, p.z); if (e > WIDE) { p.x *= WIDE / e; p.z *= WIDE / e; }
      const out = d.clone().lerp(new V(R.r(-1, 1), R.r(-1, 1), R.r(-1, 1)), .35).normalize(), x = new V().crossVectors(out, new V(R.r(-1, 1), R.r(-1, 1), R.r(-1, 1))).normalize(), y = new V().crossVectors(out, x), z = R.r(.13, .2) / 2, k = L[0].length / 3, m = d.clone().multiplyScalar(.7).add(new V(p.x, p.y - .35, p.z)).normalize(); for (const [f, g] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { L[0].push(p.x + (x.x * f + y.x * g) * z, Math.max(.0, p.y + (x.y * f + y.y * g) * z), p.z + (x.z * f + y.z * g) * z); L[1].push(m.x, m.y, m.z); L[2].push(f / 2 + .5, g / 2 + .5); } L[3].push(k, k + 1, k + 2, k, k + 2, k + 3); } }
  let top = 0; for (let i = 1; i < L[0].length; i += 3) top = Math.max(top, L[0][i]); for (const q of [W[0], L[0]]) for (let i = 1; i < q.length; i += 3) q[i] /= top;
  return { wood: mk(W), leaf: mk(L), cr: WIDE };
}
/** The model's needles, greyer and darker, and darkest where a spray meets the trunk: no light gets in there. */
export function needles(t: THREE.Texture): THREE.Texture {
  const im = t.image as CanvasImageSource & { width: number; height: number }, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0);
  const D = x.getImageData(0, 0, c.width, c.height), p = D.data; for (let i = 0; i < p.length; i += 4) {
    const v = (i / 4 / c.width | 0) / c.height, S = SPRAY[v > .615 ? 1 : 0], in_ = Math.min(1, Math.max(0, (v - S[2]) / (S[3] - S[2]))), k = .5 + .5 * Math.min(1, in_ * 1.5), l = p[i] * .3 + p[i + 1] * .6 + p[i + 2] * .1, g = p[i] > p[i + 1] ? .8 : .42; for (let q = 0; q < 3; q++) p[i + q] = (p[i + q] + (l * [.98, 1.02, .8][q] - p[i + q]) * g) * k;
  } x.putImageData(D, 0, 0); const o = new THREE.CanvasTexture(c); o.colorSpace = t.colorSpace; o.flipY = t.flipY; o.wrapS = t.wrapS; o.wrapT = t.wrapT; o.anisotropy = 4; return o;
}
/** And of the garden evergreens' leaves. */
export const SHRUB_LEAF = new THREE.Color(.42, .46, .33);
/** How far the camera is from the player, in metres: trees.ts keeps it up to date. Boughs nearer than that and in the middle of the picture are left out, or a walk in the woods is a dark screen. */
export const CLEAR = { value: 0 };
const part = (s: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }) => {
  s.uniforms.uClear = CLEAR; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uClear;').replace('#include <map_fragment>', `{float d=vViewPosition.z;if(d<uClear&&smoothstep(1.,.62,length(vViewPosition.xy)/(.5+d*.9))*smoothstep(0.,.6,uClear-d)>.02+.96*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;}\n#include <map_fragment>`);
};
/** Needles seen edge-on against the sun would shine like frost. */
export function matte(m: THREE.Material) {
  const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=.3;material.specularF90=0.;').replace('(.3+.7*smoothstep(.02,.16,', '(.36+.36*smoothstep(.0,.1,') /* dark needles hold snow too, snow.ts */; part(s); }; m.customProgramCacheKey = () => 'needles';
}
/** With snow on the boughs the dark inside of a tree greys too, or it shows as black holes. */
export function frost(m: THREE.Material) {
  const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); dust(s, U.uSnow, .5, -1.6, -1.1, true); part(s); }; m.customProgramCacheKey = () => 'heartwood';
}
/** Tints of the needles: the fir a dark grey green, the cedar more olive. */
export const NEEDLES = [new THREE.Color(.225, .21, .25), new THREE.Color(.31, .265, .235)];
/** Cedars reach the ground, so none stands where its boughs would hang into a street or a path: a fir takes the place. A garden evergreen is as wide as a hedge there: it is cut back until it stays off the street. `it` is a chunk's list in src/world/trees.ts. */
export function keepClear(it: Float32Array, roads: ChunkData['r']) {
  for (let i = 0; i < it.length; i += 7) {
    const bush = it[i + 4] === 3; if (!bush && (it[i + 4] !== 1 || !(it[i + 6] % 2))) continue; const x = it[i], z = it[i + 2], w = Math.max(it[i + 5], it[i + 3] * (bush ? .4 : .17));
    out: for (const r of roads ?? []) { const p = r.p, m = r.w / 2 + w; for (let k = 0; k + 3 < p.length; k += 2) { const dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1], t = Math.min(1, Math.max(0, ((x - p[k]) * dx + (z - p[k + 1]) * dz) / (dx * dx + dz * dz || 1))); const d = Math.hypot(x - p[k] - dx * t, z - p[k + 1] - dz * t); if (d >= m) continue; if (!bush) { it[i + 6]++; break out; } const room = Math.max(.8, d - r.w / 2); it[i + 5] = Math.min(it[i + 5], room); it[i + 3] = Math.min(it[i + 3], room / .4); } }
  }
}
