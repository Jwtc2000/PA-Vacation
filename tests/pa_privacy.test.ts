/** The privacy notice says what the game really does: its numbers, names and promises come from the code, and players can find it. */
import fs from 'fs';
import { KEEP } from '../server/store.js';
import { RANGE } from '../server/voice.js';
import { BAN, CONTACT, DAY, HOUR, MUTE, RULES, SHUT, SHUT_MOST, SIGN_IN } from '../server/rules.js';
import { NOT_HERE } from '../src/social/me';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, read = (f: string) => fs.readFileSync(f, 'utf8');
const words = read('public/privacy.html').replace(/<style>.*?<\/style>/s, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '), num = (f: string, r: RegExp) => { const m = read(f).match(r); ok(!!m, `${f} no longer says ${r}`); return +m![1]; };
const says = (...L: string[]) => { for (const t of L) ok(words.includes(t), `the notice does not say "${t}"`); };
export function itsNumbersAreTheGames() {
  const lines = num('server/social.js', /LINES = (\d+)/), kept = num('hosting/backup.sh', /keep=\D*?(\d+)/), law = 'supabase/migrations/20261225180000_player_rules.sql', sql = num(law, /pa_reports where at < now\(\) - interval '(\d+) days'/), months = (d: number) => Math.round(d / 30.44), idle = months(num(law, /seen_at < now\(\) - interval '(\d+) days'/)), wiped = months(num(law, /pa_saves s using[^;]*interval '(\d+) days'/)), decided = months(num(law, /pa_log where at < now\(\) - interval '(\d+) days'/)), feet = Math.round(RANGE * 3.281 / 10) * 10, mins = num('src/account/account.ts', /EVERY = (\d+) \* 60000/);
  ok(sql === KEEP.days, `the database keeps reports ${sql} days and the files ${KEEP.days}`); ok(months(KEEP.logDays) === decided, 'the files and the database keep decisions for different times'); says(`not been used for ${idle} months`, `warnings and mutes: ${decided} months`, `saved games for ${wiped} months`, `After ${wiped} months its progress`); ok(mins >= 2 && mins <= 5, `a saved game is copied every ${mins} minutes, which is not "every few"`);
  says(`Reports: ${KEEP.days} days`, `until that is ${KEEP.days} days old`, `not yet ${KEEP.days} days old`, `Backups: ${kept} days`, `leave the backups within ${kept} days`, `last ${lines} lines`, `last ${lines} chat lines`, `within about ${feet} feet`, 'every few minutes');
  return `${KEEP.days} days, ${kept} days, ${lines} lines, ${feet} feet`;
}
/** Everyone the browser talks to by itself is named, and no one new has been added without a word here. */
export function itNamesWhoElseHears() {
  const hosts: Record<string, string> = { 'api.weather.gov': 'National Weather Service', 'api.open-meteo.com': 'Open-Meteo' }, src = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.ts'));
  const seen = new Set(src.flatMap(f => read(`src/${f}`).match(/https:\/\/api\.[a-z.-]+/g) ?? []).map(u => u.slice(8)));
  for (const s of seen) ok(!!hosts[s] && words.includes(hosts[s]), `${s} is not in the notice`); const L = Object.values(SIGN_IN); says(`${L.slice(0, -1).join(', ')} or ${L.at(-1)}`, 'Supabase', 'Voice chat', 'under 18', 'under 13', 'Do Not Track', 'jwtc2k@gmail.com'); return [...seen].join(', ');
}
/** Each of these sentences is true only while the code beside it stays as it is. When one fails, change the notice or the game, not this test alone. */
export function itsPromisesAreKept() {
  const has = (f: string, r: RegExp, t: string) => { ok(r.test(read(f)), `${f} no longer does what the notice says: "${t}"`); says(t); };
  // The notice leaves out what is kept about players without an account, because the game we run lets nobody online without one
  has('hosting/env.example', /^ACCOUNTS_REQUIRED=true$/m, 'Playing with others needs an account');
  has('src/account/panel.ts', /await mayPlay\(ui\)[^\n]*signIn\(p\)/, 'Online play and accounts are only for adults');
  has('server/accounts.js', /why === 'underage'[^\n]*dropSignIn/, 'the sign-in with its email address');
  has('server/accounts.js', /if \(me\.closed\) return a\.status\(403\)/, 'It cannot be deleted from inside the game');
  has('supabase/migrations/20261225180000_player_rules.sql', /pa_forget[\s\S]*?delete from public\.pa_friends where key = k or other = k;[\s\S]*?set by_key = 'gone'/, 'Reports you made about others stay for the rest of their time without saying that they came from you');
  has('supabase/migrations/20261225200000_sign_in_and_addresses.sql', /pa_enter[\s\S]*?perform public\.pa_plain\(p_id\)/, 'our server deletes it from the account service as soon as you connect to it');
  has('server/social.js', /q\.why === 'underage' \|\| q\.why === 'check'\) return 0/, 'never for someone closed as under 18'); has('server/social.js', /since < q\.at/, 'accounts made before the closure still work there'); says(`${SHUT / DAY} days, or up to ${SHUT_MOST / DAY} if we decide so`);
  has('supabase/migrations/20261225220000_undecided_reports.sql', /'underage' and outcome is distinct from 'dismissed'[\s\S]*set codes = null where codes is not null and at < now\(\) - interval '90 days'/, 'We never keep one when the report is about being under 18'); says(`or ${KEEP.days} days after the report at the latest`); has('server/accounts.js', /pa_leaving/, 'the report keeps a code');
  has('server/social.js', /young\(t\)[^\n]*this\.pause\(c, m\)[^\n]*return;/, 'pauses their account until the owner has read it');
  has('src/social/gate.ts', /setPlace\(offered\(s\.value\)\)/, 'Which state it was is not kept and does not leave your device either');
  has('src/account/account.ts', /photos: \[\]/, 'without its photos');
  has('src/settings/pages.ts', /n: 'Time and weather'/, 'under Time and weather');
  has('docs/pa/HOSTING.md', /in a West US region/, 'in the United States');
  has('docs/pa/HOSTING.md', /-mtime \+30 -delete/, "a copy is kept on the owner's own computer for the same time");
  has('server/counts.js', /if \(b\.take\(\)\) counts\.add\(q\.body\?\.step\);/, 'Only the name of the step is sent'); has('server/counts.js', /KEEP_DAYS = 365/, 'We delete these numbers after 12 months'); has('server/counts.js', /slice\(0, 10\)/, 'no time of day');
  has('src/net/counts.ts', /globalPrivacyControl === true \|\| n\.doNotTrack === '1'/, 'it is off by itself when your browser sends a Do Not Track or Global Privacy Control signal'); has('src/net/counts.ts', /JSON\.stringify\(\{ step \}\)/, 'Which steps were already counted is remembered only in your browser'); has('src/settings/pages.ts', /const online[\s\S]*Count my first steps[\s\S]*const acct/, 'You can switch this off in Settings, under Online');
  for (const f of fs.readdirSync('server').filter(f => f.endsWith('.js'))) ok(!/cookie/i.test(read(`server/${f}`)), `server/${f} has to do with cookies, and the notice says the game sets none`); says('The game sets no cookies');
  return 'accounts needed, adults only, underage sign-ins deleted';
}
/** The player rules: their date is the one the game asks players to agree to, and what they say about places and penalties is what the server does. */
export function theRulesMatchTheGame() {
  const t = read('public/terms.html').replace(/<style>.*?<\/style>/s, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' '), say = (...L: string[]) => { for (const q of L) ok(t.includes(q), `the rules do not say "${q}"`); };
  say(`version ${RULES}`, `usually for ${MUTE / HOUR} hours`, `usually ${BAN / DAY} days`, 'under 18 is put out at once', `usually ${SHUT / DAY} days`, CONTACT, 'You are 18 or older', `not from ${[...NOT_HERE].reverse().join(' or ')}`); says(`except in ${[...NOT_HERE].reverse().join(' and ')}`);
  for (const f of ['src/pa/title.ts', 'src/account/panel.ts', 'src/settings/pages.ts', 'src/social/gate.ts']) ok(read(f).includes("'terms.html'"), `${f} has no way to the rules`); return RULES;
}
export function playersCanFindIt() { for (const f of ['src/pa/title.ts', 'src/account/panel.ts', 'src/settings/pages.ts']) ok(read(f).includes("'privacy.html'"), `${f} has no way to the notice`); return 'title, account and settings'; }
