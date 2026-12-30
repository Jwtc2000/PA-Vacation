import fs from 'node:fs';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const DIR = 'public/data-pa/', J = (f: string) => JSON.parse(fs.readFileSync(DIR + f, 'utf8'));
type Area = { k: string; p: number[] };
const inside = (p: number[], x: number, z: number) => { let c = false; for (let i = 0, n = p.length / 2; i < n; i++) { const x1 = p[2 * i], z1 = p[2 * i + 1], x2 = p[2 * ((i + 1) % n)], z2 = p[2 * ((i + 1) % n) + 1]; if ((z1 > z) !== (z2 > z) && x < (x2 - x1) * (z - z1) / (z2 - z1) + x1) c = !c; } return c; };

/** Jordan met a tree in the middle of the Gateway's platform. No trunk stands on a sidewalk, on concrete or in a driveway: tools/pa/clear_walk_trees.py. */
export function noTreeStandsOnThePavement() {
  const W = J('walks.json') as { n: number[]; e: [number, number, number, number, number[]?][] }, G = 16, lines = new Map<string, number[][]>(), areas = new Map<string, number[][]>(), put = <T>(m: Map<string, T[]>, i: number, j: number, v: T) => { const k = i + '_' + j; m.get(k)?.push(v) ?? m.set(k, [v]); };
  for (const [a, b, kind, wide, mid] of W.e) { if (kind === 2) continue; const p = [W.n[a * 2], W.n[a * 2 + 1], ...(mid ?? []), W.n[b * 2], W.n[b * 2 + 1]].map(v => v / 10); for (let q = 0; q + 3 < p.length; q += 2) { const s = [p[q], p[q + 1], p[q + 2], p[q + 3], wide / 20]; for (let i = Math.floor((Math.min(s[0], s[2]) - 3) / G); i <= Math.floor((Math.max(s[0], s[2]) + 3) / G); i++) for (let j = Math.floor((Math.min(s[1], s[3]) - 3) / G); j <= Math.floor((Math.max(s[1], s[3]) + 3) / G); j++) put(lines, i, j, s); } }
  const files = fs.readdirSync(DIR + 'c').filter(f => f.endsWith('.json')).map(f => J('c/' + f) as { a?: Area[]; t?: number[] });
  for (const c of files) for (const a of c.a ?? []) if (a.k === 'C' || a.k === 'D') { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < a.p.length; i += 2) { x0 = Math.min(x0, a.p[i]); x1 = Math.max(x1, a.p[i]); z0 = Math.min(z0, a.p[i + 1]); z1 = Math.max(z1, a.p[i + 1]); } for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) put(areas, i, j, a.p); }
  let n = 0; const bad: string[] = [];
  for (const c of files) for (let i = 0, t = c.t ?? []; i < t.length; i += 5) {
    const x = t[i], z = t[i + 1], k = Math.floor(x / G) + '_' + Math.floor(z / G); n++;
    const walk = (lines.get(k) ?? []).some(([x1, z1, x2, z2, r]) => { const dx = x2 - x1, dz = z2 - z1, u = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1e-9))); return Math.hypot(x - x1 - u * dx, z - z1 - u * dz) < r; });
    if (walk || (areas.get(k) ?? []).some(p => inside(p, x, z))) bad.push(`${x}, ${z}`);
  }
  ok(n > 60000, 'few trees'); ok(!bad.length, `${bad.length} trees stand on pavement, the first at ${bad[0]}: run tools/pa/clear_walk_trees.py`);
  return `${n} trees`;
}
