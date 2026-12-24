import fs from 'node:fs';
import { ok, equal } from 'node:assert/strict';
import { clad, STEP } from '../src/regions/pa/walls';
import { LAYERS, STYLES } from '../src/world/spec';
import type { BData, ChunkData } from '../src/world/types';

const D = 'public/data-pa/c/', B = new Map(fs.readdirSync(D).flatMap(f => (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? []).map(b => [b.i, b]));
const W = JSON.parse(fs.readFileSync('tools/regions/pa-wall-kinds.json', 'utf8')).walls as Record<string, [string | null, string?]>;

/** Every building in the list has the material and style read from its photo. */
export function wallsAreAsPhotographed() {
  let n = 0; for (const [i, [m, s]] of Object.entries(W)) { const b = B.get(+i); if (!b || b.s === 'house') continue; n++; if (s) equal(b.s, s, `building ${i}: run tools/pa/make_walls.py`); if (m) equal(b.mt ?? LAYERS[STYLES[b.s].layer], m, `building ${i}: run tools/pa/make_walls.py`); }
  ok(n > 300, `${n}`); return `${n} buildings`;
}
/** The material shares a number with the kind of wall and comes out whole. */
export function materialsTravelWithTheFlag() {
  equal(clad({} as BData), 0); LAYERS.forEach((m, k) => { const f = clad({ mt: m } as BData) + 7; equal(f % STEP, 7); equal(Math.floor(f / STEP) - 1, k); });
  for (const b of B.values()) if (b.mt) ok((LAYERS as readonly string[]).includes(b.mt), `building ${b.i}: ${b.mt}`);
}
