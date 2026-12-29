/** The roads round the back of Port Angeles for the game: where the gravel runs, so that tires, dust, sound, riders and signs can ask. Lines and pads are in public/data-pa/roads_wide.json, made by tools/pa/back_roads.py. */
import { REGION } from '../../../core/region';
import type { BackInfo } from './gravel';

type Wide = [number, number, number[], number, number, string, number, number, number[]?];
/** Traffic and the route finder need a junction where the gravel road comes out on the mountain road, but the file keeps that road whole, for its signs and rails: it is cut in two when it is read. */
export function cutAt(e: Wide[], [i, at, node]: [number, number, number]): Wide[] {
  const [a, b, p, , ...rest] = e[i], len = (q: number[]) => { let l = 0; for (let k = 2; k < q.length; k += 2) l += Math.hypot(q[k] - q[k - 2], q[k + 1] - q[k - 1]); return Math.round(l * 10) / 10; }, u = p.slice(0, at * 2 + 2), v = p.slice(at * 2);
  return [...e.slice(0, i), [a, node, u, len(u), ...rest], [node, b, v, len(v), ...rest], ...e.slice(i + 1)];
}

/** A road as one line, with how far along every point is. */
export class Track {
  s: number[] = [0]; private cells = new Map<string, number[]>();
  constructor(public p: number[], public w: number) {
    for (let i = 2; i < p.length; i += 2) this.s.push(this.s[i / 2 - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
    for (let i = 0; i + 3 < p.length; i += 2) for (let x = Math.floor((Math.min(p[i], p[i + 2]) - 12) / 32); x <= (Math.max(p[i], p[i + 2]) + 12) / 32; x++) for (let z = Math.floor((Math.min(p[i + 1], p[i + 3]) - 12) / 32); z <= (Math.max(p[i + 1], p[i + 3]) + 12) / 32; z++) { const k = x + '_' + z; (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(i); }
  }
  get length() { return this.s[this.s.length - 1]; }
  /** How far a point is from the middle of the road and how far along, or null when it is more than about 12 m away. */
  near(x: number, z: number): { d: number; s: number } | null {
    let b: { d: number; s: number } | null = null; const p = this.p; for (const i of this.cells.get(Math.floor(x / 32) + '_' + Math.floor(z / 32)) ?? []) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / l2)), d = Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t); if (!b || d < b.d) b = { d, s: this.s[i / 2] + Math.sqrt(l2) * t }; } return b;
  }
  /** The point s meters along, and the way the road runs there. */
  at(s: number) { const S = this.s, p = this.p; s = Math.max(0, Math.min(this.length, s)); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const l = S[b] - S[a] || 1, t = (s - S[a]) / l, dx = (p[b * 2] - p[a * 2]) / l, dz = (p[b * 2 + 1] - p[a * 2 + 1]) / l; return { x: p[a * 2] + dx * l * t, z: p[a * 2 + 1] + dz * l * t, dx, dz }; }
}

export const back = { /** The gravel road from the Elwha valley up to the mountain road. */ gravel: null as Track | null, info: null as BackInfo | null };
/** Joins the stretches of gravel into one line. */
export function gravelOf(w: { e: Wide[]; back?: BackInfo }): Track | null { const L = (w.back?.gravel ?? []).map(i => w.e[i]); return L.length ? new Track(L.flatMap((e, k) => k ? e[2].slice(2) : e[2]), L[0][4]) : null; }
let asked: Promise<void> | null = null;
export const loadBack = () => asked ??= (async () => { if (REGION.id !== 'pa') return; const w = await (await fetch(REGION.data + 'roads_wide.json')).json(); back.info = w.back ?? null; back.gravel = gravelOf(w); })();
const inPad = (x: number, z: number, p: number[]) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
/** Whether there is gravel under a point: the road or one of its pads. */
export function onGravel(x: number, z: number): boolean { const g = back.gravel; if (!g) return false; const q = g.near(x, z); return !!q && q.d < g.w / 2 + .4 || !!back.info?.spots.some(s => Math.abs(s.x - x) < 50 && Math.abs(s.z - z) < 50 && inPad(x, z, s.p)); }
