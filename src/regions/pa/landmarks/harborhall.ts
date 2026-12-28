/** The dark events hall between Front Street and the waterfront trail: charcoal concrete panels with thin joints, bands of rust-brown slats at the foot, and a long box of blue-green glass that stands out over the ground floor all along Oak Street, with dark fins in front of it at the street corner.
 *  Built after the 2017 lidar, so it is measured from street photos of 2026 on all four sides (Mapillary contributors, CC BY-SA 4.0) and set by the map's outline. The roof is by eye.
 *  Every wall is given by two points of the map, from left to right as seen from outside; heights are above the ground floor. */
import type * as THREE from 'three';
import type { V3 } from '../../../world/geo';
import type { Terrain } from '../../../world/types';
import { mat, Site, type Hole, type Side } from './build';
import { LOTS } from './lots';

/** Tops: the ground floor and the soffit, the dark joint, the charcoal walls, the glass box, the black stage tower. */
export const Y = { low: 4.3, joint: 7, grey: 10.3, glass: 11.2, tower: 13.2 };
const GREY: V3 = [98, 100, 107], RUST = '#3a251f', GROOVE = '#1f1512', DARK = '#1b1c1f', JOINT = '#2c2d30', TEAL = '#46707e', DEEP = '#22343b', BAR = '#26343a', FASCIA = '#55585b', FOOT = -1.4;
type M = [number, number];
/** Corners on the map: the charcoal block from the trail's end round by the west to the street, the bend in the street wall, and the glass box. */
const NW: M = [-318.99, -352.29], SW: M = [-335.84, -314.46], BEND: M = [-317.8, -304.4], S2: M = [-299.4, -295.7], G0: M = [-300.7, -294.3], G1: M = [-289.76, -290.51], G2: M = [-265.18, -331.88], G3: M = [-292.75, -344.27], N2: M = [-293.6, -341.75], E1: M = [-288.8, -292.1], E2: M = [-266.97, -328.87];

export function harborhall(T: { at(x: number, z: number): number }) {
  const s = new Site(LOTS.harborhall, T), at = (m: M) => s.here(m), edge = (a: M, b: M) => s.edge(a, b);
  const solid = (S: Side, a: number, b: number, y0: number, y1: number) => { const c = S.W((a + b) / 2, y0, -.15), d = S.D(1, 0, 0); s.col.box(c[0], c[1], c[2], b - a, y1 - y0, .3, d[0], d[2]); };
  /** Charcoal panels from u0 to u1, their thin joints in rows that do not line up. */
  const panels = (S: Side, u0: number, u1: number, y0: number, y1: number, holes: Hole[] = [], seed = 0) => {
    S.wall(mat('concrete'), GREY, u0, u1, y0, y1, holes, .25); solid(S, u0, u1, y0, y1); const clear = (u: number, y: number) => !holes.some(h => Math.abs(u - h.t) < h.w / 2 + .05 && y > h.y0 && y < h.y1);
    const rows = [y0, 2.15, Y.low, Y.joint, 8.75, y1].filter((y, i, r) => y >= y0 && y <= y1 && (!i || y > r[i - 1] + .3)); rows.forEach((y, i) => {
      if (i && y < y1) for (let u = u0; u < u1 - .01; u += 1.35) { const w = Math.min(1.35, u1 - u); if (clear(u + w / 2, y)) S.p(u + w / 2, y, .004, w, y === Y.joint ? .07 : .018, .012, y === Y.joint ? '#17181a' : JOINT); }
      const top = rows[i + 1]; if (top !== undefined) for (let u = u0 + (((i + seed) % 3) * .45 + .4); u < u1 - .2; u += 1.35) if (clear(u, (y + top) / 2)) S.p(u, (y + top) / 2, .004, .018, top - y, .012, JOINT);
    });
  };
  /** Rust-brown upright slats of uneven width over a dark back. */
  const slats = (S: Side, u0: number, u1: number, v = 0, y1 = Y.low) => { const n = Math.max(1, Math.round((u1 - u0) / .52)), w = (u1 - u0) / n; S.p((u0 + u1) / 2, (FOOT + y1) / 2, v - .02, u1 - u0, y1 - FOOT, .06, GROOVE); for (let i = 0; i < n; i++) { const k = i % 3 === 1 ? .74 : .86; S.p(u0 + w * (i + .5), (.12 + y1) / 2, v + .035, w * k, y1 - .12, .07, i % 2 ? RUST : '#42291f'); } };
  const pane = (S: Side, u0: number, u1: number, y0: number, y1: number, v: number, c: string, e = 1.2) => S.p((u0 + u1) / 2, (y0 + y1) / 2, v, u1 - u0, y1 - y0, .03, c, 0, { g: .06, m: .25, e });
  /** A window or a glazed door at the foot, set back a little in a black frame. */
  const window = (S: Side, u: number, w: number, y0 = .12, y1 = Y.low - .1, door = false) => { pane(S, u - w / 2, u + w / 2, y0, y1, -.1, DEEP, 1.6); for (const e of [-1, 1]) { S.p(u + e * (w / 2 - .04), (y0 + y1) / 2, -.05, .08, y1 - y0, .1, DARK); S.p(u, e > 0 ? y1 - .04 : y0 + .05, -.05, w, .1, .1, DARK); } S.p(u, y0 + 2.45, -.05, w, .08, .09, DARK); if (door) { S.p(u, y0 + 1.2, -.05, .1, 2.4, .1, DARK); for (const e of [-1, 1]) S.p(u + e * .14, y0 + 1.15, .02, .035, 1.3, .035, '#c9cccc', 0, { m: .8, g: .3 }); } };
  /** Glass in upright strips: mullions, the bars between the floors, and a dark band along the top. */
  const glazing = (S: Side, u0: number, u1: number, bay: number) => {
    pane(S, u0, u1, Y.low, Y.glass - .25, 0, TEAL); const n = Math.round((u1 - u0) / bay), w = (u1 - u0) / n; for (let i = 0; i <= n; i++) S.p(u0 + i * w, (Y.low + Y.glass) / 2 - .1, .03, .055, Y.glass - Y.low - .2, .06, BAR);
    for (const y of [Y.low + .95, 8.5]) S.p((u0 + u1) / 2, y, .03, u1 - u0, .05, .05, BAR); S.p((u0 + u1) / 2, Y.low + .48, .017, u1 - u0, .9, .01, '#5a8a96', 0, { g: .1, m: .2 }); S.p((u0 + u1) / 2, 9.7, .017, u1 - u0, 2.2, .01, '#3a6272', 0, { g: .06, m: .25, e: 1.1 });
    S.p((u0 + u1) / 2, Y.glass - .13, .04, u1 - u0 + .1, .27, .14, FASCIA, 0, { m: .4, g: .5 }); S.p((u0 + u1) / 2, Y.low - .06, .02, u1 - u0 + .06, .22, .1, FASCIA, 0, { m: .4, g: .5 }); solid(S, u0, u1, Y.low, Y.glass);
  };
  /** Small white dashes near the corners, like a chart of stars. */
  const stars = (S: Side, u0: number, u1: number) => { for (let u = u0; u < u1; u += .42) S.p(u, 9.45, .006, .2, .035, .012, '#a9acae'); for (const [f, h] of [[.38, 1.5], [.62, .9], [.84, 1.7]]) for (let y = 0; y < h; y += .3) S.p(u0 + (u1 - u0) * f, 9.45 - h * .45 + y, .006, .03, .17, .012, '#a9acae'); };

  // ---- the west wall: charcoal down to the ground with the loading door by the water, then the slats with four windows
  { const [S, L] = edge(NW, SW), dock: Hole = { t: 16.4, y0: FOOT, y1: 4.5, w: 7.6 }, a = L * .634; panels(S, 0, a, FOOT, Y.grey, [dock]); panels(S, a, L, Y.low, Y.grey, [], 1); S.p(dock.t, 1.6, -.22, dock.w, 6, .05, DARK); for (let y = .5; y < 4.4; y += .55) S.p(dock.t, y, -.18, dock.w, .03, .03, '#33353a');
    let u = a; for (const [t, w] of [[.692, 1.5], [.778, 1.35], [.856, 1.15], [.906, 1]]) { const c = L * t; slats(S, u, c - w / 2); S.p(c, -.6, -.02, w, 1.6, .06, GROOVE); window(S, c, w); u = c + w / 2; } slats(S, u, L); solid(S, a, L, FOOT, Y.low); stars(S, L - 9, L - 1); for (const q of [3, L - 1.2]) S.p(q, 5, .08, .13, .1, .16, '#b9bcbc'); }
  // ---- the street wall up to the bend: slats, four windows and a recessed door
  { const [S, L] = edge(SW, BEND), e = 18.2; panels(S, 0, e, Y.low, Y.grey, [], 2); panels(S, e, L, FOOT, Y.grey); let u = 0; for (const [a, b] of [[4.55, 5.8], [6.4, 7.5], [8.1, 9.2], [9.95, 11]]) { slats(S, u, a); S.p((a + b) / 2, -.6, -.02, b - a, 1.6, .06, GROOVE); window(S, (a + b) / 2, b - a); u = b; } slats(S, u, 13); slats(S, 15.8, e); S.p(14.4, 2.1, -.2, 2.8, 4.4, .04, DARK); window(S, 14.4, 2.6, .05, 3.4, true); solid(S, 0, e, FOOT, Y.low); stars(S, 1.2, 11); S.p(.7, 1.5, .05, .28, .7, .02, '#b9a58a'); }
  // ---- from the bend to the glass: charcoal, and a black slot with a tall window
  { const [S, L] = edge(BEND, S2), a = L - 4.2, b = L - 2.5; panels(S, 0, a, FOOT, Y.grey, [], 1); panels(S, b, L + 1.2, FOOT, Y.grey, [], 2); S.p((a + b) / 2, (FOOT + Y.grey) / 2, -.12, b - a, Y.grey - FOOT, .1, DARK); solid(S, a, b, FOOT, Y.grey); pane(S, a + .08, b - .08, 4.9, 7.6, -.05, TEAL); pane(S, a + .08, b - .08, .1, 2.3, -.05, DEEP); S.p((a + b) / 2, 4.85, -.03, b - a, .07, .08, '#34373a'); S.p((a + b) / 2, 7.65, -.03, b - a, .07, .08, '#34373a'); }
  // ---- the ground floor under the glass at the street corner: slats, then the glazed front with its doors
  { const [S, L] = edge(S2, E1); slats(S, 0, 2.7, .02); pane(S, 2.7, L, 0, Y.low - .1, -.06, DEEP, 1.8); for (let i = 0, n = 6; i <= n; i++) S.p(2.7 + (L - 2.7) * i / n, 2.1, 0, .09, 4.3, .12, DARK); for (const y of [.05, 2.5, 3.4]) S.p((2.7 + L) / 2, y, 0, L - 2.7, .09, .12, DARK); for (const i of [2.5, 3.5]) for (const e of [-1, 1]) S.p(2.7 + (L - 2.7) * i / 6 + e * .12, 1.15, .07, .035, 1.5, .035, '#cfd2d2', 0, { m: .8, g: .3 }); solid(S, 0, L, FOOT, Y.low); S.p(L / 2, FOOT / 2, -.05, L, -FOOT, .1, '#77756f'); }
  // ---- Oak Street: dark glass, slats, glass from the ground up, slats again with two tall windows
  { const [S, L] = edge(E1, E2), g0 = 7.6, g1 = L - 13.4; S.p(L / 2, FOOT / 2, .02, L, -FOOT + .1, .1, DARK); pane(S, 0, .9, 0, Y.low, -.02, DEEP); slats(S, .9, g0); pane(S, g0, g1, .05, Y.low, 0, DEEP, 1.8); const n = 15; for (let i = 0; i <= n; i++) S.p(g0 + (g1 - g0) * i / n, 2.1, .03, .055, 4.3, .06, BAR); for (const y of [.5, 3.9]) S.p((g0 + g1) / 2, y, .03, g1 - g0, .05, .05, BAR); let u = g1; for (const [a, b] of [[7.7, 9.25], [10.6, 12.05]]) { slats(S, u, g1 + a); window(S, g1 + (a + b) / 2, b - a); u = g1 + b; } S.p(g1 + 11.3, 3.75, -.02, 1.4, .8, .08, DARK); slats(S, u, L); solid(S, 0, L, FOOT, Y.low); }
  // ---- the trail side under the glass: tall windows between slats, then charcoal with a stage door, then the plain wall to the water end
  { const [S, L] = edge(E2, N2); S.p(L / 2, FOOT / 2, .01, L, -FOOT + .1, .08, DARK); let u = 0; for (const c of [2.4, 5.7, 9, 12.3, 15.6, 18.9]) { slats(S, u, c - 1.15); window(S, c, 2.3, .1, Y.low - .1, c === 9 || c === 12.3); u = c + 1.15; } slats(S, u, L - 8.9); panels(S, L - 8.9, L, FOOT, Y.low); solid(S, 0, L - 8.9, FOOT, Y.low); }
  { const [S, L] = edge(N2, NW), doors: Hole[] = [1.1, 12.9].map(t => ({ t, y0: 0, y1: 2.95, w: 1.25 })); panels(S, 0, L, FOOT, Y.grey, doors, 1); for (const { t } of doors) { S.p(t, 1.1, -.18, 1.05, 2.2, .05, '#232529'); S.p(t, 2.6, -.18, 1.05, .6, .04, DEEP, 0, { g: .1, e: 2 }); for (const e of [-1, 1]) S.p(t + e * .57, 1.47, -.1, .1, 2.95, .16, DARK); S.p(t, 2.24, -.1, 1.2, .08, .16, DARK); S.p(t + .4, 1.05, -.12, .05, .18, .08, '#c3c6c6', 0, { m: .7, g: .3 }); S.p(t + 1.05, 1.2, .02, .14, .2, .05, '#8b9090'); } stars(S, L - 9, L - .8); for (const q of [9, L - .8]) S.p(q, 5.1, .08, .13, .1, .16, '#b9bcbc');
    // the landing and steps with two black handrails at the first door, on a low concrete footing
    for (let i = 0; i < 3; i++) { const q = S.L(-.9 - i * .32, 1); s.k.box(.34, .75 - i * .16, 1.7, { p: [q[0], -.16 - i * .08 - (.75 - i * .16) / 2 + .16, q[1]], r: [0, S.a, 0], c: '#8b8983', g: .95 }); } { const q = S.L(.6, 1); s.k.box(2.7, .8, 1.7, { p: [q[0], -.42, q[1]], r: [0, S.a, 0], c: '#6f6e69', g: .95 }); } for (const v of [.3, 1.8]) for (const [p, h] of [[-.7, .95], [-1.7, .6]] as const) { S.p(p, h / 2 - .1, v, .045, h + .2, .045, DARK); if (p === -.7) S.p(-1.2, .84, v, 1.08, .045, .045, DARK, .33); } }
  // ---- the glass box: its street end with fins, all along Oak Street, its end over the trail, and the short returns
  { const [W, w] = edge(G0, G1); glazing(W, 0, w, 1.35); for (let i = 0; i < 10; i++) fin(W, w, Y.low + .75 + i * .63); const [E, e] = edge(G1, G2); glazing(E, 0, e, 1.415); const [N, n] = edge(G2, G3); glazing(N, 0, n, 1.44); const [X, x] = edge(G3, N2); pane(X, 0, x, Y.low, Y.glass, 0, '#2a4a54'); trim(X, x); const [V, v] = edge([S2[0] + .2, S2[1] - .35], G0); pane(V, 0, v, Y.low, Y.glass, 0, DARK);
    s.pic(...((): V3 => { const q = E.L(4.6, .07); return [q[0], 8.4, q[1]]; })(), E.a, 3.6, 3.6, 512, (c, a, h) => { c.fillStyle = '#46707e'; c.fillRect(0, 0, a, h); c.fillStyle = '#6d9299'; c.font = `600 ${h * .19}px "Arial Narrow", Arial, sans-serif`; c.textAlign = 'left'; ['STRAIT', 'STAGE &', 'EVENTS', 'HALL'].forEach((t, i) => c.fillText(t, a * .06, h * (.16 + i * .225))); }, .06); }
  function fin(S: Side, w: number, y: number) { S.p(w / 2, y, .42, w + .2, .05, .3, DARK, 0, { m: .4, g: .5 }); if (y < Y.low + .8) for (const u of [.05, w * .25, w * .5, w * .75, w - .05]) S.p(u, 7.6, .32, .05, 6.4, .5, DARK, 0, { m: .4, g: .5 }); }
  function trim(S: Side, w: number) { S.p(w / 2, Y.glass - .13, .02, w, .27, .1, FASCIA); S.p(w / 2, Y.low - .06, .02, w, .22, .1, FASCIA); S.p(w / 2, 8.5, .02, w, .05, .05, BAR); }
  // ---- soffit, roofs and the black stage tower with its own parapet
  const P = (...m: M[]) => m.map(at), roof = (m: M[], y: number, c: V3 = [206, 207, 204]) => s.flat(P(...m), y, c); s.face(P(G0, G1, G2, G3, N2).map(([x, z]): V3 => [x, Y.low - .16, z]), '#232427'); roof([NW, SW, BEND, S2, N2], Y.grey - .35); roof([G0, G1, G2, G3], Y.glass - .3);
  const tower: M[] = [[-322.2, -315.1], [-290.4, -302], [-282.9, -320.7], [-313.4, -334.9]]; tower.forEach((a, i) => { const [S, L] = edge(a, tower[(i + 1) % 4]); S.p(L / 2, (Y.grey - .4 + Y.tower) / 2, -.1, L, Y.tower - Y.grey + .4, .2, '#26272a', 0, { g: .8 }); solid(S, 0, L, Y.grey - .4, Y.tower); for (let u = 3.2; u < L; u += 3.2) S.p(u, (Y.grey + Y.tower) / 2, .006, .03, Y.tower - Y.grey, .012, '#151618'); }); roof(tower, Y.tower - .2);
  // the walls' tops, seen from the roof side, and the machines on the west strip
  for (const [a, b] of [[NW, SW], [SW, BEND], [BEND, S2], [N2, NW]] as [M, M][]) { const [S, L] = edge(a, b); S.p(L / 2, Y.grey - .16, -.16, L, .4, .3, '#3c3d41'); } for (const [X, Z, w, d, h] of [[-318.5, -345.5, 2.6, 1.6, 1.3], [-321.5, -334, 3.2, 4.2, 1.9], [-324.8, -326.5, 3, 1.8, 1.2], [-328.6, -319, 2, 2.6, 1.2]]) { const q = at([X, Z]); s.st(q[0], Y.grey - .4, q[1], w, h, d, '#a9adac', .6, { m: .3 }); }
  return s;
}
export const buildHarborHall = (T: Terrain, arch: THREE.Material) => harborhall(T).finish('Strait Stage and Events Hall', arch, 36);
