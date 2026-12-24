/** Most older houses in Port Angeles stand on a foundation half a metre to a metre high, with steps and a railing up to the front door. The 2017 lidar has the height of the eaves, and a storey of a house
 *  is about 2.6 m high there, so what is left under it is the foundation. */
import type { BData } from '../../world/types';
import type { Geo, V3 } from '../../world/geo';
import { REGION } from '../../core/region';
import { layer, PLAIN } from '../../world/spec';
import { hash } from '../../world/types';

/** Highest foundation: above that the wall is a taller storey or an attic. */
export const MOST = 1.05, STOREY = 2.6;
/** The floor of a house, from y0 near the ground up to where its storeys fit under the eaves; a roof over the door needs a little more room. */
export function raised(b: BData, y0: number, nf: number, uw = REGION.uw) { if (uw || b.bg || b.s !== 'house') return y0; const up = b.g + b.e - (b.hd ? 2.95 : STOREY) - (nf - 1) * 2.7 - y0; return up < .12 ? y0 : y0 + Math.min(MOST, up); }
/** On half of the houses the siding runs on down over the foundation (GLSL, in the wall shader: height from the floor). */
export const LOW_SIDING = REGION.uw ? '0.' : '(sid==0?-.62*step(.5,h21(vec2(vA.w*53.,29.))):0.)';

/** Railings down both sides of the steps to a front door. at: a place from metres along the wall and out of it. top: height of the landing. low: of the ground at the foot. from, to: how far out the steps begin and end. */
export function railing(b: BData, g: Geo, at: (a: number, out: number) => [number, number], ux: number, uz: number, nx: number, nz: number, top: number, low: number, from: number, to: number, half: number) {
  if (top - low < .42 || to - from < .25) return; const k = hash(b.i, 171), c: V3 = k < .55 ? [226, 223, 214] : k < .8 ? [120, 82, 54] : [44, 46, 48], w = k < .8 ? .09 : .045; g.set(PLAIN + layer(k < .8 ? 'plaster' : 'metal'), c); const H = .88, L = Math.hypot(to - from, top - low);
  for (const s of [-1, 1]) {
    const a = s * (half + .04), post = (o: number, y: number, h: number) => { const [x, z] = at(a, o); g.box(x, y, z, w, h, w, ux, uz); }; post(from, top - .1, H + .12); post(to, low - .15, H + .2);
    // hand rail and lower rail along the slope, each a flat board seen from the sides and from above
    for (const [y, t] of [[H, .08], [.16, .05]] as const) { const p = (o: number, d: number, e: number): V3 => { const [x, z] = at(a + d, o); return [x, (o === from ? top : low) + y + e, z]; }; const e = w * .45;
      for (const d of [-e, e]) { const f = d > 0 ? 1 : -1; g.quad(p(from, d, 0), p(to, d, 0), p(to, d, t), p(from, d, t), [ux * f, 0, uz * f], [0, 0, L, 0, L, t, 0, t]); } g.quad(p(from, -e, t), p(to, -e, t), p(to, e, t), p(from, e, t), [nx * (top - low) / L, (to - from) / L, nz * (top - low) / L], [0, 0, L, 0, L, w, 0, w]); }
    const n = Math.max(1, Math.round((to - from) / .16)); for (let i = 1; i < n; i++) { const t = i / n, [x, z] = at(a, from + (to - from) * t); g.box(x, top + (low - top) * t + .18, z, w * .4, H - .16, w * .4, ux, uz); }
  }
}
