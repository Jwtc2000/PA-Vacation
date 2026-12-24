/** The rails, ramps and gaps a rider can use, in sets that come and go as the map streams. Both kinds of SkateSpace answer from this. */
import { openRail, type GapData, type GrindSpline, type RailData, type RampData, type SkateSet, type Vec3 } from '../contracts';

type Box = [number, number, number, number, number, number];
interface R { d: RailData; box: Box; /** Opened when first asked for. */ g?: GrindSpline | null }
interface Set1 { box: Box; rails: R[]; ramps: { d: RampData; box: Box }[]; gaps: GapData[] }
const boxOf = (p: number[]): Box => { const b: Box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { const a = i % 3; b[a] = Math.min(b[a], p[i]); b[a + 3] = Math.max(b[a + 3], p[i]); } return b; };
const near = (b: Box, p: Vec3, r: number) => p[0] > b[0] - r && p[0] < b[3] + r && p[2] > b[2] - r && p[2] < b[5] + r && p[1] > b[1] - r && p[1] < b[4] + r;
const holds = (b: GapData['from'], p: Vec3) => p[0] >= b[0] && p[0] <= b[3] && p[1] >= b[1] && p[1] <= b[4] && p[2] >= b[2] && p[2] <= b[5];
/** Metres from a point to a line of points x, y, z. */
export function toLine(p: number[], at: Vec3, closed = false) {
  let best = 1e18; const n = p.length; for (let i = 0; i < (closed ? n : n - 3); i += 3) { const j = (i + 3) % n, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], t = Math.min(1, Math.max(0, ((at[0] - p[i]) * dx + (at[1] - p[i + 1]) * dy + (at[2] - p[i + 2]) * dz) / (dx * dx + dy * dy + dz * dz || 1))), a = at[0] - p[i] - dx * t, b = at[1] - p[i + 1] - dy * t, c = at[2] - p[i + 2] - dz * t; best = Math.min(best, a * a + b * b + c * c); } return Math.sqrt(best);
}

export class Things {
  private sets = new Map<string, Set1>(); private byId = new Map<string, RampData>();
  /** Adds a set under a name, in place of any set of that name. */
  put(name: string, s: SkateSet) {
    this.drop(name); const rails = s.rails.map((d): R => ({ d, box: boxOf(d.p) })), ramps = s.ramps.map(d => ({ d, box: boxOf(d.lip) })), box = boxOf([...rails, ...ramps].flatMap(q => q.box)); for (const g of s.gaps) for (const b of [g.from, g.to]) for (let a = 0; a < 3; a++) { box[a] = Math.min(box[a], b[a]); box[a + 3] = Math.max(box[a + 3], b[a + 3]); }
    this.sets.set(name, { box, rails, ramps, gaps: s.gaps }); for (const r of s.ramps) this.byId.set(r.id, r);
  }
  drop(name: string) { const s = this.sets.get(name); if (!s) return; for (const r of s.ramps) this.byId.delete(r.d.id); this.sets.delete(name); }
  has(name: string) { return this.sets.has(name); } names() { return [...this.sets.keys()]; }
  /** Rails with any part within r. The same rail is always the same object while its set is here. */
  rails(at: Vec3, r: number): GrindSpline[] { const o: GrindSpline[] = []; for (const s of this.sets.values()) if (near(s.box, at, r)) for (const q of s.rails) if (near(q.box, at, r) && toLine(q.d.p, at, q.d.closed) <= r) { q.g ??= openRail(q.d); if (q.g) o.push(q.g); } return o; }
  /** Ramps whose lip has any part within r. */
  ramps(at: Vec3, r: number): RampData[] { const o: RampData[] = []; for (const s of this.sets.values()) if (near(s.box, at, r)) for (const q of s.ramps) if (near(q.box, at, r) && toLine(q.d.lip, at) <= r) o.push(q.d); return o; }
  ramp(id: string) { return this.byId.get(id) ?? null; }
  /** Gaps with either box holding the point. */
  gaps(at: Vec3): GapData[] { const o: GapData[] = []; for (const s of this.sets.values()) if (near(s.box, at, .001)) for (const g of s.gaps) if (holds(g.from, at) || holds(g.to, at)) o.push(g); return o; }
}
