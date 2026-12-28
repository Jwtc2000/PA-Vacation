/** The lookout tower at the end of City Pier: blue steel, four short flights of stairs between four columns, one wide deck and a white pyramid roof. You can climb it.
 *  Its place, size and heights are from the 2019 USGS lidar survey; how it is built follows Mapillary street photos of 2014 and 2018 taken from the pier and on the tower (see NOTICE.md). */
import { Kit } from '../../../world/kit';
import { pole, quad } from './hull';
import { Timber } from './planks';

/** Middle, and the way the stairs' lower flight climbs. top: the pier's upper deck in decks.json. */
export const TOWER = { x: 266.75, z: -301.85, ux: .845, uz: .534, top: 5.17 };
/** Half the deck's width, the columns' places, one half storey, half a flight's length, how far the landings reach, the middle of a flight and half its width, steps in a flight. */
const W = 3.55, C = 1.62, H = 1.8625, L = 1.25, R = 2.25, V = .62, S = .52, N = 10; export const DECK = H * 4, EAVES = 11.5, PEAK = 13.9;
const BLUE = '#3f6a86', DARK = '#33566d', UNDER = '#2a2622';
/** One solid piece in the tower's own frame: u along the stairs, v across, h above the pier. */
export interface Block { u: number; v: number; h: number; hu: number; hv: number; hh: number; /** Turned about the way across, for a flight of stairs. */ tilt?: number }
/** The four flights: height of the foot, the side they run on, the way they climb. */
const FLIGHTS = [0, 1, 2, 3].map(i => ({ h: H * i, m: i % 2 ? 1 : -1, up: i % 2 ? -1 : 1 }));
const landings = (): Block[] => [1, 2, 3].map(i => ({ u: (i % 2 ? 1 : -1) * (L + R) / 2, v: 0, h: H * i - .06, hu: (R - L) / 2, hv: V + S, hh: .06 }));
/** The deck lies in pieces around the hole its stairs come up through, over both flights and the landing below. */
const B = V + S + .06, floor = (): Block[] => { const y = DECK - .1; return [{ u: 0, v: (B + W) / 2, h: y, hu: W, hv: (W - B) / 2, hh: .1 }, { u: 0, v: -(B + W) / 2, h: y, hu: W, hv: (W - B) / 2, hh: .1 }, { u: -(L + W) / 2, v: 0, h: y, hu: (W - L) / 2, hv: B, hh: .1 }, { u: (R + W) / 2, v: 0, h: y, hu: (W - R) / 2, hv: B, hh: .1 }]; };
const steps = ({ h, m, up }: typeof FLIGHTS[number]): Block[] => Array.from({ length: N }, (_, i) => ({ u: up * (-L + (i + .5) * L * 2 / N), v: m * V, h: h + (i + 1) * H / N - .02, hu: L / N + .02, hv: S, hh: .02 }));
/** A flight as feet find it: one slope along the edges of the steps, up to the last of them. */
const slope = ({ h, m, up }: typeof FLIGHTS[number]): Block => { const a = Math.atan2(H, L * 2), t = .1, e = L * 2 / N; return { u: up * (-e + t * Math.sin(a)), v: m * V, h: h + H / 2 - t * Math.cos(a), hu: Math.hypot(H, L * 2) / 2, hv: S, hh: t, tilt: up * a }; };
/** Railings as straight runs: [u, v] to [u, v], and the height of each end. */
const rails = () => { const o: [number, number, number, number, number, number][] = []; for (const s of [1, -1]) o.push([-W + .05, s * (W - .05), W - .05, s * (W - .05), DECK, DECK], [s * (W - .05), -W + .05, s * (W - .05), W - .05, DECK, DECK], [-L, s * B, R, s * B, DECK, DECK]); // round the deck and along the hole
  o.push([R, -B, R, B, DECK, DECK], [-L, -B, -L, 0, DECK, DECK]);
  for (const { h, m, up } of FLIGHTS) { o.push([-L * up, m * (V + S), L * up, m * (V + S), h, h + H]); if (h) o.push([-L * up, m * (V - S) + .02 * m, L * up, m * (V - S) + .02 * m, h, h + H]); }
  for (const i of [1, 2, 3]) { const s = i % 2 ? 1 : -1; o.push([s * R, -V - S, s * R, V + S, H * i, H * i], [s * L, V + S, s * R, V + S, H * i, H * i], [s * L, -V - S, s * R, -V - S, H * i, H * i]); }
  return o; };
/** What a player walks on and bumps into. */
export function towerSolids(): Block[] {
  const o: Block[] = [...floor(), ...landings(), ...FLIGHTS.map(slope), ...FLIGHTS.map(f => steps(f)[N - 1])];
  for (const s of [1, -1]) for (const t of [1, -1]) o.push({ u: s * C, v: t * C, h: EAVES / 2, hu: .17, hv: .17, hh: EAVES / 2 });
  for (const [a, b, c, d, h, k] of rails()) if (h === k) o.push({ u: (a + c) / 2, v: (b + d) / 2, h: h + .55, hu: Math.max(.04, Math.abs(c - a) / 2), hv: Math.max(.04, Math.abs(d - b) / 2), hh: .55 });
  return o;
}
export function tower() {
  const k = new Kit(), w = new Timber(), steel = { c: BLUE, g: .5, m: .15 };
  for (const s of [1, -1]) for (const t of [1, -1]) { const u = s * C, v = t * C; k.cyl(.2, .2, EAVES + .1, { p: [u, EAVES / 2, v], ...steel }, 12); k.cyl(.3, .3, .05, { p: [u, .03, v], ...steel }, 12); pole(k, [u, DECK - 1.35, v], [u + s * 1.25, DECK - .3, v], .075, steel, 6); pole(k, [u, DECK - 1.35, v], [u, DECK - .3, v + t * 1.25], .075, steel, 6); pole(k, [u, EAVES - 1, v], [s * (W - .8), EAVES + .1, t * (W - .8)], .06, { c: DARK }, 5); }
  // the deck: planks on a deep steel edge, beams between the columns
  for (const f of floor()) w.deck([[f.u - f.hu, f.v - f.hv], [f.u + f.hu, f.v - f.hv], [f.u + f.hu, f.v + f.hv], [f.u - f.hu, f.v + f.hv]], DECK, [1, 0], .14, '#8f7c62');
  for (const f of floor()) k.box(f.hu * 2, .06, f.hv * 2, { p: [f.u, DECK - .09, f.v], c: UNDER, g: 1 });
  for (const s of [1, -1]) { k.box(W * 2 + .08, .34, .08, { p: [0, DECK - .19, s * W], ...steel }); k.box(.08, .34, W * 2, { p: [s * W, DECK - .19, 0], ...steel }); k.box(W * 2, .3, .14, { p: [0, DECK - .27, s * C], c: DARK, g: .6 }); k.box(.14, .3, W * 2, { p: [s * (s > 0 ? R + .1 : C), DECK - .27, 0], c: DARK, g: .6 }); k.box(L + R, .3, .06, { p: [(R - L) / 2, DECK - .17, s * B], ...steel }); }
  // the stairs: plates for steps between deep side beams, landings that stick out at both ends
  for (const f of FLIGHTS) { for (const q of steps(f)) k.box(q.hu * 2, .04, S * 2, { p: [q.u, q.h, q.v], c: DARK, g: .8 }); const a = Math.atan2(H, L * 2); for (const s of [1, -1]) k.box(Math.hypot(H, L * 2) + .12, .3, .06, { p: [0, f.h + H / 2 - .03, f.m * V + s * S], r: [0, 0, f.up * a], ...steel }); const y = (u: number) => f.h + H / 2 + f.up * u * H / L / 2 - .17; quad(k, [-L, y(-L), f.m * V - S], [L, y(L), f.m * V - S], [L, y(L), f.m * V + S], [-L, y(-L), f.m * V + S], { c: '#284a63', g: .8 }); }
  for (const q of landings()) { k.box(q.hu * 2, .12, q.hv * 2, { p: [q.u, q.h, q.v], c: DARK, g: .7 }); for (const s of [1, -1]) k.box(q.hu * 2 + .06, .26, .06, { p: [q.u, q.h - .06, s * q.hv], ...steel }); for (const s of [1, -1]) k.box(.06, .26, q.hv * 2, { p: [q.u + s * q.hu, q.h - .06, 0], ...steel }); }
  for (const h of [H * 2, H]) for (const s of [1, -1]) k.box(C * 2, .2, .1, { p: [0, h - .2, s * C], ...steel });
  for (const [a, b, c, d, h, e] of rails()) { for (const y of [.18, .48, .78, 1.08]) pole(k, [a, h + y, b], [c, e + y, d], y > 1 ? .036 : .024, steel, 6); const n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 1.75)); for (let i = 0; i <= n; i++) { const t = i / n, u = a + (c - a) * t, y = h + (e - h) * t, v = b + (d - b) * t; pole(k, [u, y, v], [u, y + 1.08, v], .03, steel, 6); } }
  // boards with a slanted plate at each side, white lamps at the corners
  for (const [u, v, r] of [[0, W - .28, 0], [0, -W + .28, Math.PI], [W - .28, 0, Math.PI / 2], [-W + .28, 0, -Math.PI / 2]] as const) { k.box(.12, .95, .12, { p: [u, DECK + .48, v], c: '#23382f' }); const g = (x: number, y: number, z: number): [number, number, number] => [u + Math.cos(r) * x + Math.sin(r) * z, DECK + y, v - Math.sin(r) * x + Math.cos(r) * z]; for (const [e, l, c, m] of [[.05, 0, '#23382f', .5], [.02, .012, '#d9dccf', .44], [.01, .016, '#6f8f9b', .3]] as const) quad(k, g(-m - e * .2, .88 + l, -.24 - e), g(m + e * .2, .88 + l, -.24 - e), g(m + e * .2, 1.2 + l, .16 + e), g(-m - e * .2, 1.2 + l, .16 + e), { c, g: .5 }); quad(k, g(-.5, 1.18, .19), g(.5, 1.18, .19), g(.5, .86, -.27), g(-.5, .86, -.27), { c: '#23382f' }); }
  for (const s of [1, -1]) for (const t of [1, -1]) { const u = s * (W - .1), v = t * (W - .1); k.box(.5, .13, .24, { p: [u, DECK + 1.24, v], r: [0, s * t * .78, 0], c: '#e4e6e2', g: .5 }); k.box(.4, .02, .18, { p: [u, DECK + 1.17, v], r: [0, s * t * .78, 0], c: '#fff1d0', e: 5 }); k.box(.09, .16, .09, { p: [u, DECK + 1.14, v], ...steel }); }
  // the roof: white sheets with raised seams, a dark edge, dark boards and beams under it
  const E = W + .08, c: [number, number][] = [[-E, -E], [E, -E], [E, E], [-E, E]]; for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], A: [number, number, number] = [a[0], EAVES, a[1]], Q: [number, number, number] = [b[0], EAVES, b[1]], P: [number, number, number] = [0, PEAK, 0], p: [number, number, number] = [0, PEAK - .22, 0]; quad(k, Q, A, P, P, { c: '#e6e7e3', g: .55 }); quad(k, [a[0], EAVES - .2, a[1]], [b[0], EAVES - .2, b[1]], p, p, { c: UNDER, g: .95 }); pole(k, A, P, .05, { c: '#d3d5d0', g: .5 }, 5); pole(k, [a[0] * .97, EAVES - .27, a[1] * .97], [0, PEAK - .36, 0], .07, { c: DARK }, 4);
    for (let j = 1; j < 9; j++) { const t = j / 9, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, f = 1 - Math.abs(t * 2 - 1), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, ex = x - mx * f, ez = z - mz * f; pole(k, [x, EAVES + .015, z], [ex, EAVES + (PEAK - EAVES) * f + .015, ez], .016, { c: '#d3d5d0', g: .5 }, 3); }
    k.box(i % 2 ? .07 : E * 2, .22, i % 2 ? E * 2 : .07, { p: [(a[0] + b[0]) / 2, EAVES - .1, (a[1] + b[1]) / 2], c: '#cfd1cc', g: .6 }); k.box(i % 2 ? .05 : E * 2 - .1, .12, i % 2 ? E * 2 - .1 : .05, { p: [(a[0] + b[0]) / 2 * .99, EAVES - .24, (a[1] + b[1]) / 2 * .99], c: '#22343f', g: .7 }); }
  for (const s of [1, -1]) { k.box(C * 2 + 3, .26, .14, { p: [0, EAVES - .2, s * C], c: DARK, g: .6 }); k.box(.14, .26, C * 2 + 3, { p: [s * C, EAVES - .2, 0], c: DARK, g: .6 }); }
  k.sph(.12, { p: [0, PEAK + .04, 0], c: '#b9bbb6' }, 8); return { steel: k.geo(), wood: w.geo() };
}
