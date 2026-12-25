// The original's typefaces are out of the game's screens (src/pa/lettering.ts, src/pa/recolor.ts).
import fs from 'node:fs'; import path from 'node:path';
import { letter } from '../src/pa/lettering';
export function onlyOurFaces() {
  let n = 0; const walk = (d: string) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.(ts|css)$/.test(p) && !/lettering\.ts$/.test(p)) { const s = letter(fs.readFileSync(p, 'utf8'), p); if (/Figtree|figtree/.test(s)) throw new Error(`${p} still names the original's font`); if (/\.ts$/.test(p) && !/pa\/brands\.ts$/.test(p) && /Bricolage Grotesque Variable/.test(s)) throw new Error(`${p} still draws with the original's heading font`); n++; } } };
  walk('src'); if (!fs.existsSync('node_modules/@fontsource-variable/overpass/wght.css')) throw new Error('Overpass is not installed'); return `${n} files`;
}
