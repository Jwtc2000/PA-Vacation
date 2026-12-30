import type { Shop } from '../pa/brands';
import { STYLES } from './spec';
import type { Piece } from '../regions/pa/facades';
import type { GardenSteps } from '../regions/pa/gardensteps';
import type { Bush } from '../regions/pa/plants/shrubs';
import type { Motel } from '../regions/pa/motels';
import type { Deck, Front, Porch } from '../regions/pa/fronts';
import { raised } from '../regions/pa/stoop';
import { doorEave } from '../regions/pa/wings';
import type { Dormer } from '../regions/pa/dormers';
import type { Patch, PatchInfo } from '../regions/pa/ridge';

import { Walls, type WallData } from '../regions/pa/retaining';
export interface WorldMeta { /** The roads round the back of Port Angeles are in (tools/pa/back_roads.py). */ back?: number; /** Retaining walls (Port Angeles, tools/pa/make_retaining.py). */ rw?: WallData[]; /** Floor heights of the stores people can walk into (Port Angeles). */ stores?: number[]; /** Sharp ground along a road out of the map (Port Angeles: Hurricane Ridge). */ ridge?: PatchInfo; origin: [number, number]; x0: number; z0: number; w: number; h: number; cell: number; hmin: number; hs: number; lake: number; chunk: number; chunks: [number, number][]; play: number[]; /** Coarser ground of the city around the campus. */ outer: Grid; campus: number[][]; places: { n: string; x: number; z: number }[] }
export type Roof = { t: 'g'; r: number[][] } | { t: 'f'; u: { p: number[]; h?: number[][]; y0: number; y1: number; /** PA-Vacation: no windows in it. */ q?: 1; /** Walls of its own: a name in ud/looks.ts, and its storeys. */ look?: string; n?: number }[] } | { t: 'k'; b: [number, number, number[], number[][], [number[], number[][]][]][]; f: [number, number[], number[][]][] };
export interface BData { /** Port Angeles: grass or beds up to the walls, no paved strip round them (tools/pa/south_fronts.py). */ gr?: 1; /** Port Angeles: how far the walls stand up over a flat roof, if it is not .75 m (tools/pa/south_fronts.py). */ ph?: number; i: number; p: number[]; h?: number[][]; g: number; gm: number; e: number; tp: number; r: Roof; s: string; /** Port Angeles: a greenhouse (tools/pa/make_greenhouses.py). */ gh?: number; /** Port Angeles: what the walls are made of where that is not the style's own material: a name in LAYERS of spec.ts (tools/pa/make_walls.py). */ mt?: string; /** Port Angeles: a house's siding: centimetres that show of each board, 1 for upright boards, 2 for stucco (tools/pa/make_walls.py). */ sd?: number; c: string; rc: string; /** Port Angeles: colour of the roof's edge where a photo shows another than the style's own (tools/pa/photo_walls.py). */ tr?: string; /** Port Angeles: colour of the posts of a canopy where they differ from its edge. */ pc?: string; /** Port Angeles: a metal roof with upright seams (tools/pa/churches.py). */ sm?: 1; f: number; en?: [number, number, number, number, number][]; /** Port Angeles: walls of a shop that are plain backs (tools/pa/back_walls.py). */ bk?: number[]; /** Port Angeles: roll-up doors as street photos show them: which edge of the outline, how many, how wide. */ ro?: [number, number, number]; /** Port Angeles: a motel's walkways, stairs and colours (tools/pa/make_motels.py). */ mo?: Motel; /** Port Angeles: walls drawn piece by piece from street photos, by edge of the outline (tools/pa/photo_walls.py). */ fa?: Record<number, Piece[]>; /** Port Angeles: the same for houses and sheds, found by a detector (tools/pa/make_openings.py). */ op?: Record<number, Piece[]>; /** Port Angeles: the front door as a photo shows it: its colour, 1 with glass in it. */ dc?: [string, 0 | 1]; /** Port Angeles: dormers on the roof (tools/pa/make_dormers.py). */ dm?: Dormer[]; /** Port Angeles: a porch under the roof, a roof over the front door (1 on brackets, 2 on posts), an upstairs deck, the colour of shutters (src/regions/pa/fronts.ts). */ po?: Porch; /** Port Angeles: porches that stand out in front of the walls under roofs of their own (tools/pa/photo_porches.py). */ pf?: Front[]; /** Port Angeles: the last wing of the roof is the little gable over a front door that stands out from the house. */ jr?: number[]; hd?: 1 | 2; dk?: Deck; sh?: number; /** A canopy with fuel pumps under it. */ fu?: number; bg?: number; uw?: number; n?: string; /** Where people can pass underneath: o = open areas, n = storeys clear, p = outline split at the openings, hi = outline edges with no wall at the ground, w = walls along the passage [ax, az, bx, bz, nx, nz]. */ ov?: { n: number; o: { p: number[]; h?: number[][] }[]; p: number[]; hi: number[]; w: number[][] } }
export interface RData { k: string; c: string; w: number; p: number[]; x?: number; o?: number; la?: number; sv?: string; /** Worn concrete roadway. */ m?: number; /** Metres of each side that are a parking lane. */ pk?: number; /** PA-Vacation: painted lines, each a kind and how far right of the middle (src/regions/pa/lanes.ts). */ lm?: number[]; /** A mountain road: painted edge lines and no kerbs. */ mt?: 1; /** PA-Vacation: the street it runs on from is wider: the width to start from at its first and at its last point, or 0 (tools/pa/taper_roads.py, src/regions/pa/taper.ts). */ tp?: [number, number]; /** Under a tunnel's roof. */ tn?: 1 }
export interface AData { k: string; p: number[]; /** A driveway (tools/pa/make_drives.py). */ dw?: number; /** Written by make_motels.py. */ mo?: number; /** By make_roadside.py; 2 is a shoulder, over all the rest. */ rs?: 1 | 2; /** A lawn or bed inside a paved lot (tools/pa/make_beds.py). */ bd?: number; /** A pond's or pool's water: its level and what it is, a plain pond if left out (tools/pa/make_ponds.py). */ y?: number; wa?: 'pool' | 'fount'; /** A pool with lanes: one of its corners and the way they run. */ wl?: [number, number, number]; h?: number[][]; sp?: string; fr?: number[] }
export type Prop = [string, number, number, number, string?, /** PA-Vacation: how high it stands, where that is on a bridge (tools/pa/clear_bridges.py), or on a porch. */ (number | null)?, /** PA-Vacation: its size, 1 as the model is drawn (tools/pa/make_yard.py). */ number?];
export interface ChunkData { /** PA-Vacation: bushes of front yards from street photos (tools/pa/photo_bushes.py, src/regions/pa/plants/shrubs.ts). */ bu?: Bush[]; /** PA-Vacation: arrows, stop lines, crosswalks and bicycles on the road: kind, x, z, the way traffic runs, width. */ mk?: [string, number, number, number, number?][]; /** PA-Vacation: other paint on the ground, white (0) or yellow (1), one outline each (tools/pa/make_airfield.py). */ pt?: [number, number[]][]; /** PA-Vacation: curb ramps (x, z, the way to the street, 1 with a yellow pad) and the outlines of raised traffic islands (tools/pa/make_ramps.py). */ cr?: [number, number, number, number][]; ti?: number[][]; /** PA-Vacation: curbs round the beds in parking lots, one line each (tools/pa/make_beds.py). */ ck?: number[][]; /** PA-Vacation: garden steps up the bank behind a sidewalk (tools/pa/make_garden_steps.py, src/regions/pa/gardensteps.ts). */ gs?: GardenSteps[]; /** PA-Vacation: painted curbs, red or yellow, one straight piece each, `c` a raised one down the middle of a street, `n` where a street has no curb (tools/pa/make_kerbs.py). */ kp?: ['r' | 'y' | 'g' | 'c' | 'n' | 'f' /* PA-Vacation: f is an edge with no curb where the paving runs on, as beside a trail that has the curb on its own edge */, number, number, number, number][]; b?: BData[]; r?: RData[]; a?: AData[]; t?: number[]; p?: Prop[]; v?: /** x, z, heading, and 1 where the car stands in a painted stall; PA-Vacation: a 5th value of 1 marks cars of tools/pa/make_lots.py, a larger one is a deck's height; then the kind of car and its paint where a photo shows them. */ [number, number, number, number?, (number | null)?, string?, number?][]; w?: { k: string; h: number; p: number[]; /** PA-Vacation: colour of a fence, from photos (src/regions/pa/fences.ts); on a wall 1 is brick and 2 field stone. */ t?: number; /** By garden_walls.py. */ gw?: 1 }[]; /** Rows of painted parking stalls: middle of the first stall, heading of a car in it, how many, side by side to its left. On the campus (upstream): painted lines, a width and then x, z pairs. */ l?: number[][]; s?: { p: number[]; w: number }[]; d?: { p: number[]; w: number; c: string; k: string; /** PA-Vacation: no railing here, it is in src/regions/pa/roadside/. */ nr?: 1; /** PA-Vacation: bare concrete, not asphalt. */ ct?: 1; /** PA-Vacation: painted lines, as in RData. */ lm?: number[] }[] }
export interface Poi { n: string; k: string; b: number; x: number; z: number; nx: number; nz: number; uw: number; /** PA-Vacation: a branded shop's sign (src/pa/brands.ts). */ look?: Shop }
export interface RegEntry { i: number; name: string; named: boolean; ref?: string; aliases: string[]; x: number; z: number; area: number; height: number; floors: number; kind?: string; use?: string; built?: string; entrances: { x: number; z: number; main: number; source: string }[] }

export interface Grid { x0: number; z0: number; w: number; h: number; cell: number; hmin: number; hs: number }
export interface ReliefInfo { A: number; rad: number[]; rn: { x: number; z: number; n: number; s: number } }
/** Surveyed heights from the edge of the city to the Olympics and past Rainier: rings around the campus, and a finer square over the mountain. */
export class Relief {
  /** `map`: the country mapped at its true height. */
  constructor(public j: ReliefInfo, public d: Int32Array, private map?: Grid) { }
  /** The upper mountain stands a quarter taller than survey height, because a game camera makes it look smaller than the eye does. */
  static lift(y: number) { return y + Math.max(0, y - 1200) * .25; }
  /** The same at a place: at the edge of the mapped country it is still survey height, or the mountain would start there as a torn wall, and over the next 5 km it grows to its full lift. */
  rise(y: number, x: number, z: number) { const g = this.map; if (!g || y <= 1200) return Relief.lift(y); const d = Math.hypot(Math.max(g.x0 - x, x - g.x0 - g.w * g.cell, 0), Math.max(g.z0 - z, z - g.z0 - g.h * g.cell, 0)), k = Math.min(1, d / 5000); return y + (Relief.lift(y) - y) * k * k * (3 - 2 * k); }
  at(x: number, z: number): number {
    const { A, rad, rn } = this.j, d = this.d, N = rad.length, q = rn.s / 2, e = Math.min(q - Math.abs(x - rn.x), q - Math.abs(z - rn.z)); let y = 0, k = 0;
    if (e > 0) { const n = rn.n, u = (x - rn.x + q) / rn.s * (n - 1), v = (z - rn.z + q) / rn.s * (n - 1), i = Math.min(n - 2, u | 0), j = Math.min(n - 2, v | 0), a = u - i, b = v - j, o = N * A + j * n + i; y = this.rise(((d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + n] * (1 - a) + d[o + n + 1] * a) * b) / 8, x, z); k = Math.min(1, Math.max(0, (e - 400) / 400)); if (k === 1) return y; }
    const r = Math.hypot(x, z); let lo = 0, hi = N - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rad[m] <= r) lo = m; else hi = m; } const f = Math.min(1, (r - rad[lo]) / (rad[hi] - rad[lo])), t = ((Math.atan2(x, z) / 6.283185307 + 1) % 1) * A, t0 = (t | 0) % A, t1 = (t0 + 1) % A, g = t - (t | 0), w = (i: number) => (d[i * A + t0] * (1 - g) + d[i * A + t1] * g) / 8;
    return (w(lo) * (1 - f) + w(hi) * f) * (1 - k) + y * k;
  }
}
/** Pullman's ground: the campus at 4 m and the hills around it at 64 m. */
export interface SiteGrids { fine: Grid; f: Uint16Array; hills: Grid; g: Uint16Array }
/** Bilinear terrain sampler used by both threads. Three surveys meet here: the campus at 2 m, the city around it at 8 m, and the relief beyond. */
export class Terrain {
  /** PA-Vacation: the ground is level on both sides of a retaining wall. */
  readonly walls?: Walls;
  constructor(public m: WorldMeta, public d: Uint16Array, public o: Uint16Array, public far: Relief, public p?: Patch) { if (m.rw) this.walls = new Walls(m.rw); }
  /** Set while Pullman is there. It replaces the mountains that really stand at that spot. */
  site?: SiteGrids;
  /** A place loaded on top of the survey, such as Mount Pilchuck: its own heights wherever it answers. */
  zone: ((x: number, z: number) => number | undefined) | null = null;
  private away(s: SiteGrids, x: number, z: number) { const g = s.hills, f = s.fine, y = this.grid(g, s.g, x, z), e = Math.min(x - f.x0, f.x0 + f.w * f.cell - x, z - f.z0, f.z0 + f.h * f.cell - z); if (e <= 0) return y; const k = Math.min(1, e / 60); return y * (1 - k) + this.grid(f, s.f, x, z) * k; }
  at(x: number, z: number): number {
    if (this.zone) { const y = this.zone(x, z); if (y !== undefined) return y; }
    const s = this.site; if (s && x > s.hills.x0 && z > s.hills.z0 && x < s.hills.x0 + s.hills.w * s.hills.cell && z < s.hills.z0 + s.hills.h * s.hills.cell) return this.away(s, x, z);
    const m = this.m, e = Math.min(x - m.x0, m.x0 + m.w * m.cell - x, z - m.z0, m.z0 + m.h * m.cell - z); if (e > 18) { const y = this.grid(m, this.d, x, z); return this.walls ? this.walls.at(x, z, y) : y; }
    const o = m.outer, q = Math.min(x - o.x0, o.x0 + o.w * o.cell - x, z - o.z0, o.z0 + o.h * o.cell - z); if (q <= 0) return this.wild(x, z);
    let y = this.p?.at(x, z) ?? this.grid(o, this.o, x, z); if (e > 2) { const k = (e - 2) / 16; y = y * (1 - k) + this.grid(m, this.d, x, z) * k; } if (q < 260) { const k = q / 260; y = y * k + this.wild(x, z) * (1 - k); } return y;
  }
  /** The 8 m ground alone, as it was before a road was cut through it. */
  coarse(x: number, z: number) { return this.grid(this.m.outer, this.o, x, z); }
  /** Survey points are far apart out here, so slopes get small bumps between them. Flat land and water stay as measured. */
  private wild(x: number, z: number) { const y = this.far.at(x, z); if (y < 60) return y; const s = Math.min(1, (y - 60) / 500); return y + s * (Math.sin(x * .021 + Math.sin(z * .017) * 2.1) * Math.sin(z * .024 + Math.sin(x * .013) * 1.7) * 3.4 + Math.sin(x * .083 + z * .031) * Math.sin(z * .071 - x * .027) * .9); }
  private grid(g: Grid, d: Uint16Array, x: number, z: number): number {
    const { x0, z0, w, h, cell, hmin, hs } = g;
    const c = Math.min(Math.max((x - x0) / cell - .5, 0), w - 1.001), r = Math.min(Math.max((z - z0) / cell - .5, 0), h - 1.001);
    const i = c | 0, j = r | 0, a = c - i, b = r - j, k = j * w + i;
    return hmin + hs * ((d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + w] * (1 - a) + d[k + w + 1] * a) * b);
  }
  normal(x: number, z: number, o: number[] = []): number[] {
    const e = 1.5, nx = this.at(x - e, z) - this.at(x + e, z), nz = this.at(x, z - e) - this.at(x, z + e), l = Math.hypot(nx, 2 * e, nz);
    o[0] = nx / l; o[1] = 2 * e / l; o[2] = nz / l; return o;
  }
}

/** Floor levels shared by exterior shader, doors and interiors. */
export function levels(b: BData, T: Terrain): { y0: number; fh: number; nf: number; nb: number } {
  const main = b.en?.find(e => e[4]) ?? b.en?.[0];
  const top = b.g + b.e;
  let y0 = main ? T.at(main[0] + main[2], main[1] + main[3]) + .06 : b.g + .1;
  y0 = Math.min(Math.max(y0, b.g), Math.max(b.g, Math.min(b.gm + .3, (b.s === 'house' ? b.g + doorEave(b) : top) - 2.6)));
  let av = top - y0 - .25, st = STYLES[b.s];
  let nf = Math.max(1, b.f);
  const mn = b.mo ? 2.3 : b.s === 'house' || b.s === 'panel' || b.s === 'brick' ? 2.55 : 3;
  while (nf > 1 && av / nf < mn) nf--;
  // tall single rooms: sheds, sports halls and shops with high ceilings keep fewer, taller storeys
  const pref = b.s === 'sport' ? 30 : b.s === 'industrial' || b.s === 'shed' ? 9 : b.s === 'store' ? 7.5 : 5.4;
  while (av / nf > pref) nf++;
  if (b.s === 'house') { y0 = raised(b, y0, nf); av = top - y0 - .25; }
  const fh = Math.max(st.bay > 20 ? 2.3 : 2.5, av / nf);
  return { y0, fh, nf, nb: Math.max(0, Math.round((y0 - b.g) / fh - .15)) };
}
export const pts = (p: number[]) => { const o: [number, number][] = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
export function inPoly(x: number, z: number, p: number[]): boolean {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
}
export const areaOf = (p: number[]) => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a / 2; };
export const hash = (a: number, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export class Rng { constructor(public s: number) { } n() { this.s = (this.s + 0x6D2B79F5) | 0; let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } r(a: number, b: number) { return a + (b - a) * this.n(); } i(n: number) { return (this.n() * n) | 0; } pick<T>(a: readonly T[]): T { return a[(this.n() * a.length) | 0]; } }
