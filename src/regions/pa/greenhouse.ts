/** Greenhouses (`gh`, tools/pa/make_greenhouses.py): cloudy plastic sheets on a thin white frame, with the green of the plants showing through low down. */
import type { BData, Terrain } from '../../world/types';
import { type Col, type Geo, type V3 } from '../../world/geo';
import { LAYERS, PLAIN } from '../../world/spec';

const P = (n: typeof LAYERS[number]) => PLAIN + LAYERS.indexOf(n), SHEET: V3 = [150, 160, 156], LOW: V3 = [98, 106, 92], ROOF: V3 = [176, 184, 181], FRAME: V3 = [232, 234, 232], BED = 1;
export function greenhouse(b: BData, g: Geo, col: Col | null, T: Terrain, near: boolean) {
  if (b.r.t !== 'g') return; const [cx, cz, w, l, a, rh] = b.r.r[0], ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux, top = b.g + b.e, ry = b.g + rh, foot = b.g - .8, hw = w / 2, hl = l / 2, rise = ry - top;
  const p = (s: number, t: number, y: number): V3 => [cx + ux * s + vx * t, y, cz + uz * s + vz * t], slen = Math.hypot(hl, rise), up = hl / slen, out = rise / slen, bed = Math.max(b.gm, b.g) + BED;
  const wall = (s0: number, t0: number, s1: number, t1: number, nx: number, nz: number) => { const [ax, , az] = p(s0, t0, 0), [bx, , bz] = p(s1, t1, 0); g.set(P('plaster'), LOW); g.wall(ax, az, bx, bz, foot, bed, nx, nz); g.set(P('plaster'), SHEET); g.wall(ax, az, bx, bz, bed, top, nx, nz); col?.wall(ax, az, bx, bz, foot, top); };
  for (const s of [1, -1]) {
    wall(-hw, s * hl, hw, s * hl, vx * s, vz * s); wall(s * hw, -hl, s * hw, hl, ux * s, uz * s);
    g.set(P('plaster'), SHEET); g.tri(p(s * hw, -hl, top), p(s * hw, hl, top), p(s * hw, 0, ry), [ux * s, 0, uz * s], [0, 0, l, 0, hl, rise]);
    const q = [p(-hw - .1, s * hl, top), p(hw + .1, s * hl, top), p(hw + .1, 0, ry), p(-hw - .1, 0, ry)] as const; g.set(P('plaster'), ROOF); g.quad(...q, [vx * s * out, up, vz * s * out], [0, 0, w, 0, w, slen, 0, slen]); col?.quad(...q);
    if (!near) continue; g.set(P('plaster'), FRAME); const n = Math.max(2, Math.round(w / 1.8)), y = (t: number) => ry - rise * t / hl + .02;
    for (let i = 0; i <= n; i++) { const x = -hw + w * i / n; g.beam(p(x, s * (hl + .02), foot), p(x, s * (hl + .02), top), .07); g.beam(p(x, s * hl, y(hl)), p(x, 0, y(0)), .05); }
    for (const t of [hl, hl / 2]) g.beam(p(-hw, s * t, y(t)), p(hw, s * t, y(t)), t === hl ? .1 : .05); g.beam(p(-hw, s * (hl + .02), bed), p(hw, s * (hl + .02), bed), .06);
    for (const t of [-hl, -hl / 3, hl / 3, hl]) g.beam(p(s * (hw + .02), t, foot), p(s * (hw + .02), t, y(Math.abs(t)) - .02), .07); for (const h of [bed, top]) g.beam(p(s * (hw + .02), -hl, h), p(s * (hw + .02), hl, h), .06);
  }
  if (near) { g.set(P('plaster'), FRAME); g.beam(p(-hw - .1, 0, ry + .03), p(hw + .1, 0, ry + .03), .1); }
  if (near) for (const [x, z, nx, nz] of b.en ?? []) { const y = T.at(x + nx, z + nz); g.set(P('plaster'), FRAME); g.box(x + nx * .05, y - .1, z + nz * .05, 1.1, 2.2, .1, nz, -nx, true); g.set(P('plaster'), SHEET); g.box(x + nx * .09, y + .1, z + nz * .09, .8, 1.85, .06, nz, -nx, true); }
}
