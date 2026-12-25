// The Journal (src/regions/pa/journal.ts): it adds up what the rest of the town keeps.
import { G } from '../src/core/ctx';
import { APPS } from '../src/ui/phone';
import { hint, latest, rank, RANKS, SHELVES, spell, tally } from '../src/regions/pa/journal';
import { WILD } from '../src/regions/pa/nature/birds';
import { CRABS, FISH } from '../src/regions/pa/trade/sea';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const save = () => { (G as unknown as { s: unknown }).s = { stats: {}, found: [], trade: undefined }; };
/** Nothing at first, a page for each thing found, and never more than there is. */
export function itAddsUp() {
  save(); const e = tally(); ok(e.a === 0 && e.pc === 0 && e.of === SHELVES.reduce((a, s) => a + s.of, 0) && e.of > 120, `${e.a} of ${e.of}`); const S = G.s as unknown as { stats: Record<string, number>; found: string[]; trade: unknown }; S.trade = { best: { coho: 9, boot: 2, dungeness: 2 } }; S.found = ['s:gateway']; Object.assign(S.stats, { 'ng:a:goose': 2, 'ng:on:goose': 20000, 'ng:a:gull': 1, 'ng:on:f:coho': 20005, 'bf:n:green': 3, 'ng:v:hook': 1, 'ng:w:0': 4 });
  const h = Object.fromEntries(SHELVES.map(s => [s.id, s.have()])); ok(h.fish === 3 && h.birds === 2 && h.animals === 1 && h.finds === 1 && h.views === 1 && h.cards === 1 && !h.orcas, JSON.stringify(h)); ok(latest().map(q => q.n).join() === 'Coho salmon,Canada goose', latest().map(q => q.n).join()); return `${tally().a} of ${e.of}`;
}
/** Months and places read as words. */
export function hintsAreWords() {
  ok(spell() === 'all year' && spell([10, 11, 12, 1, 2]) === 'Oct to Feb' && spell([7, 8, 9]) === 'Jul to Sep' && spell([12, 1, 2, 3, 4, 7, 8]) === 'Jul to Aug and Dec to Apr' && spell([5]) === 'May', [spell([10, 11, 12, 1, 2]), spell([12, 1, 2, 3, 4, 7, 8])].join('; ')); for (const f of [...FISH, ...CRABS]) ok(!/undefined/.test(hint(f)) && hint(f).length > 12, `${f.id}: ${hint(f)}`); for (const b of WILD) ok(!b.in || !/undefined/.test(spell(b.in)), b.id);
  ok(rank(0) === RANKS[0][1] && rank(99) === 'Old salt' && rank(100) === RANKS[RANKS.length - 1][1], 'ranks'); ok(APPS, 'apps'); return hint(FISH[6]);
}
