// No real business is named on the map or on a sign, and no made-up name is a near copy of a famous one (tools/local_names.py; tools/regions/<region>.names.json and .places.json).
import fs from 'fs';
import { stopName, type TransitData } from '../src/regions/pa/transit';
import { reword } from '../src/pa/reword';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const read = (f: string) => fs.readFileSync(f, 'utf8'), keys = (f: string) => Object.keys(JSON.parse(read(f)) as Record<string, string>);

/** Yards, car parks and playgrounds go by what they are, not by the company that owns them. */
export function placesNameNoBusiness() { const T = keys('tools/regions/pa.places.json'), P = (JSON.parse(read('public/data-pa/world.json')) as { places: { n: string }[] }).places, bad = P.filter(p => T.includes(p.n)); ok(!bad.length, bad.map(p => p.n).join(', ')); ok(stopName('NOHN') === 'Community Clinic', 'a clinic is named on a bus stop'); return `${P.length} places`; }
/** The names the two town maps do not use are gone from their signs. */
export function signsNameNoBusiness() {
  let n = 0; for (const r of ['pa', 'edmonds']) { const T = [...keys(`tools/regions/${r}.names.json`).filter(k => /[^\w ]|Forgot|Wallgreens|Chaste|Edison|Rainshadow R/.test(k)), 'Shevron', 'Arko-ish']; for (const f of [`public/data-${r}/pois.json`, `public/data-${r}/shopsigns.json`]) { if (!fs.existsSync(f)) continue; const s = read(f); for (const k of T) { n++; ok(!s.includes(`"${k}"`), `${k} is in ${f}`); } } } return `${n} checks`;
}

/** Companies and products that would be easy to write by accident. Words that are also plain English or a place here (shell, target, apple, ford) are left out, so look at those by eye. */
const REAL = /(?<![\w-])(u-?ber|lyft|doordash|airbnb|starbucks|chipotle|mcdonald'?s|burger king|taco bell|domino'?s pizza|checkers pizza|pizza hut|papa murphy'?s|dairy queen|jack in the box|safeway|albertsons|walmart|costco|home depot|lowe'?s|walgreens|rite aid|goodwill|petco|o'?reilly|les schwab|napa auto|7-eleven|circle k|chevron gas|texaco|exxon|instagram|facebook|tiktok|snapchat|spotify|netflix|youtube|toyota|honda|subaru|nissan|mazda|chevrolet|chevy|tesla|volkswagen|kenworth|peterbilt|freightliner|cessna|sikorsky|boeing|greyhound|wells fargo|marriott|hilton|holiday inn|best western|red lion|super 8|budweiser|coors|coca-?cola|pepsi|gatorade|red bull|nintendo|playstation|pok[eé]mon|minecraft|lego|scrabble|nerf|gopro|carhartt|patagonia jacket|adidas|nike|swain'?s|platypus marine|black ball ferry|strait shot|switchback ipa|foghorn lager|boys & girls club)(?![\w-])/i;
/** No real company or product is named on a sign, a bus, the phone or in the words of our own files. */
export function nothingNamesACompany() {
  const bad: string[] = []; let n = 0; const look = (where: string, t: string) => { if (/^[a-z]+$/.test(t)) return; /* a key in the code */ n++; const m = t.replace(/’/g, "'").match(REAL); if (m) bad.push(`${where}: ${m[0]}`); };
  for (const r of ['pa', 'edmonds']) for (const f of ['pois', 'shopsigns', 'world']) { const p = `public/data-${r}/${f}.json`; if (fs.existsSync(p)) for (const m of read(p).matchAll(/"((?:[^"\\]|\\.)*)"/g)) look(p, m[1]); }
  const T = JSON.parse(read('public/data-pa/transit.json')) as TransitData; for (const s of T.stops) look('bus stop', stopName(s[1])); for (const r of T.routes) { look('bus route', r.name); for (const p of r.pats) look('bus', p.sign); }
  // the words in our files, without the comments; reword.ts and stopName's list hold the old words on purpose, and campus.ts names what it switches off
  const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(`${d}/${e.name}`) : /\.ts$/.test(e.name) ? [`${d}/${e.name}`] : []);
  const words = (f: string, s: string) => { for (const m of s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) look(f, m[1] ?? m[2] ?? m[3]); };
  for (const f of [...files('src/pa'), ...files('src/regions')]) if (!/(pa\/(reword|transit)|campus)\.ts$/.test(f)) words(f, read(f));
  for (const f of ['src/ui/phone.ts', 'src/game/econ.data.ts']) words(f, reword(f, read(f)).replace(/^export const FEED\b.*$/m, ''));
  ok(!bad.length, [...new Set(bad)].join('\n')); return `${n} texts`;
}
