import fs from 'node:fs';
import type { ChunkData, BData } from '../src/world/types';
import { Geo } from '../src/world/geo';
import { dormers } from '../src/regions/pa/dormers';
import { eaveOf } from '../src/regions/pa/wings';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
const D = 'public/data-pa/c/', B = new Map<number, BData>(); for (const f of fs.readdirSync(D)) for (const b of (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? []) if (b.dm) B.set(b.i, b);
/** Every dormer stands on its own slope of the roof, rises out of it and stays below the ridge. */
export function dormersStandOnTheirRoof() {
  let n = 0; for (const b of B.values()) { ok(b.r.t === 'g', `${b.i} has no pitched roof`); if (b.r.t !== 'g') continue; for (const [i, s, u, w, d, , , h] of b.dm!) { const r = b.r.r[i], rise = r[5] - eaveOf(b, r); ok(r && r[6] !== 2 && Math.abs(s) === 1, `${b.i}`); ok(Math.abs(u) + w / 2 <= r[2] / 2 + .1 && d <= r[3] / 2 + .1, `${b.i} hangs over the edge`); const roof = r[5] - rise * d / (r[3] / 2); ok(h > roof + .6 && h < r[5] + .2, `${b.i}: ${h} on ${roof}`); n++; } }
  ok(n > 450, `${n}`); return `${n} on ${B.size} houses`;
}
/** The pieces are whole numbers in the right place, and nothing reaches out of the house by more than an overhang. */
export function dormersAreBuilt() {
  let v = 0; for (const b of B.values()) { const g = new Geo(); if (b.r.t === 'g') b.r.r.forEach((_, i) => dormers(b, i, g, null, true, () => g.set(1, [1, 1, 1]), () => g.set(2, [1, 1, 1]))); ok(g.pos.length && g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite), `${b.i}`); let y = -1e9; for (let k = 1; k < g.pos.length; k += 3) y = Math.max(y, g.pos[k]); ok(y < b.g + b.tp + .4, `${b.i} is ${y - b.g - b.tp} above its roof`); v += g.pos.length / 3; }
  return `${Math.round(v / B.size)} corners a house`;
}
