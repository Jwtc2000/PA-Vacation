/** What the shop app's clothes look like here, in place of the campus's: a crab hat, a foam crab claw and a hoodie in harbour green. suit.ts hands over the person in their standing pose and the ways to put a piece on a bone. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
type V3 = THREE.Vector3; const V = THREE.Vector3, E = THREE.Euler;
export interface Fit { at(bone: string): V3; put(bone: string, g: THREE.BufferGeometry, m: THREE.Material, p?: V3, r?: THREE.Euler, k?: V3): void; sph(bone: string, r: number, m: THREE.Material, p: V3, x?: number, y?: number, z?: number, e?: THREE.Euler, n?: number): void; mat(c: string, rough?: number, plush?: boolean): THREE.MeshStandardMaterial }
/** The colour of the pullover under the hood. */
export const HOODIE = '#6fd0d0';
/** A crab claw in the x, y plane, palm at the origin and tips at the top: 0 the hand with its fixed finger, 1 the finger that closes. */
const claw = (part: number, s: number) => {
  const h = new THREE.Shape(); if (part) { h.moveTo(-.34, .5); h.bezierCurveTo(-.72, .8, -.62, 1.35, -.2, 1.62); h.bezierCurveTo(-.34, 1.2, -.3, .95, -.08, .72); h.lineTo(-.34, .5); }
  else { h.moveTo(-.16, -.32); h.bezierCurveTo(-.62, -.1, -.6, .42, -.3, .62); h.bezierCurveTo(-.12, .7, -.02, .72, .06, .74); h.bezierCurveTo(.0, 1.0, -.02, 1.3, -.1, 1.66); h.bezierCurveTo(.44, 1.4, .62, .8, .52, .3); h.bezierCurveTo(.44, -.1, .3, -.3, .16, -.32); h.lineTo(-.16, -.32); }
  return new THREE.ExtrudeGeometry(h, { depth: .22, bevelEnabled: true, bevelSize: .1, bevelThickness: .12, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -.11).scale(s, s, s);
};
const crab = ({ at, put, sph, mat }: Fit) => {
  const shell = mat('#c4552f', .55, false), pale = mat('#efc79a', .6, false), tip = mat('#4a1d18', .45, false), leg = mat('#d8733f', .6, false), eye = mat('#10151a', .15, false), cap = mat('#11596b', .95), top = at('Head').add(new V(0, .05, .015)), o = (x: number, y: number, z: number) => top.clone().add(new V(x, y, z));
  put('Head', new THREE.CylinderGeometry(.112, .126, .06, 28), cap, o(0, .062, -.015)); sph('Head', .108, cap, o(0, .085, -.015), 1, .5, 1.05);
  sph('Head', .15, shell, o(0, .148, -.005), 1.12, .38, .82, undefined, 28); sph('Head', .146, pale, o(0, .134, -.005), 1.1, .3, .8, undefined, 24);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) sph('Head', .014, shell, o(s * (.07 + i * .022), .147, .104 - i * i * .0055), 1, .8, 1.3, undefined, 8); // teeth along the front edge
    sph('Head', .02, pale, o(s * .05, .196, -.03), 1.4, .3, 1, undefined, 10); put('Head', new THREE.CylinderGeometry(.006, .007, .045, 8), leg, o(s * .036, .185, .108), new E(.35, 0, s * -.2)); sph('Head', .015, eye, o(s * .041, .212, .117), 1, 1, 1, undefined, 12);
    for (let i = 0; i < 4; i++) { const a = -.55 + i * .42, q = (r: number, y: number) => o(s * Math.cos(a) * r, y, -.01 - Math.sin(a) * r * .9); put('Head', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([q(.13, .14), q(.19, .165), q(.225, .11), q(.232, .045)]), 14, .0125, 8), leg); put('Head', new THREE.ConeGeometry(.011, .035, 8), tip, q(.233, .03), new E(Math.PI, 0, 0)); }
    put('Head', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([o(s * .12, .145, .07), o(s * .185, .155, .1), o(s * .19, .17, .15)]), 12, .02, 10), leg); for (const p of [0, 1]) put('Head', s < 0 ? claw(p, .078).rotateY(Math.PI) : claw(p, .078), p ? leg : shell, o(s * .175, .185, .165), new E(.95, s * .25, s * .3));
  }
};
const foam = ({ at, put, mat }: Fit) => {
  const h = at('hand_r'), red = mat('#e8593a', .9, false), light = mat('#ffb08f', .9, false), dark = mat('#0b2530', .8, false), q = (x: number, y: number, z: number) => h.clone().add(new V(x, y, z)), turn = new E(0, 0, Math.PI), S = .3;
  put('hand_r', claw(0, S), red, q(0, -.1, .02), turn); put('hand_r', claw(1, S), light, q(0, -.1, .02), turn); // the arm hangs in the pose this is fitted in, so the claw points down with it
  for (const z of [.094, -.054]) { for (let i = 0; i < 3; i++) put('hand_r', new THREE.TorusGeometry(.05, .006, 6, 16, Math.PI), dark, q(-.03, -.13 - i * .035, z), new E(0, 0, Math.PI)); for (const [x, y] of [[-.09, -.33], [-.085, -.4], [-.065, -.47]]) put('hand_r', new THREE.SphereGeometry(.012, 10, 8), dark, q(x, y, z), undefined, new V(1, 1, .4)); }
};
const hoodie = ({ at, put, sph, mat }: Fit) => {
  const c = mat('#22686d', .95), rib = mat('#1a545a', .95), inside = mat('#0f3238', .95), cord = mat('#ff8a66', .8, false), s1 = at('spine_01'), s3 = at('spine_03'), nk = at('neck_01'), low = s1.clone().lerp(s3, .25);
  // the hood lies open on the back: a rolled edge round the neck, a deep pouch behind it
  put('spine_03', new THREE.TorusGeometry(.088, .024, 12, 32), c, nk.clone().add(new V(0, .002, -.008)), new E(Math.PI / 2 - .5, 0, 0), new V(1.05, 1.1, 1)); sph('spine_03', .11, c, nk.clone().add(new V(0, -.05, -.1)), 1.2, 1.15, .52); sph('spine_03', .078, inside, nk.clone().add(new V(0, .028, -.088)), 1.15, .42, .62);
  put('spine_02', new RoundedBoxGeometry(.22, .12, .06, 4, .022), rib, low.clone().add(new V(0, 0, .146))); for (const s of [-1, 1]) { put('spine_02', new RoundedBoxGeometry(.008, .1, .01, 2, .003), cord, low.clone().add(new V(s * .09, .004, .176)), new E(0, 0, s * .32)); const a = nk.clone().add(new V(s * .036, -.035, .092)), b = a.clone().add(new V(s * .006, -.15, .062)); put('spine_03', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().add(new V(s * .008, -.05, .042)), b]), 12, .005, 8), cord); put('spine_03', new THREE.CylinderGeometry(.007, .007, .022, 8), cord, b); }
};
const OURS: Record<string, (f: Fit) => void> = { duck: crab, finger: foam, hoodie };
/** Puts our version on. False when there is none, so the shared one is used. */
export function ours(kind: string, f: Fit): boolean { const d = OURS[kind]; if (!d) return false; d(f); return true; }
