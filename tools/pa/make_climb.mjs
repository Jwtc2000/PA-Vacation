// Writes src/pa/climb.ts: how high the ground really is along the way from City Pier to the top of Hurricane Ridge Road, for the title screen's line.
// Run from the repository root after the map or the ridge road changes: node tools/pa/make_climb.mjs
import fs from 'node:fs'; import { createServer } from 'vite'; import { readGrid } from '../../server/grid.js';
const N = 72, O = 'public/data-pa/', J = f => JSON.parse(fs.readFileSync(O + f, 'utf8')), B = f => readGrid(fs.readFileSync(O + f));
const s = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { Terrain } = await s.ssrLoadModule('/src/world/types.ts'), { Patch } = await s.ssrLoadModule('/src/regions/pa/ridge.ts');
const M = J('world.json'), T = new Terrain(M, B('terrain.bin'), B('outer.bin'), { at: () => 0 }, new Patch(M.ridge, B('ridge.bin'))), W = J('roads_wide.json'), E = W.e.slice(W.ridge.e, W.ridge.to);
// The two long roads that make the climb, lowest end first: from town to Heart O' the Hills, then on to the top lot.
const long = E.filter(e => e[3] > 5000).map(e => { const p = []; for (let i = 0; i < e[2].length; i += 2) p.push([e[2][i], e[2][i + 1]]); return p[0][1] > p.at(-1)[1] ? p.reverse() : p; }).sort((a, b) => a[0][1] - b[0][1]);
const way = [[128, -190], [250, 700], [401, 2235], ...long.flat()], D = [0]; for (let i = 1; i < way.length; i++) D.push(D[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
const at = d => { let i = 1; while (i < D.length - 1 && D[i] < d) i++; const k = (d - D[i - 1]) / (D[i] - D[i - 1] || 1); return T.at(way[i - 1][0] + (way[i][0] - way[i - 1][0]) * k, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * k) - M.lake; };
// up to the highest point of the road
let top = 0, end = 0; for (let d = 0; d < D.at(-1); d += 25) { const y = at(d); if (y > top) { top = y; end = d; } }
const H = Array.from({ length: N }, (_, i) => Math.max(0, Math.round(at(end * i / (N - 1))))); H[0] = 0; await s.close();
fs.writeFileSync('src/pa/climb.ts', `/** Metres above the sea along the way from City Pier to the top of Hurricane Ridge Road, ${(end / 1609.34).toFixed(1)} miles, at ${N} even steps. Measured from the game's own ground. Written by tools/pa/make_climb.mjs. */\nexport const CLIMB = [${H.join(', ')}];\n`);
console.log((end / 1000).toFixed(1), 'km', top.toFixed(0), 'm', H.join(' '));
