/** Tells our own server, once ever for each browser, that a new player got as far as a step in server/steps.js, so that the owner can see where people stop. Only the step's name goes out; what was already told is remembered here, in this browser.
 *  Nothing is sent when the player switched it off in Settings, or when the browser asks sites not to track (Global Privacy Control or Do Not Track). */
import type { STEPS } from '../../server/steps.js';
import { G } from '../core/ctx';
import { REGION } from '../core/region';

export type Step = keyof typeof STEPS; interface Told { off?: boolean; min: number; did: Step[] } const KEY = 'pa-steps';
const read = (): Told => { try { const o = JSON.parse(localStorage.getItem(KEY) ?? '') as Partial<Told>; return { off: o.off === true, min: Number.isFinite(o.min) ? o.min! : 0, did: Array.isArray(o.did) ? o.did : [] }; } catch { return { min: 0, did: [] }; } };
const write = (t: Told) => { try { localStorage.setItem(KEY, JSON.stringify(t)); return true; } catch { return false; } };
/** The browser asks every site to leave its user alone. */
export const declined = (n: { globalPrivacyControl?: boolean; doNotTrack?: string | null } = navigator as never) => n.globalPrivacyControl === true || n.doNotTrack === '1';
export const counting = () => !read().off && !declined();
export function setCounting(on: boolean) { write({ ...read(), off: !on }); }
/** Steps of Dot's tour that were passed, from where it stands (`At` in src/regions/pa/guide.ts). */
export function toured(at: number): Step[] { const L: Step[] = []; if (at >= 2) L.push('met'); if (at === 8) L.push('off'); else { if (at >= 3) L.push('walk'); if (at >= 4) L.push('job'); if (at >= 5) L.push('ride'); if (at >= 6) L.push('pier'); if (at === 7) L.push('done'); } return L; }
export const played = (min: number): Step[] => [...min >= 5 ? ['m5' as const] : [], ...min >= 30 ? ['m30' as const] : [], ...min >= 120 ? ['m120' as const] : []];
/** Which of the steps reached are still to be told. */
export const fresh = (did: Step[], reached: Step[]) => reached.filter(s => !did.includes(s));
/** Looks every few seconds at how far the player is. Called once, when the page opens. */
export function startCounting() {
  if (REGION.uw || import.meta.env.DEV) return; const EVERY = 5000; let ms = 0;
  const look = () => {
    if (!counting()) return; const t = read(), R: Step[] = ['open']; if (G.playing) { R.push('play'); if (!document.hidden) ms += EVERY; if (ms >= 60000) { ms -= 60000; t.min++; write(t); } if (REGION.id === 'pa') R.push(...toured(G.s.stats.guide ?? 0)); if (G.net.on) R.push('online'); } R.push(...played(t.min));
    const L = fresh(t.did, R); if (!L.length || !write({ ...t, did: [...t.did, ...L] })) return; /* a browser that cannot remember it would tell it again every time */ for (const step of L) void fetch('count', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ step }), keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => { });
  }; look(); setInterval(look, EVERY);
}
