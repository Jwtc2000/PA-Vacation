/** What runs along the esplanade between West End Park and the ferry dock, one piece at a time, as street photos of 2026 show it: concrete terraces and dark steps, railings with steel cables, printed glass panels, galvanized and black bar fences, planter walls and paving joints. */
import type { Kit, PO } from '../../../world/kit';
import { hash } from '../../../world/types';
import { pole } from '../fleet/hull';
import type { Piece } from './plan';
import { rig } from './runs';

const POST = { c: '#4d5357', m: .3, g: .55 }, STEEL = { c: '#a9aeae', m: .6, g: .35 }, STONE = '#7f7d75';
/** Colours of the photographs printed on the glass, from the top down: dusk, deep water, the northern lights, a sunset, a wave. */
const PRINTS = [['#2c3350', '#24305c', '#1c2a5c', '#17234c', '#141c3a', '#10162b'], ['#5d7a98', '#486a8b', '#3a5b7c', '#304f6e', '#2a4663', '#223b56'], ['#2a2740', '#2d3a55', '#2c5f6e', '#2f7f82', '#1f4a58', '#152833'], ['#4c5a78', '#7a6a86', '#a5707e', '#8a5f78', '#3a4a70', '#26365a'], ['#38597e', '#2d5079', '#4d7296', '#6f8fab', '#2f547c', '#20426a']];
type Make = (k: Kit, q: Piece) => void;
export const TERRACE: Record<'strip' | 'tread' | 'cable' | 'glass' | 'bars' | 'spear' | 'paint' | 'paved' | 'planter' | 'bull' | 'arcade', Make> = {
  /** The side of a concrete pier: a low solid parapet above, a deep beam under it, and dark openings between stout legs. The water is on the left of the way the line runs. */
  arcade: (k, q) => { const A = rig(k, q), c = { c: q.r.c ?? '#a5a49b', g: .95 }, d = { c: '#8b8a81', g: .97 }; A.along(.24, 1.1, 0, .5, c, .02); A.along(.32, .1, 0, 1.06, { c: '#b3b2a9', g: .95 }, .02); A.along(.7, .9, -.3, -.42, c, .02); A.along(.06, 3.4, -.12, -2.4, { c: '#15171a', g: 1 }, .02); for (const u of q.last ? [0, 1] : [0]) { A.up(.62, 3.6, .55, u, -.32, -2.5, d); A.up(.6, .3, 1.7, u, -.32, -1, d); A.up(.6, .3, 1.1, u, -.32, -1.28, d); } },
  /** Heavy black timbers laid end to end on short blocks along the edge of a dock, with moss on them. */
  bull: (k, q) => { const A = rig(k, q), s = Math.round(q.a[0] * 5), c = { c: ['#2f2a22', '#37312a', '#28251f'][Math.abs(s) % 3], g: .97 }; A.along(.36, .34, 0, .42, c, -.25); A.along(.3, .012, 0, .596, { c: '#4a4d33', g: 1 }, -1.1); for (const u of [.12, .5, .88]) A.up(.4, .3, .55, u, 0, .12, { c: '#3a352c', g: .97 }); },
  /** A concrete slab whose top follows the line. s: its width. h: how thick it is. */
  strip: (k, q) => { const A = rig(k, q), w = q.r.s ?? 1, h = q.r.h ?? .4; A.along(w, h, 0, -h / 2, { c: q.r.c ?? STONE, g: .96 }, .01); if (w > 1.2) A.up(w, .004, .02, 0, 0, .001, { c: '#5c5a54', g: 1 }); },
  /** A dark step with grooves along its edge. */
  tread: (k, q) => { const A = rig(k, q), w = q.r.s ?? .6, h = q.r.h ?? .3; A.along(w, h, 0, -h / 2, { c: q.r.c ?? '#4b4b47', g: .95 }, .01); const n = Math.max(1, Math.round(w / .13)); for (let i = 0; i < n; i++) A.along(.016, .006, (i + .5) * w / n - w / 2, .001, { c: '#30302d', g: 1 }, .01); },
  /** A railing at the water: flat dark posts, a round steel rail, five cables. */
  cable: (k, q) => { const A = rig(k, q), h = q.r.h ?? 1.05; for (const u of q.last ? [0, 1] : [0]) { A.up(.05, h, .12, u, 0, h / 2, POST); A.up(.14, .02, .2, u, 0, .012, POST); } pole(k, A.at(-.02, .03, h + .04), A.at(1.02, .03, h + .04), .026, STEEL, 8); for (let i = 1; i < 7; i++) pole(k, A.at(0, 0, i * h / 7.2), A.at(1, 0, i * h / 7.2), .006, STEEL, 3); },
  /** Glass panels with photographs of sky and water printed on them, between thick grey posts, under a steel rail. */
  glass: (k, q) => {
    const A = rig(k, q), h = q.r.h ?? 1.42, a = (q.first ? .08 : .07) / q.l, w = q.l - .16, P = PRINTS[(hash(Math.round(q.r.p[0]), 5) * PRINTS.length) | 0], n = 18; for (const u of q.last ? [0, 1] : [0]) { const p = A.at(u, 0, h / 2); k.cyl(.06, .06, h, { p, ...POST }, 12); A.up(.17, .02, .17, u, 0, .012, POST); }
    pole(k, A.at(0, 0, h + .06), A.at(1, 0, h + .06), .027, STEEL, 9); pole(k, A.at(0, 0, h - .02), A.at(0, 0, h + .06), .016, STEEL, 6);
    for (let i = 0; i < n; i++) { const f = i / (n - 1) * (P.length - 1), j = Math.min(P.length - 2, f | 0), t = f - j, hex = (s: string, e: number) => parseInt(s.slice(1 + e * 2, 3 + e * 2), 16), c = '#' + [0, 1, 2].map(e => Math.round((hex(P[j], e) * (1 - t) + hex(P[j + 1], e) * t) * (.94 + .12 * hash(i, Math.round(q.from * 3)))).toString(16).padStart(2, '0')).join(''), y0 = .12, y1 = h - .06, H = (y1 - y0) / n; A.up(.016, H + .001, w, .5, 0, y1 - (i + .5) * H, { c, g: .16, m: .05 }); }
    for (const u of [a, 1 - a]) A.up(.03, h - .16, .03, u, 0, h / 2 + .02, { c: '#8f8b7c', m: .5, g: .45 });
  },
  /** A railing of thin galvanized bars, as round the parking lot. */
  bars: (k, q) => { const A = rig(k, q), h = q.r.h ?? 1.07, c = { c: q.r.c ?? '#b3b8b8', m: .35, g: .5 }, n = Math.round(q.l / .125); for (const y of [.12, h]) A.along(.045, .045, 0, y, c, .01); for (let i = 0; i <= n; i++) { const b = i % n === 0; A.up(b ? .05 : .02, h - (b ? 0 : .14), b ? .05 : .02, i / n, 0, b ? h / 2 : h / 2 + .06, c); } },
  /** A tall black fence of bars with pointed tops, as round the ferry's lanes. */
  spear: (k, q) => { const A = rig(k, q), h = q.r.h ?? 2.1, c = { c: q.r.c ?? '#17191b', m: .3, g: .55 }, n = Math.round(q.l / .125); for (const y of [.18, h - .42, h - .22]) A.along(.04, .04, 0, y, c, .01); for (let i = 0; i <= n; i++) { const b = i % n === 0; if (b && i && !q.last) continue; A.up(b ? .07 : .022, b ? h : h - .1, b ? .07 : .022, i / n, 0, b ? h / 2 : h / 2 + .04, c); if (!b) k.cyl(0, .02, .08, { p: A.at(i / n, 0, h + .03), ...c }, 4); } },
  /** A painted or inlaid band on the ground. s: its width. */
  paint: (k, q) => { rig(k, q).along(q.r.s ?? .12, .012, 0, q.r.h ?? .012, { c: q.r.c ?? '#aaa89f', g: .9 }, .004); },
  /** Concrete paving over a street, with joints along and across. s: its width. */
  paved: (k, q) => { const A = rig(k, q), w = q.r.s ?? 8, n = Math.round(w / 1.55), J: PO = { c: '#4d4b46', g: 1 }; A.along(w, .02, 0, .012, { c: q.r.c ?? '#76746c', g: .97 }, .12); for (let i = 0; i <= n; i++) A.along(.022, .004, (i / n - .5) * w, .0235, J, .02); A.up(w, .004, .022, 0, 0, .0235, J); },
  /** The wall of a raised planter: dark grey blocks with light joints and a flat cap. */
  planter: (k, q) => { const A = rig(k, q), h = q.r.h ?? .5, o = { c: q.r.c ?? '#403f3b', g: .93 }; A.along(.2, h + .6, 0, h / 2 - .3 - .03, o, .1); A.along(.34, .06, 0, h - .03, { c: '#55534e', g: .92 }, .14); A.up(.206, h - .06, .014, 0, 0, h / 2 - .03, { c: '#5d5b55', g: 1 }); A.along(.206, .012, 0, h * .42, { c: '#5d5b55', g: 1 }); },
};
