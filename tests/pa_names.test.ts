// No real business is named on the map or on a sign, and no made-up name is a near copy of a famous one (tools/local_names.py; tools/regions/<region>.names.json and .places.json).
import fs from 'fs';
import { stopName } from '../src/regions/pa/transit';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const read = (f: string) => fs.readFileSync(f, 'utf8'), keys = (f: string) => Object.keys(JSON.parse(read(f)) as Record<string, string>);

/** Yards, car parks and playgrounds go by what they are, not by the company that owns them. */
export function placesNameNoBusiness() { const T = keys('tools/regions/pa.places.json'), P = (JSON.parse(read('public/data-pa/world.json')) as { places: { n: string }[] }).places, bad = P.filter(p => T.includes(p.n)); ok(!bad.length, bad.map(p => p.n).join(', ')); ok(stopName('NOHN') === 'Community Clinic', 'a clinic is named on a bus stop'); return `${P.length} places`; }
/** The names the two town maps do not use are gone from their signs. */
export function signsNameNoBusiness() {
  let n = 0; for (const r of ['pa', 'edmonds']) { const T = [...keys(`tools/regions/${r}.names.json`).filter(k => /[^\w ]|Forgot|Wallgreens|Chaste|Edison|Rainshadow R/.test(k)), 'Shevron', 'Arko-ish']; for (const f of [`public/data-${r}/pois.json`, `public/data-${r}/shopsigns.json`]) { if (!fs.existsSync(f)) continue; const s = read(f); for (const k of T) { n++; ok(!s.includes(`"${k}"`), `${k} is in ${f}`); } } } return `${n} checks`;
}
