/** The mark of Strait Up: Port Angeles, drawn in code so there is one source for the game, the icons and the pictures in brand/ (tools/pa/make_brand.mjs).
 *  Five lines. The lowest is the water of the Strait, and each one above it rises until the top one is a peak: sea level to Hurricane Ridge, straight up.
 *  It is our own drawing. It copies no city, park, ferry or school mark (CONTRIBUTING-PA.md rule 14), and nothing of UW Simulator's (rule 3). */
import { C } from './palette';

const COLS = [C.snow, C.fog, C.fir, C.tide, C.sea];
/** How many lines, how thick, where the lowest and highest sit in the 100 by 100 square. */
export interface Shape { lines: number; width: number; top: number; bottom: number; rise: number }
export const FULL: Shape = { lines: 5, width: 6.2, top: 58, bottom: 91, rise: 37 }, SMALL: Shape = { lines: 3, width: 11.5, top: 61, bottom: 89, rise: 38 };
/** Line i of n, lowest first: a wave that turns into a peak. */
export function line(i: number, s: Shape, from = 0, to = 100): string {
  const t = i / (s.lines - 1), base = s.bottom + (s.top - s.bottom) * t, d: string[] = [];
  for (let x = from; x <= to; x += 2) {
    const u = Math.abs(x - 50) / 50, peak = Math.max(0, 1 - u * 1.02), wave = Math.sin((x / 25 + .25) * 2 * Math.PI) * 2.6 * (1 - t) ** 1.5;
    d.push(`${d.length ? 'L' : 'M'}${x} ${(base - s.rise * t ** 1.35 * peak - wave).toFixed(1)}`);
  }
  return d.join('');
}
/** The lines and the sun, for a 100 by 100 square. */
export function lines(s: Shape = FULL, one?: string): string {
  let o = `<circle cx="76" cy="25" r="${s === SMALL ? 12 : 10}" fill="${one ?? C.sockeye}"/>`;
  for (let i = s.lines - 1; i >= 0; i--) o += `<path d="${line(i, s, -4, 104)}" fill="none" stroke="${one ?? COLS[Math.round((s.lines - 1 - i) / (s.lines - 1) * (COLS.length - 1))]}" stroke-width="${s.width}" stroke-linejoin="round"/>`;
  return o;
}
let n = 0;
/** The mark on its own tile. */
export const mark = (s: Shape = FULL, round = 22): string => { const id = 'su' + ++n; return `<svg class="mark" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><clipPath id="${id}"><rect width="100" height="100" rx="${round}"/></clipPath><g clip-path="url(#${id})"><rect width="100" height="100" fill="${C.ink}"/>${lines(s)}</g></svg>`; };
