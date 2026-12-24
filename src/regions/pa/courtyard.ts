/** The grounds in front of the county courthouse, from street photos: the concrete wall that holds the lawn up above the sidewalk, the broad steps with iron rails, the old
 *  rhododendrons along the front and the brick sign. Same local frame as courthouse.ts: x along the front to the south, y up from the lawn, z out towards Lincoln Street. */
import * as THREE from 'three';
import type { Col, V3 } from '../../world/geo';
import type { Kit } from '../../world/kit';
import { Rng } from '../../world/types';
import { cloth, mound } from './thicket';

/** The wall keeps to the back of the sidewalk, which comes in a little to the north. */
export const back = (x: number) => 15.86 + x * .006;
export const WALL = { from: -46, to: 27, gap: 4.4 }, STEPS = { w: 7.6, z0: 13.1, z1: 16.9, n: 11 }, STONE = '#aba79c';
/** x, z, half its width and its height: two north of the steps, a row of five south of them. */
export const RHODIES: [number, number, number, number][] = [[-12.6, 4.2, 2.6, 3.3], [-8.4, 3.6, 1.9, 2.7], [8.2, 3.9, 2.1, 3], [11.4, 4.4, 2.5, 3.4], [14.8, 4.1, 2.6, 3.5], [18.3, 4.6, 2.4, 3.1], [-16.4, 4.7, 2.2, 2.9]];

type At = (x: number, z: number) => number;
/** Top of the wall: level with the lawn behind it, and always well above the sidewalk. */
export const wallTop = (at: At, x: number) => Math.max(at(x, 18) + .72, at(x, back(x)) + .32);
export function yard(k: Kit, col: Col, at: At, world: (x: number, y: number, z: number) => V3) {
  const post = (x: number, y: number, z: number, h: number) => k.cyl(.024, .024, h, { p: [x, y + h / 2, z], c: '#17191a', m: .5, g: .5 }, 8);
  for (const [a, b] of [[WALL.from, -WALL.gap], [WALL.gap, WALL.to]]) { // each side in one piece, which bends with the ground, under a cap of its own
    const n = Math.round((b - a) / 2), xs = [...Array(n + 1)].map((_, i) => a + (b - a) * i / n), low = xs.map(x => at(x, 17.5) - .4), top = xs.map(x => wallTop(at, x)), line = (y: number[], o: number) => xs.map((x, i): [number, number] => [x, y[i] + o]), r: V3 = [0, -.006, 0];
    k.ext([...line(low, 0), ...line(top, 0).reverse()], .3, { p: [0, 0, back(0) - .15], r, c: STONE, g: .97 }); k.ext([...line(top, -.02), ...line(top, .08).reverse()], .36, { p: [0, 0, back(0) - .18], r, c: '#b3afa4', g: .95 });
    for (let i = 0; i < n; i++) { const p = xs[i], q = xs[i + 1], f = (x: number, y: number, o: number) => world(x, y, back(x) + o), ya = top[i] + .08, yb = top[i + 1] + .08; col.quad(f(p, low[i], .16), f(q, low[i + 1], .16), f(q, yb, .16), f(p, ya, .16)); col.quad(f(p, ya, .16), f(q, yb, .16), f(q, yb, -.6), f(p, ya, -.6)); }
  }
  const { w, z0, z1, n } = STEPS, top = at(0, 12.4) + .06, low = at(0, 17.6), rise = (top - low) / n, run = (z1 - z0) / n;
  for (let i = 0; i < n; i++) k.box(w, .7, run + .02, { p: [0, top - rise * i - .35, z0 + run * (i + .5)], c: i % 2 ? '#938f86' : '#8c897f', g: .95 });
  k.box(w, .5, 1.4, { p: [0, top - .25, z0 - .68], c: '#a3a097', g: .95 });
  { const f = (x: number, y: number, z: number) => world(x, y, z); col.quad(f(-w / 2, top, z0 - 1.3), f(w / 2, top, z0 - 1.3), f(w / 2, top, z0), f(-w / 2, top, z0)); col.quad(f(-w / 2, top, z0), f(w / 2, top, z0), f(w / 2, low - .05, z1 + .3), f(-w / 2, low - .05, z1 + .3)); }
  for (const s of [-1, 1]) { // the cheeks beside the steps, down to the wall
    const x = s * (w / 2 + .3); for (let i = 0; i < 5; i++) { const z = z0 - .3 + (back(0) - z0 + .45) * (i + .5) / 5, l = (back(0) - z0 + .45) / 5, y = Math.max(at(x + s * .5, z) + .12, wallTop(at, x)); k.box(.32, 1.6, l + .01, { p: [x, y - .8, z], c: STONE, g: .97 }); }
  }
  for (const x of [-3.5, -1.2, 1.2, 3.5]) { // iron rails
    const y = (z: number) => top - (z - z0) * (top - low) / (z1 - z0), A = z0 - .1, B = z1 - .1; for (const z of [A, (A + B) / 2, B]) post(x, y(z) - .1, z, 1);
    const dy = y(B) - y(A), l = Math.hypot(B - A, dy), a = Math.atan2(-dy, B - A); for (const h of [.88, .5]) k.cyl(.024, .024, l, { p: [x, (y(A) + y(B)) / 2 + h, (A + B) / 2], r: [Math.PI / 2 + a, 0, 0], c: '#17191a', m: .5, g: .5 }, 8);
  }
  { const x = -9.2, z = 10.6, y = at(x, z); for (const s of [-1, 1]) { k.box(.5, 1.5, .5, { p: [x + s * 1.75, y + .55, z], c: '#6b3a2f', g: .95 }); k.box(.62, .12, .62, { p: [x + s * 1.75, y + 1.34, z], c: '#d9d1ba', g: .9 }); } k.box(3, .95, .12, { p: [x, y + .72, z], c: '#231d1a', g: .7 }); for (const [p, q, r, t] of [[-2, .25, 2, .25], [2, .25, 2, -.25], [2, -.25, -2, -.25], [-2, -.25, -2, .25]]) col.quad(world(x + p, y - .2, z + q), world(x + r, y - .2, z + t), world(x + r, y + 1.4, z + t), world(x + p, y + 1.4, z + q)); }
}
/** What the brick sign says, as a flat picture for its street side. */
export function yardSign(at: At): THREE.Mesh {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d')!; g.fillStyle = '#231d1a'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#efe6cf'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 44px "National Park Variable", Georgia, serif'; ['CLALLAM COUNTY', 'COURTHOUSE'].forEach((t, i) => g.fillText(t, 256, 54 + i * 54, 470));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, .9), new THREE.MeshStandardMaterial({ map: t, roughness: .7 })); m.position.set(-9.2, at(-9.2, 10.6) + .72, 10.665); return m;
}
/** Leathery leaves in whorls, with pink heads of flowers among them in May and June. */
function whorls(bloom: boolean) {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!, R = new Rng(29); x.fillStyle = 'rgba(30,46,26,0)'; x.fillRect(0, 0, n, n);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 62; i++) {
    const a = R.r(0, 6.283), d = Math.sqrt(R.n()) * n * (.43 - k * .015), L = 11 + k * 6; x.save(); x.translate(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d); x.rotate(R.r(0, 6.283)); const s = R.r(.8, 1.25); x.scale(s, s * R.r(.6, 1));
    for (let j = 0; j < 8; j++) { x.save(); x.rotate(j * .785 + R.r(-.15, .15)); x.fillStyle = `hsl(${R.r(92, 116)},${R.r(24, 34)}%,${L + R.r(-3, 4)}%)`; x.beginPath(); x.ellipse(0, -17, 5.4, 16, 0, 0, 7); x.fill(); x.strokeStyle = `hsla(88,26%,${L + 13}%,.7)`; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -3); x.lineTo(0, -31); x.stroke(); x.restore(); }
    if (k === 2 && bloom && R.n() < .5) for (let j = 0; j < 14; j++) { x.fillStyle = `hsl(${R.r(326, 340)},62%,${R.r(56, 74)}%)`; x.beginPath(); x.arc(R.r(-13, 13), R.r(-13, 13), R.r(4, 7), 0, 7); x.fill(); } else { x.fillStyle = 'hsl(74,34%,38%)'; x.beginPath(); x.arc(0, 0, 3, 0, 7); x.fill(); }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function rhododendrons(k: Kit, at: At, month: number, where = RHODIES): THREE.InstancedMesh {
  const R = new Rng(4), rows: [number, number, number, number, number, number][] = [];
  for (const [x, z, r, h] of where) { const y = at(x, z); for (let i = 0; i < 5; i++) { const a = i * 1.257 + R.r(-.3, .3), l = h * .55; k.cyl(.05, .09, l, { p: [x + Math.cos(a) * r * .25, y + l * .45, z + Math.sin(a) * r * .25], r: [Math.sin(a) * .5, 0, -Math.cos(a) * .5], c: '#4b3d31', g: .95 }, 6); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047, d = i ? r * .42 : 0; rows.push([x + Math.cos(a) * d, y + h * (i ? .1 : .3) + R.r(-.1, .1), z + Math.sin(a) * d, r * R.r(.62, .78), h * (i ? .66 : .7), R.r(0, 6.283)]); } }
  const m = new THREE.InstancedMesh(mound(17), cloth(whorls(month === 5 || month === 6), '#e6efd6', .4, .75), rows.length), o = new THREE.Object3D(); rows.forEach(([x, y, z, r, h, a], i) => { o.position.set(x, y, z); o.scale.set(r, h, r); o.rotation.y = a; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); return m;
}
