/** Builds one 128 m chunk off the main thread: terrain, surface masks, architecture mesh, colliders, scatter. */
import { DOORWALL, ODE, gap } from './odegaard/shell';
import { MCC } from './mccarty/plan';
import { mccShell } from './mccarty/shell';
import { OUT, UV, village } from './uv/blocks';
import { Kit as UvKit } from './uv/kit';
import { site } from './uv/site';
import { TEMPLE, underSteps } from '../regions/pa/temple_lot';
import { lay } from '../regions/pa/parks/lots';
import { ownDeck, paving } from '../regions/pa/landmarks/lots';
import { BEAMS, bents, underDeck } from '../regions/pa/bents';
import { leafBank } from '../regions/pa/leafbanks';
import { POOL } from '../regions/pa/lamps';
import { grounds } from '../regions/pa/fair/ground';
import { greenhouse } from '../regions/pa/greenhouse';
import { ramps } from '../regions/pa/ramps';
import { bedCurbs } from '../regions/pa/beds';
import { gardenSteps } from '../regions/pa/gardensteps';
import { backRamp } from '../regions/pa/backramp';
import { crumbs, divide, oldKerb, painted, worn } from '../regions/pa/kerbs';
import { cutsLines, meetings, onRoad, paintLines, paintMarks } from '../regions/pa/lanes';
import { paintShapes } from '../regions/pa/airfield';
import { dormers } from '../regions/pa/dormers';
import { lampsAround } from '../regions/pa/lamps';
import { regionOf, type Region } from '../core/region';
import { ShapeUtils, Vector2 } from 'three';
import { flares, widthAt } from '../regions/pa/taper';
import { Terrain, Relief, levels, pts, areaOf, inPoly, hash, Rng, type WorldMeta, type ChunkData, type BData, type RData, type AData } from './types';
import { Geo, Col, rgb, casters, type V3, type GeoOut } from './geo';
import { isYardFence, toned, yardFence } from '../regions/pa/fences';
import { STYLES, SID, LAYERS, PLAIN, GLASS, SIGN, layer, bays } from './spec';
import { Dresser, dress, looks } from './ave';
import { sides, fronts, hasFront } from './ud/shops';
import { atFront } from '../game/front/keep';
import { home } from './homes';
import { packed, wallTrades } from '../regions/pa/goods';
import { pierFoot } from '../regions/pa/shopfronts';
import { BACK, dressBack, dressed, FASCIA, isBack, muralSpan } from '../regions/pa/backs';
import { THEATER, cornice, theater } from '../regions/pa/oldtown';
import { campusLooks, extrasOf, sideOf } from './campus';
import { part } from './ud/looks';
import { massing } from './ud/mass';
import { facOf, facLooks, edges, facade as campusFacade, specialRoof, upper } from './facades';
import { Patch } from '../regions/pa/ridge';
import { cleared, paths } from '../regions/pa/nature/ground';
import { isRamp } from '../regions/pa/fleet/ramps';
import { bridgeLines, handrail, kerbs } from '../regions/pa/bridgework';
import { beach } from '../regions/pa/shore/beach';
import { layLots, lotsIn, type Lots } from '../regions/pa/ridgelots';
import { atDoor, doorSigns, gaps, openCol, openWall, PLANS } from '../regions/pa/stores/plans';
import { townRails } from '../regions/pa/rails';
import { inTunnel, plan, ridgeRoad, type Plan } from '../regions/pa/ridgeroad';
import { onHill } from '../regions/pa/events/hill';
import { clad, ownWall, siding, SMOOTH, STEP } from '../regions/pa/walls';
import { around as aroundBays, boardAt, drawn, facade, footing, openBays, known, plain } from '../regions/pa/facades';
import { BARE, FLATS, motelWall, REST } from '../regions/pa/motels';
import { frontDoor, garageDoor, walkOf } from '../regions/pa/porch';
import { entries } from '../regions/pa/indoors/entries';
import { oddRoof } from '../regions/pa/oddroofs';
import { attic, doorEave, eaveOf, gableClear, rises, roofAt } from '../regions/pa/wings';
import { cut, deck, frontFloor, frontPorch, openings, porch, recess, shut } from '../regions/pa/fronts';
import { eaves, edgeColour, moss, roofing } from '../regions/pa/eaves';
import { TRACK, edgeTrees, padsOf, verges, wooded, type BackInfo } from '../regions/pa/backroads/gravel';

export interface GenReq { id: number; cx: number; cz: number; near: boolean; /** Ground only: no map data exists here. */ wild?: boolean; /** Ground under brush: x, z and length of rows 2 m deep (src/regions/pa/thicket.ts). */ shade?: number[]; skip: number[]; signs: { b: number; x: number; z: number; nx: number; nz: number; c: string; i: number; /** Its trade (src/regions/pa/goods.ts). */ t?: number }[] }
export interface GenRes { id: number; cx: number; cz: number; near: boolean; data: ChunkData; terrain: { pos: Float32Array; nor: Float32Array; idx: Uint32Array }; tn: number; t1: Uint8Array; t2: Uint8Array; t3: Uint8Array; arch: GeoOut; /** Index of what casts a shadow, in far chunks for the wide shadow map (farshade.ts). */ cast?: Uint32Array; col?: { v: Float32Array; i: Uint32Array }; scatter: number[]; ranges: number[]; /** Lengths of yard fence, PANEL numbers each (src/regions/pa/fences.ts). */ fences?: number[] }

let W: WorldMeta, T: Terrain, R: Region = regionOf(null), data = '', aveSign = 0;
const CH = 128, CONC: V3 = [176, 172, 163], P = (l: Parameters<typeof layer>[0]) => PLAIN + layer(l);
const shade = (c: V3, k: number): V3 => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];

let BUILT: number[][] = [], ROADS: NonNullable<ChunkData['r']> = [], SIGNS: GenReq['signs'] = [];
/** True close to a public street, not a service lane or car park aisle. */
const onStreet = (x: number, z: number) => ROADS.some(r => { if (r.k !== 'A' || !['res', 'ter', 'sec', 'pri', 'unc', 'liv'].includes(r.c)) return false; for (let i = 0; i + 3 < r.p.length; i += 2) { const dx = r.p[i + 2] - r.p[i], dz = r.p[i + 3] - r.p[i + 1], t = Math.min(1, Math.max(0, ((x - r.p[i]) * dx + (z - r.p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - r.p[i] - dx * t, z - r.p[i + 1] - dz * t) < r.w / 2 + 6) return true; } return false; });
const CANVAS: V3[] = [[38, 66, 54], [118, 34, 36], [32, 42, 70], [44, 44, 46], [150, 112, 48], [96, 44, 66], [70, 96, 108]];
/** Canvas awnings over the display windows of a shop building, one colour per shop, clear of the named shopfronts. */
function canopies(b: BData, g: Geo, col: Col | null, ax: number, az: number, ux: number, uz: number, nx: number, nz: number, L: number, skip?: [number, number]) {
  const n = Math.max(1, Math.round(L / 6.5)), w = L / n, own = SIGNS.filter(s => Math.abs((s.x - ax) * nx + (s.z - az) * nz) < 2.5).map(s => (s.x - ax) * ux + (s.z - az) * uz);
  for (let k = 0; k < n; k++) {
    if (!R.uw && hash(b.i + k, 5) < .25) continue; // a board with nothing on it: shops with a name have their own sign
    let a = k * w + .35, e = (k + 1) * w - .35; for (const o of own) { if (o > a - 2.5 && o < e + 2.5) { if (o - 2.5 - a > e - o - 2.5) e = Math.min(e, o - 2.5); else a = Math.max(a, o + 2.5); } } if (e - a < 1.8 || skip && a < skip[1] && e > skip[0] /* PA-Vacation: a mural there */) continue;
    const h = hash(b.i * 7 + k, 11), c = CANVAS[(h * CANVAS.length) | 0], m = (a + e) / 2, W = e - a, x = ax + ux * m, z = az + uz * m, y = T.at(x + nx, z + nz) + .05, hi = y + 3.05, lo = y + 2.45, out = 1.3, p = (t: number, o: number, yy: number): V3 => [x + ux * t * W / 2 + nx * o, yy, z + uz * t * W / 2 + nz * o];
    g.set(P(R.uw ? 'panel' : 'plaster'), shade(c, .55)); g.box(x + nx * .07, hi, z + nz * .07, W, .55, .14, ux, uz, true); if (hash(b.i + k, 5) < .25) continue;
    const uv: [number, number, number, number, number, number, number, number] = [0, 0, W, 0, W, 1.4, 0, 1.4]; g.set(P('carpet'), c); g.quad(p(-1, .1, hi), p(1, .1, hi), p(1, out, lo), p(-1, out, lo), [nx * .42, .9, nz * .42], uv); g.quad(p(-1, .1, hi - .02), p(1, .1, hi - .02), p(1, out, lo - .02), p(-1, out, lo - .02), [0, -1, 0], uv); g.quad(p(-1, out, lo - .24), p(1, out, lo - .24), p(1, out, lo), p(-1, out, lo), [nx, 0, nz], [0, 0, W, 0, W, .24, 0, .24]);
    col?.quad(p(-1, .1, hi), p(1, .1, hi), p(1, out, lo), p(-1, out, lo));
    for (const t of [-1, 1]) { const q = p(t, .1, hi), r = p(t, out, lo), v = p(t, out, lo - .24), u = p(t, .1, lo - .24); g.quad(u, v, r, q, [ux * t, 0, uz * t], [0, 0, 1.2, 0, 1.2, .24, 0, .8]); }
  }
}
/** A roof on posts, with a band of colour round its edge; under a fuel canopy (fu) stand islands of pumps and lights hang in the ceiling. */
function canopy(b: BData, g: Geo, col: Col | null, top: number, near: boolean) {
  const q = pts(b.p), s = areaOf(b.p) > 0 ? 1 : -1, under = top - (b.fu ? .95 : .35); let best = 0, ux = 1, uz = 0;
  q.forEach(([ax, az], i) => { // the band, and which way the roof runs
    const [bx, bz] = q[(i + 1) % q.length], L = Math.hypot(bx - ax, bz - az); if (L < .05) return; const x = (bx - ax) / L, z = (bz - az) / L; if (L > best) { best = L; ux = x; uz = z; }
    g.set(P('plaster'), b.fu ? rgb(b.c) : shade(rgb(b.c), .8)); g.wall(ax, az, bx, bz, under, top + .02, z * s, -x * s, under); if (b.fu) { g.set(P('plaster'), [240, 240, 236]); g.box((ax + bx) / 2, under + .02, (az + bz) / 2, L, .16, .06, x, z, true); }
  });
  g.set(P('plaster'), [226, 226, 222]); g.flat(b.p, b.h, under, -1); col?.flat(b.p, b.h, under);
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [x, z] of q) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const at = (u: number, v: number): [number, number] => [u * ux - v * uz, u * uz + v * ux], post = (u: number, v: number, w: number) => { const [x, z] = at(u, v); if (!inPoly(x, z, b.p)) return false; const y = T.at(x, z) - .3; g.set(P('plaster'), b.tr ?? b.pc ? rgb((b.pc ?? b.tr)!) : [214, 214, 210]); g.box(x, y, z, w, under - y, w, ux, uz); col?.box(x, y, z, w, under - y, w, ux, uz); return true; };
  const L = u1 - u0, D = v1 - v0;
  if (!b.fu) { const n = Math.max(1, Math.round((L - .6) / 5)), m = Math.max(1, Math.round((D - .6) / 6)); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) if (!i || i === n || !j || j === m) post(u0 + .3 + (L - .6) * i / n, v0 + .3 + (D - .6) * j / m, .18); return; }
  const n = Math.max(1, Math.round(L / 8)), long = Math.max(2.2, Math.min(D - 2.4, 9)), k = long > 5 ? 2 : 1;
  for (let i = 0; i < n; i++) { // islands lie across the canopy, so cars pull in under it from the side
    const u = u0 + L * (i + .5) / n, v = (v0 + v1) / 2; post(u, v, .36); if (k > 1) for (const e of [-1, 1]) if (D > 14) post(u, v + e * (D / 2 - 1.6), .36);
    const [cx, cz] = at(u, v); if (!inPoly(cx, cz, b.p)) continue; const y = T.at(cx, cz); g.set(P('concrete'), [196, 194, 186]); g.box(cx, y - .3, cz, 1.15, .45, long, ux, uz); col?.box(cx, y - .3, cz, 1.15, .45, long, ux, uz);
    for (const e of k > 1 ? [-1, 1] : [1]) { const [x, z] = at(u, v + e * (k > 1 ? long / 4 + .35 : .85)); g.set(P('plaster'), [232, 232, 228]); g.box(x, y + .15, z, .55, 1.15, .95, ux, uz); g.set(P('plaster'), rgb(b.c)); g.box(x, y + 1.3, z, .6, .62, 1, ux, uz); g.box(x, y + 1.92, z, .4, .22, 1.02, ux, uz); col?.box(x, y, z, .6, 2.1, 1, ux, uz);
      if (near) for (const o of [-1, 1]) { g.set(P('plaster'), [26, 30, 34]); g.box(x + ux * o * .31, y + 1.42, z + uz * o * .31, .02, .34, .6, ux, uz); g.set(P('metal'), [40, 42, 44]); for (const h of [-.3, 0, .3]) g.box(x + ux * o * .31 - uz * h, y + .72, z + uz * o * .31 + ux * h, .08, .34, .1, ux, uz); } }
    g.set(P('plaster'), [255, 250, 236], 1, 3, 0, 1, 1); for (const e of [-1, 1]) for (const o of [-1, 1]) { const [x, z] = at(u + e * 2.2, v + o * D * .24); if (inPoly(x, z, b.p)) g.box(x, under - .05, z, .9, .05, .5, ux, uz, true); }
  }
}
/** The wall a repair shop or fire station opens to the street: the longest one with a street or a yard in front, not a neighbour. */
function roomy(b: BData): [number, number, number, number, number, number] | null {
  const q = pts(b.p), s = areaOf(b.p) > 0 ? 1 : -1; let best: [number, number, number, number, number, number] | null = null, m = 5;
  q.forEach(([ax, az], i) => { const [bx, bz] = q[(i + 1) % q.length], L = Math.hypot(bx - ax, bz - az); if (L < 5) return; const nx = (bz - az) / L * s, nz = -(bx - ax) / L * s, x = (ax + bx) / 2, z = (az + bz) / 2; if (BUILT.some(o => o !== b.p && (inPoly(x + nx * 3, z + nz * 3, o) || inPoly(x + nx * 7, z + nz * 7, o)))) return;
    const w = Math.min(L, 24) * (onStreet(x + nx * 9, z + nz * 9) ? 2.2 : onStreet(x + nx * 18, z + nz * 18) ? 1.7 : 1); if (w > m) { m = w; best = [ax, az, bx, bz, nx, nz]; } }); return best;
}
/** Roll-up doors along that wall, clear of signs and ways in: ribbed steel for a repair shop, tall red ones for a fire station. */
function rollups(b: BData, g: Geo, y0: number, wall: ReturnType<typeof roomy>) {
  if (b.ro) { const p = pts(b.p), [ax, az] = p[b.ro[0]], [bx, bz] = p[(b.ro[0] + 1) % p.length], L = Math.hypot(bx - ax, bz - az), s = areaOf(b.p) > 0 ? 1 : -1; wall = [ax, az, bx, bz, (bz - az) / L * s, -(bx - ax) / L * s]; }
  if (!wall) return; const [ax, az, bx, bz, nx, nz] = wall, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, fire = b.s === 'firehall', w = b.ro?.[2] ?? (fire ? 3.9 : 3.1), n = b.ro?.[1] ?? Math.min(fire ? 4 : 6, Math.floor((L - .8) / (w + 1.1))), h = Math.min(b.ro && b.tp > 4.5 ? 3.3 : b.g + b.e - y0 - .35, fire ? 4 : 3.3 - (b.ro ? 0 : .1)); if (n < 1 || h < 2.2) return;
  const away = [...SIGNS.filter(s => s.b === b.i).map(s => [s.x, s.z, 2.4]), ...(b.en ?? []).map(e => [e[0], e[1], 1.1])];
  for (let i = 0; i < n; i++) {
    const under = (t: number) => roofAt(b, ax + ux * t - nx * 2, az + uz * t - nz * 2); // the taller side of the way in
    const shut = (t: number) => t < w / 2 + .3 || t > L - w / 2 - .3 || away.some(a => Math.abs((a[0] - ax - ux * t) * ux + (a[1] - az - uz * t) * uz) < a[2] + w / 2 && Math.abs((a[0] - ax - ux * t) * nx + (a[1] - az - uz * t) * nz) < 1.5);
    const at = L * (i + .5) / n, t = [at, ...b.ro ? [at + w / 2 + 1.2, at - w / 2 - 1.2].sort((p, q) => under(q) - under(p)) : []].find(t => !shut(t)); if (t === undefined) continue; const x = ax + ux * t, z = az + uz * t, y = T.at(x + nx, z + nz);
    g.set(P('concrete'), [196, 194, 188]); g.box(x + nx * .05, y - .2, z + nz * .05, w + .36, h + .4, .1, ux, uz); const c: V3 = fire ? [168, 34, 30] : hash(b.i, 21) > .5 ? [222, 222, 216] : [120, 132, 140];
    for (let k = 0, m = Math.round(h / .52); k < m; k++) { g.set(P('panel'), shade(c, k % 2 ? 1 : .93)); g.box(x + nx * .1, y + h * k / m + .015, z + nz * .1, w, h / m - .03, .08, ux, uz, true); }
    g.set(GLASS, [40, 44, 48], 1.05, .42, 2); for (const e of [-1, 0, 1]) { const X = x + ux * e * w / 3.2 + nx * .15, Z = z + uz * e * w / 3.2 + nz * .15; g.wall(X - ux * .45, Z - uz * .45, X + ux * .45, Z + uz * .45, y + 1.45, y + 1.87, nx, nz, y + 1.45); }
  }
}
const pier = (x: number, z: number, nx: number, nz: number, foot: number) => R.uw ? foot : pierFoot(SIGNS, x, z, nx, nz, foot, (a, c) => T.at(a, c));
function building(b: BData, g: Geo, col: Col | null, near: boolean) {
  if (R.uw) { if (b.i === MCC) { mccShell(g, col, T, near); return; } if (UV.has(b.i)) return; } // modelled as a whole, canopy included. PA-Vacation: those are campus buildings
  if (b.gh) return greenhouse(b, g, col, T, near); // PA-Vacation
  const st = STYLES[b.s], sid = SID.indexOf(b.s), { y0, fh, nf } = levels(b, T), top = b.g + b.e, seed = hash(b.i, 7), mt = clad(b) + shut(b), c = rgb(b.c), trim = rgb(b.tr ?? st.trim), rc = rgb(b.rc);
  const flat = b.r.t === 'f', parapet = (flat || b.r.t === 'k') && b.s !== 'house' && b.s !== 'shed' && b.s !== 'canopy' ? (b.s === 'garage' ? 1.05 : b.ph ?? (b.mo ? .12 : .75)) : 0, foot = b.g - 1.6;
  const steps = !R.uw && b.r.t === 'g' ? rises(b) : null, wallTop = top + parapet, own: number[] = [], ov = b.bg ? undefined : b.ov ?? recess(b, own), gapsAt = openings(b);
  // underside of the storeys that bridge a passage: high enough to walk below wherever the ground rises
  let under = 0; if (ov) { let hiG = -99; for (const o of ov.o) for (const [x, z] of pts(o.p)) hiG = Math.max(hiG, T.at(x, z)); under = b.po ? Math.min(y0 + 2.42, top - .3) : Math.min(Math.max(y0 + ov.n * fh - .3, hiG + 2.9), top - 1); } const high = new Set(ov?.hi);
  const fac = R.uw ? facOf(b) : null /* PA-Vacation: our towns have their own fronts and houses (src/regions/pa) */, plant = fac ? fac.up ?? upper(fac, b.c) : undefined;
  const ring = (p: number[], low: number, hi: number, y: number, hole: boolean, roofY: number, floors: number, det: boolean, lift?: Set<number>) => {
    if (fac && low === foot) campusFacade(b, fac, g, col, T, near, p, hole, foot, roofY, hi, lift, under);
    const q = pts(p), s = (areaOf(p) > 0 ? 1 : -1) * (hole ? -1 : 1);
    for (let i = 0; i < q.length; i++) {
      const [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length], L = Math.hypot(bx - ax, bz - az); if (L < .05 || p === b.p && steps?.whole.has(i) || b.po && p === ov?.p && steps?.whole.has(own[i])) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz * s, nz = -ux * s, edge = p === b.p ? i : b.po && p === ov?.p ? own[i] : -1, up = !!lift?.has(i), lo = up ? under : low, done = !!fac && low === foot;
      const alt = R.uw && p === b.p ? sideOf(b.i, i) : undefined, bs = alt?.[1] ?? b.s, sw = STYLES[bs];
      if (!done && bs === 'finhall') { // Art Building, Stevens Way side: brick between concrete columns, two floors of concrete fins above
        const m = y + fh * Math.ceil(floors / 2); g.set(SID.indexOf('brickmod'), rgb(alt![2]), L, fh, seed, floors); g.wall(ax, az, bx, bz, lo, m, nx, nz, y); g.set(SID.indexOf(bs), [184, 178, 164], L, fh, seed, floors); g.wall(ax + nx * .7, az + nz * .7, bx + nx * .7, bz + nz * .7, m, hi, nx, nz, y);
        g.set(P('concrete'), [184, 178, 164]); g.box((ax + bx) / 2 + nx * .35, m - .3, (az + bz) / 2 + nz * .35, L, .3, .9, ux, uz, true); g.box((ax + bx) / 2 + nx * .5, hi - .5, (az + bz) / 2 + nz * .5, L, .6, 1.4, ux, uz, true);
        if (near) { const k = Math.round(L / 5.8); for (let j = 0; j <= k; j++) { const t = j / k, x = ax + (bx - ax) * t + nx * .45, z = az + (bz - az) * t + nz * .45; g.box(x, foot, z, .55, m - foot, .6, ux, uz); g.box(x, m - 1, z, 1.5, .7, .6, ux, uz, true); } const f = Math.round(L / 1.45); for (let j = 0; j <= f; j++) { const t = j / f; g.box(ax + (bx - ax) * t + nx * .95, m, az + (bz - az) * t + nz * .95, .14, hi - m - .4, .5, ux, uz); } } continue;
      }
      const way = near && !done ? gaps(W, b, ax, az, bx, bz) : [];
      if (!done) { const shops = R.uw || hole || sw.store !== 1 ? [[0, L, 0]] : wallTrades(SIGNS, b.i, ax, az, bx, bz, bays(sw, L)), face = (t: number) => g.set(alt ? SID.indexOf(bs) : low !== foot && plant ? SID.indexOf(plant[0]) : sid, alt ? rgb(alt[2]) : low !== foot && plant ? rgb(plant[1]) : p === b.p && b.mo?.cs?.[i] ? rgb(b.mo.cs[i]) : c, L, fh, seed + t, floors, b.r.t === 'f' && b.r.u.some(u => u.q && u.p === p) ? BARE : !hole && edge >= 0 && drawn(b, edge) ? siding(b) || plain(b, edge) ? BARE + ownWall(b) : BARE : !hole && p === b.p && isBack(b, i) ? BACK + mt : b.mo ? b.mo.flat ? FLATS : REST : mt); face(shops.length > 1 ? 0 : shops[0][2]);
      if (!hole && p === b.p && openBays(b, i).length) { for (const [p0, p1, h0, h1] of aroundBays(b, i, L, lo, hi, footing(ax, az, bx, bz, nx, nz, (x, z) => T.at(x, z)))) g.wall(ax + ux * p0, az + uz * p0, ax + ux * p1, az + uz * p1, h0, h1, nx, nz, y); }
      else if (way.length) openWall(g, way, ax, az, bx, bz, lo, hi, nx, nz, y); else if (shops.length < 2) g.wall(ax, az, bx, bz, lo, hi, nx, nz, y);
      else for (const [p0, p1, t] of shops) { const P = (d: number, h: number): V3 => [ax + ux * d, h, az + uz * d]; face(t); g.quad(P(p0, lo), P(p1, lo), P(p1, hi), P(p0, hi), [nx, 0, nz], [p0, lo - y, p1, lo - y, p1, hi - y, p0, hi - y]); } }
      if (parapet || hi > roofY) {
        const t = .28; g.set(P('concrete'), shade(trim, .92));
        g.wall(bx - nx * t, bz - nz * t, ax - nx * t, az - nz * t, roofY, hi, -nx, -nz, roofY);
        g.quad([ax + nx * .06, hi, az + nz * .06], [bx + nx * .06, hi, bz + nz * .06], [bx - nx * t, hi, bz - nz * t], [ax - nx * t, hi, az - nz * t], [0, 1, 0], [0, 0, L, 0, L, t, 0, t]);
      }
      if (near && !hole && p === b.p && dressed(b, i) && !drawn(b, i)) dressBack(b, i, g, ax, az, bx, bz, nx, nz, hi, (x, z) => T.at(x, z));
      if (FASCIA[b.i] && !hole && p === b.p) { g.set(P('plaster'), rgb(FASCIA[b.i])); g.box((ax + bx) / 2 + nx * .08, hi - .65, (az + bz) / 2 + nz * .08, L + .16, 1.45, .16, ux, uz, true); }
      if (!hole && p === b.p && drawn(b, i)) { facade(b, i, g, col, near, ax, az, bx, bz, nx, nz, lo, (x, z) => T.at(x, z), gaps(W, b, ax, az, bx, bz)); if (b.mo?.gate?.e !== i) continue; }
      if (b.mo && !hole && p === b.p) motelWall(b, i, g, col, near, ax, az, bx, bz, nx, nz, lo, y, hi, (x, z) => T.at(x, z), SIGNS);
      if (done || !det || L < 1.2 || way.some(q => q.e - q.s > L - .1) /* a room runs through it */) continue;
      // at an inner corner a column as wide as 2w would reach into the building, so it stands clear of the corner
      const pr = q[(i + q.length - 1) % q.length], af = q[(i + 2) % q.length], inA = (ax - pr[0]) * nx + (az - pr[1]) * nz < -.01, inB = (af[0] - bx) * nx + (af[1] - bz) * nz > .01, at = (t: number, w: number) => Math.min(inB ? 1 - w / L : 1, Math.max(inA ? w / L : 0, t));
      if (up && b.po) continue; // porch() has its own
      if (up) { // edge beam over the opening, and columns under long spans
        g.set(P('concrete'), shade(trim, .95)); g.box((ax + bx) / 2 + nx * .04, under - .05, (az + bz) / 2 + nz * .04, L, .42, .12, ux, uz, true); g.box((ax + bx) / 2, roofY + parapet - .34, (az + bz) / 2, L, .34, .2, ux, uz, true);
        const k = Math.floor(L / 7); for (let j = 1; j <= k; j++) { const t = j / (k + 1), x = ax + (bx - ax) * t - nx * .6, z = az + (bz - az) * t - nz * .6, yy = T.at(x, z) - .4; g.set(P('concrete'), [188, 184, 175]); g.box(x, yy, z, .5, under - yy, .5, ux, uz); col?.box(x, yy, z, .5, under - yy, .5, ux, uz); } continue;
      }
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, line = (yy: number, hh: number, out: number, cc: V3) => { g.set(P('concrete'), cc); g.box(mx + nx * out / 2, yy, mz + nz * out / 2, L + out * (inA || inB ? .4 : 1), hh, out, ux, uz, true); };
      if (bs === 'gothic' || bs === 'gothicstone' || bs === 'stone' || bs === 'brickold') {
        line(y - .2 + fh * 1 - .12, .26, .12, trim); line(roofY - .45, .5, .22, trim); line(lo, Math.max(.2, y + .55 - lo), .1, shade(trim, .86));
        const n = bays(sw, L);
        if (n && bs !== 'brickold' && L > 5) for (let k = 0; k <= n; k++) { // buttresses between bays
          const t = at(k / n, .38), hgt = (roofY - y) * (bs === 'gothic' ? .86 : .97), px = ax + (bx - ax) * t, pz = az + (bz - az) * t; if (k % 2 && L / n < 3) continue;
          g.set(P(bs === 'gothic' ? 'brick' : 'stone'), bs === 'gothic' ? c : trim); const lo = pier(px, pz, nx, nz, foot), mid = Math.max(lo, y + hgt * .55); if (mid > y + hgt - .5) continue; if (mid > lo) g.box(px + nx * .2, lo, pz + nz * .2, .62, mid - lo, .52, ux, uz);
          g.box(px + nx * .12, mid, pz + nz * .12, .52, y + hgt - mid, .32, ux, uz); g.set(P('concrete'), trim); g.box(px + nx * .22, mid, pz + nz * .22, .74, .16, .6, ux, uz); g.box(px + nx * .14, y + hgt, pz + nz * .14, .62, .18, .42, ux, uz);
        }
      } else if (bs === 'tudor') { line(y + fh - .16, .22, .1, trim); line(roofY - .3, .34, .18, trim); line(lo, Math.max(.2, y + .5 - lo), .1, shade(trim, .86)); }
      else if (bs === 'roman') { line(roofY - .95, .6, .06, trim); line(roofY - .35, .4, .3, shade(trim, .55)); line(lo, Math.max(.2, y + .7 - lo), .14, trim); }
      else if (bs === 'oak') line(roofY + parapet - .2, .2, .06, [62, 54, 50]);
      else if (bs === 'slats') { line(roofY + parapet - .25, .25, .1, [40, 39, 38]); line(y + fh - .3, .42, .12, [44, 43, 42]); }
      else if (bs === 'pier') line(roofY + parapet - .5, .5, .12, trim);
      else if (bs === 'brick' || bs === 'brickmod' || bs === 'store') { const own = !hole && p === b.p && b.r.t === 'g' && drawn(b, i); /* a wall drawn from a photo has its own edges */ if (!own) line(roofY + parapet - .34, .34, .14, trim); if (nf > 1 && !own) line(y + fh - .18, .2, .07, trim); if (bs === 'store' && !hole && L > 5 && !(p === b.p && isBack(b, i)) /* PA-Vacation: a plain wall on a street has no awnings */ && onStreet(mx + nx * 9, mz + nz * 9) && !(R.uw && hasFront(b.i, nx, nz))) canopies(b, g, col, ax, az, ux, uz, nx, nz, L, p === b.p ? muralSpan(b, i, L) : undefined); if (!R.uw && !hole && onStreet(mx + nx * 9, mz + nz * 9)) cornice(b, g, ax, az, ux, uz, nx, nz, L, roofY + parapet); }
      else if (bs === 'concrete') { line(roofY - .2, parapet + .2, .24, shade(c, 1.04)); const n = bays(sw, L); if (n > 1 && L > 9) for (let k = 0; k <= n; k += 2) { g.set(P('concrete'), shade(c, .97)); const t = at(k / n, .24), X = ax + (bx - ax) * t, Z = az + (bz - az) * t, lo = pier(X, Z, nx, nz, foot); if (lo < roofY) g.box(X + nx * .22, lo, Z + nz * .22, .42, roofY - lo, .44, ux, uz); } }
      else if (bs === 'blank') { // plain brick with a bay of tall concrete fins, as on Meany Hall
        line(roofY - .2, .3, .12, trim); if (L > 22) for (let k = 0; k < 7; k++) { const t = .5 + (k - 3) * 2.6 / L; g.set(P('concrete'), shade(trim, 1.1)); g.box(ax + (bx - ax) * t + nx * .55, foot, az + (bz - az) * t + nz * .55, .3, roofY - foot - 1.2, 1.1, ux, uz); }
      } else if (bs === 'ribbon' || bs === 'ribbonc' || bs === 'precast') for (let f = 1; f <= floors; f++) line(y + f * fh - .2, .34, .14, f === floors ? trim : shade(trim, .94));
      else if (bs === 'arcade') { line(roofY - 1, 1, .5, trim); const n = bays(sw, L); if (n > 1 && L > 7) for (let k = 0; k <= n; k++) { g.set(P('brick'), c); const t = at(k / n, .28), X = ax + (bx - ax) * t, Z = az + (bz - az) * t, lo = pier(X, Z, nx, nz, foot); if (lo < roofY - 1) g.box(X + nx * .28, lo, Z + nz * .28, .5, roofY - lo - 1, .56, ux, uz); } }
      else if (bs === 'timber') for (let f = 1; f <= floors; f++) line(y + f * fh - .1, .12, .06, shade(trim, .8));
      else if (bs === 'glass' || bs === 'darkglass') { for (let f = 1; f <= floors; f++) line(y + f * fh - .16, .22, .1, shade(trim, .9)); }
      else if (bs === 'fins') { // pale sunshades standing off a glass wall
        line(roofY - .3, .5, .3, trim); for (let f = 1; f < floors; f++) line(y + f * fh - .16, .2, .08, shade(trim, .8)); const k = Math.max(1, Math.round(L / 1.5)); g.set(P('metal'), [206, 211, 213]); if (L > 4) for (let m = 0; m <= k; m++) { const t = at(m / k, .4); g.box(ax + (bx - ax) * t + nx * .2, y + fh, az + (bz - az) * t + nz * .2, .07, roofY - y - fh, .4, ux, uz); }
      }
      else if (bs === 'panel' && !b.mo && L > 7 && !hole && seed > .35) { // balconies
        const n = bays(sw, L); for (let f = 1; f < floors; f++) for (let k = 1; k < n; k += 3) {
          const px = ax + (bx - ax) * (k + .5) / n, pz = az + (bz - az) * (k + .5) / n, yy = y + f * fh; if (f < 3 && R.uw && atFront(px + nx, pz + nz, 1)) continue; g.set(P('concrete'), [150, 150, 148]); g.box(px + nx * .65, yy - .14, pz + nz * .65, 2.3, .16, 1.3, ux, uz, true);
          g.set(P('metal'), [52, 56, 60]); for (const [o, w2, d2] of [[1.27, 2.3, .04]] as const) { g.box(px + nx * o, yy + .95, pz + nz * o, w2, .06, d2, ux, uz, true); g.box(px + nx * o, yy + .1, pz + nz * o, w2, .04, d2, ux, uz, true); } for (let e = -4; e <= 4; e++) g.box(px + ux * e * .28 + nx * 1.27, yy, pz + uz * e * .28 + nz * 1.27, .03, 1, .03, ux, uz);
        }
      }
    }
  };
  const done = new Set<number>(), wallOf = (e: number) => { // the windows and doors of a wall known piece by piece, once for the whole of it
    if (done.has(e) || !drawn(b, e)) return; done.add(e); const q = pts(b.p), [ax, az] = q[e], [bx, bz] = q[(e + 1) % q.length], L = Math.hypot(bx - ax, bz - az), s = areaOf(b.p) > 0 ? 1 : -1; facade(b, e, g, col, near, ax, az, bx, bz, (bz - az) / L * s, (ax - bx) / L * s, foot, (x, z) => T.at(x, z), gaps(W, b, ax, az, bx, bz));
  };
  if (b.s === 'canopy') canopy(b, g, col, top, near);
  else if (ov) {
    ring(ov.p, foot, wallTop, y0, false, top, nf, near, high);
    for (const [k, [ax, az, bx, bz, nx, nz]] of ov.w.entries()) { const L = Math.hypot(bx - ax, bz - az); g.set(sid, c, L, fh, seed, nf, b.po ? !k && drawn(b, b.po[0]) ? BARE + ownWall(b) : mt : 0); g.wall(ax, az, bx, bz, foot, under, nx, nz, y0); col?.wall(ax, az, bx, bz, foot, under); }
    for (const o of ov.o) { g.set(P('plaster'), [222, 217, 206]); g.flat(o.p, o.h, under, -1); col?.flat(o.p, o.h, under); if (near) { const q = pts(o.p), xs = q.map(p => p[0]), zs = q.map(p => p[1]); g.set(P('plaster'), [255, 246, 222], 1, 3, 0, 1, 1); for (let x = Math.min(...xs) + 1.5; x < Math.max(...xs); x += 4) for (let z = Math.min(...zs) + 1.5; z < Math.max(...zs); z += 4) if (inPoly(x, z, o.p) && !o.h?.some(h => inPoly(x, z, h))) g.box(x, under - .05, z, .5, .05, .5, 1, 0, true); } }
    if (b.po) { porch(b, g, col, near, y0, under, (x, z) => T.at(x, z)); for (const e of new Set(own)) wallOf(e); }
  } else ring(b.p, foot, wallTop, y0, false, top, nf, near);
  if (b.dk && !b.bg) deck(b, g, col, near, y0, top, (x, z) => T.at(x, z));
  if (b.pf && !b.bg) for (const q of b.pf) frontPorch(b, q, g, col, near, y0, top, (x, z) => T.at(x, z), shade(roofing(rc), .95), (x, z) => b.g + roofAt(b, x, z));
  const way = b.en?.find(e => e[4]) ?? b.en?.[0], door = way ? T.at(way[0] + way[2], way[1] + way[3]) + .06 : b.g + .1;
  for (const w of steps?.out ?? []) { // the walls of a house with parts of different heights: under a high eave the floor can be level with the door
    const hi = b.g + w.hi, y0 = Math.min(Math.max(door, b.g), Math.max(b.g, Math.min(b.gm + .3, hi - 2.6))), fl = Math.max(1, Math.round((hi - y0) / (b.s === 'house' ? 2.75 : Math.max(fh, b.s === 'panel' ? 2.9 : 3.7)))), low = w.edge < 0 ? top - .1 : foot, L = Math.hypot(w.bx - w.ax, w.bz - w.az), ux = (w.bx - w.ax) / L, uz = (w.bz - w.az) / L, s0 = w.edge < 0 ? 0 : Math.hypot(w.ax - b.p[w.edge * 2], w.az - b.p[w.edge * 2 + 1]);
    for (const [s, t, open] of cut(s0, s0 + L, w.edge < 0 ? undefined : gapsAt.get(w.edge))) {
      const p = (d: number, h: number): V3 => [w.ax + ux * (s - s0 + d), h, w.az + uz * (s - s0 + d)], [ax, , az] = p(0, 0), [bx, , bz] = p(t - s, 0), lo = open ? under : low;
      for (const [d0, d1, k] of R.uw || st.store !== 1 || w.edge < 0 ? [[0, t - s, 0]] : wallTrades(SIGNS, b.i, ax, az, bx, bz, bays(st, t - s))) { g.set(sid, c, t - s, Math.max(2.4, (hi - y0) / fl), seed + k, fl, w.edge >= 0 && drawn(b, w.edge) ? siding(b) || plain(b, w.edge) ? BARE + ownWall(b) : BARE : w.edge >= 0 && isBack(b, w.edge) ? BACK + mt : w.edge < 0 && (b.op || b.fa) && known(b, (w.ax + w.bx) / 2, (w.az + w.bz) / 2, w.nx, w.nz) ? BARE + ownWall(b) : mt); g.quad(p(d0, lo), p(d1, lo), p(d1, hi), p(d0, hi), [w.nx, 0, w.nz], [d0, lo - y0, d1, lo - y0, d1, hi - y0, d0, hi - y0]); }
    } if (w.edge >= 0) wallOf(w.edge);
    if (hi > top) col?.wall(w.ax, w.az, w.bx, w.bz, top - .1, hi);
    if (near && b.s === 'store' && w.edge >= 0 && L > 5 && !isBack(b, w.edge) && !drawn(b, w.edge) && onStreet((w.ax + w.bx) / 2 + w.nx * 9, (w.az + w.bz) / 2 + w.nz * 9)) canopies(b, g, col, w.ax, w.az, (w.bx - w.ax) / L, (w.bz - w.az) / L, w.nx, w.nz, L, muralSpan(b, w.edge, L));
    if (near && w.edge >= 0 && dressed(b, w.edge) && !drawn(b, w.edge)) dressBack(b, w.edge, g, w.ax, w.az, w.bx, w.bz, w.nx, w.nz, hi, (x, z) => T.at(x, z));
  }
  if (b.s !== 'canopy') b.h?.forEach(h => ring(h, foot, wallTop, y0, true, top, nf, near));
  if (b.s === 'workshop' || b.s === 'firehall') rollups(b, g, y0, roomy(b));
  if (col && b.s !== 'canopy') for (const r of [ov?.p ?? b.p, ...(b.h ?? [])]) { const q = pts(r); q.forEach(([x, z], i) => { const [x2, z2] = q[(i + 1) % q.length], way = gaps(W, b, x, z, x2, z2); if (R.uw && b.i === ODE && i === DOORWALL && r === b.p) { const E = edges(b.p, areaOf(b.p) > 0 ? 1 : -1)[i], [s0, s1, y] = gap(E), W = (u: number, v: number, lo: number) => { const a = E.p(u, 0, 0), c = E.p(v, 0, 0); col.wall(a[0], a[2], c[0], c[2], lo, wallTop); }; W(0, s0, foot); W(s0, s1, y); W(s1, E.L, foot); return; } /* the library's porch stands open */ if (way.length) openCol(col, way, x, z, x2, z2, foot, wallTop); else if (r === b.p && openBays(b, i).length) { const L = Math.hypot(x2 - x, z2 - z), k = areaOf(r) > 0 ? 1 : -1, ux = (x2 - x) / L, uz = (z2 - z) / L; for (const [p0, p1, h0, h1] of aroundBays(b, i, L, foot, wallTop, footing(x, z, x2, z2, uz * k, -ux * k, (p, q) => T.at(p, q)))) col.wall(x + ux * p0, z + uz * p0, x + ux * p1, z + uz * p1, h0, h1); } else col.wall(x, z, x2, z2, r === ov?.p && high.has(i) ? under : foot, wallTop); }); }
  col?.flat(b.p, b.h, top); // roofs are solid: people land on them
  if (R.uw) extrasOf(b, g, col, T, near);
  if (near && b.s === 'house' && fac && !b.uw) home(b, g, col, T, edges(b.p, areaOf(b.p) > 0 ? 1 : -1));
  if (fac?.barrel && specialRoof(b, fac, g, col)) { /* done */ } else if (b.r.t === 'f') {
    g.set(P('gravelroof'), shade(rc, 1.05)); g.flat(b.p, b.h, top);
    for (const u of b.r.u) {
      const lo = b.g + u.y0, hi = b.g + u.y1, fl = Math.max(1, Math.round((hi - y0) / fh)); g.set(sid, c, 1, fh, seed, fl);
      const own = u.look ? part(u.look) : undefined; if (own) campusFacade(b, own, g, col, T, near, u.p, false, lo, hi, hi + .5, undefined, 0, { y0: lo, fh: (hi - lo) / (u.n ?? 1), nf: u.n ?? 1 }); else ring(u.p, lo, hi + .5, y0, false, hi, fl, false); u.h?.forEach(h => ring(h, lo, hi + .5, y0, true, hi, fl, false)); g.set(P('gravelroof'), shade(rc, 1.02)); g.flat(u.p, u.h, hi);
      if (col) { for (const r of [u.p, ...(u.h ?? [])]) { const q = pts(r); q.forEach(([x, z], i) => { const [x2, z2] = q[(i + 1) % q.length]; col.wall(x, z, x2, z2, top, hi); }); } col.flat(u.p, u.h, hi); }
    }
    if (near && b.s !== 'shed' && b.s !== 'garage' && b.s !== 'canopy' && Math.abs(areaOf(b.p)) > 160) { // roof plant
      const R = new Rng(b.i * 77 + 1), q = pts(b.p), xs = q.map(p => p[0]), zs = q.map(p => p[1]), n = Math.min(9, 1 + Math.abs(areaOf(b.p)) / 420 | 0); let k = 0;
      for (let t = 0; t < 60 && k < n; t++) { const x = R.r(Math.min(...xs), Math.max(...xs)), z = R.r(Math.min(...zs), Math.max(...zs)), w = R.r(1.4, 3.4), d = R.r(1.2, 2.4); if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, e]) => inPoly(x + a * w, z + e * d, b.p)) || b.h?.some(h => inPoly(x, z, h)) || b.r.t === 'f' && b.r.u.some(u => inPoly(x, z, u.p))) continue; g.set(P('metal'), [158, 162, 163]); g.box(x, top, z, w, R.r(.9, 1.9), d); k++; }
    }
  } else if (b.r.t === 'k') { // slate hips raised from the footprint, see tools/apply_roofs.py
    g.set(P('concrete'), shade(trim, .8)); g.flat(b.p, b.h, top + .02); type R = number[]; const sl = shade(rc, .95);
    const tri3 = (A: V3, B: V3, D: V3) => { let nx = (B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]), ny = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]), nz = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); const l = Math.hypot(nx, ny, nz) * (ny < 0 ? -1 : 1); if (Math.abs(l) < 1e-4) return; nx /= l; ny /= l; nz /= l; const h = Math.hypot(nx, nz) || 1, tx = -nz / h, tz = nx / h, q = (p: V3): [number, number] => [p[0] * tx + p[2] * tz, (p[1] - top) / Math.max(h, .2)]; g.tri(A, B, D, [nx, ny, nz], [...q(A), ...q(B), ...q(D)]); col?.tri(A, B, D); };
    const fill = (c: R, yc: number, hs: [R, number][]) => { const tv = (r: R) => pts(r).map(p => new Vector2(p[0], p[1])), C = tv(c), H = hs.map(h => tv(h[0])), all: V3[] = [...C.map((p): V3 => [p.x, yc, p.y]), ...H.flatMap((h, i) => h.map((p): V3 => [p.x, hs[i][1], p.y]))]; for (const [i, j, k] of ShapeUtils.triangulateShape(C, H)) tri3(all[i], all[j], all[k]); };
    g.set(P('shingle'), sl); for (const [a, e, out, ih, inn] of b.r.b) { const lo = b.g + a, hi = b.g + e, rings = inn.flatMap(q => q[1]), used = new Set<R>(); for (const h of rings) { const inside = ih.filter(o => inPoly(o[0], o[1], h)); inside.forEach(o => used.add(o)); fill(h, hi, inside.map(o => [o, lo])); } fill(out, lo, [...ih.filter(o => !used.has(o)).map((o): [R, number] => [o, lo]), ...inn.map((q): [R, number] => [q[0], hi])]); }
    g.set(P('metal'), shade(rc, .8)); for (const [y, o, h] of b.r.f) { g.flat(o, h, b.g + y); col?.flat(o, h, b.g + y); }
  } else {
    // a ceiling over the whole footprint: the pitched pieces are rectangles and never cover every corner of it
    g.set(P('gravelroof'), shade(rc, .9)); g.flat(b.p, b.h, top - .02);
    const clad = () => { const k = b.mt ? 0 : siding(b); g.set(P(k === SMOOTH ? 'stucco' : 'siding'), b.mt ? [206, 202, 192] : c, 1, 3, seed, 1, mt && !b.mt ? mt : 0); };
    const roofed = () => g.set(P(b.sm ? 'stucco' : 'shingle'), shade(roofing(rc), b.s === 'gothic' ? .8 : .95), 1, 3, moss(b));
    for (const [at, wing] of b.r.r.entries()) {
    const [cx, cz, w, l, a, rh, hip] = wing, ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux, top = b.g + eaveOf(b, wing);
    if (hip === 2 && b.s !== 'house') { // a flat part of a shop, behind a low parapet
      g.set(P('gravelroof'), shade(rc, .95)); const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]): V3 => [cx + ux * s * w / 2 + vx * t * l / 2, top + .03, cz + uz * s * w / 2 + vz * t * l / 2]); g.flat(q.flatMap(p => [p[0], p[2]]), undefined, top + .03); col?.quad(q[0], q[1], q[2], q[3]);
      g.set(P('concrete'), shade(trim, .92)); for (const s of [1, -1]) { g.box(cx + vx * s * (l / 2 - .1), top - .05, cz + vz * s * (l / 2 - .1), w + .1, .5, .26, ux, uz); g.box(cx + ux * s * (w / 2 - .1), top - .05, cz + uz * s * (w / 2 - .1), l + .1, .5, .26, vx, vz); }
      if (near && w > 9 && l > 9) { const k = hash(b.i, cx | 0) * .5 - .25; g.set(P('metal'), [158, 162, 163]); g.box(cx + ux * w * k, top, cz + uz * w * k, 2.6, 1.2, 1.8, ux, uz); } continue;
    }
    if (hip === 2) { g.set(P('concrete'), shade(trim, .92)); g.box(cx, top - .04, cz, w + .5, .2, l + .5, ux, uz, true); g.set(P('gravelroof'), shade(rc, .95)); g.flat([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([s, t]) => [cx + ux * s * (w / 2 + .2) + vx * t * (l / 2 + .2), cz + uz * s * (w / 2 + .2) + vz * t * (l / 2 + .2)]), undefined, top + .17); col?.quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]): V3 => [cx + ux * s * w / 2 + vx * t * l / 2, top + .16, cz + uz * s * w / 2 + vz * t * l / 2]) as [V3, V3, V3, V3]); continue; } // a flat part
    const face = () => { if (!R.uw && (b.s === 'house' || siding(b))) clad(); else g.set(mt ? PLAIN + mt / STEP - 1 : P(STYLES[b.s].layer === layer('siding') ? 'siding' : STYLES[b.s].layer === layer('stone') ? 'stone' : !R.uw && b.s !== 'brick' ? LAYERS[STYLES[b.s].layer] : 'brick'), c); };
    if (hip > 2) { oddRoof(b, wing, top - b.g, g, col, near, face, roofed, () => g.set(P('concrete'), b.s === 'house' ? edgeColour(b) ?? [226, 222, 212] : trim)); if (b.dm) dormers(b, at, g, col, near, clad, roofed); if (near && b.s === 'house') { attic(b, wing, g, seed); eaves(b, at, g, (x, z) => T.at(x, z)); } continue; }      // Port Angeles: barn roofs, clipped gables and single slopes
    const ov = b.s === 'house' ? .45 : .22, ry = b.g + rh, sl = (ry - top) / (l / 2), ey = top - ov * sl, hw = w / 2, hl = l / 2 + ov, e = hip ? ov : ov * .8, rw = hip ? Math.max(hw - l / 2, .05) : hw + e;
    const p = (s: number, t: number, y: number): V3 => [cx + ux * s + vx * t, y, cz + uz * s + vz * t], slen = Math.hypot(hl, ry - ey), ny = hl / slen, nh = (ry - ey) / slen;
    const all: [number, number] = [0, 1], clear = R.uw || hip ? undefined : [1, -1].map(s => [1, -1].map(t => gableClear(b, wing, s, t))), reach = (s: number, t: number) => clear?.[s > 0 ? 0 : 1][t > 0 ? 0 : 1] ?? all; // PA-Vacation: how much of the roof edge at a gable end stands clear of the other parts of the roof
    roofed();
    for (const s of [1, -1]) {
      col?.quad(p(-hw - e, s * hl, ey), p(hw + e, s * hl, ey), p(rw, 0, ry), p(-rw, 0, ry)); if (hip) col?.tri(p(s * (hw + e), -hl, ey), p(s * (hw + e), hl, ey), p(s * rw, 0, ry));
      if (reach(1, s) !== all || reach(-1, s) !== all) { const e1 = reach(1, s) !== all ? 0 : e, e2 = reach(-1, s) !== all ? 0 : e, nn: V3 = [vx * s * nh, ny, vz * s * nh], at = (f: number) => ry + (ey - ry) * f; g.quad(p(-hw - e2, s * hl, ey), p(hw + e1, s * hl, ey), p(hw + e1, 0, ry), p(-hw - e2, 0, ry), nn, [-hw - e2, 0, hw + e1, 0, hw + e1, slen, -hw - e2, slen]);
        for (const k of [1, -1]) { const q = reach(k, s), [f0, f1] = q; if (q !== all && f1 > f0) { const a0 = k > 0 ? hw : -hw - e, a1 = a0 + e; g.quad(p(a0, s * hl * f1, at(f1)), p(a1, s * hl * f1, at(f1)), p(a1, s * hl * f0, at(f0)), p(a0, s * hl * f0, at(f0)), nn, [a0, slen * (1 - f1), a1, slen * (1 - f1), a1, slen * (1 - f0), a0, slen * (1 - f0)]); } } }
      else g.quad(p(-hw - e, s * hl, ey), p(hw + e, s * hl, ey), p(rw, 0, ry), p(-rw, 0, ry), [vx * s * nh, ny, vz * s * nh], [-hw - e, 0, hw + e, 0, rw, slen, -rw, slen]);
      if (b.sm && near && !hip) { g.set(P('stucco'), shade(roofing(rc), .78)); for (let u = -hw - e + .1, m = Math.round((2 * hw + 2 * e) / .48), k = 0; k <= m; k++) { const x = u + (2 * hw + 2 * e - .2) * k / m; g.beam(p(x, s * hl, ey + .02), p(x, 0, ry + .02), .045); } roofed(); }
      if (hip) { const run = hw + e - rw, sn = Math.hypot(run, ry - ey); g.tri(p(s * (hw + e), -hl, ey), p(s * (hw + e), hl, ey), p(s * rw, 0, ry), [ux * s * (ry - ey) / sn, run / sn, uz * s * (ry - ey) / sn], [-hl, 0, hl, 0, 0, sn]); }
      else {
        face(); g.tri(p(s * hw, -l / 2, top - .05), p(s * hw, l / 2, top - .05), p(s * hw, 0, ry - .05), [ux * s, 0, uz * s], [0, 0, l, 0, l / 2, ry - top]);
        if (near && !R.uw) g.quad(p(s * (hw - .03), -l / 2, ey - .03), p(s * (hw - .03), l / 2, ey - .03), p(s * (hw - .03), l / 2, top), p(s * (hw - .03), -l / 2, top), [ux * s, 0, uz * s], [0, 0, l, 0, l, top - ey, 0, top - ey]); // down to the underside of the eaves, or the sky shows through where the wall below stands farther back
        if (R.uw && near && b.s === 'house' && ry - top > 1.7) { /* our towns: attic() in wings.ts, which knows what the photos show */ const w = Math.min(1, l * .14), hh = Math.min(1.15, (ry - top) * .42), y = top + .35, q = (t: number, o: number, yy: number) => { const v = p(s * hw, t, yy); return [v[0] + ux * s * o, yy, v[2] + uz * s * o] as V3; }, n: V3 = [ux * s, 0, uz * s]; g.set(P('plaster'), [232, 230, 221]); g.quad(q(-w / 2 - .13, .03, y - .13), q(w / 2 + .13, .03, y - .13), q(w / 2 + .13, .03, y + hh + .13), q(-w / 2 - .13, .03, y + hh + .13), n, [0, 0, w, 0, w, hh, 0, hh]); g.set(GLASS, [60, 64, 66], w, hh, 2); g.quad(q(-w / 2, .05, y), q(w / 2, .05, y), q(w / 2, .05, y + hh), q(-w / 2, .05, y + hh), n, [0, 0, w, 0, w, hh, 0, hh]); }
        if (near) { g.set(P('concrete'), b.s === 'house' ? edgeColour(b) ?? [226, 222, 212] : trim); for (const t of [1, -1]) { const [f0, f1] = reach(s, t); if (f1 <= f0) continue; const A = p(s * (hw + e + .02), t * hl * f1, ry - .12 + (ey - ry) * f1), B = p(s * (hw + e + .02), t * hl * f0, ry - .12 + (ey - ry) * f0); g.quad(A, B, [B[0], B[1] + .2, B[2]], [A[0], A[1] + .2, A[2]], [ux * s, 0, uz * s], [0, 0, slen, 0, slen, .2, 0, .2]); }
          // the underside of the roof where it reaches past the end wall: without it the sky shows through from below
          if (!R.uw) { g.set(P('siding'), [206, 202, 192]); for (const t of [1, -1]) { const [f0, f1] = reach(s, t), y = (f: number) => ry - .03 + (ey - ry) * f; if (f1 > f0) g.quad(p(s * hw, t * hl * f1, y(f1)), p(s * (hw + e), t * hl * f1, y(f1)), p(s * (hw + e), t * hl * f0, y(f0)), p(s * hw, t * hl * f0, y(f0)), [-vx * t * nh, -ny, -vz * t * nh], [0, 0, e, 0, e, slen, 0, slen]); } } }
        roofed();
      }
    }
    if (b.dm) dormers(b, at, g, col, near, clad, roofed);
    if (near && !R.uw && b.s === 'house') { attic(b, wing, g, seed); eaves(b, at, g, (x, z) => T.at(x, z)); }
    if (near) { // soffit and chimney
      const sw = R.uw || hip ? hw + e : hw; g.set(P('siding'), [214, 210, 200]); g.quad(p(-sw, hl, ey - .02), p(sw, hl, ey - .02), p(sw, -hl, ey - .02), p(-sw, -hl, ey - .02), [0, -1, 0], [0, 0, w, 0, w, l, 0, l]);
      if (b.s === 'house' && w > 7 && b.i !== 95002 && b.i !== 6466 && b.i !== 1364 && b.i !== 3286 && b.i !== 3390 && b.i !== 3592 && b.i !== 3735 /* PA-Vacation: no chimney in its photos, or one that src/regions/pa/roadside/ draws */ && hash(b.i, Math.round(cx)) > .45) { const q = p(hw * .5, l * .2, 0); g.set(P('brick'), [140, 84, 66]); { const lo = R.uw ? ry - 1.8 : Math.max(ry - 1.8, top); g.box(q[0], lo, q[2], .7, ry + .9 - lo, .55, ux, uz); } g.set(P('concrete'), CONC); g.box(q[0], ry + .9, q[2], .85, .12, .7, ux, uz); }
    }
    }
  }
}

// ---------- surface masks
type Ctx = OffscreenCanvasRenderingContext2D;
const K1: Record<string, string> = { A: '#f00', M: '#b04f00', C: '#0f0', B: '#00f', P: '#f00', Q: '#f00', U: '#0f0', J: '#0f0', N: '#f00', R: '#0f0', V: '#c00' /* PA-Vacation: a trail's old chip seal, browned by leaves; E (below) its packed earth: a little sports turf in either marks it for TRAIL in src/regions/pa/surfaces.ts */, X: '#b00', Y: '#500', I: '#004' /* PA-Vacation: the dirt of a ball field's infield, gravel warmed with a little red */, O: '#003', K: '#007', Z: '#00a', F: '#00d', f: '#00f', h: '#000' /* PA-Vacation: a bank of long dry grass (h, soil with a little sports turf); fallen pine needles (O), red bark mulch (K), crushed dark rock (Z), red stonecrop (F) and last year's leaves on a wooded bank (f): soil with a little brick marks them for BEDS in src/regions/pa/surfaces.ts */ }, K2: Record<string, string> = { S: '#f00', W: '#f00', O: '#f00', K: '#f00', Z: '#f00', F: '#f00', f: '#f00', D: '#906', T: '#0f0', G: '#00f', H: '#00f' }, PA_K2: Record<string, string> = { V: '#030', E: '#03c', I: '#00b', D: '#00f', h: '#f40', Y: '#802', X: '#004' /* Y: a rough verge of soil, gravel and grass; X: a gravel shoulder, half worn asphalt */ /* PA-Vacation: beaches and shoulders are gravel, without the forest floor mixed in */ };
function masks(cx: number, cz: number, d: ChunkData, n: number, by: NonNullable<ChunkData['p']> = [], shade: number[] = []) {
  const x0 = cx * CH, z0 = cz * CH, mk = () => { const c = new OffscreenCanvas(n, n).getContext('2d', { willReadFrequently: true })!; c.fillStyle = '#000'; c.fillRect(0, 0, n, n); const s = (n - 2) / CH; c.setTransform(s, 0, 0, s, 1 - x0 * s, 1 - z0 * s); c.lineJoin = 'round'; return c; };
  const a = mk(), b = mk(), p = mk(), path = (c: Ctx, q: number[], close: boolean) => { c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); if (close) c.closePath(); };
  const both = (k: string, f: (c: Ctx) => void) => { a.fillStyle = a.strokeStyle = K1[k] ?? '#000'; b.fillStyle = b.strokeStyle = (!R.uw && PA_K2[k]) || (K2[k] ?? '#000'); f(a); f(b); };
  if (!R.uw) for (const r of d.r ?? []) if (!r.sv && r.k === 'A' && !['ser', 'foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c)) { both('D', c => { c.lineWidth = r.w + .3; c.lineCap = 'round'; c.beginPath(); path(c, r.p, false); c.stroke(); for (const f of flares(r, .3)) { c.beginPath(); path(c, f, true); c.fill(); } }); } // PA-Vacation: grass grows up to the curb, as street photos show, and none shows through the joint
  for (const r of d.r ?? []) if (r.tn) both('D', c => { c.lineWidth = 11.6; c.lineCap = 'butt'; c.beginPath(); path(c, r.p, false); c.stroke(); }); // bare ground in a tunnel
  for (const q of d.b ?? []) if (!q.bg && q.s !== 'house' && q.s !== 'shed' && q.s !== 'canopy' && !q.gr && q.uw === undefined) both('C', c => { c.beginPath(); path(c, q.p, true); c.lineWidth = 7; c.stroke(); c.fill(); });
  for (const q of d.b ?? []) { const ov = q.ov ?? recess(q); if (ov) both('C', c => { for (const o of ov.o) { c.beginPath(); path(c, o.p, true); o.h?.forEach(h => path(c, h, true)); c.fill('evenodd'); } }); if (q.pf) both('C', c => { for (const f of q.pf!) { c.beginPath(); path(c, frontFloor(q, f), true); c.fill(); } }); }
  const wood = woods?.[cx + '_' + cz]; if (wood) both('W', c => { c.beginPath(); for (let i = 0; i < 256; i++) { const x = (cx * 16 + i % 16) * 8 + 4, z = (cz * 16 + (i >> 4)) * 8 + 4; if (wooded(wood, cx, cz, x, z)) { const q = 5.6 + 2.2 * hash(x, z); c.moveTo(x + q, z); c.arc(x, z, q, 0, 7); } } c.fill(); }); // PA-Vacation: forest floor where the photographs show trees
  for (const q of d.a ?? []) {
    if (q.k === 'f') leafBank(q, d.a!, both, path); // PA-Vacation: no red line around a bank of leaves (src/regions/pa/leafbanks.ts)
    both(q.k, c => { c.beginPath(); path(c, q.p, true); q.h?.forEach(h => path(c, h, true)); c.fill('evenodd'); });
    if (q.k === 'R' || q.k === 'N') { p.fillStyle = q.sp === 'pickleball' ? '#00f' : '#0000b0'; /* PA-Vacation: full strength is a blue court, the rest green (materials.ts) */ p.beginPath(); path(p, q.p, true); q.h?.forEach(h => path(p, h, true)); p.fill('evenodd'); }
    if (q.k === 'Q') { p.strokeStyle = '#f00'; p.lineWidth = .12; p.beginPath(); path(p, q.p, true); p.stroke(); }
    if (q.fr && (q.k === 'T' || q.k === 'L' || q.k === 'N')) { // sports lines inside the fitted rectangle
      const f = q.fr, e1 = [f[2] - f[0], f[3] - f[1]], e2 = [f[4] - f[2], f[5] - f[3]], l1 = Math.hypot(e1[0], e1[1]), l2 = Math.hypot(e2[0], e2[1]), lg = l1 > l2, U = lg ? e1 : e2, V = lg ? e2 : e1, O = [f[0] + (lg ? 0 : 0), f[1]], LL = Math.max(l1, l2), SS = Math.min(l1, l2);
      const at = (s: number, t: number) => [O[0] + U[0] * s + V[0] * t, O[1] + U[1] * s + V[1] * t], ln = (s: number, t: number, s2: number, t2: number) => { const A = at(s, t), B = at(s2, t2); p.beginPath(); p.moveTo(A[0], A[1]); p.lineTo(B[0], B[1]); p.stroke(); };
      p.save(); p.beginPath(); path(p, q.p, true); p.clip(); p.strokeStyle = '#f00'; p.lineWidth = .14; const m = .04; ln(m, m, 1 - m, m); ln(m, 1 - m, 1 - m, 1 - m); ln(m, m, m, 1 - m); ln(1 - m, m, 1 - m, 1 - m);
      if (q.sp === 'american_football') for (let i = 1; i < 20; i++) { const s = m + (1 - 2 * m) * (i + 1) / 22; ln(s, m, s, 1 - m); } else if (q.sp !== 'baseball' && q.sp !== 'softball') { ln(.5, m, .5, 1 - m); const c = at(.5, .5); if (LL > 40) { p.beginPath(); p.arc(c[0], c[1], Math.min(9.15, SS * .16), 0, 7); p.stroke(); } } p.restore();
    }
  }
  if (shade.length) { b.fillStyle = K2.S; b.beginPath(); for (let i = 0; i < shade.length; i += 3) b.rect(shade[i] - .3, shade[i + 1] - .3, shade[i + 2] + .6, 2.6); b.fill(); } // PA-Vacation: dead leaves and soil under the brambles, no lawn
  if (d.kp) { const q = crumbs(d.kp); for (let i = 0; i < q.length; i += 3) both('S', c => { c.beginPath(); c.arc(q[i], q[i + 1], q[i + 2], 0, 7); c.fill(); }); } // PA-Vacation: soil where a street has no curb
  for (const q of d.a ?? []) if (q.rs === 2) both(q.k, c => { c.beginPath(); path(c, q.p, true); c.fill(); }); // and over it the shoulders of make_roadside.py
  const road = (r: RData) => !['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c), rs = (d.r ?? []).slice().sort((u, v) => (road(u) ? 1 : 0) - (road(v) ? 1 : 0) || u.w - v.w);
  // U District shopping streets are paved from the kerb to the shop fronts, with no planting strip
  if (R.uw) for (const r of rs) if (['sec', 'ter', 'pri'].includes(r.c) && r.p[0] < -520 && r.p[1] < 330 && r.p[1] > -1470 && r.p[0] > -1000) both('C', c => { c.lineWidth = r.w + 9; c.lineCap = 'butt'; c.lineJoin = 'round'; c.beginPath(); path(c, r.p, false); c.stroke(); });
  for (const r of rs) { if (r.x) continue; both(r.m ? 'M' : r.k, c => { c.lineWidth = r.w; c.lineCap = road(r) ? 'round' : 'butt'; c.beginPath(); path(c, r.p, false); c.stroke(); if (road(r)) for (const f of flares(r)) { c.beginPath(); path(c, f, true); c.fill(); } }); if (road(r)) { p.strokeStyle = '#000'; p.lineWidth = r.w - .3; p.beginPath(); path(p, r.p, false); p.stroke(); p.fillStyle = '#000'; for (const f of flares(r, -.3)) { p.beginPath(); path(p, f, true); p.fill(); }
    if (r.mt && r.k === 'G') { p.globalCompositeOperation = 'lighter'; p.lineCap = 'round'; p.strokeStyle = '#001100'; for (let i = 1; i <= 15; i++) { p.lineWidth = i / 15 * TRACK * 2; p.beginPath(); path(p, r.p, false); p.stroke(); } p.globalCompositeOperation = 'source-over'; } /* PA-Vacation: how far from the middle of a gravel road, for its wheel tracks (backroads/gravel.ts); a paved road it meets is wider, comes later and wipes it */ } }
  for (const q of d.a ?? []) if (q.sp === 'well') both(q.k, c => { c.beginPath(); path(c, q.p, true); c.fill(); });
  p.lineCap = 'butt';
  if (d.l && !R.uw) { // stalls: a line between each pair, open towards the aisle
    p.strokeStyle = '#f00'; p.lineWidth = .2; p.beginPath();
    for (const [x, z, rot, k] of d.l) { const fx = Math.sin(rot), fz = Math.cos(rot); for (let i = 0; i <= k; i++) { const o = (i - .5) * 2.65, X = x + fz * o, Z = z - fx * o; p.moveTo(X - fx * 2.5, Z - fz * 2.5); p.lineTo(X + fx * 2.5, Z + fz * 2.5); } } p.stroke();
  }
  const tr = d.t ?? []; if (R.uw) for (let i = 0; i < tr.length; i += 5) if (tr[i] < -500 && tr[i + 1] > -1470 && tr[i + 1] < 350) both('S', c => { c.fillRect(tr[i] - .65, tr[i + 1] - .65, 1.3, 1.3); }); // a street tree stands in a square of soil
  const off = (q: number[], o: number) => { const u = pts(q); return u.flatMap(([x, z], i) => { const A = u[Math.max(0, i - 1)], B = u[Math.min(u.length - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return [x - (B[1] - A[1]) / l * o, z + (B[0] - A[0]) / l * o]; }); };
  const ln = (q: number[], c: string, w: number, dash: number[] = []) => { p.strokeStyle = c; p.lineWidth = w; p.setLineDash(dash); p.beginPath(); path(p, q, false); p.stroke(); p.setLineDash([]); };
  for (const r of rs) if (road(r) && !r.sv && r.k === 'A' && r.w > 6) {
    const big = ['pri', 'sec', 'ter', 'mot'].includes(r.c), la = r.la ?? 2; if (r.lm) { paintLines(p, r.p, r.lm, off, n > 700); continue; } if (!big) continue;
    if (!r.o) { p.globalCompositeOperation = 'lighter'; for (let i = 1; i <= 15; i++) ln(r.p, '#001100', i / 15 * 1.2); p.globalCompositeOperation = 'source-over'; } // a ramp of distance from the centre line; the ground shader cuts two crisp lines from it
    const m = r.o ? la : Math.max(1, Math.floor(la / 2)), pk = r.pk ?? 0, half = r.o ? r.w - pk * 2 : r.w / 2 - pk; for (let i = 1; i < m; i++) for (const s of r.o ? [1] : [1, -1]) ln(off(r.p, r.o ? -half / 2 + half * i / m : s * half * i / m), '#f00', .13, [3, 6]);
    if (pk) for (const s of [1, -1]) ln(off(r.p, s * (r.w / 2 - pk)), '#f00', .1);
    if (r.mt && n < 700) { /* close by they are drawn as strips: src/regions/pa/ridgeroad.ts */ p.lineCap = 'round'; for (const s of [1, -1]) ln(off(r.p, s * (r.w / 2 - .4)), '#f00', .19); p.lineCap = 'butt'; }
  }
  const cnt = new Map<string, [number, number]>(); for (const r of rs) if (road(r) && r.sv !== 'dri' && r.sv !== 'par' && (R.uw || cutsLines(r))) for (let i = 0; i < r.p.length; i += 2) { const k = r.p[i] + ',' + r.p[i + 1], o = cnt.get(k) ?? [0, 0]; cnt.set(k, [o[0] + (i === 0 || i === r.p.length - 2 ? 1 : 2), Math.max(o[1], r.w)]); }
  const jn: number[][] = []; p.fillStyle = '#000'; for (const [k, [c, w]] of cnt) if (c > 2) { const [x, z] = k.split(',').map(Number); jn.push([x, z]); p.beginPath(); p.arc(x, z, w / 2 + 3, 0, 7); p.fill(); }
  const zeb: number[][] = [], zr: RData[] = []; for (const r of rs) if (r.x === 1) { /* many crossings are mapped twice, once per direction */ const e = r.p.length, m = [(r.p[0] + r.p[e - 2]) / 2, (r.p[1] + r.p[e - 1]) / 2, r.p[e - 2] - r.p[0], r.p[e - 1] - r.p[1]]; if (zeb.some(q => Math.hypot(q[0] - m[0], q[1] - m[1]) < 4.5 && Math.abs(q[2] * m[2] + q[3] * m[3]) > .8 * Math.hypot(q[2], q[3]) * Math.hypot(m[2], m[3]))) continue; zeb.push(m); zr.push(r); }
  for (const m of zeb) for (const [x, z] of jn) if (Math.hypot(m[0] - x, m[1] - z) < 24) ln([x, z, m[0], m[1]], '#000', 5); // no scraps of centre line between a crosswalk and its junction
  if (zr.length) { // stripes stay on the roadway: drawn on a sheet of their own and cut to the shape of the streets
    const sheet = () => { const c = new OffscreenCanvas(n, n).getContext('2d')!; c.setTransform(p.getTransform()); return c; }, z = sheet(), w = sheet(); z.strokeStyle = '#f00'; w.strokeStyle = '#fff'; w.lineCap = w.lineJoin = 'round'; w.beginPath();
    for (const r of zr) { ln(r.p, '#000', 4.6); z.lineWidth = 2.8; z.setLineDash([.55, .6]); z.beginPath(); path(z, r.p, false); z.stroke(); } for (const r of rs) if (road(r) && !r.x) { w.lineWidth = r.w - .5; w.beginPath(); path(w, r.p, false); w.stroke(); }
    z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'destination-in'; z.drawImage(w.canvas, 0, 0); p.save(); p.setTransform(1, 0, 0, 1, 0, 0); p.drawImage(z.canvas, 0, 0); p.restore();
  }
  if (R.uw) for (const q of d.l ?? []) /* PA-Vacation: on our maps l is rows of parking stalls */ ln(q.slice(1), '#f00', Math.max(q[0], n < 400 ? .3 : q[0]));
  if (d.mk) paintMarks(p, d.mk); if (d.pt) paintShapes(p, d.pt);
  const N = (n >> 1), ao = new OffscreenCanvas(N, N).getContext('2d', { willReadFrequently: true })!; ao.fillStyle = '#fff'; ao.fillRect(0, 0, N, N); const s = (N - 2) / CH; ao.setTransform(s, 0, 0, s, 1 - x0 * s, 1 - z0 * s);
  for (const q of d.b ?? []) { const t = Math.min(q.e, 14); for (const [w, al] of [[t * .9, .13], [t * .45, .2], [1.2, .3]]) { ao.strokeStyle = `rgba(0,0,0,${al})`; ao.lineWidth = w; ao.lineJoin = 'round'; ao.beginPath(); path(ao, q.p, true); ao.stroke(); } ao.fillStyle = 'rgba(0,0,0,.5)'; ao.beginPath(); path(ao, q.p, true); ao.fill(); }
  for (const r of d.r ?? []) if (r.tn) { ao.strokeStyle = 'rgba(0,0,0,.92)'; ao.lineWidth = 12; ao.lineCap = 'butt'; ao.beginPath(); path(ao, r.p, false); ao.stroke(); }
  const t = d.t ?? []; for (let i = 0; i < t.length; i += 5) { const r = t[i + 4] * 1.15, gr = ao.createRadialGradient(t[i], t[i + 1], 0, t[i], t[i + 1], r); gr.addColorStop(0, 'rgba(0,0,0,.42)'); gr.addColorStop(.6, 'rgba(0,0,0,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ao.fillStyle = gr; ao.beginPath(); ao.arc(t[i], t[i + 1], r, 0, 7); ao.fill(); }
  const lt = new OffscreenCanvas(N, N).getContext('2d', { willReadFrequently: true })!; lt.fillStyle = '#000'; lt.fillRect(0, 0, N, N); lt.setTransform(s, 0, 0, s, 1 - x0 * s, 1 - z0 * s); lt.globalCompositeOperation = 'lighter';
  for (const q of [...d.p ?? [], ...by /* PA-Vacation: lamps of the chunks around it (src/regions/pa/lamps.ts) */]) if (q[0] in POOL) { const [o, R] = POOL[q[0]], x = q[1] + Math.sin(q[3]) * o, z = q[2] + Math.cos(q[3]) * o, gr = lt.createRadialGradient(x, z, 0, x, z, R); gr.addColorStop(0, '#d8d8d8'); gr.addColorStop(.35, '#8a8a8a'); gr.addColorStop(.7, '#343434'); gr.addColorStop(1, '#000'); lt.fillStyle = gr; lt.beginPath(); lt.arc(x, z, R, 0, 7); lt.fill(); }
  const dl = lt.getImageData(0, 0, N, N).data;
  const da = a.getImageData(0, 0, n, n).data, db = b.getImageData(0, 0, n, n).data, dp = p.getImageData(0, 0, n, n).data, dao = ao.getImageData(0, 0, N, N).data;
  const t1 = new Uint8Array(n * n * 4), t2 = new Uint8Array(N * N * 4), t3 = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const k = i * 4; t1[k] = da[k]; t1[k + 1] = da[k + 1]; t1[k + 2] = da[k + 2]; t1[k + 3] = db[k]; t3[k] = dp[k]; t3[k + 1] = dp[k + 1]; t3[k + 2] = dp[k + 2]; t3[k + 3] = dl[((i / n >> 1) * N + ((i % n) >> 1)) * 4]; }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 4, u = (Math.min(n - 1, j * 2) * n + Math.min(n - 1, i * 2)) * 4; t2[k] = db[u + 1]; t2[k + 1] = db[u + 2]; t2[k + 2] = dao[k]; t2[k + 3] = 255; }
  if (R.realSea) beach(t1, t2, n, N, cx, cz, T, W.lake); // PA-Vacation: the ground by the sea is shingle, not lawn
  return { t1, t2, t3 };
}

function terrainMesh(cx: number, cz: number, n: number) {
  const s = CH / n, m = n + 3, pos = new Float32Array(m * m * 3), nor = new Float32Array(m * m * 3), idx: number[] = [], o: number[] = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const ii = Math.min(Math.max(i - 1, 0), n), jj = Math.min(Math.max(j - 1, 0), n), x = cx * CH + ii * s, z = cz * CH + jj * s, k = (j * m + i) * 3, sk = i === 0 || j === 0 || i === m - 1 || j === m - 1;
    pos[k] = ii * s; pos[k + 1] = T.at(x, z) - (sk ? (n < 40 ? 3 : 1) : 0); pos[k + 2] = jj * s; T.normal(x, z, o); nor.set(o, k);
    if (i < m - 1 && j < m - 1) { const a = j * m + i; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
  }
  const mesh = { pos, nor, idx: new Uint32Array(idx) }; return n === 64 && T.walls ? T.walls.refine(mesh, cx, cz, n, s, T) : mesh; // PA-Vacation: a sharp step at a retaining wall
}

/** The footbridge to the Loop's station by the stadium was surveyed before its last span: it runs level to the upper doors, and the stairs beside it reach the deck. Returns which sides are open. */
function loopDeck(b: { p: number[]; w: number; c: string }): ((i: number, s: number) => boolean) | null {
  const n = b.p.length, x = b.p[n - 3], z = b.p[n - 1]; if (Math.abs(x - 138.4) < .3 && Math.abs(z - 878.4) < .5) { b.w = 10; for (let i = 0; i < n; i += 3) if (b.p[i + 2] > 851) b.p[i + 1] = 27.6 - (27.6 - UP) * Math.min(1, (b.p[i + 2] - 851) / 14); b.p[n - 3] = 138.7; b.p[n - 1] = 876.35; const w = b.p; return (i, s) => s > 0 && w[i * 3 + 2] > 853 && w[i * 3 + 2] < 860; }
  if (b.c === 'ste' && Math.abs(x - 131) < .3 && Math.abs(z - 858.1) < .5) { const y0 = b.p[1], z0 = b.p[2]; for (let i = 0; i < n; i += 3) { b.p[i] = 130.95; b.p[i + 1] = y0 + (27.2 - y0) * (z0 - b.p[i + 2]) / (z0 - z); } return (i, s) => s > 0 && i * 3 >= n - 6; }
  return null;
}
const UP = 26.75;
function extras(d: ChunkData, g: Geo, col: Col | null, near: boolean, scatter: number[], cx: number, cz: number, fences: number[] | null = null) {
  for (const b of d.d ?? []) { // bridge decks
    const stn = R.uw ? loopDeck(b) : null; // PA-Vacation: a campus footbridge, found by where it stands
    if (R.id === 'pa' && (isRamp(b) || ownDeck(b))) continue; // the harbour builds these as ramps, and the college has a bridge of its own
    const n = b.p.length / 3, hw = b.w / 2, foot = b.w < 6, rd = !foot && ['pri', 'sec', 'ter', 'unc', 'res', 'mot'].includes(b.c), q = Array.from({ length: n }, (_, i): V3 => [b.p[i * 3], b.p[i * 3 + 1] + .05, b.p[i * 3 + 2]]);
    const nrm = q.map((_, i) => { const A = q[Math.max(0, i - 1)], B = q[Math.min(n - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1; return [-(B[2] - A[2]) / l, (B[0] - A[0]) / l]; });
    const e = (i: number, s: number, y = 0): V3 => [q[i][0] + nrm[i][0] * s, q[i][1] + y, q[i][2] + nrm[i][1] * s]; let acc = 0; const legs = R.id === 'pa' && rd ? bents(q) : undefined;
    for (let i = 0; i + 1 < n; i++) {
      const L = Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][2] - q[i][2]), th = foot ? .5 : legs?.has(BEAMS) ? .4 : 1.3, CO: V3 = legs?.has(BEAMS) ? [124, 130, 132] : CONC; // PA-Vacation: a slab of its own over beams
      g.set(P('concrete'), b.ct ? [150, 147, 138] /* PA-Vacation: a deck of bare concrete */ : b.k === 'A' || rd ? [74, 76, 79] : [168, 165, 158]); if (b.c === 'ste') { const st = Math.max(1, Math.round(Math.abs(q[i + 1][1] - q[i][1]) / .17)), up = q[i + 1][1] > q[i][1]; for (let k = 0; k < st; k++) { const u = (k + .5) / st, y = q[i][1] + (q[i + 1][1] - q[i][1]) * (k + (up ? 1 : 0)) / st; g.box(q[i][0] + (q[i + 1][0] - q[i][0]) * u, y - .4, q[i][2] + (q[i + 1][2] - q[i][2]) * u, L / st + .02, .4, b.w, (q[i + 1][0] - q[i][0]) / L, (q[i + 1][2] - q[i][2]) / L); } } else g.quad(e(i, -hw), e(i + 1, -hw), e(i + 1, hw), e(i, hw), [0, 1, 0], [0, 0, L, 0, L, b.w, 0, b.w]); col?.quad(e(i, -hw), e(i + 1, -hw), e(i + 1, hw), e(i, hw));
      g.set(P('concrete'), CO); g.quad(e(i, -hw, -th), e(i + 1, -hw, -th), e(i + 1, hw, -th), e(i, hw, -th), [0, -1, 0], [0, 0, L, 0, L, b.w, 0, b.w]);
      if (rd) { // lanes, kerbs and pavements on road bridges
        const mot = b.c === 'mot', pv = !mot && b.w >= 14 ? 2.2 : 0, half = hw - pv, mix = (s: number, u: number, y: number): V3 => { const A = e(i, s, y), B = e(i + 1, s, y); return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u]; };
        const strip = (s: number, w: number, c: V3, on = 0, gap = 0) => { g.set(P('plaster'), c); if (!on) { g.quad(mix(s - w, 0, .03), mix(s - w, 1, .03), mix(s + w, 1, .03), mix(s + w, 0, .03), [0, 1, 0], [0, 0, L, 0, L, w, 0, w]); return; } for (let u = 0; u < L; u += on + gap) { const a = u / L, z = Math.min(1, (u + on) / L); g.quad(mix(s - w, a, .03), mix(s - w, z, .03), mix(s + w, z, .03), mix(s + w, a, .03), [0, 1, 0], [0, 0, on, 0, on, w, 0, w]); } };
        const Y: V3 = [196, 148, 40], W: V3 = [206, 206, 200], two = !mot && b.w > 9; if (b.lm) bridgeLines(b.lm, strip, Y, W); else { if (two) { strip(-.19, .05, Y); strip(.19, .05, Y); } const ln = Math.max(1, Math.round((two ? half : half * 2) / 3.5)); for (let k = 1; k < ln; k++) for (const s of two ? [1, -1] : [1]) strip(two ? s * half * k / ln : -half + half * 2 * k / ln, .065, W, 3, 6); }
        if (mot) { strip(-half + .5, .06, Y); strip(half - .5, .06, W); }
        if (pv) for (const s of [1, -1]) { g.set(P('concrete'), [176, 173, 166]); const a = s * half, c = s * (hw - .25), [k0, k1] = R.uw ? [.16, .16] : kerbs(i, n) /* PA-Vacation: its ends come down to the street, and it is solid (src/regions/pa/decks.ts) */, top = [e(i, Math.min(a, c), k0), e(i + 1, Math.min(a, c), k1), e(i + 1, Math.max(a, c), k1), e(i, Math.max(a, c), k0)] as const; g.quad(...top, [0, 1, 0], [0, 0, L, 0, L, pv, 0, pv]); if (!R.uw) { col?.quad(...top); if (near && !b.nr) handrail(g, e(i, s * (hw - .125)), e(i + 1, s * (hw - .125)), L, i === 0); g.set(P('concrete'), [176, 173, 166]); } g.quad(e(i, a, 0), e(i + 1, a, 0), e(i + 1, a, k1), e(i, a, k0), [-nrm[i][0] * s, 0, -nrm[i][1] * s], [0, 0, L, 0, L, .16, 0, .16]); }
        g.set(P('concrete'), CO);
      }
      for (const s of [1, -1]) { if (stn && stn(i, s)) continue;
        const nx = nrm[i][0] * s, nz = nrm[i][1] * s; g.quad(e(i, s * hw, -th), e(i + 1, s * hw, -th), e(i + 1, s * hw, .02), e(i, s * hw, .02), [nx, 0, nz], [0, 0, L, 0, L, th, 0, th]);
        if (b.nr) { /* PA-Vacation: its railing is in src/regions/pa/roadside/ */ } else if (foot && near) { // two rails on posts every few feet
          g.set(P('metal'), [70, 74, 78]); const A = e(i, s * (hw - .05)), B = e(i + 1, s * (hw - .05)), m = Math.max(1, Math.round(L / 1.8)); for (const y of [.5, .78, 1.06]) g.beam([A[0], A[1] + y, A[2]], [B[0], B[1] + y, B[2]], y > 1 ? .07 : .04); for (let k = i ? 1 : 0; k <= m; k++) { const t = k / m; g.box(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - .1, A[2] + (B[2] - A[2]) * t, .06, 1.17, .06); } }
        else if (!foot) { g.set(P('concrete'), CO); const a = e(i, s * hw), c = e(i + 1, s * hw), a2 = e(i, s * (hw - .25)), c2 = e(i + 1, s * (hw - .25)); for (const [A, B, sg] of [[a, c, 1], [a2, c2, -1]] as const) g.quad(A as V3, B as V3, [B[0], B[1] + .85, B[2]], [A[0], A[1] + .85, A[2]], [nx * sg, 0, nz * sg], [0, 0, L, 0, L, .85, 0, .85]); g.quad([a[0], a[1] + .85, a[2]], [c[0], c[1] + .85, c[2]], [c2[0], c2[1] + .85, c2[2]], [a2[0], a2[1] + .85, a2[2]], [0, 1, 0], [0, 0, L, 0, L, .25, 0, .25]); }
        col?.quad(e(i, s * hw, -.2), e(i + 1, s * hw, -.2), e(i + 1, s * hw, 1.2), e(i, s * hw, 1.2)); g.set(P('concrete'), CO);
      }
      acc += L; const gy = T.at(q[i][0], q[i][2]); if (rd && legs) { underDeck(g, col, q, i, legs, gy, th, hw, e, c => g.set(P('concrete'), c)); /* PA-Vacation: beams and round columns where photos show them (src/regions/pa/bents.ts) */ } else if (acc > 22 && q[i][1] - gy > 4 && !(foot && (d.r ?? []).some(r => !['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c) && pts(r.p).some((B, j, l) => { if (!j) return false; const A = l[j - 1], dx = B[0] - A[0], dz = B[1] - A[1], t = Math.max(0, Math.min(1, ((q[i][0] - A[0]) * dx + (q[i][2] - A[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(q[i][0] - A[0] - dx * t, q[i][2] - A[1] - dz * t) < r.w / 2 + .8; })))) { /* no footbridge column stands in a roadway */ acc = 0; for (const s of foot ? [0] : [-.6, .6]) { const c = e(i, s * hw); g.box(c[0], gy - 2, c[2], foot ? .6 : 1.3, q[i][1] - gy + 2 - th, foot ? .6 : 1.3); col?.box(c[0], gy - 2, c[2], foot ? .6 : 1.3, q[i][1] - gy + 2 - th, foot ? .6 : 1.3); } }
    }
  }
  if (!near) return;
  for (const s of d.s ?? []) { // outdoor stairs
    const q = pts(s.p); let L = 0; const acc = [0]; for (let i = 1; i < q.length; i++) acc.push(L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); if (L < .5) continue;
    const at = (t: number): [number, number, number, number] => { let i = 1; while (i < acc.length - 1 && acc[i] < t) i++; const u = (t - acc[i - 1]) / (acc[i] - acc[i - 1] || 1), A = q[i - 1], B = q[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, (B[0] - A[0]) / l, (B[1] - A[1]) / l]; };
    const a = at(0), b = at(L), ya = T.at(a[0], a[1]), yb = T.at(b[0], b[1]), rise = yb - ya, n = Math.max(2, Math.min(90, Math.round(Math.abs(rise) / .16)));
    g.set(P('concrete'), [186, 182, 172]);
    for (let i = 0; i < n; i++) { const c = at((i + .5) * L / n), yy = Math.max(ya + rise * (i + (rise > 0 ? 1 : 0)) / n, T.at(c[0], c[1])) + .03; g.box(c[0], yy - .7, c[1], L / n + .02, .7, s.w, c[2], c[3]); }
    if (Math.abs(rise) > .45) { // one handrail down each side, carried by posts that stand on the steps
      const m = Math.max(1, Math.round(L / 1.35)), top = (t: number) => { const c = at(Math.min(L - .01, t)), k = Math.min(n - 1, Math.floor(t / L * n)); return { c, y: Math.max(ya + rise * (k + (rise > 0 ? 1 : 0)) / n, T.at(c[0], c[1])) + .03 }; };
      g.set(P('metal'), [58, 60, 64]); for (const e of [1, -1]) { let was: V3 | null = null; for (let i = 0; i <= m; i++) { const q = top(Math.min(L - .08, Math.max(.08, L * i / m))), o = e * (s.w / 2 - .09), x = q.c[0] - q.c[3] * o, z = q.c[1] + q.c[2] * o, y = Math.max(q.y, T.at(x, z)), r: V3 = [x, y + .92, z]; g.box(x, y - .25, z, .05, 1.17, .05, q.c[2], q.c[3]); if (was) { g.beam(was, r, .055); g.beam([was[0], was[1] - .42, was[2]], [r[0], r[1] - .42, r[2]], .035); } was = r; } }
    }
    for (let i = 0; i < n; i++) { const u = at(i * L / n), v = at((i + 1) * L / n), h = s.w / 2, y = (w: number, k: number, c: [number, number, number, number]) => Math.max(ya + rise * k / n, T.at(c[0] - c[3] * w, c[1] + c[2] * w)) + .04; col?.quad([u[0] - u[3] * h, y(h, i, u), u[1] + u[2] * h], [v[0] - v[3] * h, y(h, i + 1, v), v[1] + v[2] * h], [v[0] + v[3] * h, y(-h, i + 1, v), v[1] - v[2] * h], [u[0] + u[3] * h, y(-h, i, u), u[1] - u[2] * h]); }
  }
  for (const w of d.w ?? []) {
    const q = pts(w.p);
    for (let i = 0; i + 1 < q.length; i++) {
      const [ax, az] = q[i], [bx, bz] = q[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .1) continue; const ux = (bx - ax) / L, uz = (bz - az) / L, n = Math.ceil(L / 2.4), s = L / n;
      for (let k = 0; k < n; k++) {
        const x = ax + ux * s * (k + .5), z = az + uz * s * (k + .5), y = Math.min(T.at(x - ux * s / 2, z - uz * s / 2), T.at(x + ux * s / 2, z + uz * s / 2));
        if (w.k === 'wall') { if (w.t) g.set(P(w.t === 1 ? 'brick' : 'rubble'), w.t === 1 ? [150, 92, 76] : [158, 152, 140]); else g.set(P('concrete'), [172, 167, 156]); g.box(x, y - .5, z, s, w.h + .5, .3, ux, uz); g.set(P('concrete'), [190, 186, 176]); g.box(x, y + w.h, z, s, .08, .38, ux, uz); col?.box(x, y - .5, z, s, w.h + .6, .3, ux, uz); }
        else if (isYardFence(w.k)) yardFence(w.k, g, fences, near, x, z, ux, uz, s, w.h, y, w.t !== undefined ? toned(w.t) : w.p[0] + w.p[1]);
        else if (w.k === 'fence') { g.set(P('metal'), [62, 66, 68]); g.box(x - ux * s / 2, y - .2, z - uz * s / 2, .07, w.h + .25, .07, ux, uz); for (const f of [.12, .95]) g.box(x, y + w.h * f, z, s, .05, .04, ux, uz, true); for (let e = 0; e < 8; e++) g.box(x + ux * s * ((e + .5) / 8 - .5), y + w.h * .12, z + uz * s * ((e + .5) / 8 - .5), .022, w.h * .85, .022, ux, uz); col?.wall(x - ux * s / 2, z - uz * s / 2, x + ux * s / 2, z + uz * s / 2, y - .5, y + w.h); }
        else { for (let e = 0; e < 3; e++) scatter.push(0, x + ux * s * (e / 3 - .33), z + uz * s * (e / 3 - .33), w.h * 1.05, hash(x | 0, e) * 6); col?.box(x, y, z, s, w.h, .6, ux, uz); }
      }
    }
  }
  // curbs
  const roads = (d.r ?? []).filter(r => !['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c)), segs = roads.flatMap((r, ri) => { const q = pts(r.p); return q.slice(1).map((b, i) => [q[i][0], q[i][1], b[0], b[1], r.w / 2, ri] as const); });
  const x0 = cx * CH, z0 = cz * CH, drives = (d.a ?? []).filter(a => a.dw), lots = R.uw ? [] : (d.a ?? []).filter(a => a.k === 'P'), kerb = (x: number, z: number) => g.set(P('concrete'), R.uw ? [188, 186, 179] : oldKerb(x, z)); kerb(0, 0);
  roads.forEach((r, ri) => {
    if (r.sv || r.mt || r.c[0] === 'm' || r.k !== 'A') return; const q = pts(r.p); let run = 0; const long = q.slice(1).reduce((v, b, i) => v + Math.hypot(b[0] - q[i][0], b[1] - q[i][1]), 0);
    for (let i = 0; i + 1 < q.length; i++) {
      const [ax, az] = q[i], [bx, bz] = q[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .4) continue; const ux = (bx - ax) / L, uz = (bz - az) / L, n = Math.ceil(L / 2), s = L / n;
      const ramp = (x: number, z: number) => !!d.cr?.some(c => Math.hypot(c[0] - x, c[1] - z) < 1.05);
      for (const sd of [1, -1]) for (let k = 0; k < n; k++) {
        const o = (widthAt(r, run + s * (k + .5), long) / 2 + .08) * sd, x = ax + ux * s * (k + .5) - uz * o, z = az + uz * s * (k + .5) + ux * o; if (x < x0 || x >= x0 + CH || z < z0 || z >= z0 + CH) continue;
        let ok = true; for (const e of segs) { if (e[5] === ri && e[0] === ax && e[1] === az) continue; const dx = e[2] - e[0], dz = e[3] - e[1], t = Math.min(1, Math.max(0, ((x - e[0]) * dx + (z - e[1]) * dz) / (dx * dx + dz * dz || 1))), lim = e[4] + (e[5] === ri ? -.02 : 1.1); if ((x - e[0] - dx * t) ** 2 + (z - e[1] - dz * t) ** 2 < lim * lim) { ok = false; break; } }
        if (ok) { for (const c of d.r ?? []) if (c.x) { for (let m = 0; m < c.p.length; m += 2) if (Math.abs(c.p[m] - x) < 1.9 && Math.abs(c.p[m + 1] - z) < 1.9) ok = false; } }
        if (ok && r.c === 'ser' && lots.some(a => inPoly(x - uz * .6 * sd, z + ux * .6 * sd, a.p) && !a.h?.some(h => inPoly(x - uz * .6 * sd, z + ux * .6 * sd, h)))) continue; // PA-Vacation: no curb between an aisle and the stalls beside it
        if (!ok || drives.some(a => inPoly(x - uz * .7 * sd, z + ux * .7 * sd, a.p)) || ramp(x, z)) continue; // PA-Vacation: the kerb is dropped at a driveway and a ramp
        const ya = T.at(x - ux * s / 2, z - uz * s / 2), yb = T.at(x + ux * s / 2, z + uz * s / 2), h = ramp(x - ux * s, z - uz * s) ? 0 : .14, H = ramp(x + ux * s, z + uz * s) ? 0 : .14 /* it comes down to a ramp */, e = (a: number, b: number, y: number): V3 => [x + ux * a * s / 2 - uz * b * sd, y, z + uz * a * s / 2 + ux * b * sd];
        const paint = d.kp && painted(d.kp, x, z, ux, uz); if (paint === 'n' || paint === 'f') continue; if (paint) g.set(P('plaster'), worn(paint, x, z)); else kerb(x, z);
        g.quad(e(-1, -.08, ya + h), e(1, -.08, yb + H), e(1, .1, yb + H), e(-1, .1, ya + h), [0, 1, 0], [0, 0, s, 0, s, .2, 0, .2]); g.quad(e(-1, -.08, ya - .1), e(1, -.08, yb - .1), e(1, -.08, yb + H), e(-1, -.08, ya + h), [uz * sd, 0, -ux * sd], [0, 0, s, 0, s, .2, 0, .2]);
      }
      run += L;
    }
  });
  if (!R.uw && near) { const cuts = meetings(d.r ?? []); for (const r of d.r ?? []) if (r.lm?.some((k, i) => i % 2 === 0 && k > 8)) onRoad(r.p, r.lm, (x, z) => T.at(x, z), (x, z) => x >= x0 && x < x0 + CH && z >= z0 && z < z0 + CH, (q, c) => { g.set(P('plaster'), c); g.quad(q[0], q[1], q[2], q[3], [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1]); }, cuts); } // PA-Vacation: crisp edge lines and raised markers
  if (d.kp) divide(d, g, (x, z) => T.at(x, z), (x, z) => x >= x0 && x < x0 + CH && z >= z0 && z < z0 + CH);
  if (near && !R.uw && W.stores) { const k = PLANS.findIndex(p => p.id === 'corner'); if (d.b?.some(b => b.i === PLANS[k].b)) backRamp(g, col, W.stores[k], (x, z) => T.at(x, z)); }
  if (near && d.gs) gardenSteps(d.gs, g, col, (x, z) => T.at(x, z));
  if (near && d.ck) bedCurbs(d.ck, g, (x, z) => T.at(x, z), (x, z) => x >= x0 && x < x0 + CH && z >= z0 && z < z0 + CH);
  if (near && (d.cr || d.ti)) ramps(d, g, (x, z) => T.at(x, z));
  for (const a of d.a ?? []) if ((a.k === 'S' && a.sp !== 'bed') || a.k === 'W') { // planting beds and woodland floor
    const q = pts(a.p), xs = q.map(p => p[0]), zs = q.map(p => p[1]), R = new Rng(Math.round(q[0][0] * 31 + q[0][1] * 17)), n = Math.min(90, Math.abs(areaOf(a.p)) / (a.k === 'S' ? 3.2 : a.sp === 'fern' ? 2.4 : 9));
    for (let i = 0; i < n; i++) { const x = R.r(Math.min(...xs), Math.max(...xs)), z = R.r(Math.min(...zs), Math.max(...zs)); if (x < x0 || x >= x0 + CH || z < z0 || z >= z0 + CH || !inPoly(x, z, a.p) || a.h?.some(h => inPoly(x, z, h))) continue; scatter.push(a.k === 'W' ? 4 : R.i(4), x, z, a.k === 'W' ? R.r(.5, .9) : R.r(.6, 1.25), R.r(0, 6.28)); }
  }
}

/** Open country: real main roads, and trees wherever the aerial photographs show forest. */
interface Photo { d: Uint8ClampedArray; n: number; x: number; z: number; s: number }
let land: Promise<{ ph: Photo[]; roads: Map<string, RData[]>; lots: AData[]; ridge: Plan | null; lay: Lots | null }> | null = null;
const openLand = () => land ??= (async () => {
  const one = async (f: string, x: number, z: number, s: number): Promise<Photo> => { const b = await createImageBitmap(await (await fetch(import.meta.env.DEV || !R.webp ? `${data}photo_${f}.jpg` : `${data}photo_${f}.webp`)).blob(), { resizeWidth: 1024, resizeHeight: 1024 }), c = new OffscreenCanvas(1024, 1024).getContext('2d')!; c.drawImage(b, 0, 0); b.close(); return { d: c.getImageData(0, 0, 1024, 1024).data, n: 1024, x, z, s }; };
  const rn = T.far.j.rn, [ph, w] = await Promise.all([Promise.all([one('r', rn.x, rn.z, rn.s), one('c', 0, 0, 80000), one('d', 0, 0, 260000)]), fetch(`${data}roads_wide.json`).then(r => r.json()) as Promise<{ e: [number, number, number[], number, number, string, number, number][]; /** Parking lots out of town. */ a?: AData[]; /** Where the mountain road's own entries start. */ ridge?: { e: number }; /** The roads round the back: src/regions/pa/backroads. */ back?: BackInfo }>]), roads = new Map<string, RData[]>();
  const up = w.ridge ? w.e.slice(w.ridge.e) : [], soft = new Set((w.back?.gravel ?? []).map(i => w.e[i])), pads = padsOf(w.back), lots = [...w.a ?? [], ...pads]; if (w.back) woods = await fetch(`${data}woods_back.json`).then(r => r.json()); const ridge = up.length ? plan((x, z) => T.at(x, z), up.map(e => e[2]), lots.map(l => l.p), up.map(e => soft.has(e) ? 0 : e[4])) : null; for (const e of w.e) { const p = e[2], mt = up.includes(e) && e[5] !== 'ser'; for (let i = 0; i + 3 < p.length; i += 2) { const [ax, az, bx, bz] = [p[i], p[i + 1], p[i + 2], p[i + 3]], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 40)), seen = new Set<string>(); for (let k = 0; k <= n; k++) for (const [ox, oz] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) seen.add(Math.floor((ax + (bx - ax) * k / n + ox) / CH) + '_' + Math.floor((az + (bz - az) * k / n + oz) / CH)); const tn = mt && inTunnel(ridge!, ax, az, bx, bz); for (const k of seen) { const l = roads.get(k) ?? roads.set(k, []).get(k)!, o = l[l.length - 1], m = o?.p.length; if (mt && m && o.mt && !!o.tn === tn && o.p[m - 2] === ax && o.p[m - 1] === az) { o.p.push(bx, bz); continue; } /* one line for the whole bend, so the paint has no nick at every joint */ l.push({ k: soft.has(e) ? 'G' : 'A', c: e[5], w: e[4], la: e[7], ...(e[6] ? { o: 1 } : {}), ...(mt ? { mt: 1, ...(tn ? { tn: 1 } : {}) } : {}), p: [ax, az, bx, bz] } as RData); } } }
  return { ph, roads, lots, ridge, lay: ridge && layLots((w.a ?? []).map(l => l.p), up.map(e => e[2]), (x, z) => T.at(x, z)) };
})();
let woods: Record<string, string> | null = null;
const beside = (r: RData[], x: number, z: number, gap: number) => r.some(q => { for (let i = 0; i + 3 < q.p.length; i += 2) { const ax = q.p[i], az = q.p[i + 1], dx = q.p[i + 2] - ax, dz = q.p[i + 3] - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * u, z - az - dz * u) < q.w / 2 + (q.c === 'pat' ? 1.4 : q.k === 'G' ? gap : 5)) return true; } return false; });
async function open(cx: number, cz: number): Promise<ChunkData> {
  const { ph, roads, lots, lay } = await openLand(), park = lay && lotsIn(lay, cx, cz), pa = R.id === 'pa', r = [...roads.get(cx + '_' + cz) ?? [], ...(pa ? paths(cx, cz) : [])], t: number[] = [], a = lots.filter(l => { const q = pts(l.p); return q.some(([x, z]) => x > cx * CH - 60 && x < cx * CH + CH + 60 && z > cz * CH - 60 && z < cz * CH + CH + 60); });
  const wood = woods?.[cx + '_' + cz], dirt = r.some(q => q.k === 'G' && q.mt); for (let i = 0; i < (dirt ? 330 : 170); i++) {
    const s = cx * 7919 + cz * 104729 + i * 31, x = (cx + hash(s, 1)) * CH, z = (cz + hash(s, 2)) * CH, y = T.at(x, z); if (y > 2250 || y < 1.6 || Math.abs(y - W.lake) < 1.7) continue;
    const p = ph.find(q => Math.abs(x - q.x) < q.s * .48 && Math.abs(z - q.z) < q.s * .48); if (!p) continue; const o = (Math.min(p.n - 1, ((z - p.z) / p.s + .5) * p.n | 0) * p.n + Math.min(p.n - 1, ((x - p.x) / p.s + .5) * p.n | 0)) * 4, [R, G, B] = [p.d[o], p.d[o + 1], p.d[o + 2]], l = R * .3 + G * .5 + B * .2, want = wood ? wooded(wood, cx, cz, x, z) ? .9 : .03 : l < 62 ? 1 : l < 82 && G >= R - 4 ? .5 : l < 120 && G >= R ? .12 : .015; if (hash(s, 3) > want * (y > 1900 ? .35 : 1)) continue;
    if (a.some(l => inPoly(x, z, l.p)) || pa && cleared(x, z) || W.ridge && onHill(x, z) || park?.p?.some(q => Math.hypot(q[1] - x, q[2] - z) < 4.5) || park?.l?.some(q => Math.hypot(q[0] - x, q[1] - z) < 5)) continue;
    if (beside(r, x, z, 2.3)) continue;
    const h = (12 + 20 * hash(s, 4)) * (y > 1500 ? .6 : 1); t.push(Math.round(x * 10) / 10, Math.round(z * 10) / 10, h, hash(s, 5) < .88 || y > 500 ? 1 : 0, h * .16 + 1);
  }
  if (dirt && wood) { a.push(...verges(r, cx, cz, wood).filter(v => { const q = v.p; for (let i = 0; i < 8; i += 2) for (const k of [0, .5]) { const j = (i + 2) % 8, x = q[i] + (q[j] - q[i]) * k, z = q[i + 1] + (q[j + 1] - q[i + 1]) * k; if (a.some(l => inPoly(x, z, l.p))) return false; } return true; })); for (const [x, z, u] of edgeTrees(r, cx, cz, wood)) { if (a.some(l => l.k !== 'W' && inPoly(x, z, l.p)) || beside(r, x, z, 1.9)) continue; const h = 13 + 21 * u; t.push(Math.round(x * 10) / 10, Math.round(z * 10) / 10, h, hash(x * 10 | 0, z * 10 | 0) < .84 ? 1 : 0, h * .15 + 1); } }
  return { r, t, a, ...park };
}
async function gen(q: GenReq): Promise<GenRes> {
  const d: ChunkData = q.wild ? await open(q.cx, q.cz) : await fetch(`${data}c/${q.cx}_${q.cz}.json`).then(r => r.json()); if (R.uw) { if (!q.wild) massing(d, q.cx, q.cz, T); looks(d); campusLooks(d); facLooks(d); dress(d, q.cx, q.cz); if (!q.wild) site(d, q.cx, q.cz, OUT, () => { const k = new UvKit(T, new Geo(q.cx * CH, q.cz * CH), null, false, q.cx, q.cz); k.log = []; village(k); return k.log; }); }
  for (const r of d.r ?? []) if (r.k === 'C' && (R.uw || r.sv !== 'dri') /* PA-Vacation: a drive across a concrete plaza stays concrete */ && !['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c)) r.k = 'A';
  if (R.id === 'pa' && Math.abs(q.cx * CH + CH / 2 - TEMPLE.x) < CH && Math.abs(q.cz * CH + CH / 2 - TEMPLE.z) < CH) (d.a ??= []).push(...underSteps());
  if (R.id === 'pa') { lay(d, q.cx, q.cz, CH); grounds(d, q.cx, q.cz); }
  if (R.id === 'pa') (d.a ??= []).push(...paving(q.cx * CH, q.cz * CH, CH));
  if (!R.uw) entries(d);
  const n = q.wild && !d.r!.length ? 8 : q.near ? 768 : 192;
  const roads = d.r?.length ?? 0; if (!R.uw) for (const b of d.b ?? []) { if (q.skip.includes(b.i)) continue; const p = walkOf(b, d, q.cx * CH, q.cz * CH, CH); if (p) (d.r ??= []).push({ k: 'C', c: 'foo', w: 1.1, p } as RData); } // front walks: only painted, not part of the map
  const m = masks(q.cx, q.cz, d, n, await around?.(q.cx, q.cz), q.shade), g = new Geo(q.cx * CH, q.cz * CH), col = q.near ? new Col() : null, scatter: number[] = [], ranges: number[] = [];
  const soil = (x: number, z: number, r: number) => { const at = (u: number, v: number) => { const i = Math.floor((u - q.cx * CH) * (n - 2) / CH) + 1, j = Math.floor((v - q.cz * CH) * (n - 2) / CH) + 1; if (i < 0 || j < 0 || i >= n || j >= n) return false; const k = (j * n + i) * 4; return m.t1[k] < 70 && m.t1[k + 1] < 70 && m.t1[k + 2] < 70; }; for (let i = 0; i < 12; i++) if (!at(x + Math.cos(i * .524) * r, z + Math.sin(i * .524) * r)) return false; return at(x, z); };
  if (d.r) d.r.length = roads; ROADS = d.r ?? []; BUILT = (d.b ?? []).map(b => b.p); if (!R.uw) q.signs = q.signs.filter(s => !q.skip.includes(s.b)); SIGNS = [...q.signs, ...doorSigns(W, d.b)];
  for (const b of d.b ?? []) if (b.i === 4119) b.p = [-647.35, -286.3, -647.76, -231.72, -616.31, -231.4, -615.53, -318.7, -634.55, -318.86, -634.55, -286.3]; // the north entrance of U District station stands in its corner (loop/heads.ts)
  for (const b of d.b ?? []) if (!q.skip.includes(b.i)) { const k = g.idx.length, c = col?.i.length ?? 0; building(b, g, col, q.near && !b.bg); if (q.near && !R.uw) { const at = (x: number, z: number) => T.at(x, z); if (!b.mo || b.mo.flat) frontDoor(b, g, col, levels(b, T).y0, b.g + (b.s === 'house' ? doorEave(b) : b.e), at, SIGNS, d.r); if (!q.signs.some(s => s.b === b.i)) garageDoor(b, g, b.g + b.e, at); /* a shop has its front there */ } ranges.push(b.i, k, g.idx.length - k, c, (col?.i.length ?? 0) - c); }
  if (R.uw && !q.wild) { const k = new UvKit(T, g, col, q.near, q.cx, q.cz); village(k); if (q.cx < -2) for (const b of d.b ?? []) if (!q.skip.includes(b.i)) { fronts(k, b); sides(k, b, d.b!); } }
  const fences: number[] | null = q.near ? [] : null; extras(d, g, col, q.near, scatter, q.cx, q.cz, fences); T.walls?.build(g, col, (x, z) => Math.floor(x / CH) === q.cx && Math.floor(z / CH) === q.cz, q.near, (x, z) => T.at(x, z)); if (!R.uw) townRails((x, z) => T.at(x, z), g, col, (x, z) => Math.floor(x / CH) === q.cx && Math.floor(z / CH) === q.cz, q.near); if (q.wild && land && d.r!.length) { const { ridge } = await land; if (ridge) ridgeRoad(ridge, T, g, col, q.cx, q.cz, q.near); }
  { const walls = (d.b ?? []).map(b => pts(b.p)), keep: number[] = []; for (let i = 0; i < scatter.length; i += 5) { const [k, x, z, s, a] = scatter.slice(i, i + 5), r = k === 4 ? .45 * s : .62 * s; if (soil(x, z, r) && !walls.some(w => w.some((p, j) => { const o = w[(j + 1) % w.length], dx = o[0] - p[0], dz = o[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) < r + .1; }) || inPoly(x, z, w.flat()))) keep.push(k, x, z, s, a); } scatter.length = 0; scatter.push(...keep); }
  if (q.near && R.uw) { const a = new Dresser(T, g, col, aveSign); for (const b of d.b ?? []) if (!q.skip.includes(b.i)) a.building(b); a.wires(q.cx, q.cz); if (q.cx === -5) a.lines(q.cz); }
  const boards = new Set<number>(); /* walls whose sign is up */ if (q.near) for (const s of q.signs) { // storefronts and fascia signs
    const b = d.b?.find(e => e.i === s.b); if (!b) continue; if (!R.uw && s.b === THEATER) { const p = PLANS.find(p => p.b === THEATER); theater(b, s, g, col, (x, z) => T.at(x, z), W.stores && p && { half: p.door / 2, top: p.head! }); continue; } if (atDoor(W, s.b, s.x, s.z)) continue; const own = boardAt(b, s, (x, z) => T.at(x, z)); if (own.on) { if (own.w && !boards.has(own.x!)) { boards.add(own.x!); const { x = 0, z = 0, w, y0 = 0, y1 = 0 } = own; g.set(SIGN, rgb(s.c), w * 2, y1 - y0, s.i); g.wall(x - s.nz * w, z + s.nx * w, x + s.nz * w, z - s.nx * w, y0, y1, s.nx, s.nz, y0); } continue; } const y = T.at(s.x + s.nx, s.z + s.nz) + .05, ux = s.nz, uz = -s.nx, c = rgb(s.c);
    g.set(P('panel'), shade(c, .5)); g.box(s.x + s.nx * .12, y + 2.75, s.z + s.nz * .12, 4.4, .85, .24, ux, uz, true);
    g.set(SIGN, c, 4.2, .7, s.i); g.wall(s.x - ux * 2.1 + s.nx * .26, s.z - uz * 2.1 + s.nz * .26, s.x + ux * 2.1 + s.nx * .26, s.z + uz * 2.1 + s.nz * .26, y + 2.82, y + 3.52, s.nx, s.nz, y + 2.82);
    g.set(P('metal'), [36, 39, 42]); const foot = (e: number) => R.uw ? y : Math.min(y, T.at(s.x + ux * e + s.nx * .14, s.z + uz * e + s.nz * .14) - .04); for (const e of [-1.7, -.62, .62, 1.7]) { const f = foot(e); g.box(s.x + ux * e + s.nx * .07, f, s.z + uz * e + s.nz * .07, .09, y + 2.75 - f, .14, ux, uz); }
    { const f = Math.min(foot(-1.7), foot(0), foot(1.7)); if (f < y - .02) { g.set(P('concrete'), [150, 148, 142]); g.box(s.x + s.nx * .05, f, s.z + s.nz * .05, 3.4, y + .1 - f, .1, ux, uz, true); } } // on a slope the front stands on a sill
    for (const e of [-1, 0, 1]) { g.set(GLASS, [60, 62, 64], 1.05, 2.45, R.uw ? 2 : packed(s.t ?? 0, e, s.i)); const X = s.x + ux * e * 1.16, Z = s.z + uz * e * 1.16, h = e ? .5 : .56; g.wall(X - ux * h + s.nx * .055, Z - uz * h + s.nz * .055, X + ux * h + s.nx * .055, Z + uz * h + s.nz * .055, y + .1, y + 2.55, s.nx, s.nz, y); }
    if (hash(s.i, 3) > .4) { // awning
      g.set(P('carpet'), c); const p = (a: number, o: number, yy: number): V3 => [s.x + ux * a + s.nx * o, yy, s.z + uz * a + s.nz * o]; col?.quad(p(-2.2, .2, y + 2.8), p(2.2, .2, y + 2.8), p(2.2, 1.25, y + 2.35), p(-2.2, 1.25, y + 2.35)); g.quad(p(-2.2, .2, y + 2.8), p(2.2, .2, y + 2.8), p(2.2, 1.25, y + 2.35), p(-2.2, 1.25, y + 2.35), [s.nx * .39, .92, s.nz * .39], [0, 0, 4.4, 0, 4.4, 1.1, 0, 1.1]); g.quad(p(-2.2, .2, y + 2.78), p(2.2, .2, y + 2.78), p(2.2, 1.25, y + 2.33), p(-2.2, 1.25, y + 2.33), [0, -1, 0], [0, 0, 4.4, 0, 4.4, 1.1, 0, 1.1]); g.quad(p(-2.2, 1.25, y + 2.15), p(2.2, 1.25, y + 2.15), p(2.2, 1.25, y + 2.35), p(-2.2, 1.25, y + 2.35), [s.nx, 0, s.nz], [0, 0, 4.4, 0, 4.4, .2, 0, .2]);
    }
  }
  const arch = g.out();
  return { id: q.id, cx: q.cx, cz: q.cz, near: q.near, data: d, terrain: terrainMesh(q.cx, q.cz, q.near ? 64 : 16), tn: n, ...m, arch, cast: casters(arch.pos, arch.idx), col: col ? { v: new Float32Array(col.v), i: new Uint32Array(col.i) } : undefined, scatter, ranges, ...fences?.length ? { fences } : {} };
}
const post = postMessage as (m: unknown, t?: Transferable[]) => void;
let around: ReturnType<typeof lampsAround> | undefined;
onmessage = async (e: MessageEvent) => {
  if (e.data.init) { W = e.data.meta; T = new Terrain(W, e.data.h, e.data.o, new Relief(e.data.ri, e.data.rd, W.outer), e.data.p && new Patch(W.ridge!, e.data.p)); R = regionOf(e.data.region); data = e.data.base + R.data; aveSign = e.data.aveSign; if (!R.uw) around = lampsAround(new Set(e.data.has), (cx, cz) => fetch(`${data}c/${cx}_${cz}.json`).then(r => r.json())); return; } if ('site' in e.data) { T.site = e.data.site ?? undefined; return; }
  const q = e.data as GenReq;
  try { const r = await gen(q); post(r, [r.terrain.pos.buffer, r.terrain.nor.buffer, r.terrain.idx.buffer, r.t1.buffer, r.t2.buffer, r.t3.buffer, ...Object.values(r.arch).map(a => a.buffer), ...(r.cast ? [r.cast.buffer] : []), ...(r.col ? [r.col.v.buffer, r.col.i.buffer] : [])]); }
  catch (err) { post({ id: q.id, cx: q.cx, cz: q.cz, error: String(err) + (err as Error).stack }); }
};
