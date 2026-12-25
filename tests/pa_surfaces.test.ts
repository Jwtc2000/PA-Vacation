import fs from 'fs';
import { ground, texName } from '../src/regions/pa/surfaces';
import { propKits } from '../src/world/props';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const NAMES = ['asphalt', 'g_concrete', 'redsq', 'soil', 'grass', 'gravel', 'brick', 'brickold', 'stone', 'concrete', 'stucco', 'siding', 'metal', 'panel', 'shingle', 'gravelroof', 'carpet', 'plaster', 'planks'];

/** Every texture either region asks for is there, with its normal map, and the Port Angeles ones are credited as CC0. */
export function surfaceTexturesExistAndAreCredited() {
  const docs: { use: string; license: string; source: string }[] = JSON.parse(fs.readFileSync('docs/assets.json', 'utf8')), shown = fs.readFileSync('public/assets/credits.json', 'utf8'); let own = 0;
  for (const uw of [true, false]) for (const n of uw ? NAMES : [...NAMES, 'rock']) { const t = texName(n, uw); for (const s of ['', '_n']) ok(fs.existsSync(`public/assets/tex/${t}${s}.webp`), `${t}${s}.webp is missing`); if (!t.startsWith('pa_')) continue; own++; const r = docs.find(d => d.use === 'texture ' + t); ok(!!r && r.license === 'CC0 1.0', `${t} has no CC0 record`); ok(shown.includes(r!.source), `${t} is not on the Credits page`); }
  ok(own === 20, `${own} Port Angeles textures`); return `${own} textures`;
}
/** The campus keeps its own textures and tints. */
export function campusSurfacesAreUntouched() {
  for (const n of NAMES) ok(texName(n, true) === n, n); const c = { asphalt: 'a', concrete: 'b', soil: 'c', gravel: 'd', turf: 'e', grass: 'f', court: 'g', after: '' }; ok(ground(c, true) === c, 'campus tints changed'); ok(ground(c, false) !== c, 'Port Angeles has no tints'); ok(Object.keys(propKits()).includes('bin'), 'props');
}
