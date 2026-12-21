import { wordsOf } from '../src/regions/words';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
/** The campus reads exactly as upstream wrote it; Port Angeles never says campus or dawg. */
export function menuWordsByRegion() {
  const c = wordsOf(true), p = wordsOf(false);
  ok(`${c.One} AB12|Pick a ${c.one}|${c.Many}|All ${c.many} full|${c.shop}|${c.insta}|${c.alone}|${c.onThis}` === 'Campus AB12|Pick a campus|Campuses|All campuses full|Dawgmart|Instadawg|You have campus to yourself now.|on this campus', JSON.stringify(c));
  ok(!/campus|dawg/i.test(Object.values(p).join(' ')), JSON.stringify(p));
}
