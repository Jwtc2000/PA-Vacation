// A small solid world made of sums, for trying the skateboard without the game: a floor, boxes and round ramps, asked the same questions as the real one.
import { openRail, type GapData, type GrindSpline, type Hit, type RailData, type RampData, type ScoreRules, type SkateSpace, type ComboSnapshot, type TrickEvent, type Vec3 } from '../src/skate/contracts';

interface Near { d: number; p: Vec3; ramp: string | null; what: Hit['what'] }
type Shape = (at: Vec3) => Near;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export const floor = (y = 0): Shape => at => ({ d: Math.abs(at[1] - y), p: [at[0], y, at[2]], ramp: null, what: 'ground' });
export const box = (a: Vec3, b: Vec3): Shape => at => {
  const p: [number, number, number] = [clamp(at[0], a[0], b[0]), clamp(at[1], a[1], b[1]), clamp(at[2], a[2], b[2])]; if (p[0] === at[0] && p[1] === at[1] && p[2] === at[2]) { let best = Infinity, ax = 0, v = 0; for (let i = 0; i < 3; i++) for (const e of [a[i], b[i]]) if (Math.abs(at[i] - e) < best) { best = Math.abs(at[i] - e); ax = i; v = e; } p[ax] = v; }
  return { d: far(at, p), p, ramp: null, what: 'wall' };
};
/** A quarter-pipe or, with r left out, a flat bank. lip is the middle of the lip, out points level to the bottom, wide is along the lip. */
export function ramp(id: string, lip: Vec3, out: Vec3, wide: number, r?: number, to?: RampData['to']): { shape: Shape; data: RampData } {
  const h = lip[1], t: Vec3 = [-out[2], 0, out[0]], top = r ? Math.acos(1 - h / r) : 0, run = r ? r * Math.sin(top) : h / Math.tan(.55), L = (k: number): number[] => [lip[0] + t[0] * k, h, lip[2] + t[2] * k];
  const shape: Shape = at => {
    const x = at[0] - lip[0], z = at[2] - lip[2], w = clamp(x * t[0] + z * t[2], -wide / 2, wide / 2), o = x * out[0] + z * out[2]; let po: number, py: number;
    if (r) { const a = clamp(Math.atan2(run - o, r - at[1]), 0, top), low = at[1] > r && run - o < 0 ? 0 : a; po = run - r * Math.sin(low); py = r * (1 - Math.cos(low)); } else { const k = clamp(((run - o) * run + at[1] * h) / (run * run + h * h), 0, 1); po = run * (1 - k); py = h * k; }
    const p: Vec3 = [lip[0] + out[0] * po + t[0] * w, py, lip[2] + out[2] * po + t[2] * w]; return { d: far(at, p), p, ramp: id, what: 'ground' };
  };
  return { shape, data: { id, kind: r ? 'quarter' : 'bank', lip: [...L(wide / 2), ...L(-wide / 2)], out, height: h, ...r ? { radius: r } : {}, ...to ? { to } : {} } };
}

export function makeSpace(shapes: Shape[], rails: RailData[] = [], ramps: RampData[] = [], gaps: GapData[] = []): SkateSpace & { asked: number } {
  const G = rails.map(r => openRail(r)!), pts = new Map<GrindSpline, Vec3[]>(G.map(g => [g, g.curve.getSpacedPoints(Math.max(4, Math.ceil(g.length * 2))).map(v => [v.x, v.y, v.z] as Vec3)]));
  const near = (at: Vec3) => { let b: Near | null = null; for (const s of shapes) { const n = s(at); if (!b || n.d < b.d) b = n; } return b!; };
  // walks forward by the clear distance each time, so it cannot step through anything
  const cast = (from: Vec3, dir: Vec3, reach: number, r: number): Hit | null => {
    S.asked++; let s = 0; for (let i = 0; i < 200; i++) {
      const at: Vec3 = [from[0] + dir[0] * s, from[1] + dir[1] * s, from[2] + dir[2] * s], n = near(at), gap = n.d - r, k = n.d > 1e-7 ? 1 / n.d : 0, nx: Vec3 = [(at[0] - n.p[0]) * k, (at[1] - n.p[1]) * k, (at[2] - n.p[2]) * k], into = -(nx[0] * dir[0] + nx[1] * dir[1] + nx[2] * dir[2]);
      if (gap <= 1e-3 && (into > 1e-4 || !k)) return { point: n.p, normal: k ? nx : [-dir[0], -dir[1], -dir[2]], dist: s, ramp: n.ramp, what: n.what === 'wall' && nx[1] > .5 ? 'ground' : n.what };
      s += Math.max(gap, 1e-3); if (s > reach) return null;
    } return null;
  };
  const box2 = (L: number[], at: Vec3) => { let d = Infinity; for (let i = 0; i + 5 < L.length; i += 3) { const dx = L[i + 3] - L[i], dz = L[i + 5] - L[i + 2], n = dx * dx + dz * dz || 1, k = clamp(((at[0] - L[i]) * dx + (at[2] - L[i + 2]) * dz) / n, 0, 1); d = Math.min(d, Math.hypot(at[0] - L[i] - dx * k, at[1] - L[i + 1], at[2] - L[i + 2] - dz * k)); } return d; };
  const S = {
    asked: 0, ray: (a: Vec3, d: Vec3, reach: number) => cast(a, d, reach, 0), ball: (a: Vec3, b: Vec3, r: number) => { const l = far(a, b); return l < 1e-9 ? null : cast(a, [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], l, r); },
    rails: (at: Vec3, r: number) => G.filter(g => pts.get(g)!.some(p => far(p, at) <= r + .3)), ramps: (at: Vec3, r: number) => ramps.filter(x => box2(x.lip, at) <= r), ramp: (id: string) => ramps.find(r => r.id === id) ?? null,
    gaps: (at: Vec3) => gaps.filter(g => [g.from, g.to].some(b => at.every((v, i) => v >= b[i] && v <= b[i + 3])))
  }; return S;
}

/** Counts events and nothing else. The real rules have tests of their own. */
export const stubRules: ScoreRules = {
  version: 0, trick: () => undefined, worth: c => c.total,
  fresh: b => ({ v: 1, status: 'none', from: 0, tick: 0, next: 0, base: 0, mult: 0, total: 0, links: [], count: 0, done: b?.done ?? {}, wear: { grind: 0, manual: 0, lip: 0 }, holding: null, lastOn: null, reverts: 0, special: b?.special ?? 0 }),
  add(c: ComboSnapshot, e: TrickEvent) {
    if (e.seq !== c.next || e.tick < c.tick || c.status === 'banked' || c.status === 'lost') return c; if (c.holding ? e.k === 'hold' || e.k === 'spin' || e.k === 'land' : e.k === 'release') return c;
    return { ...c, next: c.next + 1, from: c.next ? c.from : e.tick, tick: e.tick, status: e.k === 'land' ? 'banked' : e.k === 'bail' ? 'lost' : 'open', count: c.count + (e.k === 'trick' || e.k === 'hold' ? 1 : 0), holding: e.k === 'hold' ? { trick: e.trick, since: e.tick } : e.k === 'release' || e.k === 'bail' ? null : c.holding };
  },
  balance: (b, _m, lean, wear, stat, held) => { const drift = b.drift + (b.at * 2.2 * (1 + wear / 1000 + held / 1200) + (b.at >= 0 ? .25 : -.25) + lean * (3 + stat * .1)) / 120; return { at: b.at + drift / 120, drift }; }
};
