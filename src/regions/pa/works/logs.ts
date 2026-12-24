/** Decks of logs. Close by every log is there; farther off a deck is a plain block with the same outline, in the colours of cut wood and bark. */
import * as THREE from 'three';
import { Kit, KM } from '../../../world/kit';
import { hash } from '../../../world/types';
import { quad } from '../fleet/hull';
import type { Deck } from './yard';

/** The mean thickness of a log, the rise from one layer to the next, and how much shorter each layer is at both ends. */
export const LOG = { d: .5, rise: .43, slope: .4 };
export interface Stick { x: number; y: number; z: number; r: number; l: number; yaw: number; /** Its side shows, not only its two ends. */ out: boolean; tint: number }
const size = (q: Deck) => { const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], L = Math.hypot(dx, dz); return { L, ux: dx / L, uz: dz / L, rows: Math.max(2, Math.round(q.h / LOG.rise)) }; };
/** Every log of a deck, y above the ground it lies on. Layers get shorter towards the top, as they are stacked. The same for every player. */
export function sticks(q: Deck, seed = 0): Stick[] {
  const { L, ux, uz, rows } = size(q), o: Stick[] = [], yaw = Math.atan2(uz, -ux);
  for (let j = 0; j < rows; j++) { const cut = j * LOG.rise * LOG.slope, n = Math.floor((L - 2 * cut - (j % 2 ? LOG.d : 0)) / LOG.d); if (n < 2) break;
    for (let i = 0; i < n; i++) { const h = hash(i * 7 + seed * 131, j * 13 + seed), g = hash(j * 5 + seed, i * 11 + 3), k = L / 2 - (n - 1) * LOG.d / 2 + i * LOG.d, m = (g - .5) * .3, top = j >= rows - 1; if (top && hash(i, seed + 9) < .3) continue; // the last layer has gaps
      o.push({ x: q.a[0] + ux * k - uz * m, y: LOG.d / 2 + j * LOG.rise, z: q.a[1] + uz * k + ux * m, r: LOG.d * (.44 + h * .13), l: q.w * (.97 + g * .03), yaw, out: j >= rows - 2 || i < 1 || i >= n - 1, tint: h }); } }
  return o;
}
/** How long a deck is at height y, taken from both ends. */
const inset = (y: number) => y * LOG.slope;
/** A deck seen from far away: bands of cut ends on the long sides, bark on top and at the ends. */
function block(k: Kit, q: Deck, y: number, dark: boolean) {
  const { L, ux, uz, rows } = size(q), H = rows * LOG.rise, w = q.w / 2 - (dark ? .42 : 0), sink = dark ? .5 : 0, P = (u: number, s: number, h: number): [number, number, number] => [q.a[0] + ux * u - uz * s, y + h, q.a[1] + uz * u + ux * s], N = dark ? 1 : Math.max(3, Math.round(rows / 2)), S = dark ? 1 : Math.max(4, Math.round(L / 1.6)), top = H - sink, C = ['#b58c5e', '#a67d52', '#c09a6c', '#8f6b48'], B = ['#5a4838', '#4b3b2e', '#665242'];
  const face = (a: [number, number, number], b: typeof a, c: typeof a, d: typeof a, o: { c: string; g: number }) => quad(k, d, c, b, a, o); // outwards
  for (const s of [1, -1]) for (let j = 0; j < N; j++) for (let i = 0; i < S; i++) { const h0 = top * j / N, h1 = top * (j + 1) / N, at = (t: number, h: number) => { const e = inset(h) + sink; return e + (L - 2 * e) * t; }, a = P(at(i / S, h0), s * w, h0), b = P(at((i + 1) / S, h0), s * w, h0), c = P(at((i + 1) / S, h1), s * w, h1), d = P(at(i / S, h1), s * w, h1), o = { c: dark ? '#1d1712' : C[(hash(i + rows * 3, j * 5 + (s > 0 ? 1 : 0)) * 4) | 0], g: .95 }; s > 0 ? face(d, c, b, a, o) : face(a, b, c, d, o); }
  for (let i = 0; i < S; i++) { const e = inset(top) + sink, u0 = e + (L - 2 * e) * i / S, u1 = e + (L - 2 * e) * (i + 1) / S; face(P(u0, w, top), P(u0, -w, top), P(u1, -w, top), P(u1, w, top), { c: dark ? '#1d1712' : B[i % 3], g: 1 }); }
  const e = inset(top) + sink; face(P(sink, w, 0), P(sink, -w, 0), P(e, -w, top), P(e, w, top), { c: dark ? '#1d1712' : B[0], g: 1 }); face(P(L - sink, -w, 0), P(L - sink, w, 0), P(L - e, w, top), P(L - e, -w, top), { c: dark ? '#1d1712' : B[1], g: 1 });
}
/** One log along x, a metre long and a metre thick each way from its middle; or only its two cut ends. */
function stick(ends: boolean) {
  const k = new Kit(), r: [number, number, number] = [0, 0, Math.PI / 2]; if (!ends) k.add(new THREE.CylinderGeometry(1, 1, 1, 9, 1, true), { r, c: '#574536', g: .97 });
  for (const s of [1, -1]) { const t: [number, number, number] = [0, s * Math.PI / 2, 0]; k.add(new THREE.CircleGeometry(1, 9), { p: [s * .5, 0, 0], r: t, c: '#46382c', g: .97 }); k.add(new THREE.CircleGeometry(.88, 9), { p: [s * .5005, 0, 0], r: t, c: '#c39c6c', g: .92 }); k.add(new THREE.CircleGeometry(.34, 7), { p: [s * .501, 0, 0], r: t, c: '#a57c50', g: .92 }); }
  return k.geo();
}
/** Decks closer than this are drawn log by log. */
export const NEAR = 170; const MAX = [2600, 9000];
export class Logs {
  readonly g = new THREE.Group(); private far: THREE.Mesh; private part: { far: [number, number]; core: [number, number] }[] = []; private near: THREE.InstancedMesh[]; private made = new Map<number, Stick[]>(); private on = ''; private y: number[]; private all: Uint32Array;
  constructor(private decks: Deck[], ground: (x: number, z: number) => number) {
    // on the lowest ground under it, so no end hangs in the air
    this.y = decks.map(q => { const { L, ux, uz } = size(q), h: number[] = []; for (let u = 0; u <= L; u += 4) for (const s of [-.4, 0, .4]) h.push(ground(q.a[0] + ux * u - uz * q.w * s, q.a[1] + uz * u + ux * q.w * s)); h.sort((a, b) => a - b); return h[h.length >> 2] - .05; });
    const k = new Kit(); let n = 0; const count = () => { let c = 0; for (const p of k.parts) c += p.attributes.position.count; return c; };
    decks.forEach((q, i) => { const a = n; block(k, q, this.y[i], false); const b = count(); block(k, q, this.y[i], true); n = count(); this.part.push({ far: [a, b], core: [b, n] }); });
    const g = k.geo(); this.all = Uint32Array.from({ length: n }, (_, i) => i); g.setIndex(new THREE.BufferAttribute(new Uint32Array(n), 1)); this.far = new THREE.Mesh(g, KM); this.far.castShadow = this.far.receiveShadow = true; this.g.add(this.far);
    this.near = [false, true].map((e, i) => { const m = new THREE.InstancedMesh(stick(e), KM, MAX[i]); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = !e; m.receiveShadow = true; m.setColorAt(0, new THREE.Color('#fff')); this.g.add(m); return m; }); this.show([]);
  }
  /** Which decks are near enough to draw every log. */
  sort(x: number, z: number) {
    const d = this.decks.map((q, i) => { const { L, ux, uz } = size(q), u = Math.min(L, Math.max(0, (x - q.a[0]) * ux + (z - q.a[1]) * uz)); return { i, d: Math.hypot(q.a[0] + ux * u - x, q.a[1] + uz * u - z) }; }).filter(q => q.d < NEAR).sort((a, b) => a.d - b.d), ids: number[] = [], n = [0, 0];
    for (const { i } of d) { let l = this.made.get(i); if (!l) this.made.set(i, l = sticks(this.decks[i], i)); const o = l.filter(s => s.out).length; if (n[0] + o > MAX[0] || n[1] + l.length - o > MAX[1]) break; n[0] += o; n[1] += l.length - o; ids.push(i); }
    const key = [...ids].sort((a, b) => a - b).join(); if (key !== this.on) { this.on = key; this.show(ids); }
  }
  private show(ids: number[]) {
    const ix = this.far.geometry.index!, a = ix.array as Uint32Array; let n = 0; this.part.forEach((p, i) => { const [s, e] = ids.includes(i) ? p.core : p.far; a.set(this.all.subarray(s, e), n); n += e - s; }); this.far.geometry.setDrawRange(0, n); ix.needsUpdate = true;
    const m = [0, 0], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
    for (const i of ids) for (const s of this.made.get(i)!) { const k = s.out ? 0 : 1, v = this.near[k]; v.setMatrixAt(m[k], M.compose(P.set(s.x, this.y[i] + s.y, s.z), Q.setFromAxisAngle(Y, s.yaw + Math.PI / 2), S.set(s.l, s.r, s.r))); const t = .74 + s.tint * .42; v.setColorAt(m[k]++, C.setRGB(t * 1.04, t, t * .95)); }
    this.near.forEach((v, k) => { v.count = m[k]; v.visible = m[k] > 0; v.instanceMatrix.needsUpdate = true; if (v.instanceColor) v.instanceColor.needsUpdate = true; });
  }
  /** What a player or a car runs into: one box to a deck. */
  solids() { return this.decks.map((q, i) => { const { L, ux, uz } = size(q), H = size(q).rows * LOG.rise; return { x: (q.a[0] + q.b[0]) / 2, y: this.y[i] + H / 2, z: (q.a[1] + q.b[1]) / 2, hx: q.w / 2, hy: H / 2, hz: L / 2 - inset(H) / 2, yaw: Math.atan2(ux, uz) }; }); }
}
