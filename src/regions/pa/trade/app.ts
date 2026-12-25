/** The Harbor app: what you have caught and what it fetches, your shop at the pier, and your home. */
import { G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { usd } from '../../../game/econ';
import { btn, h, miles } from '../../../ui/dom';
import { FIRST, GOODS, LAST, STANDS, TABLES, type GoodId } from '../../../../server/market.js';
import { nowMs, today, type Tools } from '../life/life';
import { when } from './fishing';
import { homes, paid } from './homes';
import { online } from './online';
import { atPier, BUYER, nameOf, page, pier, worth } from './pier';
import { count, DYE_N, DYES, earned, FLOOR_N, FLOORS, HOMES, owns, PIECES, WALL_N, WALLS } from './rooms';
import { T } from './save';
import { FEE, IDS, mood, PULL, rate, shelve, stars, STAY } from './shop';
import { AWNING, AWNING_N, BODY, BODY_N, order, refund, STARS, TOPS, UNDO } from './stand';
import { book } from '../../../net/book';
import { account } from '../../../account/account';
import { ALL, chances, kind, lbs, POT, price, RODS, SPOTS, wanted, potPlace } from './sea';

const TABS: [string, string][] = [['catch', 'Catch'], ['shop', 'Shop'], ['home', 'Home']];
const far = (x: number, z: number) => miles(Math.hypot(x - G.player.p.x, z - G.player.p.z)), clock = (ms: number) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: REGION.live?.tz });
/** A Map button that marks a place and closes the phone. */
const map = (t: Tools, x: number, z: number, n: string): [string, () => void] => ['Map', () => { G.game.mark(x, z, n); t.ui.close(); G.ui.toast(`Marked ${n}`, 'note'); }];
/** A small button at the end of a row, with words for those who can't see it. */
const small = (t: Tools, w: string, say: string, f: () => void, off = false) => { const b = btn(w, () => { G.snd.ui('click'); f(); t.refresh(); }, 'pb l'); b.ariaLabel = b.title = say; b.disabled = off; b.style.cssText = 'min-width:40px;padding-left:0;padding-right:0;margin-left:-3px'; return b; };
const wrap = (r: HTMLElement) => { for (const e of r.querySelectorAll<HTMLElement>('.lt b,.lt small')) e.style.whiteSpace = 'normal'; return r; };

export function harborApp(t: Tools, b: HTMLElement) {
  const at = page.at, bar = h('div', 'two'); for (const [k, n] of TABS) { const e = btn(n, () => { G.snd.ui('click'); page.at = k; t.refresh(); }, 'pb' + (k === at || k === 'shop' && at === 'stand' ? '' : ' l')); e.setAttribute('aria-pressed', String(k === at)); bar.append(e); } b.append(bar); (at === 'shop' ? shopTab : at === 'stand' ? standTab : at === 'home' ? homeTab : catchTab)(t, b);
}

function catchTab(t: Tools, b: HTMLElement) {
  const s = T(), d = today(), w = kind(wanted(d))!, now = nowMs(), F = Object.entries(s.fish), W = when(), li = (a: string, c: string, act?: [string, () => void]) => wrap(t.li(null, a, c, act)); b.append(h('p', 'dt', `${w.n} pays best today: ${usd(price(w.id, d))} a pound.`)); const R: HTMLElement[] = [];
  R.push(li(F.length ? `Your catch: ${usd(Math.round(worth()))}` : 'No catch yet', F.length ? F.map(([id, q]) => `${q.n} ${kind(id)!.n.toLowerCase()}, ${lbs(q.lb)}`).join('. ') + '. Sell it to Oona on City Pier.' : 'Fish at any of the spots below. Rods are free to borrow.', map(t, BUYER[0], BUYER[1], 'Fish buyer, City Pier')));
  for (const o of s.out) { const sea = potPlace(o.at), p = SPOTS.find(q => q.id === o.at) ?? (sea && { n: 'dropped from a boat', x: sea[0], z: sea[1] }); if (!p) continue; const m = Math.floor((now - o.t) / 6e4); R.push(li(`Crab pot, ${p.n}`, m < POT.least ? `Just went in. Give it ${POT.least - m} more min.` : `Down ${m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`}. Ready to haul.`, map(t, p.x, p.z, p.n))); }
  for (const p of [...SPOTS].sort((a, c) => Math.hypot(a.x - G.player.p.x, a.z - G.player.p.z) - Math.hypot(c.x - G.player.p.x, c.z - G.player.p.z))) R.push(li(p.n, `${far(p.x, p.z)} away. Biting now: ${chances(p.w, W, s.rod).filter(q => q[0].usd).sort((a, c) => c[1] - a[1]).slice(0, 3).map(q => q[0].n.toLowerCase()).join(', ')}.`, map(t, p.x, p.z, p.n)));
  R.push(li(RODS[s.rod].n, `${s.rod < RODS.length - 1 ? `Next: ${RODS[s.rod + 1].n.toLowerCase()}, ${usd(RODS[s.rod + 1].usd)}. ` : 'The best there is. '}Crab pots: ${s.pots} of ${POT.own}, ${usd(POT.usd)} each. Both at Pier Supply.`, map(t, TABLES[0][0], TABLES[0][1], 'Pier Supply')));
  const best = ALL.filter(f => s.best[f.id]); R.push(li(`Logbook: ${best.length} of ${ALL.length} kinds`, best.length ? best.map(f => `${f.n} ${lbs(s.best[f.id])}`).join(', ') + '.' : 'Your biggest of each kind goes here.')); t.list(b, R);
}

function shopTab(t: Tools, b: HTMLElement) {
  const s = T(), S = s.shop, open = !!S.open, here = atPier(), d = today(), R: HTMLElement[] = [], stock = (Object.keys(s.store) as GoodId[]).filter(k => IDS.includes(k)), can = !open || here, { kinds: KINDS, most: MOST } = STANDS[S.lvl], more = 1 + PULL * stars(S);
  b.append(h('p', 'dt', open ? `${S.lvl ? 'Open until you close it' : `Open until ${clock(S.open + STAY)}`}. ${S.sold} sold, ${usd(S.took)} taken.${online.on && !online.slot ? ' The market is full, so it sells out of sight.' : ''}` : S.lvl ? 'Closed. Opening costs you nothing.' : `Closed. A table is ${usd(FEE)} for eight hours.`));
  const top = t.li(null, nameOf(S.name), open ? 'Sells while you are away, twice as fast while you stand there' : here ? 'You are at the pier. Fill the table and open up' : `The tables are ${far(TABLES[3][0], TABLES[3][1])} away on City Pier`, open ? ['Close', () => { pier.close(); t.refresh(); }] : here ? ['Open', () => { const no = pier.open(); if (no) G.ui.toast(no, 'note'); else t.ui.close(); }] : map(t, TABLES[3][0], TABLES[3][1], 'Pier market')); R.push(wrap(top));
  const go = (p: string): [string, () => void] => ['See', () => { page.at = p; t.refresh(); }], next = STANDS[S.lvl + 1], o = order(d, S.lvl);
  R.push(wrap(t.li(null, S.lvl ? `Your ${STANDS[S.lvl].n.toLowerCase()}` : 'A cart of your own', S.lvl ? `Colors, regulars, sales book${next ? `, and the ${next.n.toLowerCase()}` : ''}` : `${usd(STANDS[1].usd)} once. No rent, never closes, and it grows`, go('stand'))));
  if (o) { const have = (s.store[o.k] ?? 0) + (S.items.find(q => q.k === o.k)?.n ?? 0), done = S.ord === d; R.push(wrap(t.li(null, done ? 'Big order: done for today' : `Big order: ${o.n} × ${GOODS[o.k].n.toLowerCase()}`, done ? 'There is another one tomorrow' : `Pays ${usd(o.usd)}, today only. You have ${have}. Skipping it costs nothing`, done ? undefined : ['Hand over', () => { pier.deliver(); t.refresh(); }, have < o.n || !here]))); }
  if (S.items.some(q => q.n < MOST && s.store[q.k])) R.push(wrap(t.li(null, 'Fill everything up', can ? 'From the back room' : 'Come to the pier to restock', ['Fill', () => { pier.fill(); t.refresh(); }, !can])));
  if (!open) { const r = t.li(null, 'Name', nameOf(S.name)); r.append(small(t, FIRST[S.name[0]], 'Change the first word', () => { S.name[0] = (S.name[0] + 1) % FIRST.length; }), small(t, LAST[S.name[1]], 'Change the second word', () => { S.name[1] = (S.name[1] + 1) % LAST.length; })); for (const e of r.querySelectorAll('button')) e.style.padding = '0 10px'; (r.querySelector('small') as HTMLElement).textContent = 'Pick two words'; R.push(r); }
  const price = (k: GoodId, by: number) => { const q = S.items.find(e => e.k === k); if (q) q.p = Math.max(1, Math.min(GOODS[k].f * 3, q.p + by)); online.touch(); };
  for (const q of S.items) { const left = s.store[q.k] ?? 0, g = GOODS[q.k], r = t.li(null, `${g.n} · ${usd(q.p)}`, `${q.n} out, ${left} in back. ${mood(q.k, q.p)}${q.n ? `, about ${Math.max(1, Math.round(rate(q.k, q.p, d) * more * 60))} an hour` : ''}`); r.append(small(t, '−', `Lower the price of ${g.n}`, () => price(q.k, -1), q.p <= 1), small(t, '+', `Raise the price of ${g.n}`, () => price(q.k, 1), q.p >= g.f * 3), can && (left && q.n < MOST) ? small(t, 'Fill', `Put more ${g.n} out`, () => { shelve(S, s.store, q.k, MOST); online.touch(); }) : small(t, 'Off', `Take ${g.n} off the table`, () => { shelve(S, s.store, q.k, -MOST); online.touch(); }, !can)); R.push(wrap(r)); }
  for (const k of stock.filter(k => !S.items.some(q => q.k === k))) R.push(wrap(t.li(null, `${GOODS[k].n} × ${s.store[k]}`, S.items.length >= KINDS ? `In the back room. ${S.lvl ? 'Your ' + STANDS[S.lvl].n.toLowerCase() : 'The table'} holds ${KINDS} kinds` : `In the back room. Fair price ${usd(GOODS[k].f)}`, can && S.items.length < KINDS ? ['Put out', () => { shelve(S, s.store, k, MOST); online.touch(); t.refresh(); }] : undefined)));
  if (!stock.length && !S.items.length) R.push(wrap(t.li(null, 'Nothing to sell yet', 'Buy crates at Pier Supply, or have Oona smoke your salmon, make crab cakes or cook chowder from your catch.', map(t, TABLES[0][0], TABLES[0][1], 'Pier Supply'))));
  for (const q of online.on ? pier.tables().filter(q => q.pid !== G.net.pid) : []) R.push(wrap(t.li(null, nameOf(q.name), `${G.net.members.get(q.pid)?.name ?? 'A player'} sells ${q.items.filter(e => e.n).map(e => `${GOODS[e.k].n.toLowerCase()} ${usd(e.p)}`).join(', ') || 'nothing more today'}`, map(t, TABLES[q.slot][0], TABLES[q.slot][1], nameOf(q.name))))); t.list(b, R);
}

/** Patterns as they show on a swatch. */
const PAPERS = ['repeating-linear-gradient(#a8794f 0 6px,#7f5a38 6px 7px)', 'repeating-linear-gradient(90deg,#e9d9c4 0 5px,#7fa3ad 5px 10px)', 'linear-gradient(#a9bfca 55%,#f3efe6 55%)', 'radial-gradient(circle at 50% 60%,#476e55 35%,#c9d6c6 38%)'], TILES = ['repeating-conic-gradient(#2c3033 0 25%,#e8e4da 0 50%) 0 0/14px 14px', 'repeating-conic-gradient(#5f93a5 0 25%,#dfe6e4 0 50%) 0 0/14px 14px'];
const SWATCH = (all: string[], last: string[]) => [...all.slice(0, all.length - last.length), ...last];
/** A stand of the player's own: what it is, what comes next, its look, its regulars and its book, and in plain words what can and cannot happen to it. */
function standTab(t: Tools, b: HTMLElement) {
  const S = T().shop, L = STANDS[S.lvl], next = STANDS[S.lvl + 1], n = stars(S), now = nowMs(), here = atPier(), R: HTMLElement[] = [], li = (a: string, c: string, act?: [string, () => void, boolean?]) => R.push(wrap(t.li(null, a, c, act)));
  b.append(h('p', 'dt', S.lvl ? `${nameOf(S.name)}, ${L.n.toLowerCase()}. Yours for good.` : 'Start with a cart, and make it a stand people know.')); li('Back to the shop', `${S.items.reduce((a, q) => a + q.n, 0)} things out`, ['Back', () => { page.at = 'shop'; t.refresh(); }]);
  if (next) { const fresh = IDS.filter(k => GOODS[k].lvl === S.lvl + 1).map(k => GOODS[k].n.toLowerCase()); li(`${next.n}, ${usd(next.usd)}`, `${next.kinds} kinds, ${next.most} of each. New to sell: ${fresh.join(' and ')}.${S.lvl ? ' A bigger daily order.' : ' No fee, no closing time, and a big order every day.'}${here ? '' : ' Buy it at the pier.'}`, here ? ['Buy', () => { t.ui.close(); void pier.grow(); }] : map(t, TABLES[3][0], TABLES[3][1], 'Pier market')); }
  li(`Regulars: ${'★'.repeat(n)}${'☆'.repeat(STARS.length - n)}`, `${S.all} sold, ${usd(S.sum)} in all. ${n < STARS.length ? `Next star at ${STARS[n]}. ` : ''}Each star brings ${Math.round(PULL * 100)}% more buyers, and none ever leaves`);
  if (S.lvl) {
    const row = (i: number, n: string, C: string[], N: string[]) => { const r = t.li(null, n, N[S.look[i]]), g = h('div'); g.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;max-width:62%'; C.forEach((c, v) => { const k = btn('', () => { G.snd.ui('click'); pier.style(i, v); t.refresh(); }, ''); k.ariaLabel = k.title = `${n}: ${N[v]}`; k.setAttribute('aria-pressed', String(v === S.look[i])); k.style.cssText = `width:30px;height:30px;border-radius:50%;cursor:pointer;background:${c};border:${v === S.look[i] ? '3px solid var(--ac)' : '2px solid rgba(0,0,0,.25)'}`; g.append(k); }); r.append(g); R.push(r); };
    row(0, 'Paint', BODY, BODY_N); row(1, 'Awning', AWNING, AWNING_N); li('On the roof', TOPS[S.look[2]], ['Next', () => { pier.style(2, (S.look[2] + 1) % TOPS.length); t.refresh(); }]);
  }
  for (const e of S.log.slice(0, 6)) li(`${e.n} × ${GOODS[e.k].n.toLowerCase()}, +${usd(e.n * e.p)}`, `${['Sold to the town', 'Sold to players', 'Big order'][e.w]}, ${new Date(e.t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ${clock(e.t)}`);
  li('What is safe', 'Your stand, goods, regulars and money stay yours however long you are away. Nothing spoils. Other players can only buy, at your price.');
  li(book.on ? 'This is your online shop' : 'This is your shop for playing alone', `The one ${book.on ? 'from playing alone' : 'you have online'} is kept apart, and waits there.${book.on && !account.signedIn ? ' You play as a guest, so this one belongs to this browser: clearing its data would lose it.' : ''}`);
  if (S.lvl) { const v = refund(S, now), left = Math.ceil((S.since + UNDO - now) / 6e4); li('Changed your mind?', `Give back the ${L.n.toLowerCase()} for ${usd(v)}${left > 0 && left <= 60 ? `. The full price, for ${left} more min` : ', three quarters of its price'}`, ['Give back', () => { t.ui.close(); void pier.giveBack(); }]); }
  t.list(b, R);
}

function homeTab(t: Tools, b: HTMLElement) {
  const s = T(), H = s.home, now = nowMs(), R: HTMLElement[] = []; if (!H) {
    b.append(h('p', 'dt', 'Three places downtown, to rent by the week or to buy.')); t.list(b, HOMES.map(u => wrap(t.li(null, `${u.n} · ${usd(u.rent)} a week`, `${u.t} ${usd(u.usd)} to buy. ${far(u.door[0], u.door[1])} away.`, map(t, u.door[0], u.door[1], u.n))))); return;
  }
  const u = HOMES[H.unit], ok = paid(), days = Math.ceil((H.until - now) / 864e5), inside = !!homes.in?.own; b.append(h('p', 'dt', owns(H) ? `${u.n}. Yours for good.` : ok ? `${u.n}. Paid for ${days} more ${days > 1 ? 'days' : 'day'}.` : 'The rent has run out. Your things are safe inside.'));
  // the home itself, or one sort of thing to add
  const SORTS: [string, (p: typeof PIECES[string]) => boolean][] = [['My home', () => false], ['Furniture', p => !p.small && !p.wall && !p.earn], ['Walls', p => !!p.wall && !p.earn], ['Small', p => !!p.small && !p.earn], ['Keepsakes', p => !!p.earn]], sort = SORTS[page.sort] ? page.sort : 0, is = SORTS[sort][1], bar = h('div', 'two'); bar.style.cssText = 'flex-wrap:wrap;gap:6px;margin-top:6px'; SORTS.forEach(([n], i) => { const e = btn(n, () => { G.snd.ui('click'); page.sort = i; t.refresh(); }, 'pb' + (i === sort ? '' : ' l')); e.style.cssText = 'padding:0 6px;flex:1 1 29%;min-height:34px'; e.setAttribute('aria-pressed', String(i === sort)); bar.append(e); }); b.append(bar);
  // a row of round swatches
  const paint = (n: string, sub: string, L: string[], N: string[], at: number, f: (i: number) => void) => { const r = t.li(null, n, sub), g = h('div'); g.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;max-width:62%'; L.forEach((c, i) => { const k = btn('', () => { G.snd.ui('click'); f(i); t.refresh(); }, ''); k.ariaLabel = k.title = `${n}: ${N[i]}`; k.setAttribute('aria-pressed', String(i === at)); k.style.cssText = `width:30px;height:30px;border-radius:50%;cursor:pointer;background:${c};border:${i === at ? '3px solid var(--ac)' : '2px solid rgba(0,0,0,.25)'}`; g.append(k); }); r.append(g); return r; };
  if (!sort) {
    if (inside && homes.hold) R.push(wrap(t.li(null, `In your hands: ${PIECES[homes.hold.k].n.toLowerCase()}`, 'Walk it into place, or store it for later', ['Store', () => { homes.store(); t.refresh(); }])));
    if (inside && homes.hold && PIECES[homes.hold.k].dye) { const q = homes.hold, own = PIECES[q.k].dye!; R.push(paint('Color', DYE_N[q.c], DYES.map((c, i) => i ? c : own[own.length - 1]), DYE_N, q.c, i => homes.dye(i))); }
    const have = new Set([...Object.keys(s.have), ...Object.keys(s.store).filter(k => GOODS[k as GoodId]?.home)].filter(k => PIECES[k])); for (const k of have) { const n = (s.have[k] ?? 0) + ((s.store as Record<string, number>)[k] ?? 0); R.push(wrap(t.li(null, `${PIECES[k].n}${n > 1 ? ` × ${n}` : ''}`, inside ? 'In storage' : 'In storage. Go home to place it', inside && !homes.hold ? ['Place', () => { homes.carry(k); t.ui.close(); }] : undefined))); }
    if (!owns(H)) R.push(wrap(t.li(null, 'Buy it', `${usd(u.usd)}, and no more rent`, ['Buy', () => { homes.own(); t.refresh(); }])));
    if (!owns(H)) R.push(wrap(t.li(null, ok ? 'Rent' : 'Rent is due', `${usd(u.rent)} a week, up to four weeks ahead`, ['Pay', () => { homes.pay(); }])));
    R.push(wrap(t.li(null, 'Front door', `${far(u.door[0], u.door[1])} away. Look around the other two at their doors`, map(t, u.door[0], u.door[1], u.n))));
    R.push(wrap(t.li(null, H.open ? 'Open house' : 'Door locked', H.open ? 'Players online can come in and look around' : 'Only you can come in', [H.open ? 'Lock' : 'Open up', () => { homes.style({ open: !H.open }); t.refresh(); }])));
    R.push(paint('Walls', WALL_N[H.wall] ?? '', SWATCH(WALLS, PAPERS), WALL_N, H.wall, i => homes.style({ wall: i })), paint('Floor', FLOOR_N[H.floor] ?? '', SWATCH(FLOORS, TILES), FLOOR_N, H.floor, i => homes.style({ floor: i })));
  }
  for (const [k, p] of Object.entries(PIECES)) { if (p.shop || !is(p)) continue; const out = H.items.filter(q => q.k === k).length;
    if (!p.earn) { R.push(wrap(t.li(null, p.n, `${usd(p.usd)}${out ? ' · you have one out' : ''}${p.small ? ' · stands on tables and shelves' : ''}`, ['Buy', () => { homes.buy(k); t.refresh(); }]))); continue; }
    const have = homes.has(k), done = earned(G.s.stats, k); R.push(wrap(t.li(null, p.n, have ? 'Yours' : done ? 'Earned. Take it home' : `${p.earn[2]}${p.earn[1] > 1 && k !== 'beacon' ? ` (${Math.min(count(G.s.stats, k), p.earn[1])} so far)` : ''}`, !have && done ? ['Take', () => { homes.claim(k); t.refresh(); }] : undefined))); } t.list(b, R);
}
