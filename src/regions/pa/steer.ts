/** The line traffic drives: which painted lane a car is in, the lane its next turn needs, and a smooth curve round every corner.
 *  Streets are lines that meet in a point, so a car that only follows them turns on the spot. Here its lane runs on through a curve, its two axles both follow
 *  that curve, and its speed suits it. vehicles.ts keeps the distances between cars and the traffic lights, and asks this file where the car goes.
 *  Lanes come from nav.json (`lf`, `lb`, `lt`, `tf`, `tb`: tools/pa/paint_lanes.py), and on streets without them from the same sum the road painter uses. */
import type { NavEdge, NavGraph } from '../../vehicles/vehicles';

export type Way = 1 | -1;
/** Straight on, right, left, or back where it came from. */ export type Move = 'S' | 'R' | 'L' | 'U';
/** The index of the turn lane in the middle of a street. */ export const MIDDLE = -1;
/** How far ahead a car plans, and how far before a turn it starts to look for its lane. */ const PLAN = 170, MIND = 130;
/** The turn lane is entered this close to the turn; with this little left in the wrong lane it goes where that lane leads. */ const POCKET = 60, LATE = 20;
/** Sideways pull that people drive with, and how gently they brake for a corner, in m/s². */ const PULL = 2.5, BRAKE = 2;
const SMOOTH = 6, STEP = .5;

/** A lane or a curve as points at even distances, with the speed it can be driven at. */
interface Line { n: number; h: number; q: Float32Array; v: Float32Array }
/** A curve from one street into the next: it leaves a metres before the end and arrives b metres in. */
export interface Turn { a: number; b: number; line: Line; long: number; v: number }
/** One street of a car's way: the lane it comes in on (k0) and goes out on (k1), changing between them from s0 on over len metres. */
export interface Leg { e: number; d: Way; k0: number; k1: number; s0: number; len: number; turn: Turn | null }
export interface Driver { type: string; e: number; d: Way; s: number; v: number; p: { x: number; z: number }; yaw: number; /** Its streets: the last one it left, where it is, and those to come. */ legs?: Leg[]; at?: number; /** Its way ends after the last leg. */ end?: boolean; /** How far the car is from where its lane has it, which fades. */ ex?: number; ez?: number; ew?: number; /** City buses pulling over: metres right of the lane, where that should go, and how much it turns the bus. */ side?: number; aside?: number; lean?: number; /** Angle of the front wheels. */ steer?: number }
export interface Spot { x: number; z: number; yaw: number }
interface Pt { x: number; z: number }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), turned = (a: number, b: number) => { const d = (b - a) % (2 * Math.PI); return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; };

/** Offsets of the lanes a street has in one direction, in metres right of its middle as its cars see it, from the left. */
export function lanesOf(E: NavEdge, d: Way, oneWayLanes = true): number[] {
  const own = d > 0 ? E.lf : E.lb; if (own?.length) return own; if (E.ln !== undefined) return [E.ln];
  const pk = E.pk ?? 0, main = ['pri', 'sec', 'ter', 'mot'].includes(E.c), la = E.la ?? 2;
  if (E.o) { const w = E.w - 2 * pk, n = oneWayLanes ? Math.max(1, main && la * 2.6 < w ? la : Math.min(la, Math.round(w / 3.9))) : 1; return Array.from({ length: n }, (_, i) => -w / 2 + w * (i + .5) / n); }
  const half = E.w / 2 - pk, n = main && E.w > 6 ? Math.max(1, Math.floor(la / 2)) : 1; return n > 1 ? Array.from({ length: n }, (_, i) => half * (i + .5) / n) : [oneWayLanes && (E.c === 'res' || E.c === 'unc') ? quietLane(E.w) : Math.min(E.w / 4, 3)];
}
/** On a quiet street people drive nearer the middle, past the cars at the curb. tools/pa/park_cars.py counts on this. */
export const quietLane = (w: number) => w < 7.5 ? w / 4 : Math.min(1.75, Math.max(1.25, w / 2 - 3.3));

export class Steer {
  private tables = new Map<string, Line>(); private turns = new Map<string, Turn>(); private lanes = new Map<number, number[]>();
  /** pick says where a car goes at the end of a street: only to the streets that `only` allows, if it is given. */
  constructor(readonly g: NavGraph, private pick: (e: number, d: Way, type: string, only?: (e: number, d: Way) => boolean) => [number, Way] | null, private many = true) {}

  // ---------------- streets and their lanes
  of(e: number, d: Way) { const k = e * 2 + (d > 0 ? 1 : 0); let l = this.lanes.get(k); if (!l) this.lanes.set(k, l = lanesOf(this.g.e[e], d, this.many)); return l; }
  offset(e: number, d: Way, k: number) { if (k === MIDDLE) return (this.g.e[e].lt ?? 0) * d; const l = this.of(e, d); return l[clamp(k, 0, l.length - 1)]; }
  /** The middle of a lane from one end of the street to the other, bends rounded. */
  private line(e: number, d: Way, k: number): Line {
    const key = e + (d > 0 ? '+' : '-') + k, had = this.tables.get(key); if (had) return had; const E = this.g.e[e], of = this.offset(e, d, k), p: Pt[] = []; for (let i = 0; i < E.p.length; i += 2) { const x = E.p[i], z = E.p[i + 1], q = p.at(-1); if (!q || Math.hypot(q.x - x, q.z - z) > .01) p.push({ x, z }); } if (d < 0) p.reverse(); if (p.length < 2) p.push({ x: p[0].x + .01, z: p[0].z });
    const len = p.slice(1).map((q, i) => Math.hypot(q.x - p[i].x, q.z - p[i].z)), all = len.reduce((a, b) => a + b, 0), dir = len.map((l, i) => ({ x: (p[i + 1].x - p[i].x) / l, z: (p[i + 1].z - p[i].z) / l }));
    const c = p.map((q, i) => { const a = dir[Math.max(0, i - 1)], b = dir[Math.min(dir.length - 1, i)], m = of / Math.max(.4, 1 + a.x * b.x + a.z * b.z); return { x: q.x - (a.z + b.z) * m, z: q.z + (a.x + b.x) * m }; });
    const raw = (s: number) => { let i = 0; s = s / E.l * all; while (i < len.length - 1 && s > len[i]) s -= len[i++]; const t = clamp(s / len[i], 0, 1); return { x: c[i].x + (c[i + 1].x - c[i].x) * t, z: c[i].z + (c[i + 1].z - c[i].z) * t }; };
    const n = Math.max(1, Math.ceil(E.l / STEP)), h = E.l / n, q = new Float32Array(n * 2 + 2); for (let i = 0; i <= n; i++) { const s = i * h, w = p.length > 2 ? Math.min(SMOOTH, s, E.l - s) : 0; let x = 0, z = 0; for (let j = -6; j <= 6; j++) { const r = raw(s + w * j / 6); x += r.x; z += r.z; if (!w) { x = r.x * 13; z = r.z * 13; break; } } q[i * 2] = x / 13; q[i * 2 + 1] = z / 13; }
    const L = { n, h, q, v: paced(q, n, h) }; this.tables.set(key, L); return L;
  }
  /** A point s metres along a line; beyond its ends it runs straight on. */
  private on(L: Line, s: number, o: Pt) { const u = s / L.h, i = clamp(Math.floor(u), 0, L.n - 1) * 2, t = u - i / 2, q = L.q; o.x = q[i] + (q[i + 2] - q[i]) * t; o.z = q[i + 1] + (q[i + 3] - q[i + 1]) * t; return o; }
  private head(e: number, d: Way, end: boolean): Pt { const p = this.g.e[e].p, n = p.length, i = end === d > 0 ? n - 4 : 0, x = p[i + 2] - p[i], z = p[i + 3] - p[i + 1], l = Math.hypot(x, z) || 1; return { x: x / l * d, z: z / l * d }; }
  /** What a driver would call going from one street to the next. */
  move(e: number, d: Way, f: number, g: Way): Move {
    if (e === f) return 'U'; const A = this.head(e, d, true), B = this.head(f, g, false), dot = A.x * B.x + A.z * B.z, right = -A.z * B.x + A.x * B.z; if (dot < -.92) return 'U';
    const same = dot > .3 && !!this.g.e[e].n && this.g.e[e].n === this.g.e[f].n; return Math.abs(right) < .5 && dot > 0 || same ? 'S' : right > 0 ? 'R' : 'L';
  }
  /** Which lane of the next street a lane leads to. */
  into(e: number, d: Way, k: number, f: number, g: Way): number {
    const m = this.move(e, d, f, g), l = this.of(f, g); if (m === 'R') return l.length - 1; if (m !== 'S') return 0; if (k === MIDDLE && this.g.e[f].lt !== undefined) return MIDDLE; // the turn lane runs on
    const at = this.across(e, d, k, f, g); let b = 0; for (let i = 1; i < l.length; i++) if (Math.abs(l[i] - at) < Math.abs(l[b] - at) - .01) b = i; return b;
  }
  /** How far right of the next street's middle a lane arrives. */
  private across(e: number, d: Way, k: number, f: number, g: Way) { const p = this.on(this.line(e, d, k), this.g.e[e].l, { x: 0, z: 0 }), F = this.g.e[f], i = g > 0 ? 0 : F.p.length - 2, h = this.head(f, g, false); return -(p.x - F.p[i]) * h.z + (p.z - F.p[i + 1]) * h.x; }
  private allows = new Map<string, number[]>();
  /** The lanes of a street from which a car may go on to the next one: as the arrows say, else the outer lane for a turn and any lane that goes on for straight ahead. */
  allowed(e: number, d: Way, f: number, g: Way): number[] {
    const key = `${e}.${d}.${f}.${g}`, had = this.allows.get(key); if (had) return had; const E = this.g.e[e], l = this.of(e, d), m = this.move(e, d, f, g), says = l.length > 1 || E.lt !== undefined ? d > 0 ? E.tf : E.tb : undefined, all = l.map((_, i) => i); let o: number[];
    if (m === 'S') { const best = new Map<number, [number, number]>(); for (const k of all) { const to = this.into(e, d, k, f, g), off = Math.abs(this.across(e, d, k, f, g) - this.of(f, g)[to]), b = best.get(to); if (!b || off < b[1] - .01) best.set(to, [k, off]); } o = [...best.values()].map(b => b[0]).sort((a, b) => a - b); const free = o.filter(k => !says?.[k] || says[k].includes('S')); if (free.length) o = free; }
    else { const side = m === 'R' ? 'R' : 'L', told = all.filter(k => says?.[k]?.includes(side)); o = m === 'L' && E.lt !== undefined ? [MIDDLE] : told.length ? told : [m === 'R' ? l.length - 1 : 0]; }
    this.allows.set(key, o); return o;
  }

  // ---------------- corners
  private corner(A: Leg, B: Leg, big: boolean): Turn {
    const key = `${A.e}.${A.d}.${A.k1}>${B.e}.${B.d}.${B.k0}${big ? '!' : ''}`, had = this.turns.get(key); if (had) return had;
    const E = this.g.e[A.e], F = this.g.e[B.e], LA = this.line(A.e, A.d, A.k1), LB = this.line(B.e, B.d, B.k0), P = this.on(LA, E.l, { x: 0, z: 0 }), Q = this.on(LB, 0, { x: 0, z: 0 }), a0 = this.head(A.e, A.d, true), b0 = this.head(B.e, B.d, false), dot = a0.x * b0.x + a0.z * b0.z, cross = a0.x * b0.z - a0.z * b0.x, m = this.move(A.e, A.d, B.e, B.d); let a: number, b: number;
    const gap = Math.hypot(P.x - Q.x, P.z - Q.z);
    if (m === 'U') a = b = big ? 5 : 3;
    else if (Math.abs(cross) < .26) { a = b = gap < .03 && Math.abs(cross) < .02 ? 0 : clamp(Math.max(gap * 5, Math.abs(cross) * 24), 3, 14); } // hardly a corner: ease from one line to the other
    else {
      const w = Q.x - P.x, u = Q.z - P.z, ta = (w * b0.z - u * b0.x) / cross, tb = (w * a0.z - u * a0.x) / cross; // where the two lanes would cross: ta on from the end of one, tb on from the start of the other
      const edge = Math.min(E.w / 2 - this.offset(A.e, A.d, A.k1), F.w / 2 - this.offset(B.e, B.d, B.k0)), R = (m === 'R' ? clamp((edge * 1.414 - 1.2) / .414, 4.5, 9) : clamp(Math.min(E.w, F.w) / 2 + 2, 6, 11)) + (big ? 2.5 : 0), T = R * Math.min(1.6, Math.tan(Math.acos(clamp(dot, -1, 1)) / 2)); a = Math.max(0, T - ta); b = Math.max(0, T + tb); const more = Math.max(0, gap + 2 - a - b) / 2; a += more; b += more;
    }
    a = Math.min(Math.max(0, a), E.l * .5); b = Math.min(Math.max(0, b), F.l * .5); const p0 = this.on(LA, E.l - a, { x: 0, z: 0 }), p3 = this.on(LB, b, { x: 0, z: 0 }), ha = this.way(LA, E.l - a), hb = this.way(LB, b), D = Math.hypot(p3.x - p0.x, p3.z - p0.z), th = Math.acos(clamp(ha.x * hb.x + ha.z * hb.z, -1, 1));
    let i = D * .36, j = i; if (m === 'U') i = j = Math.max(4, D * .8); else if (th > .15) { const c = ha.x * hb.z - ha.z * hb.x, w = p3.x - p0.x, u = p3.z - p0.z, f = 4 / 3 * Math.tan(th / 4) / Math.tan(th / 2), ia = (w * hb.z - u * hb.x) / c, ib = -(w * ha.z - u * ha.x) / c; i = clamp(ia * f, D * .2, D * .75); j = clamp(ib * f, D * .2, D * .75); }
    const N = 64, fine: Pt[] = []; for (let t = 0; t <= N; t++) { const k = t / N, r = 1 - k, c0 = r * r * r, c1 = 3 * r * r * k, c2 = 3 * r * k * k, c3 = k * k * k; fine.push({ x: c0 * p0.x + c1 * (p0.x + ha.x * i) + c2 * (p3.x - hb.x * j) + c3 * p3.x, z: c0 * p0.z + c1 * (p0.z + ha.z * i) + c2 * (p3.z - hb.z * j) + c3 * p3.z }); }
    const acc = [0]; for (let t = 1; t <= N; t++) acc.push(acc[t - 1] + Math.hypot(fine[t].x - fine[t - 1].x, fine[t].z - fine[t - 1].z)); const long = Math.max(.01, acc[N]), n = Math.max(1, Math.ceil(long / STEP)), h = long / n, q = new Float32Array(n * 2 + 2);
    for (let t = 0, c = 0; t <= n; t++) { const s = Math.min(long, t * h); while (c < N - 1 && acc[c + 1] < s) c++; const f = clamp((s - acc[c]) / (acc[c + 1] - acc[c] || 1), 0, 1); q[t * 2] = fine[c].x + (fine[c + 1].x - fine[c].x) * f; q[t * 2 + 1] = fine[c].z + (fine[c + 1].z - fine[c].z) * f; }
    const v = paced(q, n, h); let lo = th > .15 ? suits(long / th * 1.3) : 99; for (const s of v) lo = Math.min(lo, s); const T = { a, b, line: { n, h, q, v }, long, v: lo }; this.turns.set(key, T); return T;
  }
  private way(L: Line, s: number): Pt { const a = this.on(L, s - .3, { x: 0, z: 0 }), b = this.on(L, s + .3, { x: 0, z: 0 }), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: (b.x - a.x) / l, z: (b.z - a.z) / l }; }

  // ---------------- a car on its way
  /** Puts a car on the street it stands on (e, d, s), in lane k. */
  begin(c: Driver, k: number) { c.legs = [{ e: c.e, d: c.d, k0: k, k1: k, s0: 0, len: 0, turn: null }]; c.at = 0; c.end = false; c.ex = c.ez = c.ew = 0; this.extend(c); const b = this.body(c, 0); c.p.x = b.x; c.p.z = b.z; c.yaw = b.yaw; }
  next(c: Driver): [number, Way] | null { const l = c.legs![c.at! + 1]; return l ? [l.e, l.d] : null; }
  /** Plans on until the way is known far enough ahead. */
  private extend(c: Driver) {
    const L = c.legs!; let far = -c.s; for (let i = c.at!; i < L.length; i++) far += this.g.e[L[i].e].l;
    while (far < PLAN && !c.end && L.length < 40) { const l = L.at(-1)!, n = this.pick(l.e, l.d, c.type); if (!n) { c.end = true; break; } L.push({ e: n[0], d: n[1], k0: 0, k1: 0, s0: 0, len: 0, turn: null }); far += this.g.e[n[0]].l; this.flow(c, L.length - 1); }
  }
  /** Works out the lanes and corners from leg i on. */
  private flow(c: Driver, i: number) { const L = c.legs!; for (; i < L.length; i++) { const a = L[i - 1], b = L[i]; b.k0 = b.k1 = this.into(a.e, a.d, a.k1, b.e, b.d); b.len = 0; b.turn = this.corner(a, b, this.size(c)[2]); } }
  /** Length, wheelbase and whether it needs room to turn. vehicles.ts fills this in from the car models. */
  size: (c: Driver) => readonly [number, number, boolean] = () => [4.5, 2.7, false];
  /** The place m metres further on (or back) along a car's way: which leg, and how far along that street. A curve is shorter or longer than the two street ends it cuts across, so there one metre driven is not one metre of street. */
  private walk(c: Driver, m: number): [number, number] {
    const L = c.legs!; let i = c.at!, s = c.s; const per = (T: Turn) => T.a + T.b < .01 ? 1 : (T.a + T.b) / T.long;
    for (let guard = 0; guard < 90; guard++) {
      const g = L[i], n = L[i + 1], t = g.turn, l = this.g.e[g.e].l, out = n ? l - n.turn!.a : Infinity;
      if (m >= 0) {
        if (t && s < t.b) { const r = per(t), room = (t.b - s) / r; if (m <= room) return [i, s + m * r]; m -= room; s = t.b; } else if (s < out) { if (m <= out - s) return [i, s + m]; m -= out - s; s = out; }
        else { const r = per(n!.turn!), room = (l + n!.turn!.b - s) / r; if (m <= room) return [i, s + m * r]; m -= room; s = n!.turn!.b; i++; }
      } else if (t && s <= t.b) { const r = per(t), room = (s + t.a) / r; if (-m <= room || !i) return [i, s + m * r]; m += room; s = this.g.e[L[--i].e].l - t.a; }
      else if (s > out) { const r = per(n!.turn!), room = (s - out) / r; if (-m <= room) return [i, s + m * r]; m += room; s = out; }
      else { const lo = t ? t.b : -Infinity; if (-m <= s - lo) return [i, s + m]; m += s - lo; s = lo; }
    }
    return [i, s];
  }
  /** The spot m metres further on (or back) along a car's way. */
  point(c: Driver, m: number, o: Pt): Pt {
    const [i, s] = this.walk(c, m), g = c.legs![i], n = c.legs![i + 1], l = this.g.e[g.e].l, t = g.turn; if (t && s < t.b) return this.on(t.line, (s + t.a) * t.long / Math.max(.01, t.a + t.b), o); if (n && s > l - n.turn!.a) return this.on(n.turn!.line, (s - l + n.turn!.a) * n.turn!.long / (n.turn!.a + n.turn!.b), o);
    this.on(this.line(g.e, g.d, g.k0), s, o); if (g.k1 === g.k0 || s <= g.s0) return o; const k = clamp((s - g.s0) / g.len, 0, 1), w = k * k * (3 - 2 * k), x = o.x, z = o.z; this.on(this.line(g.e, g.d, g.k1), s, o); o.x = x + (o.x - x) * w; o.z = z + (o.z - z) * w; return o;
  }
  /** Where the whole car is when its middle has gone m metres further: both axles are on its line. */
  body(c: Driver, m: number): Spot { const h = this.size(c)[1] / 2, f = this.point(c, m + h, { x: 0, z: 0 }), r = this.point(c, m - h, { x: 0, z: 0 }); return { x: (f.x + r.x) / 2, z: (f.z + r.z) / 2, yaw: Math.atan2(f.x - r.x, f.z - r.z) }; }
  /** The same with a bus on its way to or from the kerb. */
  private over(c: Driver): Spot { const b = this.body(c, 0), s = c.side ?? 0; return s || c.lean ? { x: b.x - Math.cos(b.yaw) * s, z: b.z + Math.sin(b.yaw) * s, yaw: b.yaw - (c.lean ?? 0) } : b; }
  /** The most a car should do here, for the bends it is in and those it is coming to. */
  pace(c: Driver): number {
    const L = c.legs!, h = this.size(c)[1] / 2; let i = c.at!, s = c.s, far = 0, v = 99; const cap = (t: number, d: number) => { v = Math.min(v, Math.sqrt(t * t + 2 * BRAKE * Math.max(0, d - h))); };
    for (; far < 45 && i < L.length; i++) { const g = L[i], l = this.g.e[g.e].l, n = L[i + 1]; if (g.turn && s < g.turn.b + h) cap(g.turn.v, 0); if (n?.turn) cap(n.turn.v, far + l - n.turn.a - s); const T = this.line(g.e, g.d, g.k1); for (let q = 0; q < 45 - far && s + q < l; q += 1.5) cap(T.v[clamp(Math.round((s + q) / T.h), 0, T.n)], q + far); far += l - s; s = 0; }
    return v;
  }
  /** Moves a car m metres along its way. Returns true when it went on to its next street. */
  go(c: Driver, m: number, dt: number): boolean {
    const was = this.over(c), ex = c.p.x - was.x, ez = c.p.z - was.z, ew = turned(was.yaw, c.yaw), a = { x: 0, z: 0 }, b = { x: 0, z: 0 }; let on = false;
    const L = c.legs!, [leg, at] = this.walk(c, m); if (leg !== c.at) on = true; c.at = leg; c.s = at; while (L[c.at! + 1] && c.s >= this.g.e[L[c.at!].e].l) { c.s -= this.g.e[L[c.at!].e].l; c.at!++; on = true; } if (c.at! > 3) { L.splice(0, c.at! - 3); c.at = 3; } c.e = L[c.at!].e; c.d = L[c.at!].d; if (on) this.extend(c);
    const by = clamp((c.aside ?? 0) - (c.side ?? 0), -.28 * m, .28 * m); c.side = (c.side ?? 0) + by; c.lean = (c.lean ?? 0) + ((m > .001 ? Math.atan(by / m) : c.lean ?? 0) - (c.lean ?? 0)) * (1 - Math.exp(-1.2 * m));
    const k = Math.exp(-2.5 * dt), now = this.over(c); c.ex = ex * k; c.ez = ez * k; c.ew = ew * k; c.p.x = now.x + c.ex; c.p.z = now.z + c.ez; c.yaw = now.yaw + c.ew;
    const h = this.size(c)[1] / 2; this.point(c, h - .4, a); this.point(c, h + .6, b); const st = clamp(turned(now.yaw, Math.atan2(b.x - a.x, b.z - a.z)), -.6, .6); c.steer = (c.steer ?? 0) + (st - (c.steer ?? 0)) * (1 - Math.exp(-9 * dt)); return on;
  }
  /** The next junction where the car's lane does not lead the way it wants to go: how far, on which leg, and the lanes that do. */
  need(c: Driver): { far: number; leg: number; want: number[] } | null {
    const L = c.legs!; let far = -c.s; for (let i = c.at!; i + 1 < L.length && far < MIND; i++) { const g = L[i], n = L[i + 1]; far += this.g.e[g.e].l; if (g.k1 === MIDDLE && n.k0 === MIDDLE) continue; let want = this.allowed(g.e, g.d, n.e, n.d); if (c.type === 'bus' && want.length > 1) want = want.slice(-1); /* stops are by the kerb */ if (!want.includes(g.k1)) return { far, leg: i, want }; } return null;
  }
  /** Changes lanes for the next turn when there is room. `clear` says whether a lane this far to the right is free; `middle` is set for the turn lane, which cars use from both ends. */
  mind(c: Driver, clear: (right: number, middle: boolean) => boolean) {
    const L = c.legs!, g = L[c.at!], l = this.g.e[g.e].l, h = this.size(c)[1] / 2; if (g.k1 !== g.k0 && c.s < g.s0 + g.len + h || g.turn && c.s < g.turn.b + h) return; const q = this.need(c); if (!q) return;
    const to = q.want.reduce((a, b) => Math.abs(b - L[q.leg].k1) < Math.abs(a - L[q.leg].k1) ? b : a), k = g.k1 + Math.sign(to - L[q.leg].k1), has = k === MIDDLE ? this.g.e[g.e].lt !== undefined : k >= 0 && k < this.of(g.e, g.d).length, len = clamp(c.v * 2.8, 11, 34), room = l - c.s - h * 2 - (L[c.at! + 1]?.turn?.a ?? 0);
    if (has && room > len && (k !== MIDDLE || q.far < POCKET)) { const right = this.offset(g.e, g.d, k) - this.offset(g.e, g.d, g.k1); if (clear(right, k === MIDDLE)) { g.k0 = g.k1; g.k1 = k; g.s0 = c.s + h; g.len = len; this.flow(c, c.at! + 1); if (g.s0 + len <= l - (L[c.at! + 1]?.turn?.a ?? 0)) return; g.k1 = g.k0; g.len = 0; this.flow(c, c.at! + 1); } }
    if (q.leg !== c.at! && q.far > LATE + 25 || c.s > l - (L[c.at! + 1]?.turn?.a ?? 0) - h - 1) return; if (q.far > LATE + c.v * 1.5) return;
    const a = L[q.leg], mine = this.pick(a.e, a.d, c.type, (e, d) => this.allowed(a.e, a.d, e, d).includes(a.k1)); if (!mine) return; const n: Leg = { e: mine[0], d: mine[1], k0: this.into(a.e, a.d, a.k1, ...mine), k1: 0, s0: 0, len: 0, turn: null }; n.k1 = n.k0; n.turn = this.corner(a, n, this.size(c)[2]); if (q.leg === c.at! && c.s > l - n.turn.a - h) return;
    L.length = q.leg + 1; L.push(n); c.end = false; this.extend(c); // too late: it goes where its lane leads
  }
}

/** The speed for a bend of radius r: no hard pull to the side, and in a tight one no spinning round. */
const suits = (r: number) => clamp(Math.min(Math.sqrt(PULL * r), r * .75), 1.2, 99);
/** The speed for each point of a line, from how hard it bends there. */
function paced(q: Float32Array, n: number, h: number) {
  const v = new Float32Array(n + 1).fill(99), w = Math.max(1, Math.round(1.5 / h)); for (let i = 0; i <= n; i++) { const a = Math.max(0, i - w), b = Math.min(n, i + w), m = (a + b) >> 1; if (m === a || m === b) continue; const t = Math.abs(turned(Math.atan2(q[m * 2] - q[a * 2], q[m * 2 + 1] - q[a * 2 + 1]), Math.atan2(q[b * 2] - q[m * 2], q[b * 2 + 1] - q[m * 2 + 1]))), r = (b - a) * h / 2 / Math.max(t, 1e-4); v[i] = suits(r); } return v;
}
