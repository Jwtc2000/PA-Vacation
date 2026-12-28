/** Draws the hotel's stairs and two upper floors from their plan: plain boxes and the furniture of the homes downtown, and one sheet of painted signs. Windows are real holes, so the street and the harbor are outside them. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, KM } from '../../../world/kit';
import { fixture } from '../indoors/build';
import { FIXED } from '../indoors/plan';
import { mural } from '../stores/pictures';
import { furniture } from '../trade/models';
import { PIECES } from '../trade/rooms';
import { CEIL, D, F2, F3, FLIGHTS, floorY, HEAD, ITEMS, lookAt, LOOKS, ORIGIN, runs, sheet, size, T, W, WALLS, WINDOWS, X0, X1, yawOf, Z0, Z1, type Item } from './plan';

const TRIM = '#efe6d2', WOOD = '#5a3b28', RAIL = '#6d4630', BRASS = '#c9a24a', STEEL = '#b9bfc2', WHITE = '#eef0ee', PI = Math.PI, E = .16;
/** Pieces only the hotel has, standing at 0 with their back at -z. */
function own(k: Kit, q: Item) {
  const [w, d, h] = size(q), e = E;
  if (q.k === 'frontdesk') { k.box(w, h - .06, d - .1, { p: [0, (h - .06) / 2, -.03], c: '#6b4229', g: .45, e }).box(w + .1, .05, d + .06, { p: [0, h - .03, 0], c: '#8a5a38', g: .3, e }); for (let i = 0; i < 5; i++) k.box(w / 5 - .12, h - .4, .02, { p: [-w / 2 + (i + .5) * w / 5, h / 2, d / 2 - .07], c: '#7d5034', g: .45, e }); k.box(w, .1, .03, { p: [0, .05, d / 2 - .07], c: '#3a2518', e }).cyl(.05, .06, .03, { p: [.35, h + .01, .15], c: BRASS, m: .8, g: .25 }).sph(.045, { p: [.35, h + .03, .15], s: [1, .8, 1], c: BRASS, m: .8, g: .2 }, 12).box(.34, .03, .26, { p: [-.35, h + .01, .1], r: [.05, 0, 0], c: '#f3efe2', e }).box(.42, .3, .04, { p: [.85, h + .18, -.12], r: [-.12, 0, 0], c: '#22282b' }).box(.16, .04, .14, { p: [.85, h + .01, -.12], c: '#22282b' }); }
  else if (q.k === 'keys') { k.box(w, h, .05, { p: [0, 1.75, 0], c: '#6b4229', g: .5, e }); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = -w / 2 + (i + .5) * w / 6, y = 1.4 + j * .3; k.box(w / 6 - .04, .25, .02, { p: [x, y + .05, .02], c: '#3f2718' }); if ((i * 5 + j * 3) % 4) k.box(.05, .1, .012, { p: [x, y, .045], c: ['#8a3b2e', '#c9a24a', '#2f5a6a'][(i + j) % 3], e }).cyl(.02, .02, .01, { p: [x, y + .08, .045], r: [PI / 2, 0, 0], c: BRASS, m: .8, g: .3 }, 8); } }
  else if (q.k === 'pc') { k.box(.4, .18, .34, { p: [0, .09, 0], c: '#d9d8d0', e }).box(.3, .012, .2, { p: [0, .2, -.02], r: [-.3, 0, 0], c: '#f6f6f2', e }).box(.34, .02, .1, { p: [0, .05, .18], c: '#3a4146' }); }
  else if (q.k === 'rack') { for (const s of [-1, 1]) k.cyl(.015, .015, h, { p: [s * w / 2, h / 2, 0], c: STEEL, m: .7, g: .3 }, 8).box(.04, .04, d, { p: [s * w / 2, .03, 0], c: STEEL, m: .7, g: .3 }); k.cyl(.015, .015, w, { p: [0, h - .02, 0], r: [0, 0, PI / 2], c: STEEL, m: .7, g: .3 }, 8); for (let i = 0; i < 5; i++) k.box(.36, .012, .012, { p: [-w / 2 + .2 + i * .15, h - .12, 0], r: [0, PI / 2 + .1 * i, 0], c: '#8a6642', e }); k.box(.05, .7, .42, { p: [.35, h - .5, 0], c: '#3f5a6b', g: 1, e }); }
  else if (q.k === 'urn') { k.cyl(.12, .13, .36, { p: [0, 1.13, 0], c: STEEL, m: .8, g: .25 }, 16).cyl(.13, .13, .03, { p: [0, 1.32, 0], c: '#22282b' }, 16).box(.03, .03, .06, { p: [0, 1.02, .14], c: '#22282b' }); for (let i = 0; i < 4; i++) k.cyl(.04, .03, .09, { p: [.3 + (i % 2) * .1, .96, -.05 + (i >> 1) * .1], c: WHITE, e }, 10); k.box(.3, .05, .22, { p: [-.38, .95, 0], c: '#b98a58', e }); for (let i = 0; i < 4; i++) k.sph(.05, { p: [-.46 + (i % 2) * .14, 1, -.05 + (i >> 1) * .1], c: '#a86a35', g: .9, e }, 8); }
  else if (q.k === 'stand') k.cyl(.2, .22, .05, { p: [0, .03, 0], c: WOOD, g: .5, e }).cyl(.035, .045, .9, { p: [0, .5, 0], c: WOOD, g: .5, e }).box(w, .04, d, { p: [0, .98, 0], r: [.3, 0, 0], c: WOOD, g: .5, e }).box(.4, .03, .28, { p: [0, 1.02, 0], r: [.3, 0, 0], c: '#f3efe2', e }).box(.01, .035, .28, { p: [0, 1.024, 0], r: [.3, 0, 0], c: '#b9ae95' });
  else if (q.k === 'writing') { k.box(w, .03, d, { p: [0, h - .015, 0], c: '#6b3f26', g: .35, e }).box(w - .08, .12, d - .06, { p: [0, h - .09, 0], c: '#5d3520', g: .4, e }); for (const s of [-1, 1]) { k.box(.3, .08, .012, { p: [s * .3, h - .09, d / 2 - .025], c: '#7a4a2e', g: .35, e }).sph(.013, { p: [s * .3, h - .09, d / 2 - .01], c: BRASS, m: .8, g: .3 }, 8); for (const t of [-1, 1]) k.cyl(.024, .015, h - .14, { p: [s * (w / 2 - .06), (h - .14) / 2, t * (d / 2 - .06)], c: '#5d3520', g: .4, e }, 10); } k.box(.24, .012, .3, { p: [-.08, h + .006, .04], c: '#f3efe2', e }).cyl(.05, .06, .03, { p: [w / 2 - .14, h + .015, -.1], c: BRASS, m: .7, g: .3 }, 12).cyl(.01, .01, .26, { p: [w / 2 - .14, h + .14, -.1], c: BRASS, m: .7, g: .3 }, 6).cyl(.06, .11, .14, { p: [w / 2 - .14, h + .32, -.1], c: '#f3e3bd', e: .9 }, 14); }
  else if (q.k === 'loveseat') { k.rbox(w, .28, d - .1, .06, { p: [0, .28, .02], c: '#7c5a6a', g: 1, e }).rbox(w, .52, .2, .07, { p: [0, .54, -d / 2 + .12], c: '#7c5a6a', g: 1, e }); for (const s of [-1, 1]) k.rbox(.17, .34, d - .06, .06, { p: [s * (w / 2 - .085), .44, 0], c: '#725261', g: 1, e }).rbox(w / 2 - .2, .1, d - .32, .04, { p: [s * (w / 4 - .08), .46, .06], c: '#8d6a7a', g: 1, e }); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(.05, .14, .05, { p: [s * (w / 2 - .1), .07, t * (d / 2 - .12)], c: WOOD }); }
}

type Rect = [number, number, number, number];
/** What is left of p next to c. */
const without = (p: Rect, c: readonly number[]): Rect[] => { const [x0, z0, x1, z1] = p, a = Math.max(x0, c[1]), b = Math.max(z0, c[2]), d = Math.min(x1, c[3]), g = Math.min(z1, c[4]); return a >= d || b >= g ? [p] : ([[x0, z0, x1, b], [x0, g, x1, z1], [x0, b, a, g], [d, b, x1, g]] as Rect[]).filter(q => q[2] - q[0] > .003 && q[3] - q[1] > .003); };
/** A painted sign or picture: its words, where it hangs, how big it is, which way it looks. */
interface Sign { t: string; f: 0 | 2 | 3; x: number; y: number; z: number; w: number; h: number; r: number; k: 'brass' | 'board' | 'card' | 'photo' | 'exit' }
function signs(): Sign[] {
  const L: Sign[] = []; for (const v of WALLS) for (const g of v.gaps) { if (!g.n) continue; const s = g.s ?? 1, o = T / 2 + .012, num = /^\d+$/.test(g.n), at = g.k === 'shut' ? (g.a + g.b) / 2 : g.a - .22, w = num ? .16 : .3, off = o + (g.k === 'shut' ? .012 : 0); const [x, z, r] = v.way === 'z' ? [v.at + s * off, at, s * PI / 2] : [at, v.at + s * off, s > 0 ? PI : 0]; L.push({ t: g.n, f: v.f, x, y: 1.55, z, w, h: num ? .13 : .11, r, k: 'brass' }); }
  const add = (f: Sign['f'], t: string, x: number, y: number, z: number, w: number, h: number, r: number, k: Sign['k'] = 'board') => L.push({ f, t, x, y, z, w, h, r, k }), i = .013, w = T / 2 + i;
  add(2, 'Front desk', 11.6, 2.35, 14.05 - w, 1.5, .26, 0); add(2, 'Rooms 6 to 17, up one more. Sorry.', 15.3 - i, 1.7, 7.35, 1.1, .24, -PI / 2); add(2, 'Breakfast', 9, 2.35, 6.95 + w, 1.2, .22, PI); add(2, 'Fire stairs', 8.8, 2.3, Z1 - i, .8, .2, 0, 'exit'); add(3, 'Fire stairs: back down one floor', 8.75, 2.2, Z1 - i, .9, .2, 0, 'exit');
  add(2, 'Do not disturb', 8.0 + i, .98, 17.7, .13, .3, PI / 2, 'card'); add(3, 'Do not disturb', 11.9, .98, 7.4 + i, .13, .3, PI, 'card'); add(3, 'Occupied. Singing.', 8.0 + i, 1.3, 15.03, .3, .16, PI / 2, 'card'); add(0, 'Hotel. Up the stairs. All of them.', 12.1 + i, 1.7, 1, 1, .26, PI / 2);
  add(2, 'album 1', 8.0 + i, 1.5, 11.3, 1.3, .8, PI / 2, 'photo'); add(2, 'album 2', 10.25 - i, 1.5, 5.6, 1, .7, -PI / 2, 'photo'); add(3, 'album 3', 12.9, 1.55, 14.0 - i, 1.4, .8, 0, 'photo'); add(3, 'album 4', 9.5 - i, 1.5, 17.6, 1.1, .7, -PI / 2, 'photo'); add(2, 'album 5', 9.5 - i, 1.5, 21.6, 1.1, .7, -PI / 2, 'photo');
  return L;
}
function sheetOf(L: Sign[]): THREE.Mesh {
  const c = document.createElement('canvas'), S = c.width = 1024; c.height = 1024; const x = c.getContext('2d')!; x.fillStyle = '#333'; x.fillRect(0, 0, S, S); let u = 2, v = 2, high = 0, s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [], done = new Map<string, number[]>();
  for (const g of L) {
    const big = g.k === 'photo', H = big ? 190 : g.k === 'card' ? (g.h > g.w ? 120 : 70) : g.k === 'brass' ? 60 : 72, Q = Math.round(H * g.w / g.h), key = g.k + g.t; let q = done.get(key);
    if (!q) {
      if (u + Q + 4 > S) { u = 2; v += high + 4; high = 0; } x.save(); x.translate(u, v); x.beginPath(); x.rect(0, 0, Q, H); x.clip(); const [bg, fg] = { brass: ['#c2a05a', '#2c2114'], board: ['#3a2418', '#ecdcae'], card: ['#f0e6cc', '#7a2c26'], exit: ['#1f5a42', '#f2f2e6'], photo: ['#2a1c12', '#fff'] }[g.k];
      if (big) { mural(x, Q, H, g.t, r); x.strokeStyle = '#4a2f1d'; x.lineWidth = 12; x.strokeRect(0, 0, Q, H); }
      else { x.fillStyle = bg; x.fillRect(0, 0, Q, H); x.strokeStyle = fg; x.globalAlpha = .6; x.lineWidth = 2; x.strokeRect(4, 4, Q - 8, H - 8); x.globalAlpha = 1; x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; const F = 'Georgia, "Times New Roman", serif'; if (g.h > g.w) { x.translate(Q / 2, H / 2); x.rotate(-PI / 2); x.font = `700 19px ${F}`; x.fillText(g.t, 0, 1, H - 14); } else { let z = H * (g.k === 'brass' ? .62 : .46); do { x.font = `700 ${z--}px ${F}`; } while (z > 12 && x.measureText(g.t).width > Q - 18); x.fillText(g.t, Q / 2, H / 2 + 2, Q - 14); } }
      x.restore(); q = [u / S, 1 - (v + H) / S, (u + Q) / S, 1 - v / S]; done.set(key, q); u += Q + 4; high = Math.max(high, H); if (v + high > S) throw new Error('hotel: the sheet of signs is full');
    }
    const y = (g.f ? floorY(g.f) : 0) + g.y, a = Math.cos(g.r) * g.w / 2, b = -Math.sin(g.r) * g.w / 2, k = pos.length / 3; for (const [e, h] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(g.x + a * e, y + g.h / 2 * h, -g.z + b * e); nor.push(Math.sin(g.r), 0, Math.cos(g.r)); } uv.push(q[0], q[1], q[2], q[1], q[2], q[3], q[0], q[3]); idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .7 })); m.receiveShadow = true; return m;
}

export interface Hotel { group: THREE.Group; dispose(): void }
export function build(): Hotel {
  const k = new Kit(), e = E;
  /** A box from one corner to the other, z away from the street. */
  const B = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, c: string, g = .9, glow = e) => { if (x1 - x0 > .003 && z1 - z0 > .003 && y1 - y0 > .003) k.box(x1 - x0, y1 - y0, z1 - z0, { p: [(x0 + x1) / 2, (y0 + y1) / 2, -(z0 + z1) / 2], c, g, e: glow }); }, tone = (c: string, m: number) => '#' + new THREE.Color(c).multiplyScalar(m).getHexString();
  const [A, S2] = FLIGHTS, up = F3 + CEIL;
  // floors and ceilings
  for (const f of [2, 3] as const) { const y = floorY(f); for (const [a, b, c, d] of sheet(f)) B(a - (a === X0 ? .2 : 0), b - (b === Z0 ? .2 : 0), c + (c === X1 ? .2 : 0), d + (d === Z1 ? .2 : 0), y - (f === 3 ? F3 - F2 - CEIL : .28), y - .012, '#f1ede2', .9, .34);
    const all = LOOKS.filter(q => q.c[0] === f); for (const [i, q] of all.entries()) { const [, x0, z0, x1, z1] = q.c; let L = sheet(f, x0, z0, x1, z1); for (const o of all.slice(0, i)) L = L.flatMap(p => without(p, o.c)); for (const [a, b, c, d] of L) {
      if (q.kind === 'tile') { const n = Math.max(1, Math.round((c - a) / .42)), m = Math.max(1, Math.round((d - b) / .42)); B(a, b, c, d, y - .012, y - .002, tone(q.floor, .7)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) B(a + (c - a) * i / n + .004, b + (d - b) * j / m + .004, a + (c - a) * (i + 1) / n - .004, b + (d - b) * (j + 1) / m - .004, y - .008, y, (i + j) % 2 ? q.floor : tone(q.floor, 1.12), .4, e * .8); }
      else { B(a, b, c, d, y - .012, y, q.floor, 1); }
    } } }
  for (const [f, a, b, c, d] of [[2, 8.35, 7.4, 9.15, 32.4], [2, 9.15, 8.6, 13.6, 9.5], [3, 8.35, 7.6, 9.15, 32.4], [3, 6, 6.1, 9.15, 6.7]] as const) B(a, b, c, d, floorY(f) - .01, floorY(f) + .003, '#7d4344', 1); // where everybody walks the carpet has gone pale
  B(X0 - .2, Z0 - .2, X1 + .2, Z1 + .2, up, up + .12, '#f1ede2', .9, .34); B(-.3, -.3, W + .3, D + .3, up + .4, up + .5, '#6d6a66'); // the roof above keeps the sun off the tops of the walls
  // walls: every stretch in the color of the room on each side of it
  /** A stretch of wall from a to b between two heights; it runs along x or z at `at`, `lo` thick toward lower x or z and `hi` toward higher. */
  const slab = (way: 'x' | 'z', at: number, a: number, b: number, lo: number, hi: number, y0: number, y1: number, c: string, g?: number) => way === 'x' ? B(a, at - lo, b, at + hi, y0, y1, c, g) : B(at - lo, a, at + hi, b, y0, y1, c, g);
  for (const v of WALLS) {
    const y = floorY(v.f), cuts = [...new Set(WALLS.filter(o => o.f === v.f && o.way !== v.way && v.at > o.a - .2 && v.at < o.b + .2).map(o => o.at))].sort((p, q) => p - q), look = (m: number, s: number) => v.way === 'x' ? lookAt(v.f, m, v.at + s * .35) : lookAt(v.f, v.at + s * .35, m);
    const paint = (a: number, b: number, y0: number, y1: number, foot: boolean) => { let at = a; for (const q of [...cuts.filter(q => q > a + .05 && q < b - .05), b]) { for (const s of [-1, 1]) { const l = look((at + q) / 2, s); slab(v.way, v.at, at - .004, q + .004, s < 0 ? T / 2 : 0, s < 0 ? 0 : T / 2, y + y0, y + y1 + .004, l.wall); if (foot) { slab(v.way, v.at + s * (T / 2 + .006), at, q, .012, .012, y, y + .13, WOOD, .5); if (l === LOOKS.at(-1) || l === LOOKS.at(-2)) slab(v.way, v.at + s * (T / 2 + .004), at, q, .01, .01, y + .92, y + .98, WOOD, .5); } } at = q; } };
    for (const [a, b] of runs(v)) paint(a, b, 0, CEIL, true);
    for (const g of v.gaps) { paint(g.a, g.b, HEAD, CEIL, false); for (const q of [g.a, g.b]) slab(v.way, v.at, q - .05, q + .05, T / 2 + .025, T / 2 + .025, y, y + HEAD + .07, WOOD, .5); slab(v.way, v.at, g.a, g.b, T / 2 + .025, T / 2 + .025, y + HEAD - .02, y + HEAD + .07, WOOD, .5);
      const s = g.s ?? 1, x = v.way === 'z'; if (g.k === 'shut') { slab(v.way, v.at, g.a + .05, g.b - .05, .02, .02, y, y + HEAD - .02, '#8a5f40', .45); for (const [p, q] of [[.18, .85], [1.02, 1.9]]) for (const o of [-1, 1]) slab(v.way, v.at + o * .02, g.a + .17, g.b - .17, .006, .006, y + p, y + q, '#7a5236', .45); const kx = x ? v.at + s * .06 : g.b - .14, kz = x ? g.b - .14 : v.at + s * .06; k.sph(.032, { p: [kx, y + 1, -kz], c: BRASS, m: .8, g: .3 }, 10); }
      if (g.k === 'ajar') { const L = g.b - g.a - .1, w = v.at - s * T / 2, h = g.b - .07; if (x) B(s > 0 ? w - L : w, h - .02, s > 0 ? w : w + L, h + .02, y + .01, y + HEAD - .02, '#8a5f40', .45); else B(h - .02, s > 0 ? w - L : w, h + .02, s > 0 ? w : w + L, y + .01, y + HEAD - .02, '#8a5f40', .45); const o = w - s * (L - .08); k.sph(.032, { p: x ? [o, y + 1, -(h - .05)] : [h - .05, y + 1, -o], c: BRASS, m: .8, g: .3 }, 10); } }
  }
  // the outer walls with their windows, blinds and sills
  const outer = (f: 2 | 3, s: 'S' | 'W' | 'N' | 'E') => {
    const y = floorY(f), top = f === 2 ? F3 - F2 : CEIL, way = s === 'S' || s === 'N' ? 'x' : 'z', at = { S: Z0, N: Z1, W: X0, E: X1 }[s], o = s === 'S' || s === 'W' ? -1 : 1 /* outward */, end = way === 'x' ? W - .1 : D - .1, cuts = WALLS.filter(w => w.f === f && w.way !== way).map(w => w.at).sort((p, q) => p - q);
    /** From `i` inside the inner face to `u` outside it. */ const put = (a: number, b: number, y0: number, y1: number, i: number, u: number, c: string, g?: number) => slab(way, at, a, b, o < 0 ? u : i, o < 0 ? i : u, y + y0, y + y1, c, g), color = (m: number) => (way === 'x' ? lookAt(f, Math.min(X1, Math.max(X0, m)), at - o * .3) : lookAt(f, at - o * .3, Math.min(Z1, Math.max(Z0, m))))?.wall ?? '#e2d3b0';
    const paint = (a: number, b: number, y0: number, y1: number) => { let t = a; for (const q of [...cuts.filter(q => q > a + .02 && q < b - .02), b]) { put(t - .004, q + .004, y0, y1 + .004, 0, .22, color((t + q) / 2)); if (!y0) put(t, q, 0, .13, .014, 0, WOOD, .5); t = q; } };
    let t = .1; for (const w of WINDOWS.filter(w => w.f === f && w.s === s).sort((p, q) => p.at - q.at)) {
      const a = w.at - w.w / 2, b = w.at + w.w / 2; paint(t, a, 0, top); paint(a, b, 0, w.lo); paint(a, b, w.hi, top); t = b;
      for (const [p, q] of [[a - .08, a], [b, b + .08]]) put(p, q, w.lo - .08, w.hi + .08, .025, .02, TRIM); put(a - .08, b + .08, w.hi, w.hi + .08, .025, .02, TRIM); put(a - .12, b + .12, w.lo - .05, w.lo, .1, .2, TRIM, .5); for (let i = 0; i <= w.n; i++) { const p = a + (b - a) * i / w.n; put(Math.max(a, p - .03), Math.min(b, p + .03), w.lo, w.hi, -.1, .16, TRIM); } for (const h of [w.lo, w.hi - .06, ...(w.n === 1 && w.w > .65 ? [(w.lo + w.hi) / 2 - .02] : [])]) put(a, b, h, h + .05, -.1, .16, TRIM);
      const drop = (w.hi - w.lo) * (.16 + .3 * ((w.at * 7.3) % 1)), n = Math.round(drop / .042); put(a + .02, b - .02, w.hi - .05, w.hi, -.03, .08, '#d5d6d0', .4); for (let i = 0; i < n; i++) put(a + .03, b - .03, w.hi - .07 - i * .042, w.hi - .062 - i * .042, -.035, .075, '#dcddd6', .4); // a metal blind, let down some of the way
    } paint(t, end, 0, top);
  };
  for (const f of [2, 3] as const) for (const s of ['S', 'W', 'N', 'E'] as const) outer(f, s);
  // the street door, the well of the first flight, and the stairs
  B(A.x0 - .1, Z0, A.x0, A.z1 + .1, -.1, F2 - .012, '#d8c8a2'); B(A.x1, Z0, A.x1 + .1, A.z1 + .1, -.1, F2 - .012, '#d8c8a2'); B(A.x0 - .1, .08, A.x1 + .1, Z0, -.1, F2, '#d8c8a2'); B(A.x0, Z0 - .05, A.x1, A.z0 + .05, -.1, 0, '#4a4340', 1);
  { const x = 12.85, z = Z0; B(x - .62, z, x + .62, z + .05, 0, 2.4, WOOD, .5); B(x - .52, z + .03, x + .52, z + .08, 0, 2.3, '#3a2e28', .45); B(x - .36, z + .07, x + .36, z + .095, .5, 2.1, '#a9c0c8', .1, 1); B(x - .36, z + .075, x + .36, z + .1, 1.28, 1.33, '#3a2e28'); k.sph(.035, { p: [x - .43, 1, -(z + .12)], c: BRASS, m: .8, g: .3 }, 10); B(x - .5, z + .15, x + .5, z + .85, 0, .012, '#6d6a5c', 1); }
  for (const s of [A, S2]) { const r = (s.y1 - s.y0) / s.n, t = (s.z1 - s.z0) / s.n; for (let i = 0; i < s.n; i++) { const y = s.y0 + r * (i + 1), z = s.z0 + t * i; B(s.x0, z, s.x1, s.z1, y - r, y - .03, '#d8c8a2'); B(s.x0, z + t, s.x1, s.z1, y - .03, y, '#d8c8a2'); if (i < s.n - 1 || s === A) B(s.x0, z - .025, s.x1, z + t, y - .03, y, WOOD, .5); B(s.x0 + .22, z - .03, s.x1 - .22, z + t, y - .028, y + .006, '#6b2f33', 1); } }
  /** A railing along a flat edge, or up a flight. */
  const rail = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, posts = true) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .17), l = Math.hypot(L, y1 - y0), a = Math.atan2(y1 - y0, L), across = Math.abs(x1 - x0) > .1; k.box(across ? l : .07, .05, across ? .07 : l, { p: [(x0 + x1) / 2, (y0 + y1) / 2 + .97, -(z0 + z1) / 2], r: across ? [0, 0, a] : [a, 0, 0], c: RAIL, g: .35, e }); if (posts) for (let i = 0; i <= n; i++) { const t = i / n, big = i === 0 || i === n; k.box(big ? .09 : .03, big ? 1.08 : .96, big ? .09 : .03, { p: [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (big ? .54 : .48), -(z0 + (z1 - z0) * t)], c: big ? RAIL : '#e9dfc8', g: .5, e }); } };
  for (const x of [A.x0 - .03, A.x1 + .03]) rail(x, Z0 + .05, x, A.z1, F2, F2); for (const x of [A.x0 + .06, A.x1 - .06]) rail(x, A.z0, x, A.z1 - .2, .02, F2 - .13, false); rail(S2.x0 - .03, S2.z0 + .1, S2.x0 - .03, S2.z1 - 2.9, F2 + .1, F2 + .1 + (F3 - F2) * (S2.z1 - S2.z0 - 3) / (S2.z1 - S2.z0)); rail(S2.x0 - .03, S2.z0, S2.x0 - .03, S2.z1, F3, F3); rail(S2.x0 - .03, S2.z0 - .03, S2.x1 - .05, S2.z0 - .03, F3, F3);
  // the fire door at the end of the lower hall
  B(8.4, Z1 - .04, 9.4, Z1 + .01, F2, F2 + 2.05, '#59626a', .5); B(8.5, Z1 - .09, 9.3, Z1 - .05, F2 + .95, F2 + 1.02, STEEL, .3);
  // lamps: one in the middle of every room, a row of them down the halls
  const lamp = (f: 2 | 3, x: number, z: number) => k.cyl(.15, .19, .08, { p: [x, floorY(f) + CEIL - .04, -z], c: '#fff3d6', e: 1.6 }, 16); for (const q of LOOKS.slice(0, -2)) lamp(q.c[0], (q.c[1] + q.c[3]) / 2, (q.c[2] + q.c[4]) / 2); for (const z of [16, 21, 26, 31]) for (const f of [2, 3] as const) lamp(f, 8.75, z); lamp(2, 11.6, 10); lamp(2, 14.4, 4); lamp(3, 11.6, 10.6); lamp(3, 7, 6.4); lamp(3, 8.75, 11); k.cyl(.2, .1, .14, { p: [12.85, F2 + CEIL - .5, -3.4], c: '#fff3d6', e: 1.6 }, 16).cyl(.012, .012, .45, { p: [12.85, F2 + CEIL - .22, -3.4], c: BRASS }, 6);
  const parts: THREE.BufferGeometry[] = [k.geo()], M = new THREE.Matrix4();
  for (const q of ITEMS) { let g: THREE.BufferGeometry; if (FIXED[q.k]) { const o = new Kit(); fixture(o, q, '#7a5a3e'); g = o.geo(); } else if (PIECES[q.k]) g = furniture(q.k, q.c).geometry; else { const o = new Kit(); own(o, q); g = o.geo(); } M.makeRotationY(q.r).setPosition(q.x, floorY(q.f) + (q.k === 'desklamp' ? 1.12 : q.k === 'pc' ? .74 : 0), -q.z); g.applyMatrix4(M); parts.push(g); }
  const m = new THREE.Mesh(mergeGeometries(parts)!, KM); for (const g of parts) g.dispose(); m.geometry.computeBoundingSphere(); m.castShadow = m.receiveShadow = true;
  const s = sheetOf(signs()), group = new THREE.Group(); group.name = 'hotel'; group.add(m, s); group.position.set(ORIGIN.x, ORIGIN.y, ORIGIN.z); group.rotation.y = yawOf(0); group.updateMatrixWorld(true);
  return { group, dispose: () => { group.removeFromParent(); m.geometry.dispose(); s.geometry.dispose(); const t = s.material as THREE.MeshStandardMaterial; t.map?.dispose(); t.dispose(); } };
}
