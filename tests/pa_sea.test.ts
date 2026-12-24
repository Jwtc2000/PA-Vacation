import fs from 'fs';
import { grow, waves, shoreMap, SHORE } from '../src/regions/pa/sea';
import { REGIONS } from '../src/core/region';
import { readGrid } from '../server/grid.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** The slope map tiles, leans neither way and uses its range. */
export function theWavesTile() {
  const n = 256, w = waves(n), at = (i: number, j: number, c: number) => w[((j & 255) * n + (i & 255)) * 4 + c];
  for (const c of [0, 1, 2]) {
    let s = 0, v = 0, step = 0, seam = 0; for (let k = c; k < w.length; k += 4) s += w[k]; s /= n * n; for (let k = c; k < w.length; k += 4) v += (w[k] - s) ** 2; v = Math.sqrt(v / n / n);
    for (let j = 0; j < n; j++) { step += Math.abs(at(100, j, c) - at(101, j, c)); seam += Math.abs(at(255, j, c) - at(256, j, c)); }
    ok(Math.abs(s - 127.5) < 1.5, `channel ${c} leans: mean ${s}`); ok(v > 55 && v < 66, `channel ${c} spread ${v}`); ok(seam < step * 1.6 + n, `channel ${c} has a seam: ${seam} against ${step}`);
  }
}

/** A straight shore: depth and distance grow going out, and stop at their limits. */
export function theShoreIsMeasured() {
  const w = 40, o = shoreMap(i => i < 10 ? 5 : .9 - (i - 9) * .5, w, 8), m = (i: number, c: number) => o[(4 * w + i) * 2 + c] / 255 * (c ? SHORE.out : SHORE.deep);
  ok(m(5, 0) === 0 && m(5, 1) === 0, 'land has no water'); ok(Math.abs(m(12, 0) - 1.5) < .05 && Math.abs(m(12, 1) - 12) < .3, `3 cells out: ${m(12, 0)} deep, ${m(12, 1)} away`); ok(m(39, 0) === SHORE.deep && m(39, 1) === SHORE.out, 'limits');
}

/** On the real map the harbour is open water and downtown is not. Reports how long loading spends on it. */
export function theHarbourIsOpen() {
  const D = 'public/data-pa/', m = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')), h = readGrid(fs.readFileSync(D + 'terrain.bin')), w = m.w >> 1, H = m.h >> 1, t = Date.now(); waves();
  const o = shoreMap((i, j) => m.hmin + m.hs * h[j * 2 * m.w + i * 2], w, H), ms = Date.now() - t, at = (x: number, z: number) => o[(Math.floor((z - m.z0) / 4) * w + Math.floor((x - m.x0) / 4)) * 2 + 1];
  ok(at(0, -1000) === 255, 'harbour'); ok(at(-52, -165) === 0, 'Gateway Transit Center'); ok(REGIONS.every(r => !!r.realSea === (r.id === 'pa')), 'the campus keeps its own water'); return `maps made in ${ms} ms`;
}
/** The water reaches one cell past the cells that are wet at their middle, and never wraps round an edge of the map. */
export function shoreCellsAreNotCutOut() { const m = new Uint8Array(25); m[12] = 255; const g = grow(m, 5); if ([...g].filter(v => v).length !== 9 || !g[6] || !g[18] || g[0] || m[6]) throw new Error([...g].join()); const e = new Uint8Array(25); e[4] = 255; const h = grow(e, 5); if (h[5] || !h[3] || !h[9] || !h[8] || [...h].filter(v => v).length !== 4) throw new Error([...h].join()); }
