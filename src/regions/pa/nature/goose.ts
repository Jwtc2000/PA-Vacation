/** A Canada goose of our own: the one that follows players who adopted it, and that works in the job scenes. One skin melted from capsules (src/npc/blob.ts), bones at the places src/npc/geese.ts moves them. In metres, about 1 m tall. */
import * as THREE from 'three';
import { blob, type Part } from '../../../npc/blob';
const BROWN = '#7a6651', PALE = '#cbbda6', BLACK = '#15140f', WHITE = '#ece8dd', LEG = '#22211d';
export function gooseSkin(): THREE.BufferGeometry {
  const P: Part[] = [
    { a: [0, .43, -.17], b: [0, .47, .07], r: .125, r2: .14, bone: 'body', c: BROWN, f: [.95, 1, 1.1], k: .06 }, { a: [0, .42, .1], r: .125, bone: 'body', c: PALE, f: [.95, 1, 1], k: .05 }, { a: [0, .355, -.1], r: .11, bone: 'body', c: PALE, f: [.95, .85, 1.5], k: .05 },
    { a: [0, .43, -.28], b: [0, .42, -.36], r: .075, r2: .035, bone: 'body', c: WHITE, f: [1.1, .7, 1], k: .04 }, { a: [0, .455, -.33], b: [0, .44, -.47], r: .045, r2: .018, bone: 'body', c: BLACK, f: [1.5, .4, 1], k: .02 },
    { a: [0, .53, .16], b: [0, .66, .205], r: .062, r2: .041, bone: 'neck', c: BLACK, k: .035 }, { a: [0, .66, .205], b: [0, .86, .175], r: .039, r2: .036, bone: 'neck', c: BLACK, k: .02 },
    { a: [0, .925, .2], r: .052, bone: 'head', c: BLACK, f: [.82, .92, 1.15], k: .02 }, { a: [0, .92, .24], b: [0, .905, .305], r: .03, r2: .018, bone: 'head', c: BLACK, f: [1, .72, 1], k: .012 },
  ];
  for (const s of [1, -1]) P.push({ a: [s * .1, .45, .04], b: [s * .085, .43, -.27], r: .075, r2: .03, bone: 'body', c: '#695745', f: [.55, 1.15, 1], k: .02 },
    { a: [s * .08, .34, .05], b: [s * .08, .23, .07], r: .055, r2: .024, bone: s > 0 ? 'l' : 'r', c: BROWN, k: .03 }, { a: [s * .08, .23, .07], b: [s * .08, .03, .06], r: .015, r2: .013, bone: s > 0 ? 'l' : 'r', c: LEG, k: .01 }, { a: [s * .08, .018, .06], b: [s * .085, .012, .15], r: .02, r2: .032, bone: s > 0 ? 'l' : 'r', c: LEG, f: [1.25, .38, 1], k: .01 });
  const white = new THREE.Color(WHITE), dark = new THREE.Color('#43362a'), light = new THREE.Color('#a18c72');
  return blob(P, [{ n: 'body', p: [0, 0, 0] }, { n: 'neck', p: [0, .53, .17], up: 'body' }, { n: 'head', p: [0, .876, .18], up: 'neck' }, { n: 'l', p: [.08, .225, .08], up: 'body' }, { n: 'r', p: [-.08, .225, .08], up: 'body' }], .017, (p, _n, c) => {
    if (p.y > .845 && p.y < .935 && p.z > .165 && p.z < .222 && Math.abs(p.x) > .012) c.lerp(white, .95); // the chinstrap
    else if (p.y > .895 && p.y < .945 && Math.abs(p.x) > .03 && p.z > .235 && p.z < .252) c.setRGB(.002, .002, .002);
    else if (p.y > .3 && p.y < .62 && p.z < .14 && p.z > -.33 && Math.abs(p.x) > .05) { const b = Math.sin(p.z * 95 + Math.sin(p.y * 60) * .7 + p.y * 30); c.lerp(b > 0 ? light : dark, .2 * Math.abs(b)); } // pale edges of the feathers on its sides
  }).g;
}
