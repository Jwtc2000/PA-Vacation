/** Our maps: a sailing chart of the town instead of the original's street map. src/ui/map.ts draws the streets, the route and the people; this has the pins, the lettering, the compass and the scale.
 *  The colours of land and water are changed in the pictures themselves (chartpic.ts). */
import { G, clamp } from '../core/ctx';
import type { Mark } from '../regions/pa/town';
import { C } from './palette';
import { OURS } from './tint';

type Pen = CanvasRenderingContext2D;
/** What a pin shows. Drawn in a square from -5 to 5. */
type Glyph = (g: Pen) => void;
const path = (d: string, fill = false): Glyph => { let p: Path2D | undefined; return g => { p ??= new Path2D(d); if (fill) g.fill(p); else g.stroke(p); }; };
const GLYPH: Record<string, Glyph> = {
  boat: path('M-5 1.500H5L3.200 4.500H-3.200ZM0 .5V-5L4 -.6Z', true), fish: path('M-5 0Q-1 -4.200 2.500 0L5 -2.800V2.800L2.500 0Q-1 4.200 -5 0Z', true), crab: path('M-2.800 1A2.800 2.300 0 1 0 2.800 1A2.800 2.300 0 1 0 -2.800 1M-3 -.4L-4.600 -2.600L-3 -4.200M3 -.4L4.600 -2.600L3 -4.200'),
  home: path('M-4.800 0L0 -4.600L4.800 0H3.500V4.400H-3.500V0Z', true), flag: path('M-3.200 5V-5L4.400 -2.300L-3.200 .4', false), tree: path('M0 -5L3 -1H1.700L4 2.600H.8V5H-.8V2.600H-4L-1.700 -1H-3Z', true), star: path('M-3.600 3.600A5 5 0 1 1 3.600 3.600M-1.500 .8A1.800 1.800 0 1 1 1.500 .8'),
  shop: path('M-4.500 -1L-3.500 -4H3.500L4.500 -1ZM-3.500 0H3.500V4.300H-3.500Z', true), eye: path('M-5 0Q0 -5 5 0Q0 5 -5 0ZM-1.200 0A1.200 1.200 0 1 0 1.200 0A1.200 1.200 0 1 0 -1.200 0'), box: path('M-4 -3H4V4H-4ZM-4 -.5H4M0 -3V4'), sun: path('M-3.400 0A3.400 3.400 0 1 0 3.400 0A3.400 3.400 0 1 0 -3.400 0', true),
};
/** Which picture and colour a place gets: first by its name, then by the colour its owner gave it. */
const BY: [RegExp, string, string][] = [[/^(Boats? to borrow|Your boat)/i, 'boat', C.sea], [/crab pot/i, 'crab', C.beacon], [/^(Fishing|Fish buyer|Salmon)/i, 'fish', C.sea], [/market/i, 'shop', C.sea], [/^(Home|For rent)\b/i, 'home', '#6a5a8c'], [/^Tide pool/i, 'star', '#1f7d78']];
const HUE: Record<string, [string, string]> = { '#ff6b4a': ['flag', C.beacon], '#8fd08a': ['tree', C.firDark] };
export function look(m: Mark): [string, string] { for (const [r, a, c] of BY) if (r.test(m.n)) return [a, c]; return HUE[m.c ?? ''] ?? (m.c ? ['box', '#a8581f'] : ['eye', C.ink2]); }

/** One place on the full map: a buoy on the chart, faded once it is done with. */
export function pin(g: Pen, x: number, y: number, m: Mark) {
  const [a, c] = look(m); g.save(); g.translate(x, y); if (m.done) g.globalAlpha = .55; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fillStyle = c; g.shadowColor = '#0b253066'; g.shadowBlur = 5; g.shadowOffsetY = 1.5; g.fill(); g.shadowColor = 'transparent';
  g.lineWidth = 2; g.strokeStyle = C.snow; g.stroke(); g.fillStyle = g.strokeStyle = C.snow; g.lineWidth = 1.5; g.lineJoin = g.lineCap = 'round'; g.scale(1.12, 1.12); GLYPH[a](g); g.restore();
}
/** A store people can walk into; the original's dot is drawn on the campus. */
export const store = (g: Pen, x: number, y: number, own: () => void) => { if (OURS) pin(g, x, y, { x: 0, z: 0, n: 'market' }); else own(); };
/** The arrow that is the player. */
export const HERE = OURS ? '#e8502a' : '#fff';
/** Letters on a chart are ink with a pale edge. The original's are white with a dark one. */
export const letters = (g: Pen, own: string) => { g.strokeStyle = OURS ? '#f6f2e3e6' : '#1b1133'; return OURS ? own === '#fff' ? '#33505a' : C.ink : own; };

/** Keeps a dot on the round map: outside it, it waits at the rim. x and y count from where the player stands. */
export function rim(x: number, y: number, W: number, H: number): [number, number] {
  if (!OURS) return [clamp(x, -W / 2 + 16, W / 2 - 16), clamp(y, -H * .58 + 16, H * .42 - 16)];
  const up = H * .08, R = W / 2 - 24, Y = y + up, d = Math.hypot(x, Y); return d <= R ? [x, y] : [x * R / d, Y * R / d - up];
}
/** Our small map is round, with a compass for a rim. */
export const small = (c: HTMLCanvasElement) => { if (OURS) c.width = c.height = 368; };
/** The rim: it turns with the view so that N stays north. */
export function compass(g: Pen, cy: number, W: number) {
  if (!OURS) return; const R = W / 2; g.setTransform(1, 0, 0, 1, R, R); g.lineWidth = 22; g.strokeStyle = C.ink; g.beginPath(); g.arc(0, 0, R - 10, 0, 7); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 24; i++) { const a = cy + i * Math.PI / 12, s = Math.sin(a), c = -Math.cos(a); if (i % 6) { g.strokeStyle = i % 3 ? '#a9d3d680' : C.fog; g.lineWidth = 2.5; g.beginPath(); g.moveTo(s * (R - 4), c * (R - 4)); g.lineTo(s * (R - (i % 3 ? 11 : 16)), c * (R - (i % 3 ? 11 : 16))); g.stroke(); } else { g.font = `800 ${i ? 17 : 21}px "National Park Variable"`; g.fillStyle = i ? C.fog : C.sockeye; g.fillText('NESW'[i / 6], s * (R - 11), c * (R - 11) + 1); } }
  g.textBaseline = 'alphabetic';
}
/** The rose of a chart: a star of eight points with north in red. */
function rose(g: Pen, x: number, y: number) {
  g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = C.ink; g.globalAlpha = .88; g.lineWidth = 1.2; for (const r of [46, 50]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; g.beginPath(); g.moveTo(Math.sin(a) * 46, Math.cos(a) * 46); g.lineTo(Math.sin(a) * (i % 9 ? 50 : 54), Math.cos(a) * (i % 9 ? 50 : 54)); g.stroke(); }
  for (let i = 7; i >= 0; i--) { const a = i * Math.PI / 4, L = i % 2 ? 24 : 42, q = i % 2 ? 5 : 7; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * L, -Math.cos(a) * L); g.lineTo(Math.sin(a + e * Math.PI / 4) * q, -Math.cos(a + e * Math.PI / 4) * q); g.closePath(); g.fillStyle = e > 0 ? i ? C.ink : C.beacon : C.snow; g.fill(); g.stroke(); } }
  g.fillStyle = C.ink; g.font = '800 17px "National Park Variable"'; g.textAlign = 'center'; g.fillText('N', 0, -58); g.restore();
}
/** The full map's furniture: lines every so many metres, a compass rose and a scale. k is pixels to a metre, X and Z where the point 0, 0 is. */
export function furnish(g: Pen, W: number, H: number, k: number, X: number, Z: number) {
  if (!OURS) return; let m = 250; while (m * k < 130) m *= 2; g.save(); g.lineWidth = 1; g.strokeStyle = '#0b253017'; g.beginPath(); const s = m * k; for (let x = X % s; x < W; x += s) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = Z % s; y < H; y += s) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  if (W > 1000 && H > 480) rose(g, W - 84, 84);
  g.restore(); g.save(); const metric = G.set.units === 'kmh', unit = metric ? 1000 : 1609.34, L = [5, 2, 1, .5, .25, .1, .05].find(q => q * unit * k <= 190) ?? .05, w = L * unit * k, sx = W - 30 - w, sy = H - 52; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? C.snow : C.ink; g.fillRect(sx + i * w / 4, sy, w / 4, 6); } g.strokeStyle = C.ink; g.lineWidth = 1.2; g.strokeRect(sx, sy, w, 6); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#f6f2e3e6'; g.font = '700 14px "Figtree Variable"'; g.textAlign = 'right'; const t = `${L} ${metric ? 'km' : L === 1 ? 'mile' : L < 1 ? 'mile' : 'miles'}`; g.strokeText(t, W - 30, sy - 7); g.fillStyle = C.ink; g.fillText(t, W - 30, sy - 7); g.restore();
}
