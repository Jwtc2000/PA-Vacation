// What the browser tells about a new player's first steps (src/net/counts.ts), and the letter about a problem (src/ui/problem.ts).
import { STEPS } from '../server/steps.js';
import { declined, fresh, played, toured } from '../src/net/counts';
import { At } from '../src/regions/pa/guide';
import { details, letter } from '../src/ui/problem';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
/** The tour's stages as the guide numbers them give the steps in order. */
export function theTourIsFollowed() { const T = [At.Meet, At.Walk, At.Job, At.Deliver, At.Ride, At.Pier, At.Done].map(toured); T.forEach((L, i) => ok(L.length === i, `${i}: ${L}`)); ok(T[6].join() === 'met,walk,job,ride,pier,done', `${T[6]}`); ok(toured(At.Off).join() === 'met,off' && !toured(At.New).length, 'turned down'); for (const k of [...T[6], ...played(999), 'off']) ok(k in STEPS, k); }
export function eachIsToldOnce() { ok(fresh(['open'], ['open', 'play']).join() === 'play' && !fresh(['open', 'play'], ['open', 'play']).length, 'again'); ok(!played(4).length && played(5).join() === 'm5' && played(120).length === 3, 'minutes'); }
/** A browser that asks not to be tracked is left alone. */
export function signalsCount() { ok(declined({ globalPrivacyControl: true }) && declined({ doNotTrack: '1' }) && !declined({}) && !declined({ doNotTrack: '0' }) && !declined({ doNotTrack: null }), 'signal'); }
/** The letter opens with its details in it, whatever they hold, and fits in what mail programs take. */
export function theLetterHolds() { const t = details({ map: 'Port Angeles', x: 1.23, z: -4.56, riding: 'car', online: false, screen: '1 × 2', quality: 'high', card: 'A & B "x"?#', browser: 'Mozilla/5.0 '.repeat(12), build: 'abc' }), u = new URL(letter(t)); ok(u.protocol === 'mailto:' && u.pathname.includes('@') && u.searchParams.get('body')!.endsWith(t), 'lost on the way'); ok(letter(t).length < 1900, 'too long'); ok(/at 1, -5/.test(t), t); }
