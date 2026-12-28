// The phone outside the campus: folders, search and notifications (src/pa/phone/).
import { ABOUT, DOCK, FOLDERS, find, folders, score } from '../src/pa/phone/folders';
import { MOST, notices, since } from '../src/pa/phone/notices';
import { hint } from '../src/controls/pad';
import { APPS } from '../src/ui/phone';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const some = (...k: string[]) => Object.fromEntries(k.map(q => [q, APPS.set])) as typeof APPS;

/** Every app is in the dock or in one folder, never in two places, and has a line that says what it is for. */
export function everyAppHasOnePlace() {
  const all = [...DOCK, ...FOLDERS.flatMap(f => f.apps)]; ok(new Set(all).size === all.length, 'an app is in two places');
  for (const k of [...Object.keys(APPS).filter(k => k !== 'ss' /* taken away in campus.ts */), 'today', 'gigs', 'guide', 'cards', 'trade']) { ok(all.includes(k), `${k} has no place`); ok(!!ABOUT[k]?.[0], `${k} says nothing`); }
}
/** An app added later still shows up, one that was taken away does not, and an empty folder is left out. */
export function foldersFollowTheApps() {
  const F = folders(some('maps', 'today', 'wallet', 'brandnew')); ok(F.map(f => f.id).join() === 'do,me', F.map(f => f.id).join()); ok(F[0].apps.join() === 'today,brandnew', F[0].apps.join()); ok(!F.some(f => f.apps.includes('maps')), 'a dock app is in a folder too');
}
/** The start of a name comes first, other words find an app, and accents, apostrophes and case don't matter. */
export function searchFindsIt() {
  const L = Object.keys(ABOUT).map(k => ({ n: APPS[k]?.n ?? k, also: ABOUT[k][1], k })), top = (q: string) => find(q, L)[0]?.k;
  ok(top('pizza') === 'gigs', `pizza: ${top('pizza')}`); ok(top('taxi') === 'uber', 'taxi'); ok(top('MUSIC') === 'howl', 'music'); ok(top('skills') === 'today', 'skills'); ok(top('garage') === 'garage', 'garage'); ok(top('tide pool') === 'guide', 'two words'); ok(!find('zzz', L).length && !find('  ', L).length, 'found nothing');
  ok(score('pete', 'Pete’s Pier') === 5 && score('petes', 'Pete’s Pier') === 5 && score('cafe', 'Café Rain') === 5, 'marks matter'); ok(score('pier', 'City Pier') > score('pier', 'Oona', 'pier') && score('ity', 'City Pier') === 1, 'order');
}
/** A message with a heading is kept once, controls and warnings are not, only so many stay, and reading one clears the count. */
export function noticesAreKept() {
  notices.clear(); let told = 0; notices.changed = () => told++; notices.hear('Bought: hat'); notices.hear('Hold E', 'Race'); notices.hear('An officer saw that.', '★★☆', 'warn'); ok(!notices.list.length, 'kept what only passes');
  notices.hear('Walk a mile', 'New today'); notices.hear('Walk a mile', 'New today'); ok(notices.fresh === 1 && notices.list[0].app === 'today' && told === 1, 'twice, or no app'); notices.banner('Pizza delivery', 'Three stops'); notices.banner('Level 4', 'Keep going'); ok(notices.fresh === 2 && notices.list[0].app === 'wallet', 'levels');
  for (let i = 0; i < 60; i++) notices.hear(`${i}`, 'Found'); ok(notices.list.length === MOST, 'grows for ever'); notices.read(notices.list[0]); ok(notices.fresh === MOST - 1, 'one read'); notices.read(); ok(!notices.fresh, 'still new'); notices.clear(); notices.changed = undefined;
  ok(since(0, 30e3) === 'Just now' && since(0, 5 * 60e3) === '5 min ago' && since(0, 3 * 3600e3) === '3 h ago', 'times');
}
/** The controller's line of help names the buttons for tabs and pages only where there are some. */
export function padHelpFits() { ok(!/LB|LT/.test(hint('phone', false)), 'no tabs'); ok(/LB and RB: tabs/.test(hint('phone', true)) && /LT and RT: pages/.test(hint('phone', false, true)), 'help'); }
