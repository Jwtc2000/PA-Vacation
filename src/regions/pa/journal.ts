/** The Journal: one page on the phone for everything there is to collect in Port Angeles. The first page adds it all up; fish, crabs and birds are kept here, and the rest
 *  opens where it always was. It only reads what the others keep: the heaviest catch of each kind (trade.best), the Field Guide's marks (ng:) and the beach finds (bf:). */
import { G } from '../../core/ctx';
import { APPS, Phone } from '../../ui/phone';
import { h } from '../../ui/dom';
import { page as harbor } from './trade/pier';
import { openAt, type Tools } from './life/life';
import { have as found, KINDS } from './life/finds';
import { bar } from './life/skills';
import { month, WILD } from './nature/birds';
import { HIKES, VIEWS } from './nature/ground';
import { guideAt } from './nature/guide';
import { st } from './nature/log';
import { ANIMALS, best, BIRDS, took } from './nature/photos';
import { CREATURES, have as met } from './nature/pools';
import { times } from './nature/trails';
import { CREW, known } from './nature/whales';
import { got, SIGHTS } from './places';
import { earned, PIECES } from './trade/rooms';
import { T } from './trade/save';
import { ALL, CRABS, FISH, lbs, SPOTS, type Fish } from './trade/sea';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Months in words: runs of them, also over New Year. */
export function spell(L?: number[]) { if (!L || L.length > 11) return 'all year'; const has = (m: number) => L.includes((m + 11) % 12 + 1), out: string[] = []; for (let m = 1; m < 13; m++) if (has(m) && !has(m - 1)) { let e = m; while (has(e + 1)) e++; out.push(e === m ? MONTHS[m - 1] : `${MONTHS[m - 1]} to ${MONTHS[(e - 1) % 12]}`); } return out.join(' and '); }
/** Where and when a kind bites. */
export function hint(f: Fish) { if (CRABS.includes(f)) return 'In a crab pot, from a dock or a boat'; const top = Object.entries(f.at).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => ({ pier: 'City Pier', beach: 'the beaches', hook: 'the Spit', creek: 'the estuary' })[e[0]]); return `Best at ${top.join(' and ')}, ${spell(f.in)}${f.night ? ', after dark' : ''}${f.in || f.night ? '. A stray any time' : ''}`; }

export interface Shelf { id: string; n: string; have: () => number; of: number; /** Which part of which app shows it. */ to: [string, string] }
const KEEP = Object.keys(PIECES).filter(k => PIECES[k].earn), n = <T>(L: readonly T[], f: (q: T) => unknown) => () => L.reduce((a, q) => a + (f(q) ? 1 : 0), 0);
export const SHELVES: Shelf[] = [
  { id: 'fish', n: 'Fish and crabs', have: n(ALL, f => T().best[f.id]), of: ALL.length, to: ['journal', 'fish'] }, { id: 'birds', n: 'Birds', have: n(BIRDS, b => best(b.id)), of: BIRDS.length, to: ['journal', 'birds'] },
  { id: 'animals', n: 'Animals', have: n(ANIMALS, a => best(a.id)), of: ANIMALS.length, to: ['guide', 'photos'] }, { id: 'views', n: 'Views', have: n(VIEWS, took), of: VIEWS.length, to: ['guide', 'photos'] },
  { id: 'pools', n: 'Tide pool creatures', have: n(CREATURES, met), of: CREATURES.length, to: ['guide', 'pools'] }, { id: 'orcas', n: 'Orcas by name', have: n(CREW, c => known(c.k)), of: CREW.length, to: ['guide', 'orcas'] },
  { id: 'finds', n: 'Beach finds', have: n(KINDS, found), of: KINDS.length, to: ['today', 'finds'] }, { id: 'hikes', n: 'Hikes', have: n(HIKES, times), of: HIKES.length, to: ['guide', 'hikes'] },
  { id: 'cards', n: 'Postcards', have: n(SIGHTS, got), of: SIGHTS.length, to: ['cards', ''] }, { id: 'keep', n: 'Keepsakes for your home', have: n(KEEP, k => earned(G.s.stats, k)), of: KEEP.length, to: ['trade', 'home'] },
];
/** What the town calls someone who has filled so much of it, out of a hundred. */
export const RANKS: [number, string][] = [[0, 'Just visiting'], [8, 'Day tripper'], [20, 'Weekender'], [35, 'Regular'], [50, 'Neighbor'], [70, 'Local'], [85, 'Old salt'], [100, 'Strait up from here']];
export const rank = (pc: number) => RANKS.filter(r => pc >= r[0]).pop()![1];
export function tally() { const a = SHELVES.reduce((s, q) => s + q.have(), 0), of = SHELVES.reduce((s, q) => s + q.of, 0); return { a, of, pc: Math.floor(a / of * 100) }; }

const on = (k: string) => { const d = st('on:' + k); return d ? new Date((d + 4) * 864e5).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }) : ''; };
/** The last few things written down, newest first. */
export function latest(max = 3) {
  const name = (k: string) => k.startsWith('f:') ? ALL.find(f => 'f:' + f.id === k)?.n : k.startsWith('v:') ? VIEWS.find(v => 'v:' + v.id === k)?.n : [...ANIMALS, ...BIRDS].find(a => a.id === k)?.n;
  return Object.entries(G.s.stats).flatMap(([k, d]) => { const s = k.startsWith('ng:on:') ? k.slice(6) : '', m = s && name(s); return m ? [{ k: s, n: m, d: +d }] : []; }).reverse().sort((a, b) => b.d - a.d).slice(0, max);
}

const app = { at: '' };
function draw(t: Tools, b: HTMLElement) {
  const wide = (r: HTMLElement) => { for (const e of r.querySelectorAll<HTMLElement>('.lt b,.lt small')) e.style.whiteSpace = 'normal'; return r; }, row = (a: string, s: string, act?: [string, () => void]) => wide(t.li(null, a, s, act)), stars = (k: number) => '★'.repeat(k) + '☆'.repeat(3 - k);
  const map = (x: number, z: number, q: string): [string, () => void] => ['Map', () => { G.game.mark(x, z, q); t.ui.close(); G.ui.toast(`Marked ${q}`, 'note'); }], back = () => row('Back to the Journal', '', ['Back', () => { app.at = ''; t.refresh(); }]);
  const near = (L: [number, number, string][]) => { const p = G.player.p; return L.sort((a, c) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(c[0] - p.x, c[1] - p.z))[0]; };
  if (app.at === 'fish') {
    b.append(h('p', 'dt', `${SHELVES[0].have()} of ${ALL.length} kinds landed. Your heaviest of each is kept here.`));
    t.list(b, [back(), ...[...FISH, ...CRABS].map(f => { const w = T().best[f.id], d = on('f:' + f.id); if (w) return row(`✓ ${f.n}`, `Your best: ${lbs(w)}${d ? `. First landed ${d}` : ''}`); const L = SPOTS.filter(s => f.at[s.w]).map(s => [s.x, s.z, s.n] as [number, number, string]); return row(CRABS.includes(f) ? f.n : f.usd ? f.n : '? ? ?', hint(f), L.length ? map(...near(L)) : undefined); })]);
  } else if (app.at === 'birds') {
    const m = month(); b.append(h('p', 'dt', `${SHELVES[1].have()} of ${BIRDS.length} photographed. Press ${G.input.label('photo')} for the camera, and ${G.input.label('crouch')} to crouch: they let you come much closer.`));
    const L = BIRDS.map(a => { const s = best(a.id), w = WILD.find(q => q.id === a.id), away = w?.in && !w.in.includes(m), d = on(a.id); return { k: s ? 2 : away ? 1 : 0, r: row(`${a.n} ${s ? stars(s) : ''}`, s ? `${a.t}${d ? ` First seen ${d}.` : ''}` : `${a.where}${away ? '. Away now' : ''}`, !s && w && !away ? map(...near(w.sites.map(q => [q[0], q[1], w.n]))) : undefined) }; });
    t.list(b, [back(), ...L.sort((a, c) => a.k - c.k).map(e => e.r)]);
  } else {
    const q = tally(), N = latest(), up = RANKS.find(r => r[0] > q.pc); b.append(h('h2', 'bal', `${q.a} of ${q.of}`), h('p', 'dt', `${rank(q.pc)}${up ? `. ${Math.ceil(up[0] * q.of / 100) - q.a} more for “${up[1]}”` : ''}`)); if (N.length) b.append(h('p', 'pt', `Latest: ${N.map(e => e.n).join(', ')}`));
    t.list(b, SHELVES.map(s => { const k = s.have(); return bar(row(`${k === s.of ? '✓ ' : ''}${s.n}`, `${k} of ${s.of}`, ['Open', () => show(t, s.to)]), k / s.of); }));
  }
}
function show(t: Tools, [a, at]: [string, string]) {
  G.snd.ui('click'); if (a === 'journal') { app.at = at; t.refresh(); return; } if (a === 'guide') guideAt(at); else if (a === 'today') openAt(at); else if (a === 'trade') { harbor.at = 'home'; harbor.sort = 4; }
  (t as unknown as { go(app: string): void }).go(a);
}
/** Adds the app to the phone (src/regions/pa/apps.ts). */
export function journalApp() {
  APPS.journal = { n: 'Journal', bg: '#faf4e6', fg: '#2c2116', ac: '#7a3b2e', i: '<svg viewBox="0 0 58 58" aria-hidden="true"><rect width="58" height="58" fill="#7a3b2e"/><path d="M15 11h25a4 4 0 0 1 4 4v32H19a4 4 0 0 1-4-4z" fill="#faf4e6"/><path d="M15 42a4 4 0 0 1 4-4h25" fill="none" stroke="#7a3b2e" stroke-width="2"/><path d="M32 11h7v13l-3.5-3-3.5 3z" fill="#f0a93a"/><path d="M20 19h8M20 25h8M20 31h18" stroke="#7a3b2e" stroke-width="2.4" stroke-linecap="round"/></svg>' };
  (Phone.prototype as unknown as Record<string, (this: Tools, b: HTMLElement) => void>).a_journal = function (b) { draw(this, b); };
}
