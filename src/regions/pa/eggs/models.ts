/** The models of the odd things (eggs.ts), drawn in code. Metres, feet or waterline at y = 0, looking toward +z. */
import * as THREE from 'three';
import { Kit, KM } from '../../../world/kit';
import { sign } from '../trade/models';

const made = (k: Kit) => { const m = new THREE.Mesh(k.geo(), KM); m.castShadow = m.receiveShadow = true; return m; };

export function duck() {
  const k = new Kit(), Y = '#f6c521', O = '#ee7d1f'; k.sph(.16, { p: [0, .09, 0], s: [1, .72, 1.25], c: Y, g: .3 }, 22).sph(.1, { p: [0, .25, .11], c: Y, g: .3 }, 20).cyl(.012, .075, .12, { p: [0, .15, -.2], r: [-1, 0, 0], c: Y, g: .3 }, 12);
  for (const s of [-1, 1]) k.sph(.09, { p: [s * .14, .11, -.03], s: [.35, .6, 1.1], r: [.2, 0, 0], c: '#edb714', g: .3 }, 14).sph(.017, { p: [s * .055, .285, .19], c: '#15181b', g: .15 }, 10);
  k.sph(.05, { p: [0, .235, .21], s: [1.05, .3, 1.1], c: O, g: .3 }, 14); return made(k);
}
export function gnome(k = new Kit(), y = 0) {
  const at = (x: number, h: number, z: number): [number, number, number] => [x, y + h, z]; for (const s of [-1, 1]) k.sph(.045, { p: at(s * .05, .035, .03), s: [.9, .75, 1.45], c: '#3a2a1d', g: .6 }, 12);
  k.cyl(.075, .105, .17, { p: at(0, .14, 0), c: '#2f5f8f', g: .6 }, 16).cyl(.102, .102, .024, { p: at(0, .12, 0), c: '#2b1d12', g: .5 }, 16).box(.035, .03, .012, { p: at(0, .12, .1), c: '#d6ae3c', m: .6, g: .3 }); k.sph(.068, { p: at(0, .27, 0), c: '#e6b08f', g: .6 }, 16).sph(.019, { p: at(0, .268, .07), c: '#d98d74', g: .5 }, 10);
  k.sph(.068, { p: at(0, .215, .032), s: [1, 1.15, .8], c: '#eef0ee', g: .9 }, 14).cyl(.034, .004, .07, { p: at(0, .135, .075), c: '#eef0ee', g: .9 }, 10); k.cyl(.006, .083, .2, { p: at(0, .4, -.008), r: [-.08, 0, 0], c: '#c4302b', g: .6 }, 16).tor(.076, .012, { p: at(0, .305, 0), r: [Math.PI / 2, 0, 0], c: '#a82722', g: .6 });
  for (const s of [-1, 1]) k.sph(.009, { p: at(s * .025, .285, .064), c: '#1a1512', g: .2 }, 8).cyl(.022, .028, .13, { p: at(s * .1, .165, .025), r: [-.35, 0, s * .35], c: '#2f5f8f', g: .6 }, 10).sph(.024, { p: at(s * .118, .1, .05), c: '#e6b08f', g: .6 }, 10); return k;
}
export const gnomeMesh = () => made(gnome());

/** A pay phone on a post, under its own small roof. */
export function phone() {
  const k = new Kit(), S = '#9aa3a8'; k.box(.12, 1.1, .12, { p: [0, .5, -.1], c: '#6f777b', m: .5, g: .5 }).box(.55, .8, .06, { p: [0, 1.45, -.14], c: '#1f5578', g: .4 }); for (const s of [-1, 1]) k.box(.04, .8, .42, { p: [s * .29, 1.45, .04], c: '#2a6a94', g: .4 }); k.box(.66, .06, .5, { p: [0, 1.88, .04], c: '#1f5578', g: .4 });
  k.rbox(.3, .46, .13, .015, { p: [.05, 1.42, -.05], c: '#23282b', g: .4 }).box(.24, .06, .02, { p: [.05, 1.6, .02], c: S, m: .7, g: .3 }); for (let i = 0; i < 12; i++) k.box(.035, .03, .02, { p: [.0 + i % 3 * .05, 1.5 - Math.floor(i / 3) * .045, .022], c: '#d5dadc', g: .4 }); k.box(.1, .05, .02, { p: [.05, 1.25, .02], c: S, m: .7, g: .3 });
  k.cyl(.018, .018, .22, { p: [-.17, 1.45, .03], c: '#121517', g: .35 }, 10).cyl(.032, .032, .04, { p: [-.17, 1.55, .045], r: [Math.PI / 2, 0, 0], c: '#121517', g: .35 }, 12).cyl(.032, .032, .04, { p: [-.17, 1.35, .045], r: [Math.PI / 2, 0, 0], c: '#121517', g: .35 }, 12); // the cord hangs down and ends in the air
  let x = -.17, y = 1.33; for (let i = 0; i < 9; i++) { k.cyl(.007, .007, .07, { p: [x, y - .03, .05], r: [0, 0, (i % 2 ? 1 : -1) * .25], c: '#aab1b5', m: .7, g: .3 }, 6); y -= .062; } k.box(.5, .1, .012, { p: [0, 1.78, .27], c: '#eef2f3', g: .5, e: 1.2 }); return made(k);
}
export function tollBox() {
  const g = new THREE.Group(), k = new Kit(), W = '#6a4c2e'; for (const s of [-1, 1]) k.box(.09, 1.25, .09, { p: [s * .3, .55, 0], c: W, g: .95 }); k.box(.44, .3, .3, { p: [0, .72, .05], c: '#7d5a36', g: .95 }).box(.48, .04, .34, { p: [0, .885, .05], c: W, g: .95 }).box(.14, .012, .03, { p: [0, .908, .08], c: '#15100b' }).cyl(.025, .025, .02, { p: [0, .72, .205], r: [Math.PI / 2, 0, 0], c: '#c69b34', m: .7, g: .35 }, 12); g.add(made(k));
  const s = sign([['TOLL $1', '#f4ead2'], ['Open sunset to sunrise', '#e3d3ac'], ['No goats', '#e3d3ac']], .92, .5, '#4a3420'); s.position.set(0, 1.3, .05); g.add(s); const b = new THREE.Mesh(new THREE.BoxGeometry(.96, .54, .03), new THREE.MeshStandardMaterial({ color: '#3b2a1a', roughness: 1 })); b.position.set(0, 1.3, .03); b.castShadow = true; g.add(b); return g;
}
/** Only what shows in the dark: a nose, a brow, two fists and the eyes. */
export function troll() {
  const g = new THREE.Group(), k = new Kit(), D = '#3b4238', E = '#2f352d'; k.sph(1.05, { p: [0, 1.5, -.5], s: [1.15, 1.05, .8], c: E, g: 1 }, 22).sph(.55, { p: [0, 1.95, .02], s: [1.5, .42, .7], c: D, g: 1 }, 18).sph(.3, { p: [0, 1.45, .42], s: [.85, 1.25, .95], c: '#4a5145', g: .95 }, 18).sph(1.3, { p: [0, .1, -.8], s: [1.35, .85, .8], c: E, g: 1 }, 20);
  for (const s of [-1, 1]) { k.sph(.36, { p: [s * 1.25, .3, .35], s: [1, .8, 1.15], c: D, g: 1 }, 16); for (let i = 0; i < 3; i++) k.sph(.13, { p: [s * 1.25 + (i - 1) * .2, .16, .72], s: [.9, .8, 1.3], c: '#4a5145', g: 1 }, 12); k.cyl(.02, .22, .65, { p: [s * 1.2, 1.85, -.45], r: [0, 0, -s * 1.1], c: D, g: 1 }, 10); } g.add(made(k));
  const e = new Kit(); for (const s of [-1, 1]) e.sph(.105, { p: [s * .36, 1.72, .3], c: '#ffd36b', e: -2.4, g: .4 }, 14); const eyes = new THREE.Mesh(e.geo(), KM); eyes.name = 'eyes'; g.add(eyes); return g;
}
/** Seven and a half feet of brown fur. Arms and legs swing, by name. */
export function tall() {
  const g = new THREE.Group(), F = '#3d2a1c', L = '#4a3423', k = new Kit(); k.sph(.4, { p: [0, 1.5, 0], s: [1.05, 1.25, .72], c: F, g: 1 }, 18).sph(.34, { p: [0, 1.05, 0], s: [1.02, 1, .75], c: L, g: 1 }, 16).sph(.2, { p: [0, 2.08, .08], s: [.92, 1.2, 1], c: F, g: 1 }, 16).sph(.13, { p: [0, 2.03, .2], s: [.95, 1.1, .6], c: '#6b5040', g: .9 }, 12).sph(.24, { p: [0, 1.87, 0], s: [1.5, .7, .9], c: F, g: 1 }, 14); for (const s of [-1, 1]) k.sph(.017, { p: [s * .055, 2.1, .265], c: '#0c0907', g: .2 }, 8); g.add(made(k));
  const limb = (n: string, x: number, y: number, len: number, r: number) => { const q = new Kit(); q.cyl(r * 1.15, r * .8, len, { p: [0, -len / 2, 0], c: F, g: 1 }, 12).sph(r * 1.15, { c: F, g: 1 }, 12).sph(r * 1.05, { p: [0, -len, .05], s: [.95, .7, 1.5], c: L, g: 1 }, 12); const m = made(q); m.name = n; m.position.set(x, y, 0); g.add(m); }; limb('armL', -.45, 1.72, .98, .1); limb('armR', .45, 1.72, .98, .1); limb('legL', -.19, 1, .92, .14); limb('legR', .19, 1, .92, .14); return g;
}
/** A neck and three humps, each a mesh of its own so that they can rise and sink one after another. */
export function serpent() {
  const g = new THREE.Group(), C = '#2c3b38', B = '#22302d', add = (k: Kit) => { const m = made(k); g.add(m); }; { const k = new Kit(); for (let i = 0; i < 16; i++) { const t = i / 15; k.sph(.62 - t * .24, { p: [0, -1 + t * 5, Math.sin(t * 2.6) * 1.1], c: C, g: .25 }, 16); } k.sph(.5, { p: [0, 4.2, 1.15], s: [.85, .72, 1.6], c: C, g: .25 }, 18); for (const s of [-1, 1]) k.sph(.08, { p: [s * .36, 4.4, 1.4], c: '#d9e07a', g: .2 }, 10).cyl(.02, .06, .4, { p: [s * .2, 4.65, .75], r: [-.4, 0, 0], c: B, g: .4 }, 8); add(k); }
  for (const [z, r] of [[-4.6, 1.5], [-9, 1.3], [-13, 1]]) { const k = new Kit(); k.tor(r, r * .36, { p: [0, -.15, z], r: [0, Math.PI / 2, 0], c: C, g: .25 }, Math.PI); for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI; k.cyl(.005, .13, .4, { p: [0, -.15 + Math.sin(a) * r * 1.46, z + Math.cos(a) * r * 1.46], r: [Math.PI / 2 - a, 0, 0], c: B, g: .4 }, 6); } add(k); } return g;
}
/** A country mailbox on a red buoy. */
export function mailbox() {
  const k = new Kit(); k.cyl(.95, .8, .8, { p: [0, .1, 0], c: '#b8322a', g: .45 }, 24).cyl(.97, .97, .12, { p: [0, .3, 0], c: '#e9e4d6', g: .6 }, 24).box(.12, 1.5, .12, { p: [0, 1.15, 0], c: '#7a5a38', g: .95 }); k.box(.34, .2, .62, { p: [0, 1.98, 0], c: '#aeb6ba', m: .6, g: .4 }).cyl(.17, .17, .62, { p: [0, 2.08, 0], r: [Math.PI / 2, 0, 0], c: '#aeb6ba', m: .6, g: .4 }, 18);
  k.box(.3, .24, .012, { p: [0, 2.02, .315], c: '#8c9599', m: .6, g: .4 }).box(.02, .26, .03, { p: [.19, 2.22, .1], c: '#d0342c', g: .5 }).box(.02, .09, .14, { p: [.19, 2.32, .05], c: '#d0342c', g: .5 }); return made(k);
}
/** A lawn chair under forty balloons, and who is in it. */
export function chair() {
  const g = new THREE.Group(), k = new Kit(), A = '#cfd5d8', C = ['#d8402f', '#f2b51d', '#2f7fc4', '#3f9d5a', '#f3f0e6', '#e87aa0']; for (const s of [-1, 1]) { k.cyl(.014, .014, .62, { p: [s * .29, .22, .2], c: A, m: .8, g: .3 }, 8).cyl(.014, .014, 1.05, { p: [s * .29, .45, -.22], r: [-.22, 0, 0], c: A, m: .8, g: .3 }, 8).box(.04, .025, .5, { p: [s * .29, .62, 0], c: '#8a5f36', g: .7 }); }
  for (let i = 0; i < 5; i++) k.box(.58, .012, .075, { p: [0, .37, -.17 + i * .09], c: i % 2 ? '#f3f0e6' : '#2f8f5a', g: .7 }).box(.58, .075, .012, { p: [0, .47 + i * .1, -.23 - i * .022], c: i % 2 ? '#f3f0e6' : '#2f8f5a', g: .7 }); gnome(k, .37); k.cyl(.045, .045, .2, { p: [.42, .66, .05], c: '#a53b2b', g: .4 }, 12);
  for (let i = 0; i < 40; i++) { const u = (i + .5) / 40, a = i * 2.39996, r = Math.sqrt(1 - (1 - 2 * u) ** 2) * 1.35, x = Math.sin(a) * r, y = 5.2 + (1 - 2 * u) * 1.5, z = Math.cos(a) * r; k.sph(.33, { p: [x, y, z], s: [1, 1.18, 1], c: C[i % 6], g: .25 }, 12); if (i % 4 === 0) { const l = Math.hypot(x, y - 1, z); k.cyl(.004, .004, l, { p: [x / 2, 1 + (y - 1) / 2, z / 2], r: [Math.atan2(z, y - 1) * 1, 0, -Math.asin(x / l)], c: '#e8e8e4' }, 4); } } g.add(made(k)); return g;
}
export function snowman() {
  const k = new Kit(), W = '#eef2f8'; k.sph(.56, { p: [0, .44, 0], c: W, g: .9 }, 20).sph(.4, { p: [0, 1.2, 0], c: W, g: .9 }, 18).sph(.28, { p: [0, 1.76, 0], c: W, g: .9 }, 18); for (const s of [-1, 1]) k.sph(.036, { p: [s * .1, 1.83, .25], c: '#14161a', g: .3 }, 8).cyl(.012, .022, .72, { p: [s * .62, 1.42, .05], r: [0, 0, -s * 1.05], c: '#5a4027', g: 1 }, 6);
  k.cyl(.004, .04, .28, { p: [0, 1.75, .39], r: [Math.PI / 2, 0, 0], c: '#f08a24', g: .7 }, 10); for (let i = 0; i < 5; i++) k.sph(.02, { p: [(i - 2) * .05, 1.64 - Math.abs(i - 2) * -.014, .255], c: '#14161a' }, 6); for (const y of [1.08, 1.24, 1.4]) k.sph(.03, { p: [0, y, y === 1.24 ? .4 : .37], c: '#14161a' }, 6);
  k.cyl(.29, .29, .1, { p: [0, 1.54, 0], c: '#2e6f8f', g: .9 }, 16).cyl(.3, .3, .03, { p: [0, 1.98, 0], c: '#22262a', g: .8 }, 18).cyl(.19, .2, .27, { p: [0, 2.12, 0], c: '#22262a', g: .8 }, 18); return made(k);
}
/** What is left of him from April to November. */
export function puddle() {
  const k = new Kit(); k.cyl(.6, .6, .02, { p: [0, .02, 0], s: [1, 1, .75], c: '#7f97a3', g: .06, m: .1 }, 28).cyl(.3, .3, .03, { p: [.2, .06, -.1], c: '#22262a', g: .8 }, 18).cyl(.19, .2, .24, { p: [.2, .18, -.1], c: '#22262a', g: .8 }, 18).cyl(.004, .04, .28, { p: [-.2, .06, .12], r: [Math.PI / 2, 0, .7], c: '#f08a24', g: .7 }, 10).cyl(.012, .022, .72, { p: [.5, .04, .25], r: [Math.PI / 2, 0, 1.1], c: '#5a4027', g: 1 }, 6); return made(k);
}
