/** Builds things to skate out of a few parts: quarter-pipes, spines, hips, bowls, banks, boxes and rails. One list of parts gives the solid shape, the tagged ramps and
 *  the rails together, so they cannot disagree. The test park (src/skate/lab/park.ts) and the hand-made spots in the towns are made with it.
 *  Every part is a closed solid of flat triangles, wound so that they face out. */
import { ShapeUtils, Vector2 } from 'three';
import type { GapData, RailData, RailKind, RampData, SkateSet, Vec3 } from '../contracts';

/** What a surface looks like. Only the drawing uses it. */
export type Look = 'floor' | 'ramp' | 'deck' | 'box' | 'wall';
/** Triangles with one ramp and look: x, y, z for each corner of each triangle. */
export interface Face { ramp: string | null; look: Look; v: number[] }
export interface Solid { name: string; faces: Face[] }
/** A round bar to draw. Bars are not solid, like the handrails of the town: you ride on them or through them. */
export interface Bar { p: number[]; r: number; closed?: boolean }
export interface Built { solids: Solid[]; bars: Bar[]; set: SkateSet }

type P2 = [number, number];
/** One corner of a cross-section: metres out from the lip, height, and what the side from here to the next corner is. */
interface Cut { d: number; y: number; look: Look; /** Which of the ramps along the line, if any. */ side?: number }
/** Steps in the curve of a quarter-pipe. */
const ARC = 18;
/** How far solids reach into the floor they stand on, so that nothing can pass where they meet. */
const SUNK = .5;
const right = ([x, z]: P2): P2 => [z, -x];

export interface Lip { id: string; /** The middle of the lip. */ x: number; z: number; /** The way the ramp faces, from the lip to the bottom; 0 is +z. */ yaw: number; w: number; h: number; /** Height of the ground it stands on. */ y?: number; /** Metres of deck behind the lip. */ deck?: number; kind?: RampData['kind'] }
export class Builder {
  readonly solids: Solid[] = []; readonly bars: Bar[] = []; readonly set: SkateSet = { v: 1, rails: [], ramps: [], gaps: [] }; private c: number; private s: number;
  /** Everything is placed from here: name goes before every id, yaw turns the whole. */
  constructor(private name: string, private x = 0, private y = 0, private z = 0, yaw = 0) { this.c = Math.cos(yaw); this.s = Math.sin(yaw); }
  at(x: number, y: number, z: number): Vec3 { return [this.x + x * this.c + z * this.s, this.y + y, this.z - x * this.s + z * this.c]; }
  private way(x: number, z: number): Vec3 { const r = (v: number) => Math.round(v * 1e6) / 1e6 + 0; return [r(x * this.c + z * this.s), 0, r(-x * this.s + z * this.c)]; }
  private id(s: string) { return `${this.name}:${s}`; }
  private flat(p: Vec3[]) { return p.flatMap(q => q.map(v => Math.round(v * 1e4) / 1e4 + 0)); }

  /** Pulls a cross-section along a line. out: for each point, the way "out" goes, long enough at a corner to keep the sides parallel. cut goes round with the solid on the right, in the plane of out and up. */
  private pull(name: string, line: P2[], out: P2[], cut: Cut[], ids: string[][], closed = false, y0 = 0) {
    const n = line.length, faces = new Map<string, Face>(), put = (look: Look, ramp: string | null, ...t: Vec3[]) => { const k = look + ramp; let f = faces.get(k); if (!f) faces.set(k, f = { ramp, look, v: [] }); f.v.push(...this.flat(t)); };
    const P = line.map((p, i) => cut.map(c => this.at(p[0] + out[i][0] * c.d, y0 + c.y, p[1] + out[i][1] * c.d))), m = cut.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) { const A = P[i], B = P[(i + 1) % n]; for (let k = 0; k < m; k++) { const l = (k + 1) % m, c = cut[k], r = c.side === undefined ? null : ids[c.side][i]; put(c.look, r, A[k], B[k], B[l]); put(c.look, r, A[k], B[l], A[l]); } }
    if (!closed) { const q = cut.map(c => new Vector2(c.d, c.y)), round = Math.sign(ShapeUtils.area(q)); for (const t of ShapeUtils.triangulateShape(q, [])) { const [a, b, c] = Math.sign(ShapeUtils.area(t.map(i => q[i]))) === round ? t : [t[0], t[2], t[1]]; const A = P[0], B = P[n - 1]; put('wall', null, A[a], A[b], A[c]); put('wall', null, B[c], B[b], B[a]); } }
    const s: Solid = { name, faces: [...faces.values()] }; if (volume(s) < 0) for (const f of s.faces) for (let i = 0; i < f.v.length; i += 9) for (let a = 0; a < 3; a++) [f.v[i + 3 + a], f.v[i + 6 + a]] = [f.v[i + 6 + a], f.v[i + 3 + a]]; this.solids.push(s);
  }
  /** The face of a quarter-pipe from the lip down, then along the ground. */
  private curve(h: number, r: number, side: number): Cut[] { const run = h >= r ? r : Math.sqrt(r * r - (r - h) ** 2), a0 = Math.asin(run / r), o: Cut[] = h > r ? [{ d: 0, y: h, look: 'ramp', side }] : []; for (let i = 0; i <= ARC; i++) { const a = a0 * (1 - i / ARC); o.push({ d: run - r * Math.sin(a), y: r - r * Math.cos(a), look: 'ramp', side }); } o[o.length - 1] = { d: run, y: 0, look: 'wall' }; if (h <= r) o[0] = { d: 0, y: h, look: 'ramp', side }; return o; }
  private ramp(id: string, kind: RampData['kind'], a: P2[], out: P2, h: number, y: number, radius?: number) {
    /* left to right, seen from the bottom */ const R = right(out), q = (a[a.length - 1][0] - a[0][0]) * R[0] + (a[a.length - 1][1] - a[0][1]) * R[1] < 0 ? [...a].reverse() : a, d: RampData = { id: this.id(id), kind, lip: this.flat(q.map(p => this.at(p[0], y + h, p[1]))), out: this.way(...out), height: h }; if (radius) d.radius = radius; this.set.ramps.push(d); return d;
  }
  private ends(o: Lip): { a: P2; b: P2; out: P2; y: number } { const out: P2 = [Math.sin(o.yaw), Math.cos(o.yaw)], R = right(out); return { a: [o.x - R[0] * o.w / 2, o.z - R[1] * o.w / 2], b: [o.x + R[0] * o.w / 2, o.z + R[1] * o.w / 2], out, y: o.y ?? 0 }; }
  private back(h: number, deck: number, foot: number, y = 0, look: Look = 'deck'): Cut[] { return [{ d: foot, y: y - SUNK, look: 'wall' }, { d: -deck, y: y - SUNK, look: 'wall' }, { d: -deck, y: h, look }]; }

  /** A quarter-pipe. When h is more than r the top is straight up. */
  quarter(o: Lip & { r: number }) {
    const { a, b, out, y } = this.ends(o), face = this.curve(o.h, o.r, 0), foot = face[face.length - 1].d; this.pull(o.id, [a, b], [out, out], [...face, ...this.back(o.h, o.deck ?? 1.5, foot)], [[this.id(o.id)]], false, y);
    this.ramp(o.id, o.kind ?? 'quarter', [a, b], out, o.h, y, o.r); this.coping(`${o.id}/coping`, [[a[0], y + o.h, a[1]], [b[0], y + o.h, b[1]]]); return this;
  }
  /** A flat slope, run metres long. */
  bank(o: Lip & { run: number }) { const { a, b, out, y } = this.ends(o); this.pull(o.id, [a, b], [out, out], [{ d: 0, y: o.h, look: 'ramp', side: 0 }, { d: o.run, y: 0, look: 'wall' }, ...this.back(o.h, o.deck ?? 1.5, o.run)], [[this.id(o.id)]], false, y); this.ramp(o.id, o.kind ?? 'bank', [a, b], out, o.h, y); return this; }
  /** Two quarter-pipes back to back with one lip: id/a faces the way of yaw, id/b the other. */
  spine(o: Omit<Lip, 'deck' | 'kind'> & { r: number }) {
    const { a, b, out, y } = this.ends(o), A = this.curve(o.h, o.r, 0), foot = A[A.length - 1].d, B = this.curve(o.h, o.r, 1).reverse(), far: Cut[] = B.map((c, i) => ({ d: -c.d, y: c.y, look: 'ramp' as const, side: i === B.length - 1 ? 0 : 1 }));
    this.pull(o.id, [a, b], [out, out], [...A.slice(0, -1), { d: foot, y: 0, look: 'wall' }, { d: foot, y: -SUNK, look: 'wall' }, { d: -foot, y: -SUNK, look: 'wall' }, ...far.slice(0, -1)], [[this.id(o.id + '/a')], [this.id(o.id + '/b')]], false, y);
    this.ramp(o.id + '/a', 'quarter', [a, b], out, o.h, y, o.r); this.ramp(o.id + '/b', 'quarter', [a, b], [-out[0], -out[1]], o.h, y, o.r); this.cross(o.id + '/a', o.id + '/b', 'spine'); this.coping(`${o.id}/coping`, [[a[0], y + o.h, a[1]], [b[0], y + o.h, b[1]]]); return this;
  }
  /** Two quarter-pipes round an outer corner at x, z: id/a faces yaw, id/b a quarter turn to its right as seen from the bottom. */
  hip(o: Omit<Lip, 'kind'> & { r: number }) {
    const y = o.y ?? 0, A: P2 = [Math.sin(o.yaw), Math.cos(o.yaw)], B = right(A), p: P2 = [o.x, o.z], a: P2 = [p[0] - B[0] * o.w, p[1] - B[1] * o.w], b: P2 = [p[0] - A[0] * o.w, p[1] - A[1] * o.w], face = this.curve(o.h, o.r, 0), deck = Math.min(o.deck ?? 2, o.w - .5);
    this.pull(o.id, [a, p, b], [A, [A[0] + B[0], A[1] + B[1]], B], [...face, ...this.back(o.h, deck, face[face.length - 1].d)], [[this.id(o.id + '/a'), this.id(o.id + '/b')]], false, y);
    this.ramp(o.id + '/a', 'quarter', [a, p], A, o.h, y, o.r); this.ramp(o.id + '/b', 'quarter', [p, b], B, o.h, y, o.r); this.cross(o.id + '/a', o.id + '/b', 'hip'); this.coping(`${o.id}/coping-a`, [[a[0], y + o.h, a[1]], [p[0], y + o.h, p[1]]]); this.coping(`${o.id}/coping-b`, [[p[0], y + o.h, p[1]], [b[0], y + o.h, b[1]]]); return this;
  }
  /** A bowl with round corners, standing on the floor with a deck round it. w and l: across the lip. c: radius of the corners, more than the curve takes up. One ramp to each side and each corner. */
  bowl(o: { id: string; x: number; z: number; w: number; l: number; h: number; r: number; c: number; deck: number; y?: number }) {
    const y = o.y ?? 0, N = 6, line: P2[] = [], out: P2[] = [], face = this.curve(o.h, o.r, 0), foot = face[face.length - 1].d; if (foot > o.c - .2 || o.c > Math.min(o.w, o.l) / 2) throw new Error(`${o.id}: corners do not fit`); // each corner is N straight pieces
    for (let q = 0; q < 4; q++) { const sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1, cx = o.x + sx * (o.w / 2 - o.c), cz = o.z + sz * (o.l / 2 - o.c); for (let i = 0; i <= N; i++) { const a = (q + i / N) * Math.PI / 2, X = Math.cos(a), Z = Math.sin(a); line.push([cx + X * o.c, cz + Z * o.c]); out.push([-X, -Z]); } }
    const n = line.length, id = (i: number) => { const q = i / (N + 1) | 0, k = i % (N + 1); return `${o.id}/${k === N ? 'side' : 'corner'}${q}`; }, mitre = out.map((v, i): P2 => { const a = line[(i + n - 1) % n], b = line[i], c = line[(i + 1) % n], e = (p: P2, q: P2): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; }, u = e(a, b), w = e(b, c), k = 1 + u[0] * w[0] + u[1] * w[1]; void v; return [(u[0] + w[0]) / k, (u[1] + w[1]) / k]; });
    this.pull(o.id, line, mitre, [...face, ...this.back(o.h, o.deck, foot)], [line.map((_, i) => this.id(id(i)))], true, y);
    for (let q = 0; q < 4; q++) { const i = q * (N + 1), arc = line.slice(i, i + N + 1), m = out[i + N / 2], s = [line[i + N], line[(i + N + 1) % n]], v = out[i + N]; this.ramp(`${o.id}/corner${q}`, 'bowl', arc, [m[0], m[1]], o.h, y, o.r); this.ramp(`${o.id}/side${q}`, 'bowl', s, [v[0], v[1]], o.h, y, o.r); }
    this.coping(`${o.id}/coping`, line.map(p => [p[0], y + o.h, p[1]]), true); return this;
  }
  /** A flat place with a slope down all round it, for a park that stands on uneven ground. h: from the top down to where the slopes end. The top is at y + h. Its edge has the colour of the top: they lie in one plane, and two colours there would flicker. */
  mound(o: { id: string; x: number; z: number; w: number; l: number; h: number; run: number; y?: number }) {
    const y = o.y ?? 0, X = o.w / 2, Z = o.l / 2, line: P2[] = [[o.x + X, o.z + Z], [o.x - X, o.z + Z], [o.x - X, o.z - Z], [o.x + X, o.z - Z]], out: P2[] = [[1, 1], [-1, 1], [-1, -1], [1, -1]], face: P2[] = [[0, 1], [-1, 0], [0, -1], [1, 0]];
    this.pull(o.id, line, out, [{ d: 0, y: o.h, look: 'ramp', side: 0 }, { d: o.run, y: 0, look: 'wall' }, ...this.back(o.h, 1, o.run, 0, 'floor')], [face.map((_, i) => this.id(`${o.id}/bank${i}`))], true, y); face.forEach((f, i) => this.ramp(`${o.id}/bank${i}`, 'bank', [line[i], line[(i + 1) % 4]], f, o.h, y)); return this.box({ id: `${o.id}/top`, x: o.x, z: o.z, w: o.w - 1, l: o.l - 1, h: o.h, y, look: 'floor' });
  }
  /** A block, its length l along yaw. edges: rails along its long top edges, ridden from outside. */
  box(o: { id: string; x: number; z: number; yaw?: number; w: number; l: number; h: number; y?: number; /** Metres up from the ground its underside is; it reaches into the ground otherwise. */ up?: number; look?: Look; edges?: RailKind }) {
    const f: P2 = [Math.sin(o.yaw ?? 0), Math.cos(o.yaw ?? 0)], R = right(f), y = o.y ?? 0, a: P2 = [o.x - f[0] * o.l / 2, o.z - f[1] * o.l / 2], b: P2 = [o.x + f[0] * o.l / 2, o.z + f[1] * o.l / 2], look = o.look ?? 'box', low = o.up ?? -SUNK, w = o.w / 2;
    this.pull(o.id, [a, b], [R, R], [{ d: -w, y: o.h, look: look === 'box' ? 'deck' : look }, { d: w, y: o.h, look }, { d: w, y: low, look }, { d: -w, y: low, look }], [], false, y);
    if (o.edges) for (const [s, n] of [[1, 'r'], [-1, 'l']] as const) { const p = [a, b].map((q): Vec3 => [q[0] + R[0] * w * s, y + o.h, q[1] + R[1] * w * s]); this.rail({ id: `${o.id}/${n}`, kind: o.edges, p, out: [R[0] * s, R[1] * s], bar: false }); } return this;
  }
  /** A box with a slope at each end: up, across the top, and down. The slopes are id/a at the far end of yaw and id/b at the near one. */
  funbox(o: { id: string; x: number; z: number; yaw: number; w: number; top: number; run: number; h: number; y?: number }) {
    const f: P2 = [Math.sin(o.yaw), Math.cos(o.yaw)], R = right(f), y = o.y ?? 0, a: P2 = [o.x - R[0] * o.w / 2, o.z - R[1] * o.w / 2], b: P2 = [o.x + R[0] * o.w / 2, o.z + R[1] * o.w / 2], t = o.top / 2, e = t + o.run;
    this.pull(o.id, [a, b], [f, f], [{ d: t, y: o.h, look: 'ramp', side: 0 }, { d: e, y: 0, look: 'wall' }, { d: e, y: -SUNK, look: 'wall' }, { d: -e, y: -SUNK, look: 'wall' }, { d: -e, y: 0, look: 'ramp', side: 1 }, { d: -t, y: o.h, look: 'deck' }], [[this.id(o.id + '/a')], [this.id(o.id + '/b')]], false, y);
    for (const [s, n] of [[1, 'a'], [-1, 'b']] as const) this.ramp(`${o.id}/${n}`, 'bank', [a, b].map((p): P2 => [p[0] + f[0] * t * s, p[1] + f[1] * t * s]), [f[0] * s, f[1] * s], o.h, y); return this;
  }
  /** Something to grind. p is in the builder's own directions. bar: the thickness to draw, or nothing where the edge of a box is the rail. */
  rail(o: { id: string; kind: RailKind; p: Vec3[]; out?: P2; closed?: boolean; bar?: number | false }) {
    const d: RailData = { id: this.id(o.id), kind: o.kind, p: this.flat(o.p.map(q => this.at(...q))) }; if (o.closed) d.closed = true; if (o.out) d.out = this.way(...o.out); this.set.rails.push(d); if (o.bar !== false) this.bars.push({ p: d.p, r: o.bar ?? .03, closed: o.closed }); return this;
  }
  private coping(id: string, p: Vec3[], closed = false) { this.rail({ id, kind: 'coping', p, closed, bar: .035 }); }
  /** Lets a rider cross between two ramps, and tells both. */
  cross(a: string, b: string, via: 'spine' | 'hip') { for (const [p, q] of [[a, b], [b, a]]) { const r = this.set.ramps.find(s => s.id === this.id(p)); if (!r) throw new Error(`no ramp ${p}`); (r.to ??= []).push({ ramp: this.id(q), via }); } return this; }
  /** A named jump between two boxes, each given by two opposite corners. A turned builder makes the box that holds the turned one. */
  gap(id: string, n: string, points: number, from: [Vec3, Vec3], to: [Vec3, Vec3]) {
    const box = ([a, b]: [Vec3, Vec3]): GapData['from'] => { const c = [a, b].flatMap(p => [a, b].flatMap(q => [a, b].map(s => this.at(p[0], q[1], s[2])))), v = [0, 1, 2].map(i => c.map(q => Math.round(q[i] * 100) / 100)); return [Math.min(...v[0]), Math.min(...v[1]), Math.min(...v[2]), Math.max(...v[0]), Math.max(...v[1]), Math.max(...v[2])]; }; this.set.gaps.push({ id: this.id(id), n, points, from: box(from), to: box(to) }); return this;
  }
  done(): Built { return { solids: this.solids, bars: this.bars, set: this.set }; }
}
/** Cubic metres inside a solid; negative when it is inside out. */
export function volume(s: Solid) { let n = 0; for (const { v } of s.faces) for (let i = 0; i < v.length; i += 9) n += v[i] * (v[i + 4] * v[i + 8] - v[i + 5] * v[i + 7]) - v[i + 1] * (v[i + 3] * v[i + 8] - v[i + 5] * v[i + 6]) + v[i + 2] * (v[i + 3] * v[i + 7] - v[i + 4] * v[i + 6]); return n / 6; }
