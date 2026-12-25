/** What a player's own stand at the City Pier market looks like (stand.ts): a push cart, a food cart and a pier stand, in the colors its owner picked. +z is the front, where buyers stand. Built from the game's modelling kit, nothing downloaded. */
import { Kit } from '../../../world/kit';
import type { Item, Look } from '../../../../server/market.js';
import { crab, fish, lay, mesh, sign } from './models';
import { usd } from '../../../game/econ';
import { GOODS } from '../../../../server/market.js';
import * as THREE from 'three';
import { AWNING, BODY } from './stand';

const PI = Math.PI, PALE = '#f4efe2', WOOD = '#9a7348', DARK = '#4a3626', STEEL = '#c3c9cb', TYRE = '#23282b';
/** What each size takes up: width, height and depth to bump into, how high its counter is, and where somebody stands to serve. */
export const SIZE: Record<number, { w: number; h: number; d: number; top: number; back: number }> = { 1: { w: 2.1, h: 1, d: .95, top: .93, back: -.95 }, 2: { w: 2.7, h: 1.05, d: 1.35, top: 1, back: -1.05 }, 3: { w: 3.1, h: 1.05, d: 1.7, top: 1, back: -.3 } };

/** Cloth in stripes, sloping from a high back edge to a low front edge with a hanging border. */
function awning(k: Kit, w: number, back: [number, number], front: [number, number], c: string) {
  const [z0, y0] = back, [z1, y1] = front, l = Math.hypot(z1 - z0, y1 - y0), a = Math.atan2(y0 - y1, z1 - z0), n = Math.round(w / .3), s = w / n;
  for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * s, col = i % 2 ? PALE : c; k.box(s, .025, l, { p: [x, (y0 + y1) / 2, (z0 + z1) / 2], r: [a, 0, 0], c: col, g: .95 }).box(s, .17, .018, { p: [x, y1 - .08, z1], c: col, g: .95 }).cyl(s / 2, s / 2, .018, { p: [x, y1 - .165, z1], r: [PI / 2, 0, 0], c: col, g: .95 }, 12); }
}
function wheel(k: Kit, x: number, z: number, r: number, spokes: number) { k.tor(r, .035, { p: [x, r, z], r: [0, PI / 2, 0], c: TYRE, g: .9 }).cyl(.05, .05, .1, { p: [x, r, z], r: [0, 0, PI / 2], c: STEEL, m: .6, g: .4 }); for (let i = 0; i < spokes; i++) k.box(.02, r * 1.95, .025, { p: [x, r, z], r: [i / spokes * PI, 0, 0], c: '#c9a24a' }); }
/** The figure on the roof, its foot at y. */
function top(k: Kit, i: number, y: number, w: number) {
  if (i === 1) { crab(k, 0, y + .02, .1, 3.2, '#d8432f'); for (const e of [-1, 1]) k.sph(.035, { p: [e * .09, y + .3, .32], c: '#15110f' }, 8).cyl(.012, .012, .12, { p: [e * .09, y + .23, .32], c: '#d8432f' }, 6); }
  else if (i === 2) { k.cyl(.02, .02, .3, { p: [0, y + .15, 0], c: STEEL, m: .6 }); fish(k, 'coho', 1.1, [-.55, y + .4, 0], true); }
  else if (i === 3) { k.cyl(.12, .2, .62, { p: [0, y + .31, 0], c: '#f7f5ee' }).cyl(.148, .163, .13, { p: [0, y + .34, 0], c: '#c8402c' }).cyl(.17, .17, .03, { p: [0, y + .63, 0], c: '#26343b' }).cyl(.08, .08, .14, { p: [0, y + .71, 0], c: '#ffe9a8', e: 2 }).cyl(.01, .13, .12, { p: [0, y + .84, 0], c: '#c8402c' }); }
  else if (i === 4) { k.cyl(.2, .14, .42, { p: [0, y + .21, 0], c: '#f7f5ee', g: .4 }).cyl(.205, .18, .16, { p: [0, y + .22, 0], c: '#8a5a36' }).cyl(.215, .215, .04, { p: [0, y + .43, 0], c: '#4b3022' }); for (const e of [-.07, .07]) k.tor(.05, .012, { p: [e, y + .56, 0], r: [0, 0, e > 0 ? 0 : PI], c: '#ffffff', g: 1 }, 3.6); }
  else if (i === 5) for (let j = 0, n = Math.round(w / .22); j <= n; j++) { const t = j / n; k.sph(.035, { p: [-w / 2 + t * w, y + .12 - Math.sin(t * PI * 2) ** 2 * .07, .12], c: ['#ffd98a', '#ff9a7a', '#a8e0c0', '#a9c9ff'][j % 4], e: 2.4 }, 8); }
}
/** The goods on a counter w wide at height y: every kind has its own stretch, up to twelve of it in sight. */
function wares(k: Kit, items: Item[], w: number, y: number, z: number, each: number) { const L = items.slice(0, each), s = w / Math.max(4, L.length); L.forEach((q, i) => lay(k, q, -w / 2 + i * s + s / 2 - .21, y, z, s < .46 ? 6 : 12)); }

function cart(k: Kit, c: string, a: string, items: Item[]) {
  k.rbox(1.95, .5, .74, .04, { p: [0, .62, 0], c, g: .5 }).box(2.06, .05, .86, { p: [0, .9, 0], c: WOOD, g: .7 }).box(1.85, .04, .02, { p: [0, .42, .378], c: '#e8c547', m: .3 }).box(1.85, .04, .02, { p: [0, .83, .378], c: '#e8c547', m: .3 });
  for (const x of [-1.03, 1.03]) wheel(k, x, .02, .4, 5); for (const x of [-.8, .8]) k.cyl(.03, .03, .4, { p: [x, .2, -.28], c: TYRE }, 8); for (const z of [-.25, .25]) k.cyl(.02, .02, .5, { p: [-1.24, .82, z], r: [0, 0, 1.2], c: DARK }, 8); k.cyl(.025, .025, .6, { p: [-1.46, .91, 0], r: [PI / 2, 0, 0], c: WOOD }, 8);
  for (const x of [-.95, .95]) for (const z of [-.34, .34]) k.cyl(.02, .02, 1.3, { p: [x, 1.55, z], c: '#e8c547', m: .5, g: .35 }, 8); awning(k, 2.3, [-.62, 2.42], [.78, 2.08], a); k.box(2.2, .04, .5, { p: [0, 2.4, -.4], c: DARK }); wares(k, items, 1.95, .925, .28, 5);
}
function food(k: Kit, c: string, a: string, items: Item[]) {
  k.rbox(2.6, .72, 1.2, .06, { p: [0, .6, 0], c, g: .45 }).box(2.64, .06, .1, { p: [0, .74, .58], c: PALE }).box(2.72, .05, .62, { p: [0, .975, .4], c: STEEL, m: .7, g: .3 }).box(2.72, .05, .3, { p: [0, .975, -.5], c: STEEL, m: .7, g: .3 }).box(.3, .05, 1.2, { p: [-1.2, .975, 0], c: STEEL, m: .7, g: .3 }).box(.3, .05, 1.2, { p: [1.2, .975, 0], c: STEEL, m: .7, g: .3 }); k.box(2.1, .03, .5, { p: [0, .955, -.1], c: '#33393c', m: .5, g: .5 });
  for (const x of [-1.32, 1.32]) { wheel(k, x, .3, .26, 4); wheel(k, x, -.34, .26, 4); } k.box(.5, .06, .06, { p: [-1.5, .36, 0], c: '#33393c', m: .5 });
  for (const x of [-1.24, 1.24]) for (const z of [-.55, .55]) k.box(.05, 1.4, .05, { p: [x, 1.68, z], c: STEEL, m: .6, g: .35 }); k.rbox(2.72, .1, 1.35, .04, { p: [0, 2.42, -.02], c, g: .5 }).box(2.5, .03, .06, { p: [0, 2.35, .45], c: '#fff1cf', e: 2 }); awning(k, 2.72, [.62, 2.36], [1.2, 2.1], a);
  // a kettle, cups and jars on the shelf at the side
  k.lathe([[.001, 0], [.1, .01], [.12, .08], [.07, .17], [.02, .19]], { p: [-.75, 1, -.5], c: STEEL, m: .8, g: .25 }).cyl(.05, .05, .13, { p: [-.45, 1.065, -.5], c: '#8a3b2e', g: .3 }); for (let i = 0; i < 4; i++) k.cyl(.04, .03, .09, { p: [.3 + i * .12, 1.045, -.5], c: PALE }); k.box(.05, 1.02, .55, { p: [1.21, 1.75, -.2], c }); wares(k, items, 2.5, 1, .42, 6);
}
function kiosk(k: Kit, c: string, a: string, items: Item[]) {
  const y = 2.45; k.box(3.1, .08, 1.7, { p: [0, .04, 0], c: WOOD, g: .9 }); for (let i = 0; i < 12; i++) k.box(.235, .8, .05, { p: [-1.38 + i * .251, .5, .76], c, g: .75 }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.box(.05, .8, .235, { p: [s * 1.48, .5, -.62 + i * .251], c, g: .75 });
  k.box(3.2, .06, .56, { p: [0, .97, .62], c: WOOD, g: .5 }); for (const x of [-1.48, 1.48]) for (const z of [-.76, .76]) k.box(.1, y, .1, { p: [x, y / 2, z], c: PALE, g: .7 }); k.box(3, 2.3, .05, { p: [0, 1.2, -.78], c, g: .8 }); for (const h of [1.25, 1.62]) { k.box(2.8, .035, .22, { p: [0, h, -.65], c: WOOD }); for (let i = 0; i < 11; i++) { const x = -1.28 + i * .256, b = (i * 7 + Math.round(h * 10)) % 5; k.cyl(.05, .05, .13 + b * .014, { p: [x, h + .09 + b * .007, -.65], c: ['#c9553a', '#e0b04a', '#3f6f86', '#f0ece0', '#4d6b3c'][b], g: .4 }, 10); } }
  // a shingled roof with its ridge along the counter
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box(3.4, .035, .3, { p: [0, y + .62 - i * .125, s * (.11 + i * .215)], r: [s * .53, 0, 0], c: i % 2 ? '#6b6660' : '#5d5953', g: .95 }); k.box(3.42, .07, .12, { p: [0, y + .68, 0], c: PALE }); for (const x of [-1.5, 1.5]) k.ext([[-.95, 0], [.95, 0], [0, .56]], .05, { p: [x + .025, y + .06, 0], r: [0, -PI / 2, 0], c, g: .8 });
  k.box(3.1, .12, .1, { p: [0, y, .8], c: PALE }).box(2.7, .03, .06, { p: [0, y - .1, .6], c: '#fff1cf', e: 2 }); awning(k, 3.1, [.88, y - .02], [1.42, y - .3], a); wares(k, items, 2.95, 1, .74, 8);
  k.cyl(.2, .15, .34, { p: [1.25, .17, 1.12], c: '#b5643c', g: .9 }); for (let i = 0; i < 12; i++) { const q = i * 2.4; k.sph(.075, { p: [1.25 + Math.sin(q) * .13, .42 + (i % 3) * .06, 1.12 + Math.cos(q) * .13], c: ['#d8432f', '#4f8f4f', '#e8c547', '#4f8f4f'][i % 4], g: 1 }, 7); }
}
/** The stand with its signs: its name, its stars and what it sells. */
export function stand(lvl: number, look: Look, items: Item[], name: string, stars: number) {
  const k = new Kit(), g = new THREE.Group(), c = BODY[look[0]] ?? BODY[0], a = AWNING[look[1]] ?? AWNING[0]; (lvl === 1 ? cart : lvl === 2 ? food : kiosk)(k, c, a, items); top(k, look[2], lvl === 1 ? 2.42 : lvl === 2 ? 2.47 : 3.16, lvl === 1 ? 2 : lvl === 2 ? 2.5 : 3.1); g.add(mesh(k));
  const L = items.filter(q => q.n), menu: [string, string][] = L.length ? [L.slice(0, 4), L.slice(4)].filter(q => q.length).map((q): [string, string] => [q.map(e => `${GOODS[e.k].n} ${usd(e.p)}`).join(' · '), '#ffffff']) : [['Sold out, back soon', '#ffffff']];
  const [w, h, y, z] = lvl === 1 ? [1.75, .33, .625, .392] : lvl === 2 ? [2, .4, .5, .615] : [2.4, .5, .52, .8], s = sign([[name.toUpperCase() + (stars ? '  ' + '★'.repeat(stars) : ''), '#ffd95e'], ...menu], w, h, '#1b2b33', 1024); s.position.set(0, y, z); g.add(s);
  if (lvl > 1) { const b = sign([[name.toUpperCase(), '#fff4d0']], lvl === 2 ? 1.9 : 2.2, lvl === 2 ? .26 : .3, '#1b2b33', 1024); b.position.set(0, lvl === 2 ? 2.62 : 2.72, lvl === 2 ? .66 : .98); g.add(b); } return g;
}
