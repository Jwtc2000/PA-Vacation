/** What a city bus says and wears in each region (src/vehicles/busmodel.ts). The campus keeps Dawg Metro; Port Angeles gets Clam Transit:
 *  the same painted bus with its purple turned navy and its gold turned the light-blue stripe (LIVERY in transit.ts), parody names, no logo. */
import { shopName } from '../../pa/brands';
import { REGION } from '../../core/region';
import { LIVERY } from './transit';
type R4 = [number, number, number, number];
export interface BusText { name: string; paw: boolean; /** On the back, under the window. */ rear: string; left: string; right: string; ad: [string, string]; cards?: [string, string, string][]; paint?: (g: CanvasRenderingContext2D, rects: R4[]) => void }
const hsl = (r: number, g: number, b: number): [number, number, number] => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)), h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
const rgb = (h: number, s: number, l: number): [number, number, number] => { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; };
const hex = (c: string) => hsl(parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16));
/** Purple to navy and gold to the stripe's blue, keeping each pixel's shading. Other colours (glass, black, white, lamps) stay. */
export function clamPixel(r: number, g: number, b: number): [number, number, number] {
  const [h, s, l] = hsl(r, g, b);
  if (s > .15 && h >= 245 && h <= 295) { const [nh, ns] = hex(LIVERY.navy); return rgb(nh, Math.min(1, ns * (s / .48)), l * .92); }
  if (s > .5 && h >= 40 && h <= 56 && l > .35 && l < .8) { const [nh, ns, nl] = hex(LIVERY.stripe); return rgb(nh, ns, nl + (l - .6) * .4); }
  return [r, g, b];
}
export function clamPaint(g: CanvasRenderingContext2D, rects: R4[]) { for (const [x, y, w, h] of rects) { const im = g.getImageData(x, y, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const [r, gg, b] = clamPixel(d[i], d[i + 1], d[i + 2]); d[i] = r; d[i + 1] = gg; d[i + 2] = b; } g.putImageData(im, x, y); } }
export const busTextOf = (uw: boolean): BusText => uw ? { name: 'Dawg Metro', paw: true, rear: 'How is my barking?', left: 'Off the leash since 1861', right: 'Good dogs ride free', ad: ['Pagliacheese', 'Hot pizza. Cold regrets. On The Ave.'] }
  : { name: LIVERY.name, paw: false, rear: 'How is my clamming?', left: 'Shell out less. Ride more.', right: 'Clams ride free', ad: [shopName('Geoduck Pizza'), 'Hot pizza. Cold Strait. Downtown.'], paint: clamPaint,
    cards: [['#1f6f8b', '#fff', 'Mind the gulls'], ['#f2c230', '#1f3c88', 'Ridge Road: bring a coat'], ['#7c2d3b', '#fff', 'Lost a crab pot? Ask at the pier'], ['#2f7a56', '#fff', 'Elwha River trail runs: this way'], ['#e8e2d2', '#1f3c88', 'Ferry dreams: Victoria is right there'], ['#3b3f4a', '#ffd66b', 'Bungle Games is hiring testers']] };
export const BUS_TEXT: BusText = busTextOf(REGION.uw);
