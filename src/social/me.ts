/** What this browser remembers about its player for online play: the answer to the age question, whether online play is offered where they are, which rules they agreed to,
 *  and a random secret by which the server knows friends and blocks again. */
import { RULES } from '../../server/rules.js';
const AGE = 'uwsim.age', PLACE = 'uwsim.place', AGREED = 'uwsim.rules', QUARTER = 90 * 86400000, KEY = 'uwsim.me', YEAR = 365 * 86400000;
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked: lasts for this page */ } };
let age = '', key = '', spot = '', deal = '';

/** Full years between a birth date and now. m is 1 to 12. */
export function years(y: number, m: number, d: number, now = new Date()) { const n = now.getFullYear() - y; return now.getMonth() + 1 < m || now.getMonth() + 1 === m && now.getDate() < d ? n - 1 : n; }
/** A real date that somebody alive could have been born on. */
export function real(y: number, m: number, d: number, now = new Date()) { const t = new Date(y, m - 1, d); return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d && t <= now && now.getFullYear() - y <= 120; }

/** 'yes', 'no', or '' when it was never asked. A no is kept for a year, so going back and answering again does not help. The date itself is never kept or sent. */
export function answer(now = Date.now()): '' | 'yes' | 'no' { const v = age || get(AGE) || ''; if (v === 'yes') return 'yes'; const t = +(/^no:(\d+)$/.exec(v)?.[1] ?? NaN); return now - t < YEAR ? 'no' : ''; }
export function setAnswer(yes: boolean, now = Date.now()) { age = yes ? 'yes' : `no:${now}`; put(AGE, age); }

/** The states where online play is not offered: from 2027 they ask more of a game with chat than this one can do (docs/pa/HOSTING.md). */
export const NOT_HERE = ['Louisiana', 'New York'];
/** What the place question offers, in order. The last one is anywhere else. */
export const STATES = 'Alabama,Alaska,American Samoa,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,District of Columbia,Florida,Georgia,Guam,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Northern Mariana Islands,Ohio,Oklahoma,Oregon,Pennsylvania,Puerto Rico,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,U.S. Virgin Islands,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming'.split(','), ABROAD = 'Outside the United States';
export const offered = (state: string) => STATES.includes(state) && !NOT_HERE.includes(state);
/** 'yes', 'no', or '' when it is time to ask. People move, so either answer lasts about three months. The state itself is never kept or sent. */
export function place(now = Date.now()): '' | 'yes' | 'no' { const m = /^(yes|no):(\d+)$/.exec(spot || get(PLACE) || ''); return m && now - +m[2] < QUARTER ? m[1] as 'yes' | 'no' : ''; }
export function setPlace(yes: boolean, now = Date.now()) { spot = `${yes ? 'yes' : 'no'}:${now}`; put(PLACE, spot); }
/** The date of the rules this player agreed to, or ''. */
export function agreed() { return deal || get(AGREED) || ''; }
export function agree() { deal = RULES; put(AGREED, deal); }
/** Whether online play is open to this player: no to either question closes it. '' while something is still to be asked. */
export function open(): '' | 'yes' | 'no' { const a = answer(), p = place(); return a === 'no' || p === 'no' ? 'no' : a && p && agreed() === RULES ? 'yes' : ''; }

/** This browser's secret, made the first time it is needed. Only the server ever sees it. */
export function secret() { key ||= get(KEY) ?? ''; if (!/^[A-Za-z0-9_-]{32}$/.test(key)) { key = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[b & 63]).join(''); put(KEY, key); } return key; }
