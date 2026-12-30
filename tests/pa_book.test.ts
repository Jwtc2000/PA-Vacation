// The browser's half of money and progress online (src/net/book.ts): what is shown, what is saved on the computer, and what the server is told. tests/book.mjs has the server's half.
import fs from 'fs';
import { G } from '../src/core/ctx';
import { newState, saving } from '../src/core/state';
import { book, into, notes, OURS } from '../src/net/book';
import { Econ } from '../src/game/econ';
import { EARN, OURS as THEIRS } from '../server/book.js';
import * as rules from '../server/rules.gen.js';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); }, same = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)?.slice(0, 200)} is not ${JSON.stringify(b)?.slice(0, 200)}`);
const truth = () => ({ money: 60, xp: 0, wallet: [], firsts: [], owned: ['jacket'], worn: [], carPaint: {}, kennel: [{ id: 'dog', name: 'Biscuit', tricks: 1 }, { id: 'cat', name: 'Mittens', tricks: 0 }], pet: { id: 'dog', name: 'Biscuit', tricks: 1 }, bag: [], found: [], stats: { 'sk:foot': 5 }, trade: { rod: 1 } });

/** A rich save goes online: the server's values are shown, the save on the computer keeps its own, and both survive the way back. */
export function soloAndOnlineStayApart() {
  const s = G.s = newState('Ann', { shape: 'm0', outfit: 0, hair: 0, skin: 0 }); s.money = 1e6; s.xp = 5000; s.owned = ['a', 'b']; s.stats = { 'sk:foot': 999, 'pa:x': 1 }; (s as unknown as { trade: object }).trade = { rod: 2 }; ok(saving.view(s) === s, 'playing alone changes the save');
  book.hear({ p: truth(), all: true }); same(s.money, 1e6, 'a record that came early was shown before the seat'); book.begin(); ok(book.on, 'not online'); same([s.money, s.xp, s.owned, s.stats, s.trade], [60, 0, ['jacket'], { 'sk:foot': 5 }, { rod: 1 }], 'online'); ok(s.pet === s.kennel![0], 'the pet is not the one in the kennel');
  const v = saving.view(s); same([v.money, v.xp, v.owned, v.stats, v.trade], [1e6, 5000, ['a', 'b'], { 'sk:foot': 999, 'pa:x': 1 }, { rod: 2 }], 'the save on the computer'); same(v.name, 'Ann', 'the rest of the save'); s.money = 777; same(saving.view(s).money, 1e6, 'online money got into the save'); book.begin(); book.begin(); same(saving.view(s).money, 1e6, 'a second seat lost the own save');
  book.end(); same([s.money, s.xp, s.owned, s.stats, s.trade], [1e6, 5000, ['a', 'b'], { 'sk:foot': 999, 'pa:x': 1 }, { rod: 2 }], 'back alone'); ok(!book.on && saving.view(s) === s, 'still online');
  book.begin(); same(s.money, 0, 'the last record was shown again after leaving'); book.hear({ p: { ...truth(), money: 61 }, all: true }); same(s.money, 61, 'a record that came late'); book.hear({ p: { pet: { id: 'cat', name: 'Mittens', tricks: 0 } } }); book.end();
}
/** Money changed on the screen goes back to what the server says within seconds, also while the game keeps counting something that is told by notes. */
export async function aChangedNumberGoesBack() {
  const s = G.s = newState('Cy', { shape: 'm0', outfit: 0, hair: 0, skin: 0 }), box = truth(), sent: string[] = []; const sock = { connected: true, timeout: () => ({ emit: (_: string, d: { t: string; s?: Record<string, number> }, f: (e: null, r: { ok: boolean }) => void) => { sent.push(d.t); if (d.t === 'note') Object.assign(box.stats, d.s); book.hear({ p: { stats: { ...box.stats } } }); f(null, { ok: true }); } }) };
  Object.assign(G, { net: { sock, lost: false } }); book.hear({ p: truth(), all: true }); book.begin(); s.money = 1e6; s.owned.push('car'); s.stats['sk:foot'] = 1e6; let n = 0; const t0 = performance.now(); while (performance.now() - t0 < 900) { s.stats.meters = ++n; book.did('foot', 1); book.update(.1); await new Promise(r => setTimeout(r, 15)); }
  book.end(); const v = sent.filter(q => q === 'note').length; ok(v > 0, 'no notes'); ok(sent.includes('did'), 'no metres'); book.hear({ p: truth(), all: true }); book.begin(); s.money = 1e6; s.stats.meters = 1; (book as unknown as { last: number }).last = -1e9; book.update(2); await new Promise(r => setTimeout(r, 5)); same([s.money, s.owned, s.stats.meters], [60, ['jacket'], 1], 'after a note'); book.end();
}
/** Laying one state over another keeps the objects that other code holds, and ends up the same. */
export function layingOverKeepsObjects() {
  const a = { home: { unit: 1, items: [{ k: 'bed', x: 1 }, { k: 'sofa', x: 2 }] }, have: { bed: 1, chair: 2 }, z: null } as Record<string, unknown>, h = a.home, i = (a.home as { items: unknown[] }).items, b = { home: { unit: 1, items: [{ k: 'bed', x: 3 }] }, have: { bed: 1 }, z: { a: 1 }, n: 4 }; into(a, b); same(a, b, 'not the same'); ok(a.home === h && (a.home as { items: unknown[] }).items === i, 'the objects were replaced'); (b.z as { a: number }).a = 9; same((a.z as { a: number }).a, 1, 'an object is shared with the record');
}
/** Only what is worth nothing is ever told to the server by itself. */
export function notesNeverCarryAnythingThatPays() {
  ok(OURS.source === THEIRS.source, 'the browser and the server do not agree on what pays'); const t = truth(), s = { ...truth(), money: 1e9, xp: 1e9, owned: ['jacket', 'car'], stats: { 'sk:foot': 1e6, 'td:stamps': 7, homes: 4, shop: 2, 'ng:t:x': 1 }, found: ['p:Pier', 's:mural'] }; same(notes(s, t), { s: { 'ng:t:x': 1 }, f: ['p:Pier'] }, 'notes'); same(notes(truth(), truth()), null, 'nothing new');
}
/** Every source that the game names when it pays is one the server knows, or it would quietly pay next to nothing. */
export function everySourceIsKnownToTheServer() {
  const known = new Set([...Object.keys(EARN), 'gig', 'race', 'jump', 'hike']); let n = 0; for (const f of fs.readdirSync('src', { recursive: true }) as string[]) if (f.endsWith('.ts') && !f.startsWith('net/')) for (const m of fs.readFileSync('src/' + f, 'utf8').matchAll(/econ\.(?:money|xp)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*?, '([a-z]+):?'(?: \+ [\w.]+)?\)/g)) { n++; ok(known.has(m[1]), `src/${f} pays as '${m[1]}', which is not in EARN (server/book.js)`); }
  ok(n >= 14, `only ${n} found`); ok(Object.keys(rules).length > 50, 'the server lacks rules'); return `${n} places`;
}
/** Alone, nothing is asked of a server. */
export function aloneTheGamePaysByItself() {
  const s = G.s = newState('Bo', { shape: 'm0', outfit: 0, hair: 0, skin: 0 }); Object.assign(G, { snd: { ui() { } }, ui: { cashPop() { }, xpPop() { }, toast() { }, banner() { } } }); const e = new Econ(); e.money(50, 'x', 'caper'); e.xp(5, false); ok(e.spend(30, 'y', { t: 'rod' }), 'could not pay'); ok(!e.spend(1e4, 'y'), 'paid too much'); same([s.money, s.xp], [80, 5], 'alone'); e.reward('place', 'Pier'); ok(s.xp > 5, 'no XP for a place');
}
