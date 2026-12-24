/** The lookout tower at the end of City Pier: blue steel tube, timber floors, two flights of stairs you can climb.
 *  Where it stands is from the map's outline. The steel, the colour, the four-bar rails and the stairs follow photographs taken on it by Chris Light (Wikimedia Commons, "Port Angeles Tower");
 *  no source gives its height, so the 3.2 m a storey and the low roof are a guess. */
import { Kit } from '../../../world/kit';
import { pole } from './hull';

/** Middle, and the way the stairs' lower flight climbs: away from town. top: the pier's deck in decks.json. */
export const TOWER = { x: 266.9, z: -301.9, ux: .845, uz: .534, top: 4.6 };
/** Half the width, a storey, half a flight's length, half the width of a flight, steps in a flight. */
const W = 3.6, H = 3.2, L = 2.24, S = .62, N = 16;
const BLUE = '#3d5a80', DARK = '#31496a', WOOD = '#94836a', V = .75;
/** One solid piece in the tower's own frame: u along the stairs, v across, h above the pier. */
export interface Block { u: number; v: number; h: number; hu: number; hv: number; hh: number; /** Turned about the way across, for a flight of stairs. */ tilt?: number }
/** The floor of a storey is in pieces around the hole its stairs come up through; m: which side of the middle that is. */
const floors = (h: number, m: number): Block[] => { const a = V - S - .05, b = V + S + .05, e = (W + L) / 2, r = (W - L) / 2, y = h - .1; return [
  { u: 0, v: m * (b + W) / 2, h: y, hu: W, hv: (W - b) / 2, hh: .1 }, { u: 0, v: m * (a - W) / 2, h: y, hu: W, hv: (W + a) / 2, hh: .1 }, ...[1, -1].map(s => ({ u: s * e, v: m * V, h: y, hu: r, hv: (b - a) / 2, hh: .1 }))]; };
const steps = (h: number, m: number, up: number): Block[] => Array.from({ length: N }, (_, i) => { const t = (i + 1) * H / N; return { u: up * (-L + (i + .5) * L * 2 / N), v: m * V, h: h + t - .1, hu: L / N + .02, hv: S, hh: .1 }; });
/** A flight as feet find it: one slope along the edges of the steps, up to the last of them. */
const flight = (h: number, m: number, up: number): Block => { const a = Math.atan2(H, L * 2), t = .1, e = L * 2 / N; return { u: up * (-e + t * Math.sin(a)), v: m * V, h: h + H / 2 - t * Math.cos(a), hu: Math.hypot(H, L * 2) / 2, hv: S, hh: t, tilt: up * a }; };
/** Railings as straight runs: [u, v] to [u, v], and the height of each end. */
const rails = () => { const o: [number, number, number, number, number, number][] = []; for (const [h, m, up] of [[H, -1, 1], [H * 2, 1, -1]]) {
  for (const s of [1, -1]) { o.push([-W, s * W, W, s * W, h, h], [s * W, -W, s * W, W, h, h]); o.push([-L * up, m * V + s * (S + .06), L * up, m * V + s * (S + .06), h - H, h]); /* up the flight */ o.push([-L, m * V + s * (S + .06), L, m * V + s * (S + .06), h, h]); }
  o.push([-L * up, m * V - S, -L * up, m * V + S, h, h]); // the end of the hole nobody comes up at
} return o; };
/** What a player walks on and bumps into. */
export function towerSolids(): Block[] {
  const o: Block[] = [...floors(H, -1), ...floors(H * 2, 1), flight(0, -1, 1), flight(H, 1, -1), steps(0, -1, 1)[N - 1], steps(H, 1, -1)[N - 1]];
  for (const s of [1, -1]) for (const t of [1, -1]) o.push({ u: s * (W - .3), v: t * (W - .3), h: H, hu: .17, hv: .17, hh: H });
  for (const [a, b, c, d, h, k] of rails()) if (h === k) o.push({ u: (a + c) / 2, v: (b + d) / 2, h: h + .55, hu: Math.max(.04, Math.abs(c - a) / 2), hv: Math.max(.04, Math.abs(d - b) / 2), hh: .55 });
  return o;
}
export function tower() {
  const k = new Kit(), steel = { c: BLUE, g: .55, m: .25 }, top = H * 2 + 2.5;
  for (const s of [1, -1]) for (const t of [1, -1]) { const u = s * (W - .3), v = t * (W - .3); k.cyl(.17, .17, top, { p: [u, top / 2, v], ...steel }, 12); for (const h of [H, H * 2]) { pole(k, [u, h - 1.3, v], [u - s * 1.1, h - .25, v], .07, { c: DARK }, 6); pole(k, [u, h - 1.3, v], [u, h - .25, v - t * 1.1], .07, { c: DARK }, 6); } }
  for (const [h, m] of [[H, -1], [H * 2, 1]]) { for (const f of floors(h, m)) k.box(f.hu * 2, .09, f.hv * 2, { p: [f.u, h - .045, f.v], c: WOOD, g: .95 }); for (const s of [1, -1]) { k.box(W * 2, .3, .12, { p: [0, h - .24, s * (W - .06)], c: DARK, g: .6 }); k.box(.12, .3, W * 2, { p: [s * (W - .06), h - .24, 0], c: DARK, g: .6 }); k.box(W * 2, .26, .12, { p: [0, h - .22, s * (V + S + .14)], c: DARK, g: .6 }); } }
  for (const [h, m, up] of [[0, -1, 1], [H, 1, -1]]) { for (const q of steps(h, m, up)) k.box(q.hu * 2, .06, S * 2, { p: [q.u, q.h + .07, q.v], c: DARK, g: .8 }); for (const s of [1, -1]) { const z = m * V + s * S, a = Math.atan2(H, L * 2); k.box(Math.hypot(H, L * 2), .3, .06, { p: [0, h + H / 2 - .02, z], r: [0, 0, up * a], ...steel }); } }
  for (const [a, b, c, d, h, e] of rails()) { for (const y of [.12, .42, .75, 1.08]) pole(k, [a, h + y, b], [c, e + y, d], y > 1 ? .04 : .022, steel, 6); const n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 1.8)); for (let i = 0; i <= n; i++) { const t = i / n, u = a + (c - a) * t, y = h + (e - h) * t, v = b + (d - b) * t; pole(k, [u, y, v], [u, y + 1.08, v], .03, steel, 6); } }
  k.cyl(.12, (W + .5) * Math.SQRT2, 1.3, { p: [0, top + .65, 0], r: [0, Math.PI / 4, 0], c: '#566c86', g: .5, m: .3 }, 4); k.box(W * 2 + .6, .2, W * 2 + .6, { p: [0, top - .05, 0], c: DARK, g: .6 });
  return k.geo();
}
