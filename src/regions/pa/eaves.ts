/** What runs along the edge of a house roof: the board under the shingles, a gutter, and the downspouts that take its water to the ground. Also how dark and how mossy the shingles are.
 *  In the street photos nearly every house has gutters, white more often than not, and the roofs are far darker than the summer aerial photos that BData.rc comes from: beside the street in
 *  the same picture about .8 times as bright, where the game had 2.3. */
import type { BData } from '../../world/types';
import { rgb, type Geo, type V3 } from '../../world/geo';
import { REGION } from '../../core/region';
import { layer, PLAIN } from '../../world/spec';
import { hash } from '../../world/types';
import { LOW_SIDING } from './stoop';
import { eaveOf, roofAt } from './wings';
import { frontFloor } from './fronts';
import { ONE, pitch } from './oddroofs';

const PLASTER = PLAIN + layer('plaster'), OUT = .45, STEP = .5;
/** Shingles as they look from the street. */
export const DARK = .64;
export const roofing = (rc: V3, uw = REGION.uw): V3 => uw ? rc : [rc[0] * DARK, rc[1] * DARK, rc[2] * DARK];
/** Share of a house's roof under moss: none on most, a few clumps on one in six. */
export const moss = (b: BData, uw = REGION.uw) => { if (uw) return 0; const h = hash(b.i, 131); return h > .82 ? .12 + (h - .82) * 1.7 : 0; };
/** Moss on the shingles, for the building shader: vA.w holds the share. It starts in the shade of the ridge's north side and grows in clumps. */
export const MOSS = REGION.uw ? '' : `if(sid==${PLAIN + layer('shingle')}&&vA.w>.01&&N.y>.4){float mk=vA.w*(N.z<-.05?1.25:.75),mn=fbm(vWP.xz*.8)*.6+fbm(vWP.zx*4.3)*.4;mk=smoothstep(.78-mk*.62,.9-mk*.5,mn);base=mix(base,mix(vec3(.075,.066,.024),vec3(.042,.052,.018),vn(vWP.xz*7.)),mk*.8);bump*=1.+mk;}`;
/** The concrete a house stands on, where its siding stops short of the ground: three in four show some. */
export const FOOTING = REGION.uw ? '' : `if(sid==0){float fq=h21(vec2(vA.w*37.,17.)),ft=fq<.75&&${LOW_SIDING}>-.1?.06+fq*.3:0.;if(vU.y<ft&&vU.y>=0.){base=vec3(.36,.35,.33)*(.85+.3*vn(vec2(vU.x*1.7,vU.y*3.)));lay=3;texAmt=1.;}else base*=1.-.35*step(.01,ft)*(1.-smoothstep(ft,ft+.05,vU.y));}`;

/** An edge of a wing's roof that water runs to: middle of the edge, the way along it, the way out, half its length. */
export interface Edge { /** Which side of the ridge, 0 for the ends of a hip. */ s: number; x: number; z: number; tx: number; tz: number; nx: number; nz: number; h: number }
export const edges = (r: number[]): Edge[] => {
  const [cx, cz, w, l, a, , kind] = r, hip = kind === 1, ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux, e = hip ? OUT : OUT * .8, o: Edge[] = [];
  for (const s of kind === ONE ? [1] : [1, -1]) { o.push({ s, x: cx + vx * s * l / 2, z: cz + vz * s * l / 2, tx: ux, tz: uz, nx: vx * s, nz: vz * s, h: w / 2 + e }); if (hip) o.push({ s: 0, x: cx + ux * s * w / 2, z: cz + uz * s * w / 2, tx: vx, tz: vz, nx: ux * s, nz: uz * s, h: l / 2 + OUT }); }
  return o;
};
/** Stretches of an edge that no other part of the roof covers, as distances from its middle. porch: stretches where a low gable reaches out over it. */
export function runs(b: BData, r: number[], q: Edge, ey: number, porch: [number, number][] = []): [number, number][] {
  const n = Math.max(2, Math.ceil(q.h * 2 / STEP)), o: [number, number][] = []; let from: number | null = null;
  for (let i = 0; i <= n; i++) {
    const t = -q.h + q.h * 2 * i / n, free = !porch.some(([a, c]) => t > a && t < c) && [.1, OUT].every(d => roofAt(b, q.x + q.tx * t + q.nx * d, q.z + q.tz * t + q.nz * d, r) < ey - .3);
    if (free && from === null) from = t; if (from !== null && (!free || i === n)) { const to = free ? t : t - q.h * 2 / n; if (to - from > .8) o.push([from, to]); from = null; }
  }
  return o;
}
/** Stretches of an edge that the roof of a porch in front takes over. */
const before = (b: BData, q: Edge): [number, number][] => (b.pf ?? []).filter(f => f[5] < 3).flatMap(f => { const [x0, z0, x1, z1] = frontFloor(b, f), on = (x: number, z: number) => (x - q.x) * q.tx + (z - q.z) * q.tz, off = ((x0 + x1) / 2 - q.x) * q.nx + ((z0 + z1) / 2 - q.z) * q.nz, a = on(x0, z0), c = on(x1, z1); return Math.abs(off) < .8 && Math.abs(Math.abs(c - a) - Math.hypot(x1 - x0, z1 - z0)) < .1 ? [[Math.min(a, c) - .3, Math.max(a, c) + .3] as [number, number]] : []; });
/** Houses whose eaves the street photos show in a colour of their own. */
const EAVES: Record<number, V3> = { 6466: [84, 70, 58] };
/** The colour of a house's bargeboards and gutters where a photo shows it: that of its trim. */
export const edgeColour = (b: BData): V3 | undefined => EAVES[b.i] ?? (b.tr && b.s === 'house' ? rgb(b.tr) : undefined);
/** ground: height of the ground at a place. */
export function eaves(b: BData, i: number, g: Geo, ground: (x: number, z: number) => number) {
  if (b.r.t !== 'g') return; const r = b.r.r[i], hip = r[6]; if (hip === 2) return;
  const k = hash(b.i, 137), trim: V3 = edgeColour(b) ?? (k < .62 ? [226, 222, 212] : k < .8 ? [92, 78, 64] : [58, 58, 58]), bare = hash(b.i, 139) < .12, e = eaveOf(b, r), ey = e - OUT * pitch(r, e);
  for (const q of edges(r)) for (const [t0, t1] of runs(b, r, q, ey, (b.dm ?? []).filter(d => d[0] === i && d[1] === q.s && d[4] > r[3] / 2 - .2).map((d): [number, number] => [d[2] - d[3] / 2 - .3, d[2] + d[3] / 2 + .3]).concat(before(b, q)))) {
    const at = (t: number, d: number, y: number): V3 => [q.x + q.tx * t + q.nx * d, b.g + y, q.z + q.tz * t + q.nz * d], L = t1 - t0, m = (t0 + t1) / 2; g.set(PLASTER, trim);
    const A = at(t0, OUT + .005, ey - .17), B = at(t1, OUT + .005, ey - .17); g.quad(A, B, [B[0], B[1] + .19, B[2]], [A[0], A[1] + .19, A[2]], [q.nx, 0, q.nz], [0, 0, L, 0, L, .19, 0, .19]);
    if (bare || b.jr && i === b.r.r.length - 1) /* the little roof over a front door that stands out */ continue; const c = at(m, OUT + .065, ey - .125); g.box(c[0], c[1], c[2], L, .115, .12, q.tx, q.tz, true);
    // the downspouts: at the ends that stand over a corner of the walls, back under the eave and down
    for (const s of L > 9 ? [-1, 1] : [hash(b.i, 141 + i) < .5 ? -1 : 1]) {
      const end = s > 0 ? t1 : t0; if (Math.abs(Math.abs(end) - q.h) > .05) continue; const t = end - s * (OUT + .1), w = at(t, .06, 0), c2 = at(t + s * .02, 0, 0); if (!corner(b, c2[0], c2[2])) continue;
      const y1 = b.g + ey - .5, y0 = Math.max(ground(w[0], w[2]), y1 - 9) + .06; if (y1 - y0 < 1.2) continue; g.beam(at(t, OUT + .05, ey - .11), [w[0], y1 + .02, w[2]], .07); g.box(w[0], y0, w[2], .09, y1 - y0 + .03, .07, q.tx, q.tz);
      const f = at(t, .5, 0); g.beam([w[0], y0 + .05, w[2]], [f[0], Math.max(ground(f[0], f[2]) + .05, y0 - .15), f[2]], .075);
    }
  }
}
/** Whether a place lies within a step of one of the outline's corners. */
const corner = (b: BData, x: number, z: number) => { for (let i = 0; i < b.p.length; i += 2) if (Math.hypot(b.p[i] - x, b.p[i + 1] - z) < .6) return true; return false; };
