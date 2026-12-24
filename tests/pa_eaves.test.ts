import fs from 'node:fs';
import type { ChunkData, BData } from '../src/world/types';
import { Geo } from '../src/world/geo';
import { eaves, edges, moss, roofing, runs } from '../src/regions/pa/eaves';
import { eaveOf, roofAt } from '../src/regions/pa/wings';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
const D = 'public/data-pa/c/', B = new Map<number, BData>(); for (const f of fs.readdirSync(D)) for (const b of (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? []) if (b.s === 'house' && b.r.t === 'g') B.set(b.i, b);
/** Nearly every pitched house gets gutters, whole numbers, near the house, and few enough corners. */
export function housesHaveGutters() {
  let v = 0, with_ = 0; for (const b of B.values()) {
    if (b.r.t !== 'g') continue; const g = new Geo(); b.r.r.forEach((_, i) => eaves(b, i, g, () => b.g)); if (g.pos.length) with_++; v += g.pos.length / 3; ok(g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite), `${b.i}`);
    const top = b.g + Math.max(...b.r.r.map(r => eaveOf(b, r))) + .05; for (let k = 1; k < g.pos.length; k += 3) ok(g.pos[k] > b.g - .2 && g.pos[k] < top, `${b.i}: ${g.pos[k] - b.g}`);
  }
  ok(with_ > B.size * .85, `${with_} of ${B.size}`); ok(v / B.size < 320, `${v / B.size}`); return `${with_} of ${B.size} houses, ${Math.round(v / B.size)} corners each`;
}
/** No gutter runs through a higher part of the house. */
export function guttersStayOutside() {
  let n = 0; for (const b of B.values()) if (b.r.t === 'g') for (const r of b.r.r) if (r[6] !== 2) for (const q of edges(r)) for (const [a, c] of runs(b, r, q, eaveOf(b, r))) for (let t = a; t <= c; t += .5) { n++; ok(roofAt(b, q.x + q.tx * t + q.nx * .45, q.z + q.tz * t + q.nz * .45, r) < eaveOf(b, r), `${b.i}`); }
  return `${n} places`;
}
/** Moss on some roofs only, and shingles darker than from the air. */
export function roofsAreDarkAndSomeMossy() { const m = [...B.values()].filter(b => moss(b, false) > 0).length / B.size; ok(m > .1 && m < .25, `${m}`); ok(roofing([100, 100, 100], false)[0] < 75); return m.toFixed(2); }
