/** No two surfaces of a skate spot may lie in the same place with different colours: the picture would flicker between them. */
import type { Built } from '../src/skate/space';
import { SPOTS } from '../src/regions/pa/skate';

const ok = (v: unknown, m: string) => { if (!v) throw new Error(m); };
type P = [number, number];
interface Tri { name: string; look: string; n: number[]; d: number; v: number[] }
const cross = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** The area that two triangles share. */
function shared(a: P[], b: P[]) {
  if (cross(b[0], b[1], b[2]) < 0) b = [b[0], b[2], b[1]]; let q = a;
  for (let i = 0; i < 3 && q.length; i++) { const s = b[i], e = b[(i + 1) % 3], o: P[] = []; q.forEach((p, j) => { const r = q[(j + 1) % q.length], u = cross(s, e, p), w = cross(s, e, r); if (u >= 0) o.push(p); if (u >= 0 !== w >= 0) { const t = u / (u - w); o.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]); } }); q = o; }
  let s = 0; q.forEach((p, i) => { const r = q[(i + 1) % q.length]; s += p[0] * r[1] - p[1] * r[0]; }); return Math.abs(s) / 2;
}
function overlaps(b: Built) {
  const T: Tri[] = [], found = new Map<string, number>();
  for (const s of b.solids) for (const f of s.faces) for (let i = 0; i < f.v.length; i += 9) { const v = f.v.slice(i, i + 9), a = [v[3] - v[0], v[4] - v[1], v[5] - v[2]], c = [v[6] - v[0], v[7] - v[1], v[8] - v[2]], n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], l = Math.hypot(...n); if (l < 1e-6 || n[1] / l < -.9 /* an underside, never seen */) continue; n.forEach((_, k) => n[k] /= l); T.push({ name: s.name, look: f.look, n, d: n[0] * v[0] + n[1] * v[1] + n[2] * v[2], v }); }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i], c = T[j]; if (a.look === c.look || a.n[0] * c.n[0] + a.n[1] * c.n[1] + a.n[2] * c.n[2] < .9999 || Math.abs(a.d - c.d) > .004) continue; const k = a.n.map(Math.abs), drop = k.indexOf(Math.max(...k)), flat = (t: Tri) => [0, 1, 2].map(q => [0, 1, 2].filter(x => x !== drop).map(x => t.v[q * 3 + x]) as P), m = shared(flat(a), flat(c));
    if (m > 1e-3) { const id = `${a.name} (${a.look}) and ${c.name} (${c.look}) at height ${a.v[1].toFixed(2)}`; found.set(id, (found.get(id) ?? 0) + m); }
  } return found;
}
export function noTwoColoursInOnePlace() { const bad: string[] = []; for (const [n, b] of SPOTS.map(s => [s.id, s.make()] as const)) for (const [k, m] of overlaps(b)) bad.push(`${n}: ${k}, ${m.toFixed(2)} square metres`); ok(!bad.length, '\n' + bad.join('\n')); return 'none'; }
