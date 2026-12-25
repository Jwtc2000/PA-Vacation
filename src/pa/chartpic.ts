/** Gives the map pictures the colours of a sailing chart: buff land, pale sea, white streets. The map tools go on writing them in the original's colours, which several of them look for
 *  (tools/carve_water.py, tools/pa/shore_floor.py), so the pictures in public/ stay as they are and change on the way out: once in a build, and as they are asked for by the dev server. */
import fs from 'node:fs'; import path from 'node:path';
import type { Plugin } from 'vite';
/** The original's colour, and ours for it. What lies between goes between. */
export const CHART: [number[], number[]][] = [[[132, 176, 213], [168, 209, 212]], [[124, 180, 212], [157, 202, 207]], [[236, 236, 228], [243, 236, 214]], [[252, 252, 252], [255, 255, 252]], [[236, 228, 228], [235, 224, 197]], [[212, 204, 200], [214, 199, 163]], [[204, 204, 196], [205, 189, 152]],
  [[188, 212, 180], [213, 221, 184]], [[164, 196, 148], [189, 206, 163]], [[148, 188, 132], [172, 196, 152]], [[132, 164, 116], [150, 180, 136]], [[116, 148, 108], [131, 163, 124]], [[196, 196, 188], [202, 192, 165]], [[90, 90, 90], [70, 88, 92]], [[0, 0, 0], [11, 37, 48]]];
const N = 32; let table: Uint8Array | undefined;
/** Every colour in steps of 8, worked out once: a blend of the pairs above, the nearest counting most. */
export const lut = () => { if (table) return table; const T = table = new Uint8Array(N ** 3 * 3); for (let i = 0; i < N ** 3; i++) { const c = [i >> 10, i >> 5 & 31, i & 31].map(v => v * 8 + 4), o = [0, 0, 0]; let s = 0; for (const [a, b] of CHART) { const d = (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 + (a[2] - c[2]) ** 2, w = 1 / (d + 30) ** 2; s += w; for (let j = 0; j < 3; j++) o[j] += w * (b[j] + (c[j] - a[j]) * .35); } for (let j = 0; j < 3; j++) T[i * 3 + j] = Math.max(0, Math.min(255, o[j] / s)); } return T; };
export async function chart(file: string): Promise<Buffer> {
  const sharp = (await import('sharp')).default, { data: d, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }), T = lut();
  for (let i = 0; i < d.length; i += 3) { const k = ((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3) * 3; d[i] = T[k]; d[i + 1] = T[k + 1]; d[i + 2] = T[k + 2]; } return sharp(d, { raw: { width: info.width, height: info.height, channels: 3 } }).jpeg({ quality: 86 }).toBuffer();
}
const IS = /(data-\w+)\/(map|map_city)\.jpg/, made = new Map<string, Promise<Buffer>>();
export const chartPlugin: Plugin = { name: 'chart',
  configureServer(s) { s.middlewares.use((q, r, next) => { const m = IS.exec(q.url ?? ''), f = m && path.join('public', m[1], m[2] + '.jpg'); if (!f || !fs.existsSync(f)) { next(); return; } const key = f + fs.statSync(f).mtimeMs; if (!made.has(key)) made.set(key, chart(f)); made.get(key)!.then(b => { r.setHeader('Content-Type', 'image/jpeg'); r.end(b); }, next); }); },
  async writeBundle(o) { for (const d of fs.readdirSync(o.dir!).filter(d => d.startsWith('data-'))) for (const n of ['map.jpg', 'map_city.jpg']) { const f = path.join(o.dir!, d, n); if (fs.existsSync(f)) fs.writeFileSync(f, await chart(f)); } } };
