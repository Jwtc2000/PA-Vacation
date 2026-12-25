// Ground height for the movement checks: the same survey grids the game draws (public/data/terrain.bin and outer.bin).
// Outside both grids the answer is null and height checks are skipped there.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGrid } from './grid.js';
import { DATA } from './regions.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function sample(g, d, x, z) {
  const { x0, z0, w, h, cell, hmin, hs } = g;
  const c = Math.min(Math.max((x - x0) / cell - .5, 0), w - 1.001), r = Math.min(Math.max((z - z0) / cell - .5, 0), h - 1.001);
  const i = c | 0, j = r | 0, a = c - i, b = r - j, k = j * w + i;
  return hmin + hs * ((d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + w] * (1 - a) + d[k + w + 1] * a) * b);
}
const inside = (g, x, z) => x > g.x0 && z > g.z0 && x < g.x0 + g.w * g.cell && z < g.z0 + g.h * g.cell;

export class Ground {
  /** dir holds world.json, terrain.bin and outer.bin. A missing folder gives a Ground that knows nothing. */
  constructor(dir) {
    try {
      this.m = JSON.parse(fs.readFileSync(path.join(dir, 'world.json'), 'utf8'));
      const u16 = f => readGrid(fs.readFileSync(path.join(dir, f)));
      this.d = u16('terrain.bin'); this.o = u16('outer.bin');
      /* PA-Vacation: finer ground along the roads out of town, in 128 m tiles (src/regions/pa/ridge.ts). The coarse grid is up to 20 m off there. */ if (this.m.ridge) { this.r = u16('ridge.bin'); this.tiles = new Map(this.m.ridge.k.map(([a, b], i) => [`${a}_${b}`, i])); }
    } catch { this.m = null; }
  }
  /** Height from the tiles along the roads out of town, or null where there is none. */
  tile(x, z) {
    const cx = Math.floor(x / 128), cz = Math.floor(z / 128), t = this.tiles?.get(`${cx}_${cz}`); if (t === undefined) return null;
    const { n, cell, b: B } = this.m.ridge, d = this.r, u = (x - cx * 128) / cell, v = (z - cz * 128) / cell, i = Math.min(n - 2, u | 0), j = Math.min(n - 2, v | 0), a = u - i, b = v - j, k = (t * n + j) * n + i;
    return B[t][0] + B[t][1] * ((d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + n] * (1 - a) + d[k + n + 1] * a) * b);
  }
  /** Metres of water over the bottom, 0 on land, or null where nothing is known. */
  depth(x, z) {
    const m = this.m; if (!m || m.lake == null) return null; const y = inside(m, x, z) ? sample(m, this.d, x, z) : m.outer && inside(m.outer, x, z) ? sample(m.outer, this.o, x, z) : null;
    return y === null ? null : Math.max(0, m.lake - y);
  }
  /** Height of the ground (or the lake surface) in metres, or null where nothing is known. */
  at(x, z) {
    const m = this.m; if (!m) return null;
    let y = null; if (inside(m, x, z)) y = sample(m, this.d, x, z); else if (m.outer && inside(m.outer, x, z)) y = this.tile(x, z) ?? sample(m.outer, this.o, x, z);
    return y === null ? null : Math.max(y, m.lake ?? -Infinity);
  }
}

const shared = new Map();
/** One Ground per region for the whole server: the built copy first, then the source copy. A region whose grids are missing gets a Ground that knows nothing, so its height checks are skipped. */
export function ground(region = 'uw') {
  let g = shared.get(region); if (!g) { const d = DATA[region] ?? DATA.uw, built = path.join(root, 'dist', d); shared.set(region, g = new Ground(fs.existsSync(path.join(built, 'terrain.bin')) ? built : path.join(root, 'public', d))); }
  return g;
}
