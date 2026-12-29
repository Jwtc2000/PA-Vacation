/** The bushes and hedges of Port Angeles's front yards from street photos (src/regions/pa/plants/shrubs.ts, tools/pa/photo_bushes.py). */
import fs from 'node:fs';
import { BUSH, planted, type Bush } from '../src/regions/pa/plants/shrubs';
import { inPoly, type ChunkData } from '../src/world/types';
import { unpack } from '../src/regions/pa/thicket';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const dir = 'public/data-pa/c/', chunks = () => fs.readdirSync(dir).map(f => ({ f, d: JSON.parse(fs.readFileSync(dir + f, 'utf8')) as ChunkData }));

/** Every bush of the lists stands in its square of the map, in a size that grows in a yard, and not in a house or a street. */
export function bushesStandInYards() {
  let n = 0; const want = fs.readdirSync('tools/regions').filter(f => f.startsWith('pa-bushes-')).reduce((s, f) => s + JSON.parse(fs.readFileSync('tools/regions/' + f, 'utf8')).bushes.length, 0);
  for (const { f, d } of chunks()) for (const [x, z, h, w, , k, hue] of d.bu ?? []) {
    const at = `${x}, ${z}`; n++; ok(`${Math.floor(x / 128)}_${Math.floor(z / 128)}.json` === f, 'a bush in the wrong square ' + at); ok(h >= .25 && h <= (k === 2 ? 9.1 : 5.6) && w >= .25 && w <= 14, `a bush of ${h} by ${w} m at ${at}`); ok(k >= 0 && k <= 5 && /^#[0-9a-f]{6}$/.test(hue), 'an odd bush at ' + at);
    ok(!d.b?.some(b => b.s !== 'canopy' && inPoly(x, z, b.p)), 'a bush in a house at ' + at);
    for (const r of d.r ?? []) if (!r.x && r.w > 4) for (let i = 0; i + 3 < r.p.length; i += 2) { const a = r.p[i + 2] - r.p[i], c = r.p[i + 3] - r.p[i + 1], t = Math.min(1, Math.max(0, ((x - r.p[i]) * a + (z - r.p[i + 1]) * c) / (a * a + c * c || 1))); ok(Math.hypot(x - r.p[i] - a * t, z - r.p[i + 1] - c * t) > r.w / 2 - .1, 'a bush in the street at ' + at); }
  }
  ok(n === want && n > 2500, `${n} bushes on the map, ${want} on the lists`); return `${n} bushes`;
}
/** The shrubs measured from the air are gone where a photo shows the same plant. */
export function noneTwice() {
  const q = fs.readFileSync('public/data-pa/garden.bin'), b = unpack(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) as ArrayBuffer, 1); let n = 0;
  for (const { d } of chunks()) for (const [x, z] of d.bu ?? []) { const i = Math.floor(x) - b.x0, j = Math.floor(z) - b.z0; if (i >= 0 && j >= 0 && i < b.w && j < b.h && b.v[j * b.w + i] && Math.hypot(b.x0 + i + .5 - x, b.z0 + j + .5 - z) < .5) n++; } ok(!n, `${n} bushes stand there twice`);
}
/** A wide bush is several side by side that fill its width, a hedge has no gaps, and one that sheds its leaves is twigs in winter only. */
export function wideOnesAreFilled() {
  const go = (b: Bush, k: number, winter = false) => { const a = planted([b], k, () => 10, winter), o: number[][] = []; for (let i = 0; i < a.length; i += 8) o.push(a.slice(i, i + 8)); return o; };
  const hedge = go([0, 0, 2.6, 8, 0, BUSH.hedge, '#46543a'], BUSH.hedge), row = [...new Set(hedge.map(q => q[0]))].sort((a, b) => a - b), s = hedge[0][4]; ok(hedge.length === row.length * 2, 'a high hedge is not two rows'); for (let i = 1; i < row.length; i++) ok(row[i] - row[i - 1] <= s + .001, 'a gap in the hedge');
  ok(Math.abs(row[0] - s / 2 + 4) < .02 && Math.abs(row[row.length - 1] + s / 2 - 4) < .02, 'the hedge is not as long as it should be'); ok(go([0, 0, 1, 1, 0, BUSH.grown, '#46543a'], BUSH.grown).length === 1, 'a small bush is more than one');
  const bare: Bush = [0, 0, 1, 1, 0, BUSH.grown, '#46543a', 1]; ok(go(bare, BUSH.grown).length === 1 && !go(bare, BUSH.twigs).length, 'bare in summer'); ok(go(bare, BUSH.twigs, true).length === 1 && !go(bare, BUSH.grown, true).length, 'leaves in winter');
}
