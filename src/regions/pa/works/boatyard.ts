/** Builds the boatyard and what stands on Terminal 1 from yardplan.ts: boats on stands, travel lifts, the yacht, lamps, the crane. Boats far away are drawn as plain shapes. */
import * as THREE from 'three';
import { Kit, KM } from '../../../world/kit';
import { hash } from '../../../world/types';
import { KINDS, type Kind } from '../fleet/boats';
import { GLASS, pole } from '../fleet/hull';
import { patrol } from './station';
import { CRANE, DRY, LAMPS, LIFTS, STACK, TERMINAL, YACHT } from './yardplan';
import type { Solid } from './yardworks';
type V = [number, number, number];
const NEAR = 180, FAR = 1300, DRAFT: Partial<Record<Kind, number>> = { troller: .8, trollerGreen: .8, trollerRed: .8, seiner: 1.2, skiff: .3 }, STEEL = { c: '#6a7376', g: .6 }, WOOD = { c: '#6d563d', g: .95 }, LIFT = { c: '#2f6392', g: .5 };
/** How high the hull's bottom hangs over the ground, and how much bigger the boat is than its kind. */
const HANG = .9; export const standing = ([, , L, , , k]: typeof DRY[number]) => { const s = L / KINDS[k].L; return { s, y: HANG + (DRAFT[k] ?? .5) * s }; };

/** A gate on wheels: four legs, a beam along each side, one across the back, and two slings. */
function lift(k: Kit, l: typeof LIFTS[number], g: number, top: number) {
  const yaw = Math.atan2(l.dx, l.dz), c = Math.cos(yaw), s = Math.sin(yaw), at = (u: number, y: number, v: number): V => [l.x + u * c + v * s, y, l.z - u * s + v * c], r: V = [0, yaw, 0], w = l.w / 2, e = l.l / 2 - 1.2, h = top - g, t = Math.max(.55, h * .055);
  for (const u of [w, -w]) { for (const v of [e, -e]) { k.box(t, h - 1.4, t, { p: at(u, g + 1.4 + (h - 1.4) / 2, v), r, ...LIFT }); for (const o of [.75, -.75]) k.cyl(.8, .8, .6, { p: at(u, g + .8, v + o), r: [0, yaw, Math.PI / 2], c: '#1b1b1c', g: .95 }, 16); k.box(.7, .5, 2.6, { p: at(u, g + 1.5, v), r, ...LIFT }); } k.box(t, t * 1.5, l.l, { p: at(u, top - t * .75, 0), r, ...LIFT }); k.box(t * .7, t * .8, l.l - 2, { p: at(u, g + 2.2, 0), r, ...LIFT }); }
  k.box(l.w, t * 1.4, t, { p: at(0, top - t * .7, -e), r, ...LIFT }); k.box(1.7, 1.9, 1.7, { p: at(w + .2, g + 3.6, -e + 1.8), r, ...GLASS }); k.box(1.6, 1.4, 2.6, { p: at(-w, g + 3.2, 0), r, c: '#d9dcda' });
  for (const v of [-e * .45, e * .45]) { for (const u of [w, -w]) pole(k, at(u, top - t, v), at(u * .62, g + 2.6, v), .05, { c: '#2a2c2d' }, 4); k.box(l.w * .62, .07, .4, { p: at(0, g + 2.6, v), r, c: '#caa53a', g: .9 }); }
  return [w, -w].map((u): Solid => { const q = at(u, 0, 0); return { x: q[0], y: 0, z: q[2], hx: .6, hy: 2, hz: l.l / 2, yaw }; });
}
function lamp(k: Kit, x: number, z: number, g: number, top: number) { k.cyl(.16, .34, top - g, { p: [x, (g + top) / 2, z], c: '#9aa3a5', m: .3, g: .5 }, 10); k.tor(1, .07, { p: [x, top - .5, z], r: [Math.PI / 2, 0, 0], ...STEEL }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.box(.5, .3, .5, { p: [x + Math.cos(a) * 1.1, top - .6, z + Math.sin(a) * 1.1], r: [0, -a, 0], c: '#33383a' }); k.box(.4, .04, .4, { p: [x + Math.cos(a) * 1.1, top - .78, z + Math.sin(a) * 1.1], r: [0, -a, 0], c: '#fff0cf', e: 9 }); } }
/** A wheeled harbour crane with its boom laid up. */
function crane(k: Kit, g: number, top: number) {
  const { x, z, yaw } = CRANE, c = Math.cos(yaw), s = Math.sin(yaw), at = (u: number, y: number, v: number): V => [x + u * c + v * s, g + y, z - u * s + v * c], r: V = [0, yaw, 0], Y = { c: '#c98f1f', g: .55 };
  k.box(3.4, 1, 10, { p: at(0, 1.5, 0), r, ...Y }); for (const u of [1.6, -1.6]) for (const v of [-3.8, -2.2, 2.2, 3.8]) k.cyl(.75, .75, .6, { p: at(u, .75, v), r: [0, yaw, Math.PI / 2], c: '#1b1b1c' }, 14); for (const v of [4.6, -4.6]) { k.box(8, .3, .5, { p: at(0, 1.2, v), r, ...Y }); for (const u of [3.8, -3.8]) k.cyl(.45, .45, 1.1, { p: at(u, .55, v), ...STEEL }, 10); }
  k.cyl(1.2, 1.3, .8, { p: at(0, 2.4, 0), ...STEEL }, 16); k.box(3, 2.2, 6, { p: at(0, 3.9, -1.2), r, ...Y }); k.box(3, 1.4, 1.4, { p: at(0, 3.6, -4.6), r, c: '#3a3d3f' }); k.box(1.3, 1.9, 1.7, { p: at(1, 4.2, 2.4), r, ...GLASS }); const H = top - g, a: V = at(-.4, 4.6, 1.5), b: V = at(-.4, H, 13); for (const u of [.4, -.4]) for (const h of [0, .8]) pole(k, [a[0] + u * c, a[1] + h, a[2] - u * s], [b[0] + u * .5 * c, b[1] + h * .4, b[2] - u * .5 * s], .1, Y, 5);
  for (let i = 0; i < 12; i++) { const P = (t: number, u: number, h: number): V => [a[0] + (b[0] - a[0]) * t + u * (1 - t / 2) * c, a[1] + (b[1] - a[1]) * t + h * (1 - t * .6), a[2] + (b[2] - a[2]) * t - u * (1 - t / 2) * s]; for (const u of [.4, -.4]) pole(k, P(i / 12, u, i % 2 ? .8 : 0), P((i + 1) / 12, u, i % 2 ? 0 : .8), .05, Y, 4); } pole(k, at(-.4, 6.4, -2.5), b, .035, { c: '#2a2c2d' }, 4); pole(k, at(-.4, 4.8, -2.5), at(-.4, 6.4, -2.5), .15, Y, 6); pole(k, b, [b[0], g + 6, b[2]], .03, { c: '#2a2c2d' }, 4); k.box(.5, .9, .5, { p: [b[0], g + 5.6, b[2]], c: '#d9b43c' });
}
export class Boatyard {
  readonly g = new THREE.Group(); readonly solids: Solid[] = []; private kinds: { near: THREE.InstancedMesh; far: THREE.InstancedMesh; at: { x: number; z: number; m: THREE.Matrix4 }[] }[] = [];
  constructor(ground: (x: number, z: number) => number, sea: number) {
    const k = new Kit(), up = (y: number) => y - sea, deck = TERMINAL.top;
    for (const [i, b] of DRY.entries()) { const [x, z, L, dx, dz, kind] = b, yaw = Math.atan2(dx, dz), g = up(ground(x, z)), { s, y } = standing(b), B = KINDS[kind].B * s, c = Math.cos(yaw), q = Math.sin(yaw), at = (u: number, h: number, v: number): V => [x + u * c + v * q, g + h, z - u * q + v * c], sail = kind.startsWith('sail');
      for (const v of [-.3, 0, .28]) k.box(.9, HANG + .1, .35, { p: at(0, HANG / 2, v * L), r: [0, yaw, 0], ...WOOD }); k.box(sail ? .5 : B * .5, .16, L * .8, { p: at(0, HANG + .02, -L * .06), r: [0, yaw, 0], c: '#4d2320', g: .8 }); if (sail) k.box(.3, .5, L * .3, { p: at(0, HANG + .1, 0), r: [0, yaw, 0], c: '#4d2320' });
      for (const u of [1, -1]) for (const v of [-.32, .2]) { const top = at(u * B * .4, y + .1, v * L); pole(k, top, at(u * B * .56, .75, v * L), .05, { c: hash(i, v > 0 ? 1 : 2) < .5 ? '#b5482f' : '#3f6ea0' }, 5); for (const w of [.45, -.45]) pole(k, at(u * B * .56, .8, v * L), at(u * (B * .56 + .35), 0, v * L + w), .04, STEEL, 4); pole(k, at(u * B * .56, .8, v * L), at(u * (B * .56 - .4), 0, v * L), .04, STEEL, 4); }
      this.solids.push({ x, y: ground(x, z) + y + .5, z, hx: B * .42, hy: y + .7, hz: L * .45, yaw }); }
    { const Y = YACHT, yaw = Math.atan2(Y.dx, Y.dz), q = patrol(Y.L, Y.B, 15.5, '#e4e6e3'), g = up(ground(Y.x, Y.z)), m = new THREE.Mesh(q.geo(), KM); m.position.set(Y.x, g + 2.6, Y.z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; this.g.add(m); for (let v = -16; v <= 14; v += 5) k.box(2.4, 1, .8, { p: [Y.x + v * Math.sin(yaw), g + .5, Y.z + v * Math.cos(yaw)], r: [0, yaw, 0], ...WOOD }); k.box(3.4, .16, 34, { p: [Y.x - Math.sin(yaw) * 2, g + .98, Y.z - Math.cos(yaw) * 2], r: [0, yaw, 0], c: '#5b2320' }); for (const u of [1, -1]) for (let v = -14; v <= 10; v += 6) { const a = (o: number, h: number): V => [Y.x + u * o * Math.cos(yaw) + v * Math.sin(yaw), g + h, Y.z - u * o * Math.sin(yaw) + v * Math.cos(yaw)]; pole(k, a(3.1, 3), a(4.6, 0), .1, STEEL, 5); } this.solids.push({ x: Y.x, y: ground(Y.x, Y.z) + 3, z: Y.z, hx: Y.B * .45, hy: 3.2, hz: Y.L * .46, yaw }); }
    for (const l of LIFTS) { const g = ground(l.x, l.z); for (const s of lift(k, l, up(g), up(l.top))) this.solids.push({ ...s, y: g + 2 }); }
    for (const [x, z] of LAMPS) { lamp(k, x, z, up(deck), up(29.5)); this.solids.push({ x, y: deck + 2, z, hx: .35, hy: 2.2, hz: .35, yaw: 0 }); } crane(k, up(deck), up(CRANE.top)); this.solids.push({ x: CRANE.x, y: deck + 2.4, z: CRANE.z, hx: 1.9, hy: 2.6, hz: 5, yaw: CRANE.yaw });
    for (const [x, z, yaw, l, c] of STACK) { const r: V = [0, yaw, 0], y = up(deck); k.box(2.44, 2.5, l, { p: [x, y + 1.33, z], r, c, g: .7 }); for (let v = -l / 2 + .4; v < l / 2; v += .6) for (const u of [1, -1]) k.box(.05, 2.2, .22, { p: [x + u * 1.23 * Math.cos(yaw) + v * Math.sin(yaw), y + 1.33, z - u * 1.23 * Math.sin(yaw) + v * Math.cos(yaw)], r, c, g: .7 }); this.solids.push({ x, y: deck + 1.3, z, hx: 1.22, hy: 1.32, hz: l / 2, yaw }); }
    const m = new THREE.Mesh(k.geo(), KM); m.castShadow = m.receiveShadow = true; this.g.add(m);
    for (const kind of new Set(DRY.map(b => b[5]))) { const list = DRY.filter(b => b[5] === kind), mesh = (q: Kit, shadow: boolean) => { const i = new THREE.InstancedMesh(q.geo(), KM, list.length); i.count = 0; i.visible = false; i.frustumCulled = false; i.castShadow = shadow; i.receiveShadow = true; this.g.add(i); return i; }; this.kinds.push({ near: mesh(KINDS[kind].make(), true), far: mesh(KINDS[kind].far(), false), at: list.map(b => { const { s, y } = standing(b); return { x: b[0], z: b[1], m: new THREE.Matrix4().compose(new THREE.Vector3(b[0], up(ground(b[0], b[1])) + y, b[1]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(b[3], b[4])), new THREE.Vector3(s, s, s)) }; }) }); }
  }
  /** Which boats are drawn in full and which as plain shapes. */
  sort(x: number, z: number) { for (const { near, far, at } of this.kinds) { let n = 0, f = 0; for (const b of at) { const d = Math.hypot(b.x - x, b.z - z); if (d < NEAR) near.setMatrixAt(n++, b.m); else if (d < FAR) far.setMatrixAt(f++, b.m); } for (const [m, c] of [[near, n], [far, f]] as const) { m.count = c; m.visible = c > 0; m.instanceMatrix.needsUpdate = true; } } }
}
