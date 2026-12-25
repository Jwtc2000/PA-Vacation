// Our own screens: the chart colours and pins of the maps, and the styles that hang on names in the original's markup.
import fs from 'fs';
import { look } from '../src/pa/chart';
import { CHART, lut } from '../src/pa/chartpic';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const read = (f: string) => fs.readFileSync(f, 'utf8');

/** The original's map colours come out as ours, and water stays water: bluer than it is red. */
export function mapsAreCharts() {
  const T = lut(), at = (c: number[]) => { const k = ((c[0] >> 3) << 10 | (c[1] >> 3) << 5 | c[2] >> 3) * 3; return [T[k], T[k + 1], T[k + 2]]; };
  for (const [a, b] of CHART) { const o = at(a); ok(o.every((v, i) => Math.abs(v - b[i]) <= 14), `${a} became ${o}, not ${b}`); }
  const sea = at(CHART[0][0]), land = at([236, 236, 228]); ok(sea[2] > sea[0] + 25 && land[0] > land[2], 'land and sea look alike');
}
/** Pins say what a place is. */
export function pinsTellPlacesApart() {
  const is = (n: string, g: string, c?: string) => ok(look({ x: 0, z: 0, n, c })[0] === g, `${n}: ${look({ x: 0, z: 0, n, c })[0]}`);
  is('Boat to borrow', 'boat'); is('Crab pot', 'crab'); is('Fishing spot', 'fish'); is('Home', 'home'); is('A place with no kind', 'eye'); is('Something new', 'box', '#123456');
}
/** The names screens.css styles are still in the original's code. An update that renames one would quietly undo a screen. */
export function stylesStillHaveTheirMarkup() {
  const css = read('src/pa/screens.css').replace(/\/\*.*?\*\//gs, ''), src = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(f => /\.(ts|css)$/.test(f) && !f.endsWith('screens.css')).map(f => read('src/' + f)).join('\n');
  const names = new Set([...css.matchAll(/\.([a-z][\w-]*)/gi)].map(m => m[1])), lost = [...names].filter(n => !new RegExp(`\\b${n}\\b`).test(src)); ok(!lost.length, 'nothing is called ' + lost.join(', ')); ok(/dataset\.kind/.test(read('src/ui/ui.ts')), 'windows no longer say what they are'); return `${names.size} names`;
}
