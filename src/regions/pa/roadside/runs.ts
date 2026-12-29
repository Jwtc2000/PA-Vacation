/** The models of what runs along the roads and trails of the waterfront, one piece at a time. Colours are picked darker than in the photos: this paint looks light in the sun. */
import * as THREE from 'three';
import type { Kit, PO } from '../../../world/kit';
import { hash } from '../../../world/types';
import { pole } from '../fleet/hull';
import type { Piece } from './plan';
import { PICKETS } from './airport';
import { ROCKERY } from './angeles';
import { BEACHSIDE } from './beach';
import { MASONRY } from './corner';
import { BRIDGEWORK } from './lauridsen';
import { TERRACE } from './terrace';

type P3 = [number, number, number];
/** Corners of wire mesh: x, y, z and how far along and up, four for each panel. */
export type Mesh4 = number[];
/** A colour made darker. */
const dim = (c: string, f: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
const TIMBER = ['#4b3729', '#543e2f', '#443329'], CONC = '#a5a29a';
/** Places a box along a piece: u from 0 to 1 along it, v to its right, y above its foot. It follows the slope. */
export function rig(k: Kit, q: Piece) {
  const dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], dz = q.b[2] - q.a[2], l = q.l, ux = dx / l, uz = dz / l, yaw = Math.atan2(ux, uz), pitch = -Math.atan2(dy, l), R = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'))), r: P3 = [R.x, R.y, R.z];
  const at = (u: number, v: number, y: number): P3 => [q.a[0] + dx * u - uz * v, q.a[1] + dy * u + y, q.a[2] + dz * u + ux * v];
  return { at, l: Math.hypot(l, dy), yaw,
    /** The whole length: w across, h high, its middle at (v, y). */ along: (w: number, h: number, v: number, y: number, o: PO, over = 0) => k.box(w, h, Math.hypot(l, dy) + over, { p: at(.5, v, y), r, ...o }),
    /** An upright at u. */ up: (w: number, h: number, d: number, u: number, v: number, y: number, o: PO) => k.box(w, h, d, { p: at(u, v, y), r: [0, yaw, 0], ...o }) };
}
/** Loose triangles, seen from both sides. */
export function tris(k: Kit, p: number[], o: PO) {
  const n = p.length / 9, q: number[] = []; for (let i = 0; i < n; i++) { const t = p.slice(i * 9, i * 9 + 9); q.push(...t, ...t.slice(0, 3), ...t.slice(6, 9), ...t.slice(3, 6)); }
  const g = new THREE.BufferGeometry(), N = new Float32Array(q.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); k.add(g, o);
}
export const MODELS: Record<Piece['r']['k'], (k: Kit, q: Piece, wire: Mesh4, clear: Mesh4) => void> = { ...TERRACE, ...BEACHSIDE, ...ROCKERY, ...MASONRY, ...BRIDGEWORK, ...PICKETS,
  link: (k, q, wire) => { // galvanized posts gone dull, a top rail and the mesh
    const h = q.r.h ?? 2.3, c = { c: q.r.c ?? '#8a9091', m: .45, g: .6 }, A = rig(k, q), end = q.first ? .05 : .03; k.cyl(end, end, h + .3, { p: A.at(0, 0, h / 2 - .1), ...c }, 7); if (q.last) k.cyl(.05, .05, h + .3, { p: A.at(1, 0, h / 2 - .1), ...c }, 7); pole(k, A.at(0, 0, h), A.at(1, 0, h), .022, c, 5);
    if (q.r.s === 2) for (const y of [.12, .22, .32]) pole(k, A.at(0, y * .4, h + y), A.at(1, y * .4, h + y), .008, c, 3);                       // barbed wire
    for (const [u, y] of [[0, .04], [1, .04], [1, h], [0, h]]) wire.push(...A.at(u, 0, y), q.from + u * q.l, y);
  },
  guard: (k, q) => { // a corrugated steel beam on posts, with a flared end
    const A = rig(k, q), s = q.r.s ?? 1, h = q.r.h ?? .72; for (const [y, v] of [[-.12, .05], [-.05, 0], [.05, 0], [.12, .05]]) A.along(.03, .1, s * v, h - .02 + y, { c: q.r.c ?? '#9aa1a3', m: q.r.c ? .1 : .6, g: .42 }, .06);
    A.up(.15, h + .85, .1, 0, s * .16, h / 2 - .4, { c: '#6b6156', g: .9 }); if (q.last) A.up(.15, h + .85, .1, 1, s * .16, h / 2 - .4, { c: '#6b6156', g: .9 }); if (q.first || q.last) A.up(.05, .42, .5, q.first ? -.1 : 1.1, .05 * s, h - .02, { c: '#9aa1a3', m: .6, g: .42 });
  },
  timber: (k, q) => { // heavy posts outside, five boards inside
    const A = rig(k, q), h = q.r.h ?? 1.25, s = q.r.s ?? 1, c = (i: number) => ({ c: q.r.c ?? TIMBER[(hash(Math.round(q.a[0] * 3), i) * 3) | 0], g: .9 }); for (const u of q.last ? [0, 1] : [0]) A.up(.16, h + .4, .16, u, s * .12, h / 2 - .22, c(9));
    A.along(.06, .24, 0, h - .12, c(0), .02); A.along(.26, .05, s * .06, h + .02, c(1), .02); for (let i = 1; i < 5; i++) A.along(.045, .15, 0, h - .12 - i * (h - .2) / 4.6, c(i), .02);
  },
  lattice: (k, q) => { // the bridge over the creek: a concrete kerb, dark green posts, a square lattice and three round rails on the inside
    const A = rig(k, q), s = q.r.s ?? 1, c = { c: '#1d2b2a', m: .35, g: .5 }, K = .28, h = q.r.h ?? 1.45; A.along(.34, K + .3, s * .05, K / 2 - .15, { c: CONC, g: .95 }, .02);
    for (const u of q.last ? [0, 1] : [0]) A.up(.16, h - K, .13, u, s * .06, K + (h - K) / 2, c); const y0 = K + .1, y1 = h - .22; for (let i = 0; i < 6; i++) A.along(.02, .035, s * .1, y0 + (y1 - y0) * i / 5, c); const n = Math.round(q.l / .16); for (let i = 1; i < n; i++) A.up(.02, y1 - y0, .035, i / n, s * .1, (y0 + y1) / 2, c);
    for (const y of [h, h - .34, h - .68]) pole(k, A.at(0, -s * .06, y), A.at(1, -s * .06, y), .035, { ...c, c: '#2b3b3a' }, 8);
  },
  pipe: (k, q) => { // an old water main, half sunk, with a joint at each length
    const r = q.r.h ?? .55, c = q.r.c ?? '#55534e', A = q.a, B = q.b, y = r * .45, o = { c, g: .92 }; pole(k, [A[0], A[1] + y, A[2]], [B[0], B[1] + y, B[2]], r, o, 18); const d = [(B[0] - A[0]) / q.l, (B[1] - A[1]) / q.l, (B[2] - A[2]) / q.l]; pole(k, [A[0], A[1] + y, A[2]], [A[0] + d[0] * .22, A[1] + y + d[1] * .22, A[2] + d[2] * .22], r + .05, { c: '#494742', g: .95 }, 18);
  },
  blocks: (k, q) => { // big concrete blocks set end to end as a sea wall, black with age, their tops broken
    const A = rig(k, q), h = q.r.h ?? 1, f = (i: number) => hash(Math.round(q.a[0] * 5), i), t = Math.round(44 + f(1) * 20), c = q.r.c ?? `rgb(${t + 4},${t + 2},${t - 4})`, H = h * (.94 + f(2) * .1); k.rbox(.95, H + .5, A.l - .05, .07, { p: A.at(.5, (f(3) - .5) * .12, H / 2 - .25), r: [0, A.yaw + (f(4) - .5) * .05, 0], c, g: .97 });
    if (!q.r.c) for (let i = 0; i < 3; i++) k.sph(.3 + f(5 + i) * .16, { p: A.at(.18 + i * .32, (f(8 + i) - .5) * .4, H - .06), s: [1.1, .45, 1.25], c: '#35342e', g: 1 }, 7);
  },
  sheet: (k, q) => { // steel sheet piles, rusted red, with a flat cap
    const A = rig(k, q), h = q.r.h ?? .8, n = Math.max(2, Math.round(q.l / .42)), c = (i: number) => ({ c: ['#4a2820', '#512d23', '#41231c'][(hash(Math.round(q.a[0] * 7), i) * 3) | 0], g: .9, m: .15 });
    for (let i = 0; i < n; i++) A.up(.05, h + .5, q.l / n * 1.02, (i + .5) / n, i % 2 ? .11 : -.11, h / 2 - .25, c(i)); for (let i = 0; i <= n; i++) A.up(.26, h + .5, .05, i / n, 0, h / 2 - .25, c(i + 20)); A.along(.34, .05, 0, h + .02, c(40), .02);
  },
  curb: (k, q) => { const A = rig(k, q); A.along(.16, .42, 0, .15 - .21 + (q.r.h ?? .15) - .15, { c: q.r.c ?? '#a19d92', g: .95 }, .01); },
  rope: (k, q) => { // white posts with a rope hung between them, or with s under 1 thin posts that hold four wires
    const A = rig(k, q), h = q.r.h ?? .8, c = { c: q.r.c ?? '#d9d8d1', g: .8 }; if ((q.r.s ?? 1) < 1) { for (const u of q.last ? [0, 1] : [0]) A.up(.045, h + .3, .045, u, 0, h / 2 - .15, c); for (const y of [.25, .5, .75, .97]) pole(k, A.at(0, 0, h * y), A.at(1, 0, h * y), .004, { c: '#5b5f60', g: .7 }, 3); return; } for (const u of q.last ? [0, 1] : [0]) { k.cyl(.075, .075, h + .3, { p: A.at(u, 0, h / 2 - .15), ...c }, 10); k.sph(.085, { p: A.at(u, 0, h), ...c }, 8); } let was = A.at(0, 0, h - .16); for (let i = 1; i <= 6; i++) { const u = i / 6, now = A.at(u, 0, h - .16 - .2 * (1 - (2 * u - 1) ** 2)); pole(k, was, now, .018, { c: '#c9c2ad', g: 1 }, 5); was = now; }
  },
  wall: (k, q) => { const A = rig(k, q), h = q.r.h ?? .5; A.along(.3, h + .5, 0, h / 2 - .25, { c: q.r.c ?? CONC, g: .96 }, .02); A.along(.36, .07, 0, h, { c: q.r.c ?? '#aeaba2', g: .95 }, .02); if ((q.r.s ?? 1) < 2) return; const e = q.r.s === 2 ? -1 : 1, t = h * .56, c = { c: '#625d55', g: .97 }; tris(k, [...A.at(0, e * 1.35, -.3), ...A.at(1, e * 1.35, -.3), ...A.at(1, e * .16, t), ...A.at(0, e * 1.35, -.3), ...A.at(1, e * .16, t), ...A.at(0, e * .16, t)], c); for (const [u, a] of [[0, q.first], [1, q.last]] as const) if (a) tris(k, [...A.at(u, e * 1.35, -.3), ...A.at(u, 0, -.3), ...A.at(u, 0, t)], c); },
  blind: (k, q) => { // a fence nobody sees through: sheets or black cloth between steel posts, with s = 2 three strands of barbed wire over it
    const A = rig(k, q), h = q.r.h ?? 1.8, c = { c: q.r.c ?? '#17191a', g: .85 }, P = q.r.s === 2 ? { c: '#8d9394', m: .4, g: .5 } : { c: '#1b1d1e', m: .2, g: .6 }; A.along(.04, h - .06, 0, h / 2 + .05, c, .01); A.along(.05, .05, 0, h + .05, P, .01); for (const u of q.last ? [0, 1] : [0]) A.up(.08, h + .1, .08, u, .05, h / 2, P); for (const y of [.12, h * .5]) A.along(.03, .04, .035, y, P);
    if (q.r.s === 2) { for (const u of q.last ? [0, 1] : [0]) pole(k, A.at(u, 0, h), A.at(u, .22, h + .4), .02, P, 5); for (const y of [.14, .27, .39]) pole(k, A.at(0, y * .55, h + y), A.at(1, y * .55, h + y), .008, P, 3); }
  },
  slats: (k, q, wire) => { for (const v of [-.03, .03]) for (const [u, y] of [[0, .04], [1, .04], [1, q.r.h ?? 2], [0, q.r.h ?? 2]]) wire.push(...rig(k, q).at(u, v, y), q.from + u * q.l, y); const A = rig(k, q), h = q.r.h ?? 2, c = { c: q.r.c ?? '#8a9092', g: .7, m: .1 }; A.along(.035, h - .06, 0, h / 2 + .05, c, .01); A.along(.05, .05, 0, h + .05, { c: '#9aa0a1', m: .4, g: .5 }, .01); for (const u of q.last ? [0, 1] : [0]) A.up(.07, h + .35, .07, u, 0, h / 2, { c: '#9aa0a1', m: .4, g: .5 }); for (const y of [.06, h * .5]) A.along(.045, .03, 0, y, { c: '#737a7c', g: .7 }); if (q.r.s === 2) { for (const u of q.last ? [0, 1] : [0]) pole(k, A.at(u, 0, h + .3), A.at(u, .2, h + .62), .018, { c: '#9aa0a1', m: .4, g: .5 }, 5); for (const y of [.36, .47, .58]) pole(k, A.at(0, (y - .3) * .7, h + y), A.at(1, (y - .3) * .7, h + y), .008, { c: '#8a9091', m: .45, g: .6 }, 3); } }, // chain link with slats woven in: nothing shows through
  planks: (k, q) => { // a fence of boards that stand side by side, gray or brown with age, none quite as tall as the next
    const A = rig(k, q), h = q.r.h ?? 1.8, c = q.r.c ?? '#6e5238', f = (i: number, j: number) => hash(Math.round(q.a[0] * 9 + q.a[2] * 5) + i, j), n = Math.max(2, Math.round(q.l / .16)), o = (i: number) => ({ c: dim(c, .74 + .4 * f(i, 1)), g: .97 });
    for (let i = 0; i < n; i++) { const t = h * (.965 + .05 * f(i, 2)); A.up(.022, t, q.l / n - .008 - .014 * f(i, 3), (i + .5) / n, .02 * (i % 2), t / 2 + .03, o(i)); } for (const y of [.35, h * .82]) A.along(.05, .09, -.045, y, o(40)); for (const u of q.last ? [0, 1] : [0]) A.up(.1, h + .1, .1, u, -.09, h / 2, o(41));
  },
  reeds: (k, q) => { // last year's tall grass, dry and bent, with green coming up at its foot; the line is its middle, 1.6 m wide
    const A = rig(k, q), dry = !!q.r.c, h = q.r.h ?? 1.2, f = (i: number, j: number) => hash(Math.round(q.a[0] * 11) + i, j), blade = (n: number, tall: number, w: number, from: number) => { const p: number[] = []; for (let i = 0; i < n; i++) {
      const a = f(i, from) * 6.28, t = tall * (.55 + .6 * f(i, from + 1)), [x, y, z] = A.at(f(i, from + 2), (f(i, from + 3) + f(i, from + 4) - 1) * .8, -.03), dx = Math.cos(a), dz = Math.sin(a), b = t * (.12 + .4 * f(i, from + 5) ** 2), m = [x + dz * b * .3, y + t * .6, z - dx * b * .3]; p.push(x - dx * w, y, z - dz * w, x + dx * w, y, z + dz * w, ...m, x + dx * w * .6 + dz * b * .3, y + t * .6, z + dz * w * .6 - dx * b * .3, x - dx * w * .6 + dz * b * .3, y + t * .6, z - dz * w * .6 - dx * b * .3, x + dz * b, y + t, z - dx * b); } return p; };
    const n = Math.round(q.l * 26); tris(k, blade(n, h, dry ? .015 : .009, 0), { c: q.r.c ?? '#a39263', g: 1 }); tris(k, blade(n, h * .8, dry ? .02 : .011, 20), { c: dry ? '#5c5347' : '#7f7148', g: 1 }); tris(k, blade(n * 2, h * (dry ? .6 : .42), dry ? .022 : .013, 40), { c: dry ? '#675b4b' : '#4d6a28', g: 1 });
  },
  weeds: (k, q) => { // a rough verge: low tufts, most of them dry, in clumps; with a colour, last year's bracken or grass on a bank
    const A = rig(k, q), h = q.r.h ?? .3, w = q.r.s ?? 1.3, f = (i: number, j: number) => hash(Math.round(q.a[0] * 13) + i, j), p: number[][] = [[], [], []], n = Math.round(q.l * w * 9);
    for (let i = 0; i < n; i++) { const [x, y, z] = A.at(f(i, 1), (f(i, 2) - .5) * 2 * w, -.03), t = h * (.4 + .9 * f(i, 3) ** 2), c = p[f(i, 4) < .45 ? 0 : f(i, 4) < .72 ? 1 : 2]; for (let j = 0; j < 4; j++) { const a = f(i, 5 + j) * 6.28, dx = Math.cos(a), dz = Math.sin(a), r = .05 + .12 * f(i, 9 + j), b = t * (.3 + .6 * f(i, 13 + j)); c.push(x + dx * r - dz * .02, y, z + dz * r + dx * .02, x + dx * r + dz * .02, y, z + dz * r - dx * .02, x + dx * (r + b), y + t, z + dz * (r + b)); } }
    (q.r.c ? [q.r.c, dim(q.r.c, .72), '#4a5226'] : ['#5b5136', '#4a4629', '#3b4522']).forEach((c, i) => p[i].length && tris(k, p[i], { c, g: 1 }));
  },
  daisies: (k, q) => { // small white flowers in the lawn, a band 1.6 m wide
    const A = rig(k, q), p: number[] = [], n = Math.round(q.l * 20); for (let i = 0; i < n; i++) { const [x, y, z] = A.at(hash(Math.round(q.a[0] * 11) + i, 3), (hash(Math.round(q.a[0] * 11) + i, 7) - .5) * 1.6, .06 + .03 * hash(i, 5)), r = .019; p.push(x - r, y, z - r * .6, x, y + .004, z + r, x + r, y, z - r * .6); } tris(k, p, { c: q.r.c ?? '#eeeee6', g: .9 });
  },
};
