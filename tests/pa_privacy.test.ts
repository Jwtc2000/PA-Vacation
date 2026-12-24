/** The privacy notice says what the game really does: its numbers and names come from the code, and players can find it. */
import fs from 'fs';
import { KEEP } from '../server/store.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, read = (f: string) => fs.readFileSync(f, 'utf8');
const words = read('public/privacy.html').replace(/<style>.*?<\/style>/s, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '), num = (f: string, r: RegExp) => { const m = read(f).match(r); ok(!!m, `${f} no longer says ${r}`); return +m![1]; };
export function itsNumbersAreTheGames() {
  const lines = num('server/social.js', /LINES = (\d+)/), kept = num('hosting/backup.sh', /keep=\D*?(\d+)/), sql = num('supabase/migrations/20261224210000_report_age.sql', /interval '(\d+) days'/);
  const shut = num('server/config.js', /shutMs: int\(process\.env\.SHUT_MS, (\d+) \* 3600000\)/);
  ok(num('supabase/migrations/20261225000000_books.sql', /pa_book_tidy.*?interval '(\d+) days'/) === 365 && words.includes('12 months'), 'guests are kept for another time than the notice says');
  ok(sql === KEEP.days, `the database keeps reports ${sql} days and the files ${KEEP.days}`);
  for (const t of [`Reports: ${KEEP.days} days`, `until they are ${KEEP.days} days old`, `Backups: ${kept} days`, `within ${kept} days`, `last ${lines} lines`, `last ${lines} chat lines`, `shut out for ${shut} hours`]) ok(words.includes(t), `the notice does not say "${t}"`);
  return `${KEEP.days} days, ${kept} days, ${lines} lines`;
}
/** Everyone the browser talks to by itself is named, and no one new has been added without a word here. */
export function itNamesWhoElseHears() {
  const hosts: Record<string, string> = { 'api.weather.gov': 'National Weather Service', 'api.open-meteo.com': 'Open-Meteo' }, src = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.ts'));
  const seen = new Set(src.flatMap(f => read(`src/${f}`).match(/https:\/\/api\.[a-z.-]+/g) ?? []).map(u => u.slice(8)));
  for (const s of seen) ok(!!hosts[s] && words.includes(hosts[s]), `${s} is not in the notice`); for (const t of ['Google', 'Discord', 'Supabase', 'Voice chat', 'under 18']) ok(words.includes(t), `the notice leaves out ${t}`); return [...seen].join(', ');
}
export function playersCanFindIt() { for (const f of ['src/pa/title.ts', 'src/account/panel.ts', 'src/settings/pages.ts']) ok(read(f).includes("'privacy.html'"), `${f} has no way to the notice`); return 'title, account and settings'; }
