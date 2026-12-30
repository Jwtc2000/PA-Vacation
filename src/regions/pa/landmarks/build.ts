/** What the hand-made landmarks of this folder are built with: walls with real openings in them, sash windows, stone courses, roofs and steps, all in a building's own frame (lots.ts). */
import * as THREE from 'three';
import { Col, Geo, type V3 } from '../../../world/geo';
import { Kit, KM, type PO } from '../../../world/kit';
import { archMesh, type Landmark } from '../../../world/landmarks';
import { layer, PLAIN } from '../../../world/spec';
import { place, type Lot } from './lots';

export type P2 = [number, number];
export const Q = Math.PI / 2, BR = PLAIN + layer('brick'), mat = (n: Parameters<typeof layer>[0]) => PLAIN + layer(n);
/** An opening in a wall: its middle, foot, head and width. With `arc` the head is a half circle that starts at y1; a number makes it that much flatter than a half circle (0 to 1). */
export interface Hole { t: number; y0: number; y1: number; w: number; arc?: boolean | number }
const rise = (h: Hole) => h.arc ? h.w / 2 * (h.arc === true ? 1 : h.arc) : 0;
/** The outline of an opening from the bottom left, over the top, to the bottom right. */
export const outline = (h: Hole, grow = 0, n = 16): P2[] => { const r = h.w / 2 + grow, v = rise(h) && rise(h) + grow, o: P2[] = [[h.t - r, h.y0 - grow]]; if (v) for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); o.push([h.t + Math.cos(a) * r, h.y1 + Math.sin(a) * v]); } else o.push([h.t - r, h.y1 + grow], [h.t + r, h.y1 + grow]); o.push([h.t + r, h.y0 - grow]); return o; };

export class Site {
  g: Geo; k = new Kit(); col = new Col(); extra = new THREE.Group();
  constructor(public lot: Lot, /** The ground, as height above the sea. */ private T: { at(x: number, z: number): number }, public gy = lot.y) { this.g = new Geo(lot.x, lot.z); }
  /** The ground in local heights. */
  at(x: number, z: number) { return this.T.at(...place(this.lot, x, z)) - this.gy; }
  /** Local to world. */
  W(x: number, y: number, z: number): V3 { const p = place(this.lot, x, z); return [p[0], this.gy + y, p[1]]; }
  /** A local direction in the world. */
  D(x: number, y: number, z: number): V3 { const { dx, dz } = this.lot; return [dx * x - dz * z, y, dz * x + dx * z]; }
  /** Something solid: middle, foot, size. */
  hit(x: number, y: number, z: number, w: number, h: number, d: number) { const [X, Y, Z] = this.W(x, y, z); this.col.box(X, Y, Z, w, h, d, this.lot.dx, this.lot.dz); }
  /** A plain coloured block: middle, foot, size. */
  st(x: number, y: number, z: number, w: number, h: number, d: number, c: string, g = .85, o: PO = {}) { this.k.box(w, h, d, { p: [x, y + h / 2, z], c, g, ...o }); }
  /** A plain coloured face with its corners in turn, seen from both sides. */
  face(p: V3[], c: string, o: PO = {}) { const q: number[] = [], [A, B, C] = p.map(e => new THREE.Vector3(...e)), n = B.sub(A).cross(C.sub(A)).normalize(), m: number[] = []; for (const e of [1, -1]) for (let i = 1; i + 1 < p.length; i++) { q.push(...p[0], ...p[e > 0 ? i : i + 1], ...p[e > 0 ? i + 1 : i]); for (let j = 0; j < 3; j++) m.push(n.x * e, n.y * e, n.z * e); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3)); this.k.add(g, { c, g: .85, ...o }); }
  /** A block in one of the wall textures. */
  bulk(style: number, c: V3, x: number, y: number, z: number, w: number, h: number, d: number) { const [X, Y, Z] = this.W(x, y, z); this.g.set(style, c); this.g.box(X, Y, Z, w, h, d, this.lot.dx, this.lot.dz); }
  /** A course of stone round a block from x0, z0 to x1, z1 (z1 is the front): foot, height, and how far it stands out. */
  course(x0: number, z0: number, x1: number, z1: number, y: number, h: number, o: number, c: string, back = true, g = .85) { const X = (x0 + x1) / 2, w = x1 - x0, i = .06; this.st(X, y, z1 + (o - i) / 2, w + 2 * o, h, o + i, c, g); if (back) this.st(X, y, z0 - (o - i) / 2, w + 2 * o, h, o + i, c, g); for (const [x, s] of [[x0, -1], [x1, 1]]) this.st(x + s * (o - i) / 2, y, (z0 + z1) / 2, o + i, h, z1 - z0, c, g); }
  /** A flat roof. */
  flat(p: P2[], y: number, c: V3, style = mat('gravelroof')) { this.g.set(style, c); this.g.flat(p.flatMap(([x, z]) => place(this.lot, x, z)), undefined, this.gy + y); const q = p.map(([x, z]) => this.W(x, y, z)); for (let i = 1; i + 1 < q.length; i++) this.col.tri(q[0], q[i], q[i + 1]); }
  /** One face of a roof, its corners in turn with the eaves first; the texture runs level with the eaves. */
  slope(style: number, c: V3, p: V3[], solid = true) {
    const a = new THREE.Vector3(...p[0]), e = new THREE.Vector3(...p[1]).sub(a).normalize(), n = new THREE.Vector3(...p[1]).sub(a).cross(new THREE.Vector3(...p[2]).sub(a)).normalize(); if (n.y < 0) n.negate(); const up = new THREE.Vector3().crossVectors(n, e); if (up.y < 0) up.negate();
    const uv = p.map(q => { const d = new THREE.Vector3(...q).sub(a); return [d.dot(e), d.dot(up)]; }), w = p.map(q => this.W(...q)), N = this.D(n.x, n.y, n.z); this.g.set(style, c);
    for (let i = 1; i + 1 < p.length; i++) { this.g.tri(w[0], w[i], w[i + 1], N, [uv[0][0], uv[0][1], uv[i][0], uv[i][1], uv[i + 1][0], uv[i + 1][1]]); if (solid) this.col.tri(w[0], w[i], w[i + 1]); }
  }
  /** A hipped roof over x0, z0 to x1, z1 that starts at y, with the same pitch all round, cut off flat at `top` if it gets that far. */
  hip(style: number, c: V3, x0: number, z0: number, x1: number, z1: number, y: number, pitch: number, top = 1e9, lid: V3 = c) {
    const run = Math.min((top - y) / pitch, (z1 - z0) / 2, (x1 - x0) / 2), t = y + run * pitch, a = x0 + run, b = x1 - run, d = z0 + run, e = z1 - run;
    this.slope(style, c, [[x0, y, z1], [x1, y, z1], [b, t, e], [a, t, e]]); this.slope(style, c, [[x1, y, z0], [x0, y, z0], [a, t, d], [b, t, d]]); this.slope(style, c, [[x1, y, z1], [x1, y, z0], [b, t, d], [b, t, e]]); this.slope(style, c, [[x0, y, z0], [x0, y, z1], [a, t, e], [a, t, d]]);
    if (e - d > .05 && b - a > .05) this.flat([[a, d], [a, e], [b, e], [b, d]], t, lid);
  }
  /** A map place in the building's own frame. */
  here([X, Z]: P2): P2 { const l = this.lot; return [l.dx * (X - l.x) + l.dz * (Z - l.z), -l.dz * (X - l.x) + l.dx * (Z - l.z)]; }
  /** The wall between two map places, from left to right as seen from outside: its zero is the left end. Also its length. */
  edge(a: P2, b: P2): [Side, number] { const p = this.here(a), q = this.here(b); return [this.side(p[0], p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0])), Math.hypot(q[0] - p[0], q[1] - p[1])]; }
  side(x: number, z: number, a: number) { return new Side(this, x, z, a); }
  /** The four sides of a block: front, back, and the ends at x1 and x0. Each one's own middle is its zero. */
  sides(x0: number, z0: number, x1: number, z1: number) { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2; return { front: this.side(X, z1, 0), back: this.side(X, z0, Math.PI), right: this.side(x1, Z, Q), left: this.side(x0, Z, -Q) }; }
  /** Steps that go down along z from z0, with a ramp to walk on. */
  steps(x: number, w: number, z0: number, z1: number, y0: number, y1: number, n: number, c: string) { const t = (z1 - z0) / n, r = (y0 - y1) / n; for (let i = 0; i < n; i++) this.st(x, y1 - .5, z0 + t * (i + .5), w, y0 - r * i - y1 + .5, t + .01, i % 2 ? c : new THREE.Color(c).multiplyScalar(.93).getStyle(), .95); this.col.quad(this.W(x - w / 2, y0, z0), this.W(x + w / 2, y0, z0), this.W(x + w / 2, y1, z1 + t * .5), this.W(x - w / 2, y1, z1 + t * .5)); }
  /** Paving from the wall at z0 out to z1, level with the ground there: the map's ground dips beside walls where there are light wells. */
  apron(x0: number, x1: number, z0: number, z1: number, c: V3, style = mat('concrete')) { const n = Math.ceil((x1 - x0) / 1.5), y = (x: number) => Math.max(this.at(x, z1), this.at(x, z1 + .6), this.at(x, z1 + 1.2)) + .03; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; this.slope(style, c, [[a, y(a), z1], [b, y(b), z1], [b, y(b), z0], [a, y(a), z0]]); this.slope(style, c, [[a, y(a) - .5, z1 + .08], [b, y(b) - .5, z1 + .08], [b, y(b), z1], [a, y(a), z1]], false); } return y; }
  /** A railing of thin bars from a to b: feet given as x, y, z. */
  rail(a: V3, b: V3, h = 1, gap = .13, c = '#1c1d1f') { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / gap)), r = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), s = Math.atan2(b[1] - a[1], L), l = Math.hypot(L, b[1] - a[1]), m = (i: number): V3 => [a[0] + (b[0] - a[0]) * i, a[1] + (b[1] - a[1]) * i, a[2] + (b[2] - a[2]) * i], o = { c, g: .5, m: .5 };
    for (const y of [.1, h - .14, h]) { const p = m(.5); this.k.box(l, y === h ? .05 : .03, y === h ? .05 : .03, { p: [p[0], p[1] + y, p[2]], r: [0, r, s], ...o }); } for (let i = 0; i <= n; i++) { const p = m(i / n), t = i % 9 && i < n ? .018 : .045; this.k.box(t, h - .05, t, { p: [p[0], p[1] + h / 2, p[2]], r: [0, r, 0], ...o }); } const p = m(.5), [X, , Z] = this.W(p[0], 0, p[2]), d = this.D((b[0] - a[0]) / L, 0, (b[2] - a[2]) / L); this.col.box(X, this.gy + Math.min(a[1], b[1]), Z, L, h + Math.abs(b[1] - a[1]), .06, d[0], d[2]); }
  /** A flat picture drawn on a canvas, w by h metres: x, y and z of its middle, and the way it looks. */
  pic(x: number, y: number, z: number, a: number, w: number, h: number, px: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, glow = 0) { if (typeof document === 'undefined') return; const e = document.createElement('canvas'); e.width = px; e.height = Math.round(px * h / w); const c = e.getContext('2d')!; c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c, e.width, e.height); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .8, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow })); m.position.set(x, y, z); m.rotation.y = a; m.receiveShadow = true; this.extra.add(m); return m; }
  /** A picture painted on a wall of any outline: `s` in the wall's own metres, drawn on a canvas px wide in which one unit is one metre and 0, 0 is the bottom left of the outline. */
  paint(w: Side, s: P2[], v: number, px: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) { if (typeof document === 'undefined') return; const X = s.map(e => e[0]), Y = s.map(e => e[1]), x0 = Math.min(...X), y0 = Math.min(...Y), W = Math.max(...X) - x0, H = Math.max(...Y) - y0, e = document.createElement('canvas'); e.width = px; e.height = Math.round(px * H / W); const c = e.getContext('2d')!; c.setTransform(px / W, 0, 0, -px / W, 0, e.height); draw(c, W, H); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const g = new THREE.ShapeGeometry(new THREE.Shape(s.map(q => new THREE.Vector2(...q)))), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / W, (p.getY(i) - y0) / H); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .85, color: '#a8a8a8' })), q = w.L(0, v); m.position.set(q[0], 0, q[1]); m.rotation.y = w.a; m.receiveShadow = true; this.extra.add(m); }
  finish(name: string, arch: THREE.Material, r: number, cx = 0, cz = 0): Landmark {
    const { x, z, dx, dz } = this.lot, obj = new THREE.Group(), body = new THREE.Group(), m = new THREE.Mesh(this.k.geo(), KM); m.castShadow = m.receiveShadow = true; body.position.set(x, this.gy, z); body.rotation.y = Math.atan2(-dz, dx); body.add(m, this.extra); obj.add(archMesh(this.g, arch), body);
    const c = place(this.lot, cx, cz); return { name, x: c[0], z: c[1], r, obj, col: this.col, far: 1400 };
  }
}

/** One wall as seen square on: u runs to the right of someone who looks at it, v out towards them. */
export class Side {
  private c: number; private s: number; private run = 0;
  constructor(public site: Site, public x: number, public z: number, public a: number) { this.c = Math.cos(a); this.s = Math.sin(a); }
  L(u: number, v: number): P2 { return [this.x + this.c * u + this.s * v, this.z - this.s * u + this.c * v]; }
  W(u: number, y: number, v: number): V3 { const p = this.L(u, v); return this.site.W(p[0], y, p[1]); }
  D(u: number, y: number, v: number): V3 { return this.site.D(this.c * u + this.s * v, y, -this.s * u + this.c * v); }
  /** A coloured block fixed to the wall: its middle, its size, and how far it is turned in the plane of the wall. */
  p(u: number, y: number, v: number, w: number, h: number, d: number, c: string, rz = 0, o: PO = {}) { const q = this.L(u, v); this.site.k.box(w, h, d, { p: [q[0], y, q[1]], r: [0, this.a, rz], c, g: .6, ...o }); }
  /** A flat shape cut out of a sheet d thick, its back at v. */
  cut(s: P2[], v: number, d: number, c: string, o: PO = {}, holes: P2[][] = []) { const q = this.L(0, v), h = new THREE.Shape(s.map(e => new THREE.Vector2(...e))); for (const i of holes) h.holes.push(new THREE.Path(i.map(e => new THREE.Vector2(...e)))); this.site.k.add(new THREE.ExtrudeGeometry(h, { depth: d, bevelEnabled: false }), { p: [q[0], 0, q[1]], r: [0, this.a, 0], c, g: .85, ...o }); }
  /** A wall in a shared texture from u0, y0 to u1, y1, or up to any outline, with openings that go `deep` into it. */
  wall(style: number, c: V3, u0: number, u1: number, y0: number, y1: number | P2[], holes: Hole[] = [], deep = .2, v = 0) {
    const g = this.site.g, out: P2[] = typeof y1 === 'number' ? [[u0, y0], [u1, y0], [u1, y1], [u0, y1]] : [[u0, y0], [u1, y0], ...y1], V = (q: P2[]) => q.map(e => new THREE.Vector2(...e)), hs = holes.map(h => outline(h)), all = [...out, ...hs.flat()], n = this.D(0, 0, 1); g.set(style, c);
    const k = g.pos.length / 3; for (const [u, y] of all) g.v(this.W(u, y, v), n, u - u0 + this.run, y);
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(V(out), hs.map(V))) { const [A, B, C] = [all[a], all[b], all[d]]; if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0) g.idx.push(k + a, k + b, k + d); else g.idx.push(k + a, k + d, k + b); }
    for (const h of hs) for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; g.quad(this.W(...a, v), this.W(...b, v), this.W(...b, v - deep), this.W(...a, v - deep), this.D((b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0), [0, a[1], l, a[1], l, a[1] + deep, 0, a[1] + deep]); }
  }
  /** Bricks on edge round the head of an opening, with an optional keystone. */
  crown(h: Hole, b: number, c: V3, key?: string, v = .03) {
    const g = this.site.g, a = outline(h).slice(1, -1), o = outline(h, b).slice(1, -1); g.set(BR, c);
    if (!h.arc) { const y = h.y1; g.quad(this.W(h.t - h.w / 2 - .1, y, v), this.W(h.t + h.w / 2 + .1, y, v), this.W(h.t + h.w / 2 + .1, y + b, v), this.W(h.t - h.w / 2 - .1, y + b, v), this.D(0, 0, 1), [0, 0, 0, h.w + .2, b, h.w + .2, b, 0]); }
    else { let s = 0; for (let i = 0; i + 1 < a.length; i++) { const l = Math.hypot(o[i + 1][0] - o[i][0], o[i + 1][1] - o[i][1]); g.quad(this.W(...a[i], v), this.W(...o[i], v), this.W(...o[i + 1], v), this.W(...a[i + 1], v), this.D(0, 0, 1), [0, s, b, s, b, s + l, 0, s + l]); s += l; } }
    if (key) { const y = h.y1 + rise(h); this.cut([[h.t - .1, y - .02], [h.t + .1, y - .02], [h.t + .16, y + b + .1], [h.t - .16, y + b + .1]], 0, .12, key); }
  }
  /** Glass and white wood in an opening. nx, ny: panes across and up; mid: a post down the middle; rail: the height of a thicker cross bar; fan: rays in a round head; lit: how much light shows at night. */
  sash(h: Hole, o: { nx?: number; ny?: number; mid?: boolean; rail?: number; fan?: number; c?: string; f?: number; lit?: number; v?: number; curtain?: boolean; glass?: string } = {}) {
    const v = o.v ?? -.16, c = o.c ?? '#e9eae6', f = o.f ?? .07, r = rise(h), H = h.y1 - h.y0, x0 = h.t - h.w / 2, B = (u: number, y: number, w: number, hh: number, d = .035, rz = 0) => this.p(u, y, v + d / 2, w, hh, d, c, rz), G = { c: o.glass ?? '#23272a', g: .07, m: .1, e: o.lit ?? .5 };
    this.cut(outline(h, .04), v - .02, .02, G.c, G); if (o.curtain) for (const e of [-1, 1]) this.p(h.t + e * h.w * .4, (h.y0 + h.y1) / 2, v + .004, h.w * .2, H, .006, '#aaa79c', 0, { e: (o.lit ?? 0) > 2 ? 1 : .1 });
    this.cut(outline(h), v, .06, c, { g: .5 }, [outline({ ...h, w: h.w - 2 * f, y0: h.y0 + f, y1: h.arc ? h.y1 : h.y1 - f })]);
    const nx = o.nx ?? 0, ny = o.ny ?? 0, cols = o.mid ? 2 : 1, cw = h.w / cols; for (let q = 0; q < cols; q++) for (let i = 1; i < nx; i++) B(x0 + cw * (q + i / nx), h.y0 + H / 2, .022, H); if (o.mid) B(h.t, h.y0 + H / 2, f * 1.5, H, .06); for (let i = 1; i < ny; i++) B(h.t, h.y0 + H * i / ny, h.w, .022); if (o.rail !== undefined) B(h.t, o.rail, h.w, .06, .055);
    if (r) { B(h.t, h.y1, h.w, .03); const n = o.fan ?? 0; for (let i = 1; i < n; i++) { const a = i * Math.PI / n, a0 = .42; const [p, q] = [a0, .97].map(e => [Math.cos(a) * h.w / 2 * e, Math.sin(a) * r * e]); B(h.t + (p[0] + q[0]) / 2, h.y1 + (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]), .022, .035, Math.atan2(q[1] - p[1], q[0] - p[0])); } if (n) for (let i = 0; i < 10; i++) { const a = (i + .5) * Math.PI / 10; B(h.t + Math.cos(a) * h.w * .21, h.y1 + Math.sin(a) * r * .42, .022, h.w * .21 * Math.PI / 10 + .015, .035, a); } }
  }
}
