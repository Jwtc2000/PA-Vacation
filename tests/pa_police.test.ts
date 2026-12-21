import { policeOf } from '../src/regions/police';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
/** Campus security keeps upstream's words; Port Angeles has the PAPD, by name only. */
export function policeByRegion() {
  const c = policeOf(true), p = policeOf(false);
  ok(c.who === 'Security' && c.car === 'campus patrol car' && c.top === 'Supreme Chief of Campus Justice' && c.mine === 'This campus is mine. MINE.', JSON.stringify(c));
  ok(p.who === 'The PAPD' && p.car === 'PAPD patrol car' && !/campus/i.test(Object.values(p).join(' ')), JSON.stringify(p));
}
