/** Front doors for Port Angeles. The map data knows where each building is entered (BData.en) but nothing was drawn there.
 *  A house gets a painted door, steps down to the ground, a lamp or a small porch roof, and a path to the sidewalk; flats, offices and schools get glass doors. */
import { roofing } from './eaves';
import { drawn } from './facades';
import { behind, doorAt, hood, inFront } from './fronts';
import { railing } from './stoop';
import type { BData, ChunkData } from '../../world/types';
import { type Col, type Geo, rgb, type V3 } from '../../world/geo';
import { GLASS, PLAIN, STYLES, bays, layer } from '../../world/spec';
import { hash, inPoly, pts } from '../../world/types';

const P = (l: Parameters<typeof layer>[0]) => PLAIN + layer(l);
export interface Door { x: number; z: number; /** Along the wall and out of it. */ ux: number; uz: number; nx: number; nz: number; /** How much wall it has to itself. */ room: number; /** How far the wall goes to either side. */ lo: number; hi: number; /** How far it stands back under a porch. */ deep?: number }
const HALLS = new Set(['store', 'panel', 'brick', 'brickmod', 'stone', 'brickold', 'concrete']);

/** The photo shows the front door on another wall than the porch that is set into the house, and nobody saw a door in that porch: it is at the back or the side. A main way in marked 2 is the front door for certain. */
function elsewhere(b: BData): boolean {
  const e = b.po && b.en?.find(q => q[4]); if (!e || e[4] !== 2 && drawn(b, b.po![0])) return false; const n = b.p.length / 2;
  for (let i = 0; i < n; i++) { const ax = b.p[i * 2], az = b.p[i * 2 + 1], j = (i + 1) % n, dx = b.p[j * 2] - ax, dz = b.p[j * 2 + 1] - az, L = Math.hypot(dx, dz) || 1, t = ((e[0] - ax) * dx + (e[1] - az) * dz) / L; if (Math.abs((e[0] - ax) * dz - (e[1] - az) * dx) / L < .4 && t > 0 && t < L && Math.abs(dx * e[2] + dz * e[3]) / L < .3) return i !== b.po![0] && drawn(b, i); }
  return false;
}
/** The place for the door: on the wall the map data names, beside the windows of a house, or in place of one on a larger building. */
export function doorOf(b: BData): Door | null {
  const w = b.bg || elsewhere(b) ? null : behind(b); if (w) { const n = Math.max(1, bays(STYLES[b.s], w.L)), at = drawn(b, b.po![0]) ? doorAt(b)! - b.po![1] : n > 1 ? w.L * Math.round(n / 2) / n : w.L - .85; return { x: w.ax + w.ux * at, z: w.az + w.uz * at, ux: w.ux, uz: w.uz, nx: w.nx, nz: w.nz, room: w.L / n, lo: -at, hi: w.L - at, deep: w.d }; }
  const e = b.en?.find(q => q[4]) ?? b.en?.[0], home = b.s === 'house'; if (!e || b.bg || !home && !HALLS.has(b.s)) return null; const q = pts(b.p); let best: Door | null = null, near = .4;
  for (let i = 0; i < q.length; i++) {
    const [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length], L = Math.hypot(bx - ax, bz - az); if (L < (home ? b.pf?.some(q => q[0] === i) ? 1.2 : 4 : 3) || !home && drawn(b, i) /* its doors are where the photo has them */) continue; const ux = (bx - ax) / L, uz = (bz - az) / L, t = Math.min(L, Math.max(0, (e[0] - ax) * ux + (e[1] - az) * uz)), d = Math.hypot(ax + ux * t - e[0], az + uz * t - e[1]); if (d >= near || Math.abs(ux * e[2] + uz * e[3]) > .3) continue;
    const n = Math.max(1, bays(STYLES[b.s], L)), w = L / n; let at: number;
    if (home && (drawn(b, i) || inFront(b, i, t))) at = Math.min(L - .6, Math.max(.6, t)); /* where the photo has it */ else if (!home) at = (Math.min(n - 1, Math.floor(t / w)) + .5) * w; else if (n > 1) at = Math.min(n - 1, Math.max(1, Math.round(t / w))) * w; else at = L - .85;
    near = d; best = { x: ax + ux * at, z: az + uz * at, ux, uz, nx: e[2], nz: e[3], room: w, lo: -at, hi: L - at, deep: inFront(b, i, at)?.[3] };
  } return best;
}
const on = (x: number, z: number, p: number[], w: number) => { for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.min(1, Math.max(0, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t) < w) return true; } return false; };
/** The path from a front door to the sidewalk or the street, straight out from the house. Null when there is none close by, or something is in the way. */
export function walkOf(b: BData, d: ChunkData, x0: number, z0: number, size: number): number[] | null {
  const o = b.s === 'house' && doorOf(b); if (!o) return null;
  const up = d.gs?.find(q => q[8] === b.i); if (up) { const e = up[4] + .2, x = up[0] + up[2] * e, z = up[1] + up[3] * e, f = (x - o.x) * o.nx + (z - o.z) * o.nz, m = Math.min(f - .3, Math.max(1.4, f * .4)); if (f > .8) return [o.x, o.z, o.x + o.nx * m, o.z + o.nz * m, x, z]; } // to the top of the garden steps (gardensteps.ts)
  for (let s = 1; s < 22; s += .5) {
    const x = o.x + o.nx * s, z = o.z + o.nz * s; if (x < x0 || z < z0 || x > x0 + size || z > z0 + size) return null; if (d.b?.some(q => q !== b && inPoly(x, z, q.p))) return null;
    if (d.a?.some(q => (q.k === 'C' || q.k === 'A') && inPoly(x, z, q.p)) || d.r?.some(r => !r.x && on(x, z, r.p, r.w / 2))) return s < 2 ? null : [o.x, o.z, x, z];
  } return null;
}
/** What feet find on a flight of steps: a slope along the edges of the steps, closed at its sides. Boxes in the shape of the steps held people up, most of all at a stroll, when the walker is lifted onto each one anew.
 *  at: a place from metres down the flight and sideways. */
export function climb(col: Col, at: (q: number, w: number) => [number, number], half: number, run: number, top: number, drop: number, low: number) {
  const p = (q: number, w: number, y: number): V3 => { const [x, z] = at(q, w); return [x, y, z]; }, e = run + .06, foot = top - drop * e / run; low = Math.min(low, foot - .1);
  col.quad(p(-.02, -half, top), p(-.02, half, top), p(e, half, foot), p(e, -half, foot)); for (const s of [-half, half]) col.quad(p(0, s, low), p(e, s, low), p(e, s, foot), p(0, s, top));
}
const PAINT: V3[] = [[122, 32, 34], [34, 58, 84], [38, 70, 54], [226, 222, 212], [92, 58, 38], [52, 54, 58], [176, 128, 48], [70, 100, 112]], METAL: V3 = [36, 39, 42], STEP: V3 = [176, 172, 163];
/** ground: height of the ground at a place. floor: of the ground floor. top: of the wall. */
export function frontDoor(b: BData, g: Geo, col: Col | null, floor: number, top: number, ground: (x: number, z: number) => number, taken: { x: number; z: number }[], roads: ChunkData['r'] = []) {
  const bed = ground; ground = (x, z) => { const h = bed(x, z); return h < .9 && b.g > 2.5 ? b.g : h; }; // on a pier the way in is over the deck
  const o = doorOf(b); if (!o || taken.some(s => Math.hypot(s.x - o.x, s.z - o.z) < 3.6)) return; const { ux, uz, nx, nz } = o, at = (a: number, out: number): [number, number] => [o.x + ux * a + nx * out, o.z + uz * a + nz * out], home = b.s === 'house';
  const box = (a: number, out: number, y: number, w: number, h: number, d: number, under = false) => { const [x, z] = at(a, out); g.box(x, y, z, w, h, d, ux, uz, under); }, [fx, fz] = at(0, 1), y = Math.max(floor, ground(fx, fz) + .03), tall = top - y; if (tall < (home ? 2.06 : 2.2)) return;
  const r = (k: number) => hash(b.i, k), trim: V3 = [232, 228, 218];
  if (home) {
    const c = b.dc ? rgb(b.dc[0]) : PAINT[(r(31) * PAINT.length) | 0]; g.set(P('plaster'), trim); box(0, .03, y, 1.16, 2.18, .1); g.set(P('plaster'), c); box(0, .05, y + .01, .92, 2.05, .1);
    g.set(P('plaster'), [c[0] * .8, c[1] * .8, c[2] * .8]); for (const a of [-.21, .21]) box(a, .07, y + .2, .3, .62, .08);
    if (b.dc ? b.dc[1] : r(32) < .5) { const [x0, z0] = at(-.34, .115), [x1, z1] = at(.34, .115); g.set(GLASS, [60, 62, 64], .7, .62, 1.7); g.wall(x0, z0, x1, z1, y + 1.2, y + 1.82, nx, nz, y + 1.2); } else for (const a of [-.21, .21]) box(a, .07, y + 1.02, .3, .8, .08);
    g.set(P('metal'), [186, 160, 96]); box(.37, .13, y + .98, .06, .06, .06, true);
  } else { // a bay of dark metal with two glass doors
    const W = Math.min(o.room - .1, 3.6), H = Math.min(tall - .2, 2.95); g.set(P('panel'), [62, 66, 70]); box(0, .06, y - .05, W, H, .16); g.set(P('metal'), METAL); box(0, .09, y, 2.1, 2.45, .16);
    for (const s of [-1, 1]) { const [x0, z0] = at(s * .5 - .43, .178), [x1, z1] = at(s * .5 + .43, .178); g.set(GLASS, [60, 62, 64], .9, 2.2, 2); g.wall(x0, z0, x1, z1, y + .12, y + 2.32, nx, nz, y + .12); g.set(P('metal'), [170, 174, 178]); box(s * .12, .2, y + .85, .04, .55, .05, true); }
    if (tall > 3.2 && b.s !== 'store') { /* shops have awnings */ g.set(P('plaster'), METAL); box(0, .7, y + 2.6, Math.max(2.6, W), .16, 1.4, true); }
  }
  // the landing, and steps down to the ground
  const roof = home && !o.deep && tall > 2.85 && (b.hd ? true : r(33) < .3), W = home ? roof ? 2.1 : 1.5 : 2.6, D = o.deep ?? (roof ? 1.35 : 1.05), [ex, ez] = at(0, D + .3), low = ground(ex, ez), drop = y - low; g.set(P('concrete'), STEP);
  if (drop > .06) { const f = Math.min(low, ground(...at(W / 2, D)), ground(...at(-W / 2, D)), ground(...at(W / 2, 0)), ground(...at(-W / 2, 0))) - .3; if (!o.deep) { box(0, D / 2, f, W, y - .02 - f, D); const [cx, cz] = at(0, D / 2); col?.box(cx, f, cz, W, y - .02 - f, D, ux, uz); }
    // as many steps as it takes to meet the ground, which may fall away as they go out; none into the traffic. side: 0 straight out, or 1 and -1 along the wall
    const spot = (side: number, q: number, w = 0) => side ? at(side * (W / 2 + q), D / 2 + w) : at(w, D + q), flight = (side: number) => {
      const h = (n: number) => { const [x, z] = spot(side, n * .3 + .15); return !side && roads!.some(r => r.k !== 'C' && !r.x && on(x, z, r.p, r.w / 2)) ? null : y - .02 - ground(x, z); }, most = side ? Math.min(12, Math.floor(((side > 0 ? o.hi : -o.lo) - W / 2) / .3)) : 12;
      let n = 0, best = 9; for (let i = 0; i <= most; i++) { const q = h(i); if (q === null) break; if (q / (i + 1) < best) { best = q / (i + 1); n = i; } if (best <= .23) break; } // or the gentlest there is
      return { side, n, fall: (h(n) ?? 0) / (n + 1), best };
    };
    let go = flight(0); if (go.best > .3 && !o.deep) for (const s of [1, -1]) { const f = flight(s); if (f.best < go.best - .1) go = f; } // an alley right at the door: the steps go down along the wall
    const { side, n, fall } = go, wide = side ? Math.min(1.1, D - .04) : 1.3; for (let i = 1; i <= n; i++) { const [sx, sz] = spot(side, (i - .5) * .3), f = ground(sx, sz) - .4, t = y - .02 - i * fall; if (t < f + .4) continue; if (side) box(side * (W / 2 + (i - .5) * .3), D / 2, f, .3, t - f, wide); else box(0, D + (i - .5) * .3, f, wide, t - f, .3); }
    if (col) climb(col, (q, w) => spot(side, q, w), wide / 2, (n + 1) * .3, y - .02, fall * (n + 1), f);
    if (home && n > 0 && !side) railing(b, g, at, ux, uz, nx, nz, y - .02, y - .02 - (n + 1) * fall, D - .06, D + n * .3 + .02, .65); }
  const rc: V3 = [parseInt(b.rc.slice(1, 3), 16), parseInt(b.rc.slice(3, 5), 16), parseInt(b.rc.slice(5, 7), 16)];
  if (roof && b.hd) hood(b, g, o.x, o.z, ux, uz, nx, nz, y, tall, D, roofing(rc), () => g.set(P('siding'), [parseInt(b.c.slice(1, 3), 16), parseInt(b.c.slice(3, 5), 16), parseInt(b.c.slice(5, 7), 16)]));
  else if (roof) {
    const hi = y + Math.min(2.78, tall - .05), lo = y + 2.36, w = W / 2 + .12, p = (a: number, out: number, h: number): V3 => { const [x, z] = at(a, out); return [x, h, z]; }, out = D + .12, l = Math.hypot(out, hi - lo);
    g.set(P('shingle'), roofing(rc)); g.quad(p(-w, 0, hi), p(w, 0, hi), p(w, out, lo), p(-w, out, lo), [nx * (hi - lo) / l, out / l, nz * (hi - lo) / l], [0, 0, w * 2, 0, w * 2, l, 0, l]);
    g.set(P('plaster'), trim); g.quad(p(-w, 0, hi - .1), p(w, 0, hi - .1), p(w, out, lo - .1), p(-w, out, lo - .1), [0, -1, 0], [0, 0, w * 2, 0, w * 2, l, 0, l]); g.quad(p(-w, out, lo - .12), p(w, out, lo - .12), p(w, out, lo + .02), p(-w, out, lo + .02), [nx, 0, nz], [0, 0, w * 2, 0, w * 2, .14, 0, .14]);
    for (const s of [-1, 1]) { g.quad(p(s * w, 0, lo - .12), p(s * w, out, lo - .12), p(s * w, out, lo + .02), p(s * w, 0, hi), [ux * s, 0, uz * s], [0, 0, out, 0, out, .14, 0, .5]); box(s * (W / 2 - .1), D - .1, y - .02, .11, lo - y - .06, .11); }
  } else if (home) { g.set(P('metal'), METAL); box(.78, .08, y + 1.72, .12, .24, .14, true); }
}
const areaOf = (p: number[]) => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return Math.abs(a) / 2; };
/** The wall of a garage or garden shed that faces the way in, and what hangs on it. Null for lean-tos and anything too small to have a door, and for a wall whose doors are known from a photo. */
export function garageOf(b: BData): (Door & { w: number; h: number }) | null {
  const e = b.en?.[0]; if (b.s !== 'shed' || b.gh || !e || b.bg || b.e < 2.2) return null; const q = pts(b.p), A = areaOf(b.p);
  for (let i = 0; i < q.length; i++) {
    const [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length], L = Math.hypot(bx - ax, bz - az); if (L < 1.7) continue; const ux = (bx - ax) / L, uz = (bz - az) / L, t = (e[0] - ax) * ux + (e[1] - az) * uz; if (t < 0 || t > L || Math.hypot(ax + ux * t - e[0], az + uz * t - e[1]) > .4 || Math.abs(ux * e[2] + uz * e[3]) > .3) continue; if (drawn(b, i)) return null;
    const car = A > 17 && L > 3.3, w = !car ? 1.1 : L > 5.9 && A > 34 ? 4.9 : 2.6, at = Math.min(L - w / 2 - .3, Math.max(w / 2 + .3, L / 2 + (car && L > 9 ? (hash(b.i, 41) - .5) * (L - w - 1) : 0))); return { x: ax + ux * at, z: az + uz * at, ux, uz, nx: e[2], nz: e[3], room: L, lo: -at, hi: L - at, w, h: Math.min(car ? 2.15 : 1.95, b.e - .2) };
  } return null;
}
/** A roll-up door in four panels on a garage, a pair of plank doors on a garden shed. */
export function garageDoor(b: BData, g: Geo, top: number, ground: (x: number, z: number) => number) {
  const o = garageOf(b); if (!o) return; const at = (a: number, out: number): [number, number] => [o.x + o.ux * a + o.nx * out, o.z + o.uz * a + o.nz * out], y = Math.max(ground(...at(-o.w / 2, .3)), ground(...at(o.w / 2, .3))), h = Math.min(o.h, top - y - .15); if (h < 1.6) return;
  const low = Math.min(ground(...at(-o.w / 2, .3)), ground(...at(o.w / 2, .3))) - y - .1, box = (a: number, out: number, yy: number, w: number, hh: number, d: number) => { const [x, z] = at(a, out); g.box(x, yy, z, w, hh, d, o.ux, o.uz); }, c: V3 = hash(b.i, 42) < .7 ? [228, 226, 218] : [168, 160, 146];
  g.set(P('plaster'), [214, 210, 200]); box(0, .03, y + low, o.w + .24, h + .12 - low, .1); g.set(P('plaster'), [c[0] * .62, c[1] * .62, c[2] * .62]); box(0, .05, y + low, o.w, h - low, .1);
  if (o.w < 2) { g.set(P('planks'), [150, 128, 104]); for (const s of [-1, 1]) box(s * o.w / 4, .07, y + low + .04, o.w / 2 - .03, h - low - .06, .1); return; }
  g.set(P('plaster'), c); for (let i = 0; i < 4; i++) box(0, .07, y + h * i / 4 + .012, o.w - .02, h / 4 - .024, .1);
  if (hash(b.i, 43) < .4) { const n = o.w > 4 ? 6 : 3; g.set(P('plaster'), [44, 48, 52]); for (let i = 0; i < n; i++) box((i - (n - 1) / 2) * (o.w / n), .125, y + h * .75 + h * .06, o.w / n * .72, h * .13, .012); }
}
