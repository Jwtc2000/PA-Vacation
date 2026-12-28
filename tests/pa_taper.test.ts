import fs from 'node:fs';
import { flares, widthAt, TAPER } from '../src/regions/pa/taper';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** A street that runs on narrower draws in smoothly: full width where the wider one ends, its own width a stretch on, never a step. */
export function edgesDrawInSmoothly() {
  const r = { w: 10, p: [0, 0, 60, 0, 120, 0], tp: [16, 0] as [number, number] };
  ok(widthAt(r, 0, 120) === 16 && widthAt(r, TAPER, 120) === 10 && widthAt(r, 119, 120) === 10, 'ends'); let was = 16; for (let s = 1; s <= 120; s++) { const w = widthAt(r, s, 120); ok(w <= was + 1e-9 && was - w < .45, `a step at ${s} m`); was = w; }
  const [f] = flares(r); ok(flares(r).length === 1 && Math.abs(Math.max(...f.filter((_, i) => i % 2)) - 8) < 1e-6 && Math.max(...f.filter((_, i) => !(i % 2))) <= TAPER + 1e-6, 'the outline');
  ok(!flares({ w: 10, p: [0, 0, 50, 0] }).length && widthAt({ w: 10, p: [0, 0, 50, 0] }, 3, 50) === 10, 'a plain street'); const short = { w: 8, p: [0, 0, 20, 0], tp: [12, 12] as [number, number] }; ok(flares(short).length === 2 && widthAt(short, 10, 20) < 9, 'both ends of a short piece');
}
/** tools/pa/taper_roads.py: wherever just two pieces of street meet with a metre or more between their widths, the narrower knows it. */
export function narrowerPiecesKnowTheirNeighbours() {
  const D = 'public/data-pa/c/', car = (r: { c: string; k: string; sv?: string; p: number[] }) => !['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c) && !r.sv && 'AM'.includes(r.k) && r.p.length > 3;
  const P = new Map<string, { c: string; w: number; p: number[]; tp?: [number, number] }>(); for (const f of fs.readdirSync(D)) if (f.endsWith('.json')) for (const r of JSON.parse(fs.readFileSync(D + f, 'utf8')).r ?? []) if (car(r)) P.set(r.c + r.p.join(), r);
  const ends = new Map<string, [typeof P extends Map<string, infer V> ? V : never, number][]>(), inner = new Set<string>(); for (const r of P.values()) { const n = r.p.length; for (const [k, e] of [[r.p[0] + ',' + r.p[1], 0], [r.p[n - 2] + ',' + r.p[n - 1], 1]] as const) ends.get(k)?.push([r, e]) ?? ends.set(k, [[r, e]]); for (let i = 2; i < n - 2; i += 2) inner.add(r.p[i] + ',' + r.p[i + 1]); }
  let n = 0; for (const [k, l] of ends) { if (l.length !== 2 || inner.has(k) || l.some(([r]) => r.c === 'ser')) continue; const [[a, ea], [b, eb]] = l; if (Math.abs(a.w - b.w) < 1) continue; const [lo, e, hi] = a.w < b.w ? [a, ea, b] : [b, eb, a]; ok(lo.tp?.[e] === hi.w, `the street at ${k} steps from ${hi.w} to ${lo.w} m: run tools/pa/taper_roads.py`); n++; }
  ok(n > 100, 'few'); for (const r of P.values()) if (r.tp) ok(r.tp.every(v => v === 0 || v >= r.w + 1), 'a taper to a narrower street'); return `${n} ends`;
}
