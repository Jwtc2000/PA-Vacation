import fs from 'node:fs';
import { ok, equal } from 'node:assert/strict';
import { BOARD, clad, siding, SIDINGS, STEP } from '../src/regions/pa/walls';
import { LAYERS, STYLES } from '../src/world/spec';
import type { BData, ChunkData } from '../src/world/types';

const D = 'public/data-pa/c/', B = new Map(fs.readdirSync(D).flatMap(f => (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? []).map(b => [b.i, b]));
const W = JSON.parse(fs.readFileSync('tools/regions/pa-wall-kinds.json', 'utf8')).walls as Record<string, [string | null, string?]>;

/** Every building in the list has the material and style read from its photo, but for those drawn wall by wall (tools/pa/photo_walls.py). */
export function wallsAreAsPhotographed() {
  let n = 0; for (const [i, [m, s]] of Object.entries(W)) { const b = B.get(+i); if (!b || b.s === 'house') continue; n++; if (b.fa) continue; if (s) equal(b.s, s, `building ${i}: run tools/pa/make_walls.py`); if (m) equal(b.mt ?? LAYERS[STYLES[b.s].layer], m, `building ${i}: run tools/pa/make_walls.py`); }
  ok(n > 300, `${n}`); return `${n} buildings`;
}
/** The material shares a number with the kind of wall and comes out whole. */
export function materialsTravelWithTheFlag() {
  equal(clad({} as BData), 0); LAYERS.forEach((m, k) => { const f = clad({ mt: m } as BData) + 7; equal(f % STEP, 7); equal(Math.floor(f / STEP) - 1, k); });
  for (const b of B.values()) if (b.mt) ok((LAYERS as readonly string[]).includes(b.mt), `building ${b.i}: ${b.mt}`);
}
/** Houses in the photos have the siding measured or read there, the others one of the common ones, and it reaches the shader whole. */
export function housesHaveTheirSiding() {
  const H = JSON.parse(fs.readFileSync('tools/regions/pa-house-walls.json', 'utf8')).walls as Record<string, number | [string, string]>; let n = 0; const seen = new Set<number>();
  for (const [i, w] of Object.entries(H)) { const b = B.get(+i); if (b?.s !== 'house') continue; n++; if (typeof w === 'number') equal(b.sd, w, `house ${i}: run tools/pa/make_walls.py`); else { equal(b.mt, w[0]); equal(b.c, w[1]); } }
  ok(n > 350, `${n}`);
  for (const b of B.values()) { const s = siding(b, false), f = clad(b, false) + 7; if (b.s !== 'house') { equal(s, b.mt ? 0 : b.sd ?? 0); continue; } equal(f % STEP, 7); if (b.mt) { equal(s, 0); continue; } ok(s >= 1 && s <= 40, `house ${b.i}: ${s}`); equal(Math.floor(f / STEP) - BOARD, s); if (!b.sd) seen.add(s); }
  equal(seen.size, new Set(SIDINGS).size); return `${n} houses from photos`;
}
