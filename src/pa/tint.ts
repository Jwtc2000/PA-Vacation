/** Swaps the original game's colours and heading font for ours in things a stylesheet can't reach: icons, inline colours and canvases. Off on the campus. */
import { REGION } from '../core/region';
import { SWAP } from './palette';

export const OURS = !REGION.uw;
const RE = new RegExp(Object.keys(SWAP).join('|'), 'gi'), OLD = /["']?Bricolage Grotesque Variable["']?/g;
/** A colour, or any text with colours and the old heading font in it (an SVG, a canvas font), in our colours. */
export const swap = (s: string) => s.replace(RE, c => SWAP[c.toLowerCase()]).replace(OLD, '"National Park Variable"');
export const tint = (s: string) => OURS ? swap(s) : s;
/** A canvas whose colours and fonts are swapped as they are set, for the maps, which are drawn with the original's colours. */
export function tinted(g: CanvasRenderingContext2D): CanvasRenderingContext2D {
  if (!OURS || Object.hasOwn(g, 'font')) return g;
  for (const k of ['fillStyle', 'strokeStyle', 'font'] as const) { const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, k)!; Object.defineProperty(g, k, { get() { return d.get!.call(g); }, set(v) { d.set!.call(g, typeof v === 'string' ? swap(v) : v); } }); }
  return g;
}
