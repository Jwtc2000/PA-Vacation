/** The privacy notice says what the game really does: its numbers, names and promises come from the code, and players can find it. */
import fs from 'fs';
import { KEEP } from '../server/store.js';
import { RANGE } from '../server/voice.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, read = (f: string) => fs.readFileSync(f, 'utf8');
const words = read('public/privacy.html').replace(/<style>.*?<\/style>/s, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '), num = (f: string, r: RegExp) => { const m = read(f).match(r); ok(!!m, `${f} no longer says ${r}`); return +m![1]; };
const says = (...L: string[]) => { for (const t of L) ok(words.includes(t), `the notice does not say "${t}"`); };
export function itsNumbersAreTheGames() {
  const lines = num('server/social.js', /LINES = (\d+)/), kept = num('hosting/backup.sh', /keep=\D*?(\d+)/), sql = num('supabase/migrations/20261224210000_report_age.sql', /interval '(\d+) days'/), feet = Math.round(RANGE * 3.281 / 10) * 10, mins = num('src/account/account.ts', /EVERY = (\d+) \* 60000/);
  ok(sql === KEEP.days, `the database keeps reports ${sql} days and the files ${KEEP.days}`); ok(mins >= 2 && mins <= 5, `a saved game is copied every ${mins} minutes, which is not "every few"`);
  says(`Reports: ${KEEP.days} days`, `until they are ${KEEP.days} days old`, `not yet ${KEEP.days} days old`, `Backups: ${kept} days`, `leave the backups within ${kept} days`, `last ${lines} lines`, `last ${lines} chat lines`, `within about ${feet} feet`, 'every few minutes');
  return `${KEEP.days} days, ${kept} days, ${lines} lines, ${feet} feet`;
}
/** Everyone the browser talks to by itself is named, and no one new has been added without a word here. */
export function itNamesWhoElseHears() {
  const hosts: Record<string, string> = { 'api.weather.gov': 'National Weather Service', 'api.open-meteo.com': 'Open-Meteo' }, src = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.ts'));
  const seen = new Set(src.flatMap(f => read(`src/${f}`).match(/https:\/\/api\.[a-z.-]+/g) ?? []).map(u => u.slice(8)));
  for (const s of seen) ok(!!hosts[s] && words.includes(hosts[s]), `${s} is not in the notice`); says('Google', 'Discord', 'Supabase', 'Voice chat', 'under 18', 'under 13', 'Do Not Track', 'jwtc2k@gmail.com'); return [...seen].join(', ');
}
/** Each of these sentences is true only while the code beside it stays as it is. When one fails, change the notice or the game, not this test alone. */
export function itsPromisesAreKept() {
  const has = (f: string, r: RegExp, t: string) => { ok(r.test(read(f)), `${f} no longer does what the notice says: "${t}"`); says(t); };
  // The notice leaves out what is kept about players without an account, because the game we run lets nobody online without one
  has('hosting/env.example', /^ACCOUNTS_REQUIRED=true$/m, 'Playing with others needs an account');
  has('src/account/panel.ts', /await mayPlay\(ui\)[^\n]*signIn\(p\)/, 'Online play and accounts are only for adults');
  has('server/accounts.js', /why === 'underage'[^\n]*dropSignIn/, 'the sign-in with its email address, name and picture');
  has('server/accounts.js', /if \(me\.closed\) return a\.status\(403\)/, 'It cannot be deleted from inside the game');
  has('supabase/migrations/20261225000000_books.sql', /pa_forget[\s\S]*?delete from public\.pa_friends where key = k or other = k;[\s\S]*?delete from public\.pa_reports where by_key = k;/, 'the reports you made are deleted at once');
  has('src/account/account.ts', /photos: \[\]/, 'without its photos');
  has('src/settings/pages.ts', /n: 'Time and weather'/, 'under Time and weather');
  has('docs/pa/HOSTING.md', /in a West US region/, 'in the United States');
  has('docs/pa/HOSTING.md', /-mtime \+30 -delete/, "a copy is kept on the owner's own computer for the same time");
  for (const f of fs.readdirSync('server').filter(f => f.endsWith('.js'))) ok(!/cookie/i.test(read(`server/${f}`)), `server/${f} has to do with cookies, and the notice says the game sets none`); says('The game sets no cookies');
  return 'accounts needed, adults only, underage sign-ins deleted';
}
export function playersCanFindIt() { for (const f of ['src/pa/title.ts', 'src/account/panel.ts', 'src/settings/pages.ts']) ok(read(f).includes("'privacy.html'"), `${f} has no way to the notice`); return 'title, account and settings'; }
