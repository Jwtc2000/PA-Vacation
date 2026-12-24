/** Motels of Port Angeles: rooms that open onto outside walkways, with decks, railings, posts, eaves and stairs, and the plain walls round the back.
 *  Which walls have them, and the colours, were read off street photos (tools/regions/pa-motels.json); tools/pa/make_motels.py puts them in the map data (BData.mo). */
import { drawn } from './facades';
import { REGION } from '../../core/region';
import type { Col, Geo, V3 } from '../../world/geo';
import { GLASS, layer, PLAIN, SID, SIGN } from '../../world/spec';
import type { BData } from '../../world/types';
import { BOARD_AT } from './oldtown';

export interface Walkway { /** Edge of the outline. */ e: number; /** Storeys, and how many of them open onto a walkway. */ n: number; k: number; /** Top of the wall above the building's low corner, where it differs from the rest. */ h?: number; /** The storeys above the last walkway stand out over it. */ over?: 1; /** Stairs start at this end of the wall. */ st?: 0 | 1; /** Balconies here and there, no walkway. */ bal?: 1 }
/** The roof on posts that cars pull in under by the office: on which edge, from where to where along it (metres), how far it stands out and the clearance under it. band: how deep its edge is.
 *  deck: it carries on the first walkway's deck, with a railing round it. */
export interface Gate { e: number; a: number; b: number; o: number; h: number; band?: number; deck?: 1 }
export interface Motel { /** An apartment house. */ flat?: 1; t: string; d: string; rail: 'bars' | 'slats' | 'solid' | 'glass'; rc: string; walls: Walkway[]; ends: Record<string, string>; gate?: Gate; /** A deep metal edge along the eaves. */ band?: string; /** Closed panels instead of railings on the first and last metres of the decks: colour, metres. */ pan?: [string, number]; /** Walls of another colour than the rest, by edge of the outline. */ cs?: Record<string, string> }
/** Values of Geo's flag: a smooth wall with small windows, one with a window beside each room door, one with none, one with wide windows, and the wall of an apartment house. */
export const REST = 3, ROOMS = 4, BARE = 5, WIDE = 6, FLATS = 7;
/** Width of a room, how far a walkway stands out, and the width of the stairs. */
export const ROOM = 4, DEEP = 1.45, STAIR = 1.15;
export const roomsOn = (L: number) => Math.max(1, Math.floor(L / ROOM + .5));

const P = (l: Parameters<typeof layer>[0]) => PLAIN + layer(l), rgb = (c: string): V3 => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)) as V3, dim = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
/** Everything on one wall of a motel. y0, fh: floor and storey height of the building; top: of its walls. */
export function motelWall(b: BData, i: number, g: Geo, col: Col | null, near: boolean, ax: number, az: number, bx: number, bz: number, nx: number, nz: number, low: number, y0: number, top: number, ground: (x: number, z: number) => number, signs: { b: number; x: number; z: number }[]) {
  const m = b.mo!, rail = rgb(m.rc), w = m.walls.find(q => q.e === i), L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, at = (a: number, o: number): [number, number] => [ax + ux * a + nx * o, az + uz * a + nz * o], panel = SID.indexOf('panel');
  const box = (a: number, o: number, y: number, wide: number, h: number, d: number, under = true) => { const [x, z] = at(a, o); g.box(x, y, z, wide, h, d, ux, uz, under); }, wall = (o: number, y: number, t: number, base: number) => { const [px, pz] = at(0, o), [qx, qz] = at(L, o); g.wall(px, pz, qx, qz, y, t, nx, nz, base); };
  if (m.ends[i]) { g.set(panel, rgb(m.ends[i]), L, 3, 0, 1, BARE); wall(.05, low, top, y0); }
  if (m.flat && b.r.t === 'f' && (!w || w.bal) && L > .8) { g.set(P('plaster'), rgb(m.t)); box(L / 2, .2, top - .3, L + .4, .32, .44); }
  const trim0 = rgb(m.t); if (m.gate?.e === i) gate(m.gate);
  if (!w || L < 3) return; if (w.bal) { balconies(w); return; }
  const bed = Array.from({ length: 9 }, (_, k) => { const [x, z] = at(L * (k + .5) / 9, 1); return ground(x, z); }).sort((p, q) => p - q)[4] + .1; // this wing's own floor, as the lot slopes
  y0 = Math.min(Math.max(bed, b.g), (w.h ? b.g + w.h : top) - 2.4 * w.n);
  const roof = w.h ? b.g + w.h : top, fh = (roof - y0 - .1) / w.n, seed = (b.i * .137) % 1, trim = rgb(m.t), door = rgb(m.d), c = rgb(b.c), n = roomsOn(L), bay = L / n, last = w.k < w.n;
  const say = signs.filter(s => s.b === b.i).map(s => (s.x - ax) * ux + (s.z - az) * uz).filter((_, k) => { const s = signs.filter(q => q.b === b.i)[k]; return Math.abs((s.x - ax) * nx + (s.z - az) * nz) < 1; }), clear = (a: number, r: number) => say.every(s => Math.abs(s - a) > r);
  const floorAt = (f: number) => y0 + f * fh, feet = (a: number, o: number) => { const [x, z] = at(a, o); return ground(x, z); };
  const own = drawn(b, i); /* its wall is drawn from a photo already: only the walkway is added */ if (!own) { g.set(panel, c, L, fh, seed, w.k, ROOMS); wall(.05, low, floorAt(w.k), y0); }
  if (last) { const o = w.over ? DEEP : .05; g.set(panel, c, L, fh, seed, w.n - w.k, WIDE); wall(o, floorAt(w.k), roof, floorAt(w.k)); if (w.over) { g.set(P('plaster'), c); for (const [e, s] of [[0, -1], [L, 1]]) { const [px, pz] = at(e, 0), [qx, qz] = at(e, DEEP); g.wall(px, pz, qx, qz, floorAt(w.k), roof, ux * s, uz * s, 0); } g.set(P('plaster'), dim(c, .8)); box(L / 2, DEEP / 2, floorAt(w.k) - .02, L, .04, DEEP); } }
  // ---- doors, two and two side by side, a cooling unit under each window and a lamp by each door
  for (let f = own ? w.k : 0; f < w.k; f++) for (let r = 0; r < n; r++) {
    const s = r % 2 ? -1 : 1, a = (r + .5) * bay + s * Math.min(1.35, bay / 2 - .55), y = floorAt(f); if (!f && (feet(a, .7) > y + .5 || !clear(a, 2.6))) continue;
    g.set(P('plaster'), dim(trim, .9)); box(a, .06, y, 1.08, Math.min(2.16, fh - .3), .06); g.set(P('plaster'), door); box(a, .085, y + .02, .92, Math.min(2.06, fh - .38), .06);
    if (!near) continue; g.set(P('plaster'), [190, 188, 180]); box(a - s * .36, .13, y + .98, .06, .1, .05); g.set(SIGN, [255, 226, 176], 20, 20, BOARD_AT - 1); box(a - s * .66, .12, y + 1.95, .13, .2, .12);
    if (fh > 2.4 && !m.flat) { const u = (r + .5) * bay - s * .6; g.set(P('plaster'), dim(c, .62)); box(u, .1, y + .28, 1.05, .42, .14); g.set(P('plaster'), dim(c, .4)); for (let k = 0; k < 4; k++) box(u, .175, y + .33 + k * .085, .95, .035, .02); }
  }
  // ---- the walk along the ground, level with the doors, wherever the ground is not far off it
  const parts = Math.max(1, Math.round(L / 4)), S = L / parts; g.set(P('concrete'), [170, 167, 160]);
  for (let k = 0; k < parts; k++) { const a = (k + .5) * S, y = Math.min(feet(a - S / 2, 1.2), feet(a, 1.2), feet(a + S / 2, 1.2)); if (y0 - y < .02 || y0 - y > 1.6) continue; box(a, DEEP / 2 - .05, y - .15, S, y0 - y + .13, DEEP - .1, false); const [x, z] = at(a, DEEP / 2 - .05); col?.box(x, y - .15, z, S, y0 - y + .13, DEEP - .1, ux, uz); }
  const decks = w.k - 1, steps = Math.max(8, Math.round(fh / .185)), run = steps * .27, land = 1.4, dir = w.st ? -1 : 1, from = w.st ? L - .5 : .5, fits = decks > 0 && w.st !== undefined && L > (run + land) * decks + 1.2, along = (f: number) => from + dir * f * (run + land), mid = DEEP + STAIR / 2 + .03, open: [number, number, number][] = [];
  // ---- decks, eave and posts
  const eave = last ? 0 : 1; g.set(P('plaster'), trim);
  for (let f = 1; f <= decks; f++) { box(L / 2, DEEP / 2, floorAt(f) - .2, L, .2, DEEP); const [x, z] = at(L / 2, DEEP / 2); col?.box(x, floorAt(f) - .2, z, L, .2, DEEP, ux, uz); }
  if (eave) { box(L / 2, DEEP / 2 + .1, roof - .24, L + .2, .3, DEEP + .3); if (m.band) { const o = DEEP + .3, k = Math.max(1, Math.round((L + .6) / .5)), [px, pz] = at(-.3, o + .25), [qx, qz] = at(L + .3, o + .25), [rx, rz] = at(-.3, o - .35), [sx, sz] = at(L + .3, o - .35), y = roof - .45, h = 1.05; g.set(P('plaster'), rgb(m.band)); g.quad([px, y, pz], [qx, y, qz], [sx, y + h, sz], [rx, y + h, rz], [nx, .55, nz], [0, 0, L, 0, L, 1, 0, 1]); const uv: [number, number, number, number, number, number, number, number] = [0, 0, 1, 0, 1, 1, 0, 1]; g.quad([px, y, pz], [rx, y, rz], [sx, y, sz], [qx, y, qz], [0, -1, 0], uv); g.quad([rx, y, rz], [px, y, pz], [rx, y + h, rz], [rx, y + h, rz], [-ux, 0, -uz], uv); g.quad([qx, y, qz], [sx, y, sz], [sx, y + h, sz], [sx, y + h, sz], [ux, 0, uz], uv); g.quad([sx, y, sz], [rx, y, rz], [rx, y + h, rz], [sx, y + h, sz], [-nx, 0, -nz], uv); if (near) { g.set(P('plaster'), dim(rgb(m.band), .8)); for (let j = 0; j <= k; j++) { const a = -.3 + (L + .6) * j / k, [ax, az] = at(a, o + .26), [bx, bz] = at(a, o - .34); g.beam([ax, y, az], [bx, y + h, bz], .035); } } } }
  if (decks || eave) { const k = Math.max(1, Math.round(L / (bay * 2))), t = w.over ? .16 : .11; for (let j = 0; j <= k; j++) { let a = Math.min(L - .08, Math.max(.08, L * j / k)); if (fits) for (let f = 0; f < decks; f++) { const p = along(f) + dir * run, q = p + dir * land, lo = Math.min(p, q), hi = Math.max(p, q); if (a > lo - .1 && a < hi + .1) a = a - lo < hi - a ? lo - .1 : hi + .1; } /* not in the way at the top of the stairs */ const y = feet(a, DEEP - .1) - .1, up = eave ? roof - .2 : floorAt(w.k); if (up - y < 1.2 || say.some(s => Math.abs(s - a) < 1.5) && !decks) continue; g.set(P('plaster'), trim); box(a, DEEP - .1, y, t, up - y, t, false); const [x, z] = at(a, DEEP - .1); col?.box(x, y, z, t, up - y, t, ux, uz); } }
  if (!decks) return;
  // ---- stairs up to the first deck, and on from there, along the outer edge
  if (fits) for (let f = 0; f < decks; f++) {
    const s = along(f), foot = f ? floorAt(f) : feet(s, mid) + .02, up = floorAt(f + 1), e = s + dir * run, rise = (up - foot) / steps; if (up - foot < 1.6 || up - foot > run * 1.2) continue; open.push([f + 1, e, e + dir * land]);
    g.set(P('concrete'), dim(trim, 1.05)); for (let k = 0; k < steps; k++) box(s + dir * (k + .5) * .27, mid, foot + (k + 1) * rise - .07, .3, .07, STAIR);
    g.set(P('plaster'), trim); for (const o of [DEEP + .03, DEEP + STAIR + .03]) { const [px, pz] = at(s, o), [qx, qz] = at(e, o); g.beam([px, foot - .02, pz], [qx, up - .1, qz], .14); g.beam([px, foot + .98, pz], [qx, up + .92, qz], .06); if (near) for (let k = 0; k <= steps; k++) { if (o < DEEP + .1 && k % 2) continue; const [x, z] = at(s + dir * k * .27, o); g.box(x, foot + k * rise, z, .03, .97, .03, ux, uz); } }
    box(e + dir * land / 2, mid, up - .2, land, .2, STAIR + .06); for (const o of [e, e + dir * land]) box(o, DEEP + STAIR, feet(o, DEEP + STAIR) - .1, .1, up - feet(o, DEEP + STAIR), .1, false);
    railing(e, e + dir * land, up, DEEP + STAIR + .03, true); if (f === decks - 1) side(e + dir * land, up, DEEP, DEEP + STAIR);
    if (col) { const [p0, p1] = [at(s - dir * .15, DEEP), at(s - dir * .15, DEEP + STAIR + .06)], [q0, q1] = [at(e, DEEP), at(e, DEEP + STAIR + .06)]; col.quad([p0[0], foot, p0[1]], [p1[0], foot, p1[1]], [q1[0], up, q1[1]], [q0[0], up, q0[1]]); const [x, z] = at(e + dir * land / 2, mid); col.box(x, up - .2, z, land, .2, STAIR + .06, ux, uz); for (const o of [DEEP + STAIR + .06, DEEP]) { const [x0, z0] = at(s, o), [x1, z1] = at(e, o); col.quad([x0, foot, z0], [x1, up, z1], [x1, up + 1, z1], [x0, foot + 1, z0]); } }
  }
  for (let f = 1; f <= decks; f++) { const y = floorAt(f), gap = open.find(o => o[0] === f), next = fits && f < decks; if (gap) { const [p, q] = [Math.min(gap[1], gap[2]), Math.max(gap[1], gap[2])]; if (p > .1) railing(0, p, y, DEEP - .04, true); if (q < L - .1) railing(q, L, y, DEEP - .04, true); void next; } else if (!(f === 1 && m.gate?.deck && m.gate.e === i)) railing(0, L, y, DEEP - .04, true); if (m.pan) { g.set(P('plaster'), rgb(m.pan[0])); const l = Math.min(m.pan[1], L / 2 - .1); for (const a of [l / 2, L - l / 2]) if (!open.some(o => o[0] === f && Math.min(o[1], o[2]) < a + l / 2 && Math.max(o[1], o[2]) > a - l / 2)) box(a, DEEP + .03, y - .3, l, 1.4, .1); } side(0, y, 0, DEEP); side(L, y, 0, DEEP); }

  function gate(q: Gate) {
    const l = q.b - q.a, a = (q.a + q.b) / 2, wk = m.walls.find(k => k.e === i), top2 = wk && q.deck ? y0 + ((wk.h ? b.g + wk.h : top) - y0 - .1) / wk.n : 0, lo = q.deck ? top2 - .22 : Math.max(y0, ground(...at(a, q.o / 2))) + q.h, h = q.band ?? .22, from = q.deck ? DEEP : 0, d = q.o - from;
    g.set(P('plaster'), rgb(m.band ?? m.t)); box(a, from + d / 2, lo, l, h, d); if (!q.deck) { g.set(P('plaster'), [214, 210, 200]); box(a, from + d / 2, lo - .02, l - .3, .02, d - .3); } const [cx, cz] = at(a, from + d / 2); col?.box(cx, lo, cz, l, h, d, ux, uz);
    const t = q.o > 7 ? .5 : .16, n = Math.max(1, Math.round(l / 9)); for (let j = 0; j <= n; j++) for (const o of q.o > 7 ? [q.o - .7, q.o * .45] : [q.o - .5]) { const p = q.a + .5 + (l - 1) * j / n, [x, z] = at(p, o), y = ground(x, z) - .2; g.set(P('plaster'), trim0); g.box(x, y, z, t, lo - y, t, ux, uz); col?.box(x, y, z, t, lo - y, t, ux, uz); }
    if (q.deck) { railing(q.a, q.b, top2, q.o - .05, true); side(q.a + .03, top2, DEEP, q.o); side(q.b - .03, top2, DEEP, q.o); }
  }
  /** A balcony with a glass door at every third window, on each storey above the ground. */
  function balconies(w: Walkway) {
    const fh = (top - y0 - .25) / w.n, n = Math.max(1, Math.round(L / 3.2)), white: V3 = [226, 226, 220];
    for (let f = 0; f < w.n; f++) for (let r = 1; r < Math.max(2, n); r += 3) { const a = Math.min(L - 1.8, (r + .5) * L / n), y = y0 + f * fh, wide = Math.min(3.2, L - .4); if (a < 1.7) continue;
      const [px, pz] = at(a - .9, .09), [qx, qz] = at(a + .9, .09); g.set(P('plaster'), white); box(a, .04, y + .02, 2, 2.12, .08); g.set(GLASS, [48, 54, 58], 1.8, 1.98, 1.7); g.wall(px, pz, qx, qz, y + .08, y + 2.06, nx, nz, y + .08);
      if (!f) continue; g.set(P('plaster'), rgb(m.t)); box(a, .7, y - .16, wide, .16, 1.4); const [x, z] = at(a, .7); col?.box(x, y - .16, z, wide, .16, 1.4, ux, uz); railing(a - wide / 2, a + wide / 2, y, 1.36, true); side(a - wide / 2 + .03, y, 0, 1.36); side(a + wide / 2 - .03, y, 0, 1.36); }
  }
  /** A railing along the wall from p to q, o metres out. */
  function railing(p: number, q: number, y: number, o: number, hard: boolean) {
    const a = (p + q) / 2, l = Math.abs(q - p); if (l < .1) return; const [x0, z0] = at(p, o), [x1, z1] = at(q, o); if (hard) col?.wall(x0, z0, x1, z1, y, y + 1.06);
    if (m.rail === 'solid') { g.set(P('plaster'), rail); box(a, o, y - .16, l, 1.2, .1); return; }
    g.set(P('plaster'), rail); box(a, o, y + 1, l, .06, .06);
    if (m.rail === 'glass') { const k = Math.max(1, Math.round(l / 1.5)); g.set(P('plaster'), [150, 170, 186]); for (let j = 0; j < k; j++) box(Math.min(p, q) + l * (j + .5) / k, o, y + .1, l / k - .1, .82, .015); g.set(P('plaster'), rail); if (near) for (let j = 0; j <= k; j++) box(Math.min(p, q) + l * j / k, o, y, .05, 1, .05, false); return; }
    box(a, o, y + .08, l, .05, .05); if (!near) return; const [gap, t] = m.rail === 'slats' ? [.17, .085] : [.14, .022], k = Math.max(1, Math.round(l / gap)); for (let j = 0; j <= k; j++) box(Math.min(p, q) + l * j / k, o, y + .1, t, .9, .022, false);
  }
  /** The same across a walkway's end. */
  function side(a: number, y: number, o: number, q: number) {
    const [x0, z0] = at(a, o), [x1, z1] = at(a, q); col?.wall(x0, z0, x1, z1, y, y + 1.06); const l = q - o, h = (o + q) / 2;
    if (m.rail === 'solid') { g.set(P('plaster'), rail); box(a, h, y - .16, .1, 1.2, l); return; }
    if (m.rail === 'glass') { g.set(P('plaster'), rail); box(a, h, y + 1, .06, .06, l); g.set(P('plaster'), [150, 170, 186]); box(a, h, y + .1, .015, .82, l - .1); return; }
    g.set(P('plaster'), rail); box(a, h, y + 1, .06, .06, l); box(a, h, y + .08, .05, .05, l); if (near) for (let j = 1; j < 9; j++) box(a, o + l * j / 9, y + .1, .022, .9, m.rail === 'slats' ? .085 : .022, false);
  }
}

/** GLSL for the building shader (src/world/materials.ts): smooth walls, and which windows they have. */
export const MOTEL = REGION.uw ? '' : `bool plainW=vF.y>2.5&&vF.y<7.5,rooms=vF.y>3.5&&vF.y<4.5;if(plainW){st=0.;lay=${layer('plaster')};texAmt=.5;if(rooms)nb=max(1.,floor(L/${ROOM.toFixed(1)}+.5));if(vF.y>4.5&&vF.y<5.5)nb=0.;}bool flats=vF.y>6.5&&vF.y<7.5;if(flats){frame=vec3(.8);float gx=abs(fract(vU.x/.3)-.5)*.3;base*=1.-.3*(1.-smoothstep(.0,.03,.15-gx))*(1.-smoothstep(.02,.12,fwidth(vU.x)));}`;
export const MOTEL_WINDOW = REGION.uw ? '' : `if(plainW){b.x=2.;b.y=1.;b.z=.1;if(flats){float hw=h21(vec2(bi*3.7+vA.w*41.,L));w=hw<.25?.95:1.65;sill=.95;h=min(1.25,fh-sill-.3);}else if(rooms){w=1.55;sill=.92;h=min(1.25,fh-sill-.3);}else if(vF.y>5.5){w=2.3;sill=.8;h=min(1.4,fh-sill-.3);}else{w=h21(vec2(bi*3.1+vA.w*53.,fi+L))<.7?.9:0.;sill=1.35;h=min(.75,fh-sill-.3);}}`;
/** After the place in the bay is set: a room's window stands beside its door. */
export const MOTEL_SHIFT = REGION.uw ? '' : `if(rooms)p.x+=(mod(bi,2.)<.5?1.:-1.)*.6;`;
