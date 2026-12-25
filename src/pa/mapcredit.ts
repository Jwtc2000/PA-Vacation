/** The logo and link that Mapillary asks for wherever something is made from its data (section 11 of mapillary.com/terms). Its street photos told us where signs, hydrants, trees and shop fronts of Port Angeles stand and what colours walls have.
 *  The logo is theirs, used for this credit and nothing else: never recolour it, redraw it or put it in the world. */
import { h } from '../ui/dom';
import { REGION } from '../core/region';
export const MAPILLARY = { home: 'https://www.mapillary.com/', logo: 'assets/pa/mapillary.svg' };
/** Edmonds and the campus use nothing from Mapillary. */
const USED = REGION.id === 'pa';
function logo() { const a = h('a', 'mly'), i = h('img'); a.href = MAPILLARY.home; a.target = '_blank'; a.rel = 'noreferrer'; i.src = MAPILLARY.logo; i.alt = 'Mapillary'; a.append(i); return a; }
/** In the corner of the full map, behind the map credit. */
export function onMap(credit: HTMLElement) { if (USED) credit.append(' ', logo()); return credit; }
/** Near the top of the credits page. */
export function creditRow(): HTMLElement[] {
  if (!USED) return []; const d = h('div', 'cr'), lic = h('a', '', 'CC BY-SA 4.0'), p = h('p'); lic.href = 'https://creativecommons.org/licenses/by-sa/4.0/'; lic.target = '_blank'; lic.rel = 'noreferrer';
  p.append('Wall colours, shop fronts, signs, trees, fences and parked cars of Port Angeles were read from street photos by Mapillary contributors, ', lic, '. Adapted for the game. No photo is in it.'); d.append(h('h3', '', 'Street photos'), logo(), p); return [d];
}
