/** The Neighbors app: who you have met in town, how well they know you, and where they are right now. */
import { G } from '../../../core/ctx';
import { APPS, Phone } from '../../../ui/phone';
import { h } from '../../../ui/dom';
import type { Tools } from '../life/life';
import { CAST, type Local } from './cast';
import { placeName } from './day';
import { LEVELS, level, met, points } from './know';
import { whereabouts } from './talk';

/** Where somebody not met yet spends the most time in the open. */
export function haunt(p: Local) { const t = new Map<string, number>(); p.wk.forEach((s, i) => { if (s[3] !== 'in') { const n = placeName(p, s); t.set(n, (t.get(n) ?? 0) + (p.wk[i + 1]?.[0] ?? 24) - s[0]); } }); return [...t].sort((a, b) => b[1] - a[1])[0][0]; }
function page(t: Tools, b: HTMLElement) {
  const known = CAST.filter(met).sort((a, c) => points(c) - points(a)), rest = CAST.filter(p => !met(p)), lines = (r: HTMLElement) => { for (const e of r.querySelectorAll<HTMLElement>('.lt b,.lt small')) e.style.whiteSpace = 'normal'; return r; };
  b.append(h('p', 'dt', `${known.length} of ${CAST.length} met. They all have their own day: look for them where they like to be, and they will remember you.`));
  t.list(b, [...known.map(p => { const w = whereabouts(p); return lines(t.li(null, `${p.n} ${'♥'.repeat(level(p))}`, `${p.job}. ${LEVELS[level(p)]}. ${w.t}.`, w.at ? ['Map', () => { G.game.mark(w.at!.x, w.at!.z, p.n); t.ui.close(); G.ui.toast(`Marked ${p.n}`, 'note'); }] : undefined)); }), ...rest.map(p => lines(t.li(null, '? ? ?', `${p.job}. Often at ${haunt(p)}.`)))]);
}
export function folkApp() {
  APPS.folk = { n: 'Neighbors', bg: '#fbf4ea', fg: '#2a2118', ac: '#8a4b2f', i: '<svg viewBox="0 0 58 58" aria-hidden="true"><rect width="58" height="58" fill="#8a4b2f"/><path d="M9 30 29 13l20 17v17H9z" fill="#fbf4ea"/><circle cx="22" cy="32" r="4.500" fill="#8a4b2f"/><circle cx="36" cy="32" r="4.500" fill="#2f8f97"/><path d="M14 47c0-11 16-11 16 0zM28 47c0-11 16-11 16 0z" fill="#8a4b2f"/><path d="M30 47c0-9 14-9 14 0z" fill="#2f8f97"/></svg>' };
  (Phone.prototype as unknown as Record<string, (this: Tools, b: HTMLElement) => void>).a_folk = function (b) { page(this, b); };
}
