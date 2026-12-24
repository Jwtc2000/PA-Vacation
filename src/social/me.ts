/** What this browser remembers about its player for online play: the answer to the age question, and a random secret by which the server knows friends and blocks again. */
const AGE = 'uwsim.age', KEY = 'uwsim.me', YEAR = 365 * 86400000;
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked: lasts for this page */ } };
let age = '', key = '';

/** Full years between a birth date and now. m is 1 to 12. */
export function years(y: number, m: number, d: number, now = new Date()) { const n = now.getFullYear() - y; return now.getMonth() + 1 < m || now.getMonth() + 1 === m && now.getDate() < d ? n - 1 : n; }
/** A real date that somebody alive could have been born on. */
export function real(y: number, m: number, d: number, now = new Date()) { const t = new Date(y, m - 1, d); return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d && t <= now && now.getFullYear() - y <= 120; }

/** 'yes', 'no', or '' when it was never asked. A no is kept for a year, so going back and answering again does not help. The date itself is never kept or sent. */
export function answer(now = Date.now()): '' | 'yes' | 'no' { const v = age || get(AGE) || ''; if (v === 'yes') return 'yes'; const t = +(/^no:(\d+)$/.exec(v)?.[1] ?? NaN); return now - t < YEAR ? 'no' : ''; }
export function setAnswer(yes: boolean, now = Date.now()) { age = yes ? 'yes' : `no:${now}`; put(AGE, age); }

/** This browser's secret, made the first time it is needed. Only the server ever sees it. */
export function secret() { key ||= get(KEY) ?? ''; if (!/^[A-Za-z0-9_-]{32}$/.test(key)) { key = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[b & 63]).join(''); put(KEY, key); } return key; }
