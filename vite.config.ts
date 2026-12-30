import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { packGrid, readGrid } from './server/grid.js';
import { REGIONS } from './src/core/region';
import { recolorPlugin } from './src/pa/recolor';
import { letteringPlugin } from './src/pa/lettering';
import { chartPlugin } from './src/pa/chartpic';
import { CAMPUS, OWN, RIDES } from './src/pa/models';
import { rewordPlugin } from './src/pa/reword';
const OUT = process.env.OUT_DIR ?? 'dist';
/** Packs the height grids (server/grid.js), then leaves a .br and a .gz next to every large text, map or model file, so the game server never has to compress while people play. */
const gz: Plugin = { name: 'gz', apply: 'build', async closeBundle() {
  // PA-Vacation: the original's campus map and its news pictures stay in the source, for its tests, and out of the game.
  for (const d of ['data', 'news', 'assets/suzzallo', 'assets/pnw', 'assets/odegaard', 'assets/mccarty', 'assets/loopline', 'assets/loopud', 'assets/loopuw', 'assets/loading' /* the original's loading pictures and logo */]) fs.rmSync(path.join(OUT, d), { recursive: true, force: true });
  // And its textures with a version of ours (src/regions/pa/surfaces.ts).
  { const D = path.join(OUT, 'assets/tex'); for (const f of fs.readdirSync(D)) if (fs.existsSync(path.join(D, 'pa_' + f))) fs.rmSync(path.join(D, f)); }
  // And its four skies (tools/pa/make_skies.py).
  { const D = path.join(OUT, 'assets/sky'); for (const f of fs.readdirSync(D)) if (!f.startsWith('pa_')) fs.rmSync(path.join(D, f)); }
  // So do the original's sounds. Ours take their place (tools/pa/make_ui_sounds.py, make_world_sounds.py and make_sounds.py) or belong to campus things that are switched off here. The steps in snow were always ours (make_snow_sounds.py). Its two songs go too.
  { const D = path.join(OUT, 'assets/snd'), list = path.join(D, 'sounds.json'), all = JSON.parse(fs.readFileSync(list, 'utf8')); for (const [n, q] of Object.entries<{ f: string[] }>(all.s)) if (!['step_snow'].includes(n)) { for (const f of q.f) fs.rmSync(path.join(D, f), { force: true }); delete all.s[n]; } fs.writeFileSync(list, JSON.stringify(all)); for (const f of ['music0.mp3', 'music2.mp3']) fs.rmSync(path.join(D, f), { force: true }); }
  // And its models that ours take the place of (src/pa/models.ts).
  for (const n of [...OWN, ...RIDES]) fs.rmSync(path.join(OUT, 'assets/models/x', n + '.glb'), { force: true });
  // And what only its campus shows.
  for (const f of CAMPUS) fs.rmSync(path.join(OUT, 'assets', f), { recursive: true, force: true });
  // And its people and their clothes: ours are listed in pa_people.json. Of the originals only the eyes, the movements and a cape's cloth are used.
  { const D = path.join(OUT, 'assets/chars'), used = new Set<string>(['chars', 'pa_people', 's_eye', 'c_bob']); JSON.parse(fs.readFileSync(path.join(D, 'pa_people.json'), 'utf8'), (_, v) => { if (typeof v === 'string') for (const k of ['', 's_', 'c_']) used.add(k + v); return v; }); for (const f of fs.readdirSync(D)) if (!f.startsWith('pa_') && !used.has(f.replace(/\.\w+$/, ''))) fs.rmSync(path.join(D, f)); }
  // Every region's map folder (src/core/region.ts). A region whose map was never built is left out.
  const sharp = (await import('sharp')).default; for (const R of REGIONS) { const D = path.join(OUT, R.data); if (!fs.existsSync(path.join(D, 'world.json'))) continue;
  // Aerial photographs: WebP is a third smaller than the JPEG sources. photo_a2 is a half size copy for medium and low quality. Only for a region that loads WebP (Region.webp); the others keep their JPEGs.
  if (R.webp) for (const f of fs.readdirSync(D).filter(f => /^(photo|wsu)_\w+\.jpg$/.test(f))) { const p = path.join(D, f), o = p.replace(/\.jpg$/, ''); await sharp(p).webp({ quality: 75, effort: 6 }).toFile(o + '.webp'); if (f === 'photo_a.jpg') await sharp(p).resize(2048, 2048).webp({ quality: 78, effort: 6 }).toFile(o + '2.webp'); fs.rmSync(p); }
  const m = JSON.parse(fs.readFileSync(path.join(D, 'world.json'), 'utf8')); for (const [f, w] of [['terrain.bin', m.w], ['outer.bin', m.outer.w]] as const) { const p = path.join(D, f); fs.writeFileSync(p, packGrid(readGrid(fs.readFileSync(p)), w)); } if (m.ridge) { /* ground along a road out of town, one tile under another */ const p = path.join(D, 'ridge.bin'); fs.writeFileSync(p, packGrid(readGrid(fs.readFileSync(p)), m.ridge.n)); } }
  if (process.env.QUICK_BUILD) return; // the play test (tests/play) does not wait for the packing, which is most of a build
  const walk = (d: string) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.(js|css|json|bin|wasm|html|glb)$/.test(f.name) && fs.statSync(p).size > 1400) { const a = fs.readFileSync(p), b = zlib.gzipSync(a, { level: 9 }); if (b.length < a.length * .92) { fs.writeFileSync(p + '.gz', b); fs.writeFileSync(p + '.br', zlib.brotliCompressSync(a, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: a.length } })); } } } }; walk(OUT); } };
// npm run server starts multiplayer on port 3000. The dev server passes its traffic on.
export default defineConfig({ base: './', plugins: [recolorPlugin, rewordPlugin, letteringPlugin, chartPlugin, gz], build: { outDir: OUT, target: 'es2022', chunkSizeWarningLimit: 4000 }, worker: { format: 'es' }, server: { port: 5199, strictPort: true, hmr: process.env.NO_HMR ? false : undefined, proxy: { '/socket.io': { target: `http://127.0.0.1:${process.env.GAME_PORT ?? 3000}`, ws: true }, '/api': `http://127.0.0.1:${process.env.GAME_PORT ?? 3000}` } } });
