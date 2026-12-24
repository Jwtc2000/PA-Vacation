import fs from 'node:fs';
import type { ChunkData } from '../src/world/types';
import { Kit } from '../src/world/kit';
import { AIRFIELD, paintShapes } from '../src/regions/pa/airfield';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', read = (i: number, j: number) => JSON.parse(fs.readFileSync(`${D}c/${i}_${j}.json`, 'utf8')) as ChunkData;
const inside = (q: number[], x: number, z: number) => { let c = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > z !== q[j + 1] > z && x < (q[j] - q[i]) * (z - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) c = !c; return c; };
/** The runway on Ediz Hook is paved from end to end, in squares the game knows to load, and nothing stands on it. */
export function runwayIsPaved() {
  const known = new Set((JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')).chunks as number[][]).map(String)); let n = 0;
  for (let s = 2; s < 1366; s += 12) for (const t of [-20, 0, 20]) {
    const l = 1368.6, ux = 1365.5 / l, uz = 91 / l, x = 581.5 + ux * s - uz * t, z = -2593 + uz * s + ux * t, i = Math.floor(x / 128), j = Math.floor(z / 128); ok(known.has(`${i},${j}`), `square ${i},${j} is not loaded`);
    const c = read(i, j); ok(c.a?.some(a => a.k === 'P' && inside(a.p, x, z)), `grass at ${x.toFixed()}, ${z.toFixed()}`); n++;
    for (const p of c.p ?? []) ok(Math.hypot(p[1] - x, p[2] - z) > 2, `${p[0]} on the runway`); for (let k = 0; k < (c.t?.length ?? 0); k += 5) ok(Math.hypot(c.t![k] - x, c.t![k + 1] - z) > 6, `tree on the runway at ${x.toFixed()}`);
  }
  return `${n} places`;
}
/** Every model can be built and is used, and paint of both colours is drawn. */
export function airfieldHasItsThings() {
  const seen = new Set<string>(), pt: [number, number[]][] = []; for (let i = 4; i < 17; i++) for (let j = -21; j < -16; j++) if (fs.existsSync(`${D}c/${i}_${j}.json`)) { const c = read(i, j); c.p?.forEach(p => seen.add(p[0])); pt.push(...c.pt ?? []); }
  for (const [n, [, f]] of Object.entries(AIRFIELD)) { f(new Kit()); ok(seen.has(n), n); }
  const used = new Set<string>(), p = { fillStyle: '', beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() { used.add(this.fillStyle); } }; paintShapes(p as never, pt); ok(used.has('#f00') && used.has('#ff0'), [...used].join()); return `${pt.length} painted shapes`;
}
