/** Draws the rooms of a house from their plan: one mesh for everything, made of plain boxes and the furniture of the homes downtown. Windows are real holes, so the street is outside them. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, KM } from '../../../world/kit';
import { furniture } from '../trade/models';
import { FLOORS, foot as heightOf, PIECES, WALLS } from '../trade/rooms';
import { FIXED, runs, size, type House, type Item } from './plan';

export const CLOTH = ['#b9a98c', '#7d93a8', '#a8604a', '#6f8a6a', '#d8cfbc', '#8a6f8f'];
const TRIM = '#f3efe6', STEEL = '#b9bfc2', WHITE = '#eef0ee', DARK = '#22282b', HEAD = 2.06, T = .1, PI = Math.PI;
/** Color number i of a list, picked by a number from 0 to 1. */
export const pick = <V>(L: readonly V[], r: number) => L[Math.min(L.length - 1, Math.floor(r * L.length))];

/** What only a house has, standing at 0 with its back at -z. */
export function fixture(k: Kit, q: Item, tone: string) {
  const [w, d, h] = size(q), e = .1;
  if (q.k === 'fridge') k.rbox(w, h, d, .03, { p: [0, h / 2, 0], c: '#dfe3e2', g: .3, m: .2, e }).box(w - .04, .01, .01, { p: [0, 1.15, d / 2], c: '#9aa2a4' }).box(.03, .4, .03, { p: [w / 2 - .08, 1.4, d / 2 + .02], c: STEEL, m: .7 });
  else if (q.k === 'toilet') k.rbox(.4, .36, .18, .03, { p: [0, .58, -d / 2 + .1], c: WHITE, g: .2, e }).cyl(.13, .1, .36, { p: [0, .18, .02], c: WHITE, g: .2, e }).cyl(.2, .17, .08, { p: [0, .4, .08], s: [1, 1, 1.2], c: WHITE, g: .2, e }, 18).box(.05, .02, .03, { p: [-.12, .7, -d / 2 + .2], c: STEEL, m: .8 });
  else if (q.k === 'tub') { k.rbox(w, h, d, .06, { p: [0, h / 2, 0], c: WHITE, g: .2, e }).box(w - .16, .012, d - .16, { p: [0, h + .001, 0], c: '#c3cdd0', g: .15 }).cyl(.014, .014, .16, { p: [w / 2 - .1, h + .08, 0], c: STEEL, m: .8 }, 8).cyl(.012, .012, .14, { p: [w / 2 - .16, h + .15, 0], r: [0, 0, PI / 2], c: STEEL, m: .8 }, 8); }
  else if (q.k === 'basin') k.box(w, .78, d - .04, { p: [0, .39, -.02], c: tone, g: .6, e }).box(w + .02, .05, d, { p: [0, .83, 0], c: WHITE, g: .2, e }).cyl(.17, .15, .02, { p: [0, .86, .02], c: '#d2d8d8', g: .15 }, 18).cyl(.012, .012, .16, { p: [0, .93, -.14], c: STEEL, m: .8 }, 8).box(w - .06, .66, .03, { p: [0, 1.5, -d / 2 + .02], c: TRIM, e }).box(w - .14, .58, .01, { p: [0, 1.5, -d / 2 + .04], c: '#aebfc6', g: .08, m: .6 });
  else if (q.k === 'counter') {
    k.box(w, .84, d - .06, { p: [0, .44, -.03], c: tone, e }).box(w + .02, .05, d, { p: [0, .885, 0], c: '#d9cdb8', g: .35, e }).box(w, .1, d - .12, { p: [0, .05, -.05], c: DARK }); const m = Math.max(2, Math.round(w / .5)), up = '#' + new THREE.Color(tone).lerp(new THREE.Color('#fff'), .15).getHexString();
    for (let i = 0; i < m; i++) { const x = -w / 2 + (i + .5) * w / m; k.box(w / m - .03, .66, .015, { p: [x, .5, d / 2 - .055], c: up, e }).box(.1, .015, .02, { p: [x, .76, d / 2 - .04], c: STEEL, m: .8 }); }
    const s = w / 2 - .4; k.box(.56, .02, .44, { p: [-s, .915, 0], c: DARK, g: .3 }); for (const [a, b] of [[-.13, -.09], [.13, -.09], [-.13, .1], [.13, .1]]) k.tor(.075, .008, { p: [-s + a, .93, b], r: [PI / 2, 0, 0], c: '#555c60' }); k.box(.5, .02, .36, { p: [s, .912, 0], c: '#aeb6b8', m: .7, g: .3 }).cyl(.014, .014, .24, { p: [s, 1.02, -.2], c: STEEL, m: .8 }, 8).cyl(.012, .012, .16, { p: [s, 1.13, -.13], r: [PI / 2, 0, 0], c: STEEL, m: .8 }, 8);
    if (w > 2) k.cyl(.07, .06, .16, { p: [.02, .99, -.12], c: '#a5532f', g: .4 }).box(.24, .3, .04, { p: [.3, 1.06, -.2], r: [-.15, 0, 0], c: '#b98a58' });
  }
}
/** Which way each outer wall runs and faces: a place t along wall s, out from its inner face, on the floor. */
const onWall = (H: House, s: number, t: number, out: number): [number, number] => s === 0 ? [t, -out] : s === 1 ? [H.b + out, t] : s === 2 ? [t, H.d + out] : [H.a - out, t];

export function build(H: House): THREE.Mesh {
  const k = new Kit(), W = H.b - H.a, X = (H.a + H.b) / 2, D = H.d, h = H.h, c = pick(WALLS.slice(0, 7), H.wall), f = pick(FLOORS.slice(0, 4), H.floor), cloth = pick(CLOTH, H.cloth), e = .16, C = new THREE.Color(f), cab = pick(['#6f8a8c', '#e4ddcd', '#7a5a3e', '#8fa08a'], (H.wall * 7) % 1);
  k.box(W + .2, .08, D + .2, { p: [X, -.05, D / 2], c: f, g: .6 }); for (let i = 0, n = Math.round(D / .19); i < n; i++) k.box(W, .012, D / n - .006, { p: [X, -.006, (i + .5) * D / n], c: '#' + C.clone().multiplyScalar(.9 + (i * 37 % 7) * .03).getHexString(), g: .55, e: e * .8 });
  k.box(W + .2, .1, D + .2, { p: [X, h + .05, D / 2], c: '#f1eee7', e });
  const board = (s: number, a: number, b: number, lo: number, hi: number, out: number, t: number, col: string) => { if (b - a < .01 || hi - lo < .01) return; const [x, z] = onWall(H, s, (a + b) / 2, out); k.box(s % 2 ? t : b - a, hi - lo, s % 2 ? b - a : t, { p: [x, (lo + hi) / 2, z], c: col, g: .9, e }); };
  for (const s of [0, 1, 2, 3]) { // outer walls with their windows left open
    const a = (s % 2 ? 0 : H.a) - (s % 2 ? 0 : T), b = (s % 2 ? D : H.b) + (s % 2 ? 0 : T); let at = a;
    for (const w of H.wins.filter(w => w.s === s).sort((p, q) => p.at - q.at)) {
      const l = w.at - w.w / 2, r = w.at + w.w / 2; board(s, at, l, 0, h, T / 2, T, c); board(s, l, r, 0, w.lo, T / 2, T, c); board(s, l, r, w.hi, h, T / 2, T, c); at = r;
      for (const [p, q] of [[l - .07, l], [r, r + .07]]) board(s, p, q, w.lo - .07, w.hi + .07, .03, .1, TRIM); board(s, l, r, w.hi, w.hi + .07, .03, .1, TRIM); board(s, l - .1, r + .1, w.lo - .05, w.lo, -.02, .2, TRIM); board(s, l, r, (w.lo + w.hi) / 2 - .02, (w.lo + w.hi) / 2 + .02, .06, .04, TRIM); if (w.w > .9) board(s, w.at - .02, w.at + .02, w.lo, w.hi, .06, .04, TRIM);
      if (w.lo < 1) { board(s, l - .28, r + .28, w.hi + .13, w.hi + .16, -.07, .03, DARK); for (const [p, q] of [[l - .24, l + .1], [r - .1, r + .24]]) for (let i = 0; i < 4; i++) board(s, p + (q - p) * i / 4, p + (q - p) * (i + 1) / 4 - .005, w.lo - .3, w.hi + .14, -.06 - (i % 2) * .025, .035, cloth); }
    } board(s, at, b, 0, h, T / 2, T, c);
    if (s) board(s, a, b, 0, .1, -.012, .024, TRIM); else { board(s, a, -.55, 0, .1, -.012, .024, TRIM); board(s, .55, b, 0, .1, -.012, .024, TRIM); }
  }
  for (const p of H.parts) { // walls between rooms, open doorways with a frame
    const bar = (a: number, b: number, lo: number, hi: number, t: number, col: string) => k.box(p.way === 'x' ? b - a : t, hi - lo, p.way === 'x' ? t : b - a, { p: p.way === 'x' ? [(a + b) / 2, (lo + hi) / 2, p.at] : [p.at, (lo + hi) / 2, (a + b) / 2], c: col, g: .9, e });
    for (const [a, b] of runs(p)) { bar(a, b, 0, h, T, c); bar(a, b, 0, .1, T + .03, TRIM); } for (const [a, b] of p.gaps) { bar(a, b, HEAD, h, T, c); bar(a - .06, a + .02, 0, HEAD + .06, T + .04, TRIM); bar(b - .02, b + .06, 0, HEAD + .06, T + .04, TRIM); bar(a, b, HEAD - .02, HEAD + .06, T + .04, TRIM); }
  }
  k.box(.92, 2.04, .05, { p: [0, 1.02, .02], c: '#6b4a34', g: .5, e }).box(1.08, .09, .07, { p: [0, 2.09, .03], c: TRIM, e }).sph(.035, { p: [.36, 1, .08], c: '#c9a24a', m: .8, g: .3 }, 10).box(.8, .012, .5, { p: [0, .008, .42], c: '#6d6a5c', g: 1 }); for (const s of [-1, 1]) k.box(.08, 2.1, .07, { p: [s * .5, 1.05, .03], c: TRIM, e }); for (const y of [.55, 1.5]) k.box(.62, .7, .02, { p: [0, y, .045], c: '#7a563d', e });
  for (const q of H.cells) { const x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2; k.cyl(.15, .19, .08, { p: [x, h - .04, z], c: '#fff3d6', e: 1.6 }, 18); if (q.k !== 'bath') continue; const n = Math.max(1, Math.round((q.x1 - q.x0) / .34)), m = Math.max(1, Math.round((q.z1 - q.z0) / .34)), a = (q.x1 - q.x0 - .1) / n, b = (q.z1 - q.z0 - .1) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.box(a - .008, .012, b - .008, { p: [q.x0 + .05 + (i + .5) * a, .003, q.z0 + .05 + (j + .5) * b], c: (i + j) % 2 ? '#8fa6ad' : '#e8e8e2', g: .3, e: e * .8 }); }
  // pictures nobody painted: bands of color in a frame, on bare stretches of wall over low furniture
  for (const [i, q] of H.items.entries()) if (['sofa', 'console', 'bed', 'dresser'].includes(q.k) && (i * 7 + H.id) % 3) { const [, d] = size(q), s = Math.round((q.r + 2 * PI) / (PI / 2)) % 4, n = [[0, 1], [1, 0], [0, -1], [-1, 0]][s], x = q.x - n[0] * (d / 2 + .05), z = q.z - n[1] * (d / 2 + .05); const o = [0, 3, 2, 1][s]; if (H.wins.some(w => w.s === o && Math.abs(w.at - (o % 2 ? q.z : q.x)) < w.w / 2 + .5 && Math.abs((o === 0 ? q.z : o === 1 ? H.b - q.x : o === 2 ? D - q.z : q.x - H.a)) < 1.3)) continue; const P = pick([['#a9cbd6', '#2f6f86', '#e9dcc0'], ['#e8b48a', '#7d93a8', '#3f7486'], ['#dfe3d6', '#8fa58c', '#476e55'], ['#f0e6d0', '#c9a24a', '#8a3b2e']], (H.id * .37 + i * .21) % 1); const w = .8, g = (hh: number, y: number, t: number, col: string, ww = w) => k.box(s % 2 ? t : ww, hh, s % 2 ? ww : t, { p: [x + n[0] * t / 2, y, z + n[1] * t / 2], c: col, e }); g(.56, 1.6, .025, '#5a4230', .86); g(.17, 1.77, .03, P[0]); g(.17, 1.6, .03, P[1]); g(.17, 1.43, .03, P[2]); }
  const own: THREE.BufferGeometry[] = [k.geo()], M = new THREE.Matrix4(), put = (g: THREE.BufferGeometry, q: Item) => { M.makeRotationY(q.r).setPosition(q.x, PIECES[q.k] ? heightOf(q, []) : 0, q.z); g.applyMatrix4(M); own.push(g); };
  for (const q of H.items) if (FIXED[q.k]) { const o = new Kit(); fixture(o, q, cab); put(o.geo(), q); } else put(furniture(q.k, q.c).geometry, q);
  const m = new THREE.Mesh(mergeGeometries(own)!, KM); for (const g of own) g.dispose(); m.geometry.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; m.name = 'house'; m.position.set(H.f.x, H.f.y, H.f.z); m.rotation.y = H.f.yaw; return m;
}
