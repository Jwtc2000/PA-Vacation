/** What stands along US 101 where it comes into town, modelled from street photos: the wide outside chimney of a brown bungalow, a yard lamp with three globes, hedges clipped smooth and a tall narrow cypress.
 *  Metres, base at 0, front toward +z. */
import * as THREE from 'three';
import type { Kit } from '../../../world/kit';
import { hash } from '../../../world/types';
import type { Model } from './things';

export type P6 = [number, number, number, number, number, number];
/** Triangles with the way each corner faces: six numbers a corner. */
export function faced(k: Kit, v: number[], c: string) { const n = v.length / 6, P = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P.set(v.slice(i * 6, i * 6 + 3), i * 3); N.set(v.slice(i * 6 + 3, i * 6 + 6), i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); k.add(g, { c, g: 1 }); }
/** A skin of small leaves over a solid shape: `at` gives a place on the shape and the way it faces for two numbers from 0 to 1. */
export function skin(k: Kit, n: number, size: number, greens: string[], seed: number, at: (u: number, v: number) => P6) {
  const p: number[][] = greens.map(() => []), f = (i: number, j: number) => hash(i * 7 + (seed * 13 | 0), j);
  for (let i = 0; i < n; i++) { const [x, y, z, a, b, c] = at((i + f(i, 1)) / n, f(i, 2)), s = size * (.6 + .8 * f(i, 3)), t = f(i, 4) * 6.283, h = Math.hypot(a, c) || 1, ux = -c / h, uz = a / h, vx = -b * a / h, vy = h, vz = -b * c / h, q = p[i % greens.length], o = .01 + .035 * f(i, 5);
    const T = [0, 2.1, 4.2].map((w, j): P6 => { const C = Math.cos(t + w) * s, S = Math.sin(t + w) * s, e = o + (j ? 0 : .025); return [x + a * e + ux * C + vx * S, y + b * e + vy * S, z + c * e + uz * C + vz * S, a, b, c]; }); q.push(...T[0], ...T[1], ...T[2], ...T[0], ...T[2], ...T[1]); }
  p.forEach((q, i) => faced(k, q, greens[i]));
}
/** A closed shape of rings from its foot or top, in one colour. */
function shell(k: Kit, N: number, M: number, c: string, at: (u: number, v: number) => P6) { const v: number[] = []; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = at(i / N, j / M), b = at((i + 1) / N, j / M), d = at((i + 1) / N, (j + 1) / M), e = at(i / N, (j + 1) / M); v.push(...a, ...b, ...d, ...a, ...d, ...e, ...a, ...d, ...b, ...a, ...e, ...d); } faced(k, v, c); }

const BRICK = ['#3a302c', '#443833', '#332a27'], DARK = { c: '#1e2021', m: .3, g: .6 };
export const EAST101: Record<string, Model> = {
  /** A chimney of dark brick on the outside of a wall: wide at the ground, with sloping shoulders that narrow course by course to the stack above the roof. n: height, how wide it is at the foot. */
  flue: { far: true, make: (k, [h = 6.2, w = 2.3]) => {
    const n = Math.round(h / .15), at = (y: number) => y < h * .1 ? w : y < h * .72 ? w - (w - .95) * ((y / h - .1) / .62) : .95;
    for (let i = 0; i < n; i++) { const y = (i + .5) * h / n; k.box(at(y) + (i % 2 ? .02 : 0), h / n + .004, .62 + (i % 2 ? .02 : 0), { p: [0, y, 0], c: BRICK[i % 3], g: .95 }); }
    k.box(1.1, .14, .78, { p: [0, h + .05, 0], c: '#6b625a', g: .95 }); k.box(.4, .3, .4, { p: [0, h + .2, 0], c: '#7a4a38', g: .9 });
  }, solid: ([h = 6.2, w = 2.3]) => [[0, h / 2, 0, w / 2, h / 2, .32]] },
  /** A hedge clipped to a smooth low dome, or with a third number to a loaf with rounded ends. n: half its width, its height, half its depth. The colour is its lightest leaves'. */
  dome: { make: (k, [w = 1.6, h = 1.4, d = 0], t) => { const D = d || w, e = d ? 4 : 2.4, g = [t.c ?? '#3a4a28', '#2f3d23', '#26321d'], P = (u: number, v: number): P6 => { const a = u * 6.283, q = Math.pow(v, .6) * 1.5708, c = Math.cos(a), s = Math.sin(a), R = 1 / Math.pow(Math.abs(c) ** e + Math.abs(s) ** e, 1 / e), r = Math.pow(Math.sin(q), .55), y = Math.pow(Math.max(0, Math.cos(q)), .55); const nx = c * r / w, ny = y / h * .9 + .02, nz = s * r / D, l = Math.hypot(nx, ny, nz); return [c * R * r * w, y * h, s * R * r * D, nx / l, ny / l, nz / l]; };
    shell(k, 24, 7, '#26321d', P);
    const N = 150 * (w + D) * (h + .5), n = Math.min(N, 1300); skin(k, Math.round(n), .055 * Math.sqrt(N / n), g, t.x, (u, q) => P((u * 37) % 1, q * .88)); }, solid: ([w = 1.6, h = 1.4, d = 0]) => [[0, h / 2, 0, w * .85, h / 2, (d || w) * .85]] },
  /** A cypress that grows in a narrow flame, planted in a row as a screen. n: height, half its width. */
  cypress: { make: (k, [h = 4.6, r = .62], t) => { const at = (y: number) => r * Math.min(1, .55 + y * 3) * Math.pow(Math.max(0, 1 - y), .8) * 1.4; k.cyl(.02, r * .98, h * .97, { p: [0, h * .5, 0], c: '#1c2616', g: 1 }, 12);
    const N = h * 230, n = Math.min(N, 1250); skin(k, Math.round(n), .085 * Math.sqrt(N / n), ['#243120', '#1c2718', '#2b3921'], t.x, (u, q) => { const a = u * 6.283 * 53, y = q ** 1.25, R = at(y) * (.8 + .25 * hash(Math.round(a * 3), Math.round(y * 9))); return [Math.cos(a) * R, .08 + y * h, Math.sin(a) * R, Math.cos(a) * .95, .3, Math.sin(a) * .95]; }); }, solid: ([h = 4.6, r = .62]) => [[0, h / 2, 0, r * .6, h / 2, r * .6]] },
  /** A black iron yard lamp with three white globes: two on arms and one above them. n: height. */
  globes: { make: (k, [h = 2.9]) => {
    k.cyl(.035, .055, h, { p: [0, h / 2, 0], ...DARK }, 10); k.cyl(.1, .13, .25, { p: [0, .12, 0], ...DARK }, 10); k.box(.62, .035, .035, { p: [0, h - .28, 0], ...DARK });
    for (const [x, y] of [[-.31, h - .1], [.31, h - .1], [0, h + .16]]) { k.cyl(.05, .05, .05, { p: [x, y - .16, 0], ...DARK }, 8); k.sph(.15, { p: [x, y, 0], c: '#eceae2', g: .3, e: .5 }, 12); }
  }, solid: ([h = 2.9]) => [[0, h / 2, 0, .07, h / 2, .07]] },
};
