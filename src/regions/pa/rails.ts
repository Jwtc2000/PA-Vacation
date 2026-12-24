/** Metal guard rails in town, mostly where a street ends at a bluff or a ravine, and the red diamond signs that stand behind them. Found in Mapillary street photos
 *  (their object outlines, sorted by eye) and placed by hand on the game's streets, up to about 2 m from where they stand. The road up to Hurricane Ridge has its own (ridgeroad.ts). */
import { PLAIN, layer } from '../../world/spec';
import type { Col, Geo, V3 } from '../../world/geo';

/** A rail: its corners (x, z, x, z, …), traffic on the left as you walk along it. `end`: a street ends here, with a diamond sign. `wood`: two logs between posts. */
export interface TownRail { p: number[]; end?: true; wood?: true }
export const TOWN_RAILS: TownRail[] = [
  { p: [-2836.5, 235, -2829.6, 227.2], wood: true },
  { p: [-2859.4, 129.4, -2862, 120, -2863, 113], end: true },
  { p: [-1769.8, 540.3, -1773.2, 545.5, -1774, 552], end: true },
  { p: [-1616.3, 375, -1616, 386], end: true },
  { p: [-1768, 149.5, -1762.8, 139.5] },
  { p: [-1590.7, -473.2, -1592, -480] },
  { p: [-1739, -568, -1752, -575.8] },
  { p: [-1351, 1109.3, -1342.7, 1114.8], end: true },
  { p: [-1430.6, 1017, -1428.6, 1029], end: true },
  { p: [-1274, 1131, -1262, 1133.4] },
  { p: [-1352, 1.7, -1357, 10.3], end: true },
  { p: [-1567.6, 266.6, -1572.3, 275], end: true },
  { p: [-1478.5, -471.6, -1492, -478.4], end: true },
  { p: [-1341, -256.8, -1333, -259.5, -1325, -261.6, -1317, -261.4] },
  { p: [-913.5, 1214.5, -923, 1213.6] },
  { p: [-592, -190, -608, -201.6, -620, -208.8, -629, -214.2] },
  { p: [-349, 422.4, -369, 409.8] },
  { p: [-217, -34.2, -231, -36.6] },
  { p: [-467, -305.4, -456.6, -299.2] },
  { p: [180.6, 820.8, 176.7, 814, 169, 808.8] },
  { p: [1790, 1007.7, 1760, 989.2] },
  { p: [1786, 1136.7, 1752, 1116.2] },
  { p: [1768, 1155.4, 1792, 1169.8] },
  { p: [3512, 1570.2, 3534, 1570.4] },
];

const P = (n: Parameters<typeof layer>[0]) => PLAIN + layer(n), STEEL: V3 = [118, 123, 126], POST: V3 = [122, 116, 104], LOG: V3 = [128, 112, 88], RED: V3 = [150, 22, 26], LIT: V3 = [222, 52, 48];
interface Stop { x: number; z: number; ux: number; uz: number }
/** Places along a rail, no more than `gap` metres apart, each with the way it runs there. */
export function stops(p: number[], gap = 3.9): Stop[] {
  const o: Stop[] = []; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / gap)); for (let k = i ? 1 : 0; k <= n; k++) o.push({ x: p[i] + dx * k / n, z: p[i + 1] + dz * k / n, ux: dx / L, uz: dz / L }); } return o;
}
export function townRails(at: (x: number, z: number) => number, g: Geo, col: Col | null, mine: (x: number, z: number) => boolean, near: boolean) {
  for (const r of TOWN_RAILS) {
    const l = stops(r.p), y = l.map(q => at(q.x, q.z)), pt = (i: number, out: number, h: number): V3 => [l[i].x - l[i].uz * out, y[i] + h, l[i].z + l[i].ux * out]; // out: away from the traffic
    for (let i = 0; i + 1 < l.length; i++) {
      const a = l[i], b = l[i + 1]; if (!mine((a.x + b.x) / 2, (a.z + b.z) / 2)) continue; const L = Math.hypot(b.x - a.x, b.z - a.z), n: V3 = [a.uz, 0, -a.ux], back: V3 = [-n[0], 0, -n[2]];
      if (r.wood) { g.set(P('planks'), LOG); const c = [(a.x + b.x) / 2, (y[i] + y[i + 1]) / 2, (a.z + b.z) / 2]; for (const h of [.34, .68]) g.box(c[0], c[1] + h, c[2], L, .15, .13, a.ux, a.uz, true); }
      else {
        g.set(P('plaster'), STEEL); const W = near ? [[0, .41], [-.07, .48], [0, .56], [0, .6], [-.07, .67], [0, .74]] : [[0, .41], [0, .74]];
        for (let k = 0; k + 1 < W.length; k++) { const [o0, h0] = W[k], [o1, h1] = W[k + 1]; g.quad(pt(i, o0, h0), pt(i + 1, o0, h0), pt(i + 1, o1, h1), pt(i, o1, h1), [n[0] * .97, (o1 - o0) * 3, n[2] * .97], [0, h0, L, h0, L, h1, 0, h1]); }
        g.quad(pt(i + 1, .03, .41), pt(i, .03, .41), pt(i, .03, .74), pt(i + 1, .03, .74), back, [0, 0, L, 0, L, .33, 0, .33]);
      }
      col?.quad(pt(i, 0, -.3), pt(i + 1, 0, -.3), pt(i + 1, 0, .95), pt(i, 0, .95));
    }
    l.forEach((q, i) => {
      if (!mine(q.x, q.z)) return; g.set(P('planks'), r.wood ? LOG : POST); const [x, , z] = pt(i, r.wood ? 0 : .12, 0), h = r.wood ? .92 : .82; g.box(x, y[i] - .4, z, .18, h + .4, r.wood ? .2 : .17, q.ux, q.uz);
      if (!r.wood && (!i || i === l.length - 1)) { g.set(P('plaster'), STEEL); const s = i ? 1 : -1; g.box(q.x + q.ux * s * .1, y[i] + .41, q.z + q.uz * s * .1, .24, .33, .13, q.ux, q.uz, true); } // the rounded end piece
    });
    if (!r.end) continue; const m = l[l.length >> 1]; if (!mine(m.x, m.z)) continue;
    const X = m.x - m.uz * .7, Z = m.z + m.ux * .7, Y = at(X, Z), n: V3 = [m.uz, 0, -m.ux], s = .32, c = Y + 1.75, f = (u: number, h: number, o: number): V3 => [X + m.ux * u + n[0] * o, c + h, Z + m.uz * u + n[2] * o];
    g.set(P('metal'), [150, 153, 154]); g.box(X, Y - .3, Z, .06, 2.4, .05, m.ux, m.uz); g.set(P('plaster'), RED); g.quad(f(0, -s, .05), f(s, 0, .05), f(0, s, .05), f(-s, 0, .05), n, [0, 0, .4, 0, .4, .4, 0, .4]); g.set(P('metal'), [120, 122, 123]); g.quad(f(-s, 0, .035), f(0, s, .035), f(s, 0, .035), f(0, -s, .035), [-n[0], 0, -n[2]], [0, 0, .4, 0, .4, .4, 0, .4]);
    if (near) { g.set(P('plaster'), LIT); for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const u = (i + j) * .085, h = (i - j) * .085, w = .032; g.quad(f(u - w, h - w, .06), f(u + w, h - w, .06), f(u + w, h + w, .06), f(u - w, h + w, .06), n, [0, 0, w, 0, w, w, 0, w]); } }
  }
}
