import fs from 'node:fs';
import type { ChunkData } from '../src/world/types';
import { readWoods } from '../src/regions/pa/farwoods';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', T = readWoods(new Uint8Array(fs.readFileSync(D + 'farwoods.bin')).buffer), n = T.length / 4;
/** The far trees are the map's own tall trees. A failure means the trees moved: run tools/pa/far_woods.py again. */
export function farTreesAreTheMapsTrees() {
  const far = new Set<string>(); for (let i = 0; i < n; i++) if (T[i * 4 + 3] < 2) far.add(T[i * 4].toFixed() + ',' + T[i * 4 + 1].toFixed());
  let tall = 0, lost = 0; for (const f of fs.readdirSync(D + 'c')) { const t = (JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData).t ?? []; for (let i = 0; i < t.length; i += 5) if (t[i + 2] >= 9) { tall++; const x = Math.round(t[i] * 4) / 4, z = Math.round(t[i + 1] * 4) / 4; let hit = false; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) hit ||= far.has((x + a).toFixed() + ',' + (z + b).toFixed()); if (!hit) lost++; } }
  ok(tall > 40000 && lost < tall * .002, `${lost} of ${tall} missing`); return `${tall} trees, ${n - tall} rows around the map`;
}
/** Rows of made-up trees stand outside the map's squares, on land, and every tree has a believable height. */
export function rowsStandAroundTheMap() {
  const W = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')), have = new Set<string>(W.chunks.map((c: number[]) => c.join())); let rows = 0;
  for (let i = 0; i < n; i++) { const [x, z, h, k] = T.subarray(i * 4, i * 4 + 4); ok(h >= 8.9 && h < 50, `${h} m high`); if (k > 1) { rows++; ok(!have.has(Math.floor(x / 128) + ',' + Math.floor(z / 128)) || Math.min(x - Math.floor(x / 128) * 128, z - Math.floor(z / 128) * 128) < .2, `${x},${z} in the map`); } } ok(rows > 5000); return `${rows} rows`;
}
