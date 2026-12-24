/** Today in Port Angeles: three small things to do, the same for everyone, new at midnight there. Each pays; all three earn a stamp, and a card of seven stamps pays a bonus.
 *  The card never runs out and a missed day takes nothing away: it is a reason to come back, not a punishment for staying away. One thing a day can be swapped.
 *  Kept in the save's stats: td:day, td:0 to td:2 (how far), td:done (bits), td:swap (which was swapped, from 1) and td:stamps. */
import { G } from '../../../core/ctx';
import { book } from '../../../net/book';
import { REGION } from '../../../core/region';
import { usd } from '../../../game/econ';
import { btn, h, miles } from '../../../ui/dom';
import { roll, today, type Deed, type Page, type Part } from './life';
import { bar } from './skills';
import { gatherRow } from './gather';
import { guide } from '../guide';

/** One kind of thing to do. sizes: how much is asked for, one of them each day. */
export interface Job { id: string; k: Deed; sizes: number[]; t(n: number): string; /** How a part of it reads. */ part(n: number): string }
const mi = (m: number) => { const q = Math.round(m / 1609.34 * 10) / 10; return `${q} mile${q === 1 ? '' : 's'}`; }, short = (m: number) => (m / 1609.34).toFixed(1);
export const JOBS: Job[] = [
  { id: 'foot', k: 'foot', sizes: [805, 1207, 1609], t: n => `Walk ${mi(n)}`, part: short },
  { id: 'ride', k: 'ride', sizes: [1609, 2414, 3219], t: n => `Ride ${mi(n)} on a board, scooter or bike`, part: short },
  { id: 'drive', k: 'drive', sizes: [3219, 4828, 6437], t: n => `Drive ${mi(n)}`, part: short },
  { id: 'photo', k: 'photo', sizes: [2, 3, 4], t: n => `Take ${n} photos in different spots`, part: n => String(Math.floor(n)) },
  { id: 'fish', k: 'fish', sizes: [2, 3, 4], t: n => `Catch ${n} fish or crabs`, part: n => String(Math.floor(n)) },
  { id: 'wild', k: 'wild', sizes: [2, 3, 4], t: n => `Log ${n} things in the Field Guide`, part: n => String(Math.floor(n)) },
  { id: 'find', k: 'find', sizes: [2, 3, 4], t: n => `Pick up ${n} things on the beach`, part: n => String(Math.floor(n)) },
];
/** What a day is worth. */
export const EACH = { cash: 40, xp: 30 }, STAMPS = 7, CARD = 500;
/** How near counts as having been at a place. */ const THERE = 25;

export interface Errand { t: string; need: number; k?: Deed; part(n: number): string; at?: { x: number; z: number; n: string } }
/** A day's errands: one place to drop by, then the jobs in that day's order. The first three are the day's; the fourth is what a swap gives. */
export function draw(day: number): Errand[] {
  const L: Errand[] = JOBS.map((j, i) => ({ j, r: roll(day, i + 1) })).sort((a, b) => a.r - b.r).map(({ j }, i) => { const n = j.sizes[Math.floor(roll(day, i + 40) * j.sizes.length)]; return { t: j.t(n), need: n, k: j.k, part: j.part }; });
  // the first stop is where everyone starts, so it is never the one asked for
  const S = (REGION.stops ?? []).slice(1); if (S.length) { const at = S[Math.floor(roll(day, 90) * S.length)]; L.splice(Math.floor(roll(day, 91) * 3), 0, { t: `Drop by ${at.n}`, need: 1, at, part: n => String(n) }); }
  return L.slice(0, 4);
}

const st = (k: string) => G.s.stats['td:' + k] ?? 0, put = (k: string, v: number) => { G.s.stats['td:' + k] = v; };
let day = -1, all: Errand[] = [];
export const done = (i: number) => !!(st('done') & 1 << i);
/** The three for today, after any swap. */
export const three = () => { const s = st('swap') - 1; return [0, 1, 2].map(i => i === s ? all[3] : all[i]); };
export const stamps = () => st('stamps');

/** Starts a new day when it is one. */
function turn() {
  const d = today(); if (d === day) return; const was = st('day'); day = d; all = draw(d); if (was === d) return;
  for (const k of ['0', '1', '2', 'done', 'swap']) put(k, 0); put('day', d); G.ui.redial('today'); void book.act({ t: 'today' });
  const L = three().map(e => e.t).join('. ');
  if (!was) { if (!guide.on) /* Dot tells them at the end of the tour */ G.ui.toast(`${L}. The Today app on your phone keeps the list.`, 'note', 'Three things to do today'); }
  else G.ui.toast(`${d - was > 1 ? `Your card still has ${stamps() % STAMPS} of ${STAMPS} stamps. ` : ''}${L}.`, 'note', d - was > 1 ? 'Welcome back' : 'New today');
}
function finish(i: number) {
  put('done', st('done') | 1 << i); const e = three()[i]; put(String(i), e.need); G.snd.ui('found'); G.econ.money(EACH.cash, `Today: ${e.t}`, false); G.econ.xp(EACH.xp, false);
  if (st('done') === 7) {
    put('stamps', stamps() + 1); const n = stamps() % STAMPS || STAMPS; if (n === STAMPS) G.econ.money(CARD, 'A full card of stamps', false);
    G.ui.banner('All done for today', n === STAMPS ? `Your card is full. +${usd(CARD)}` : `Stamp ${n} of ${STAMPS}`);
  } else G.ui.toast(`${e.t}. +${usd(EACH.cash)}`, '', 'Done'); G.ui.redial('today'); void G.game.save();
}
function add(i: number, n: number) { const e = three()[i]; if (done(i)) return; put(String(i), Math.min(e.need, st(String(i)) + n)); if (st(String(i)) >= e.need) finish(i); }
export const canSwap = (i: number) => !done(i) && !st('swap') && !!all[3];
export function swap(i: number) { if (!canSwap(i)) return; put('swap', i + 1); put(String(i), 0); void book.act({ t: 'swap', i }); G.ui.redial('today'); }

let look = 0;
export const daily: Part = {
  did(k, n) { if (day >= 0) three().forEach((e, i) => { if (e.k === k) add(i, n); }); },
  update(dt) { if ((look -= dt) > 0) return; look = 1; turn(); const p = G.player.p; if (!G.game.scene) three().forEach((e, i) => { if (e.at && Math.hypot(e.at.x - p.x, e.at.z - p.z) < THERE && !done(i)) { add(i, 1); void book.act({ t: 'today' }); } }); },
};

export const todayPage: Page = {
  id: 'today', n: 'Today', draw(t, b) {
    const n = stamps() % STAMPS || (stamps() && st('done') === 7 ? STAMPS : 0), row = h('div'); row.style.cssText = 'display:flex;gap:7px;justify-content:center;margin:10px 0 4px;flex:none'; row.role = 'img'; row.ariaLabel = `${n} of ${STAMPS} stamps`;
    for (let i = 0; i < STAMPS; i++) { const s = h('div'); s.style.cssText = `width:32px;height:32px;border-radius:50%;box-sizing:border-box;border:2px ${i < n ? 'solid' : 'dashed'} var(--ac);background:${i < n ? 'var(--ac)' : 'none'}`; row.append(s); } b.append(row);
    b.append(h('p', 'dt', st('done') === 7 ? 'All done. New ones at midnight.' : `Do all three for a stamp. ${STAMPS} stamps pay ${usd(CARD)}.`));
    t.list(b, [...three().map((e, i) => {
      const d = done(i), p = G.player.p, at = e.at, r = t.li(null, e.t, d ? 'Done' : at ? `${miles(Math.hypot(at.x - p.x, at.z - p.z))} away · ${usd(EACH.cash)}` : `${e.part(st(String(i)))} of ${e.part(e.need)} · ${usd(EACH.cash)}`, at && !d ? ['Map', () => { G.game.mark(at.x, at.z, at.n); t.ui.close(); G.ui.toast(`Marked ${at.n}`, 'note'); }] : undefined);
      (r.querySelector('b') as HTMLElement).style.whiteSpace = 'normal'; if (!at) bar(r, d ? 1 : st(String(i)) / e.need); if (canSwap(i)) { const k = btn('Swap', () => { G.snd.ui('click'); swap(i); }, 'pb l'); k.title = 'Trade this for something else, once a day'; r.append(k); } return r;
    }), gatherRow(t)]);
    b.append(h('p', 'pt', 'Your card keeps its stamps. Take a day off whenever you like.'));
  },
};
