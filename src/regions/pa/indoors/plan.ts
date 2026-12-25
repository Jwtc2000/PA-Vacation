/** What is behind the front door of every house: rooms made up on the spot from the size of the house and its number, the same each time and for every player.
 *  Nobody knows what these homes are like inside and the game must not guess: nothing here comes from photos, listings or records, only the outline that is on the map anyway.
 *  Numbers only, so that tests can check all of them; build.ts draws it and visit.ts lets people in. */
import { doorOf } from '../porch';
import { PIECES } from '../trade/rooms';
import { hash, inPoly, levels, type BData, type Terrain } from '../../../world/types';

/** The front door's place on the map and the way in: x runs along the wall, z into the house from the inner face of the front wall, y up from the floor. */
export interface Frame { x: number; y: number; z: number; yaw: number }
export const toMap = (f: Frame, x: number, z: number): [number, number] => { const c = Math.cos(f.yaw), s = Math.sin(f.yaw); return [f.x + x * c + z * s, f.z - x * s + z * c]; };
export const toRoom = (f: Frame, X: number, Z: number): [number, number] => { const c = Math.cos(f.yaw), s = Math.sin(f.yaw), x = X - f.x, z = Z - f.z; return [x * c - z * s, x * s + z * c]; };

export type Kind = 'living' | 'kitchen' | 'bed' | 'bath' | 'den';
export interface Cell { k: Kind; x0: number; x1: number; z0: number; z1: number }
/** A wall between rooms: along x at z = at, or along z at x = at, from a to b with doorways left open. */
export interface Part { way: 'x' | 'z'; at: number; a: number; b: number; gaps: [number, number][] }
/** A window: which outer wall (0 the front, 1 the end where x is largest, 2 the back, 3 the other end), its middle along that wall, width and sill. */
export interface Win { s: 0 | 1 | 2 | 3; at: number; w: number; lo: number; hi: number }
/** Furniture: a piece of trade/rooms.ts or one of FIXED, its middle, its turn (0 looks along +z), a dye, and for a counter how long it is. */
export interface Item { k: string; x: number; z: number; r: number; c?: number; w?: number }
export interface House { id: number; f: Frame; /** The room's ends along the front wall, its depth and height. */ a: number; b: number; d: number; h: number; type: 'studio' | 'cottage' | 'long' | 'side'; cells: Cell[]; parts: Part[]; wins: Win[]; items: Item[]; /** Numbers that pick the paint of the walls, the floor and the curtains. */ wall: number; floor: number; cloth: number }

/** What only a house has: width, depth and height. A counter is as long as its place allows. */
export const FIXED: Record<string, [number, number, number]> = { fridge: [.7, .66, 1.75], counter: [2.4, .64, .92], tub: [1.6, .75, .56], toilet: [.42, .66, .8], basin: [.6, .46, .88] };
export const size = (q: Pick<Item, 'k' | 'w'>): [number, number, number] => { const f = FIXED[q.k]; if (f) return [q.w ?? f[0], f[1], f[2]]; const p = PIECES[q.k]; return [p.w, p.d, p.h]; };
/** Taller than a window sill. */
const tall = (k: string) => size({ k })[2] > .95;
/** Half width of a doorway, how far the furniture keeps from it, and half as wide as somebody who walks. */
export const HALF = .48, CLEAR = .95, BODY = .3;
/** From the outside of the house's wall to the inside of the room's, and the widest and deepest a floor gets. */
export const SKIN = .22, WIDE = 11, DEEP = 9.4;
const STEP = .2;

/** The largest straight-sided floor behind the door that fits the outline, where the ground is no higher than `most`. Null for a house too small to stand in. */
function floorOf(b: BData, T: Pick<Terrain, 'at'>, f: Frame, most: number): { a: number; b: number; d: number } | null {
  const n = Math.ceil((WIDE + 3) / STEP), free = (x: number, z: number) => { const [X, Z] = toMap(f, x, z); return inPoly(X, Z, b.p) && !b.h?.some(h => inPoly(X, Z, h)) && T.at(X, Z) < most; };
  let lo = n, hi = n, best: { a: number; b: number; d: number } | null = null, top = 0;
  for (let j = 0; j * STEP < DEEP + SKIN; j++) {
    const z = j * STEP + .02; if (!free(0, z)) break; let l = 0, r = 0; while (l < lo && free(-(l + 1) * STEP, z)) l++; while (r < hi && free((r + 1) * STEP, z)) r++; lo = l; hi = r;
    let x0 = lo * STEP - SKIN, x1 = hi * STEP - SKIN; const d = Math.min(DEEP, z - SKIN); if (x0 < .55 || x1 < .55) break; // the door needs its own width on both sides
    if (x0 + x1 > WIDE) { const over = x0 + x1 - WIDE, k = x0 > x1 ? Math.min(over, x0 - 1) : Math.max(0, over - (x1 - 1)); x0 -= k; x1 -= over - k; }
    const A = Math.min(x0 + x1, 2.2 * d) * Math.min(d, 1.7 * (x0 + x1)); if (d > 1.6 && A > top) { top = A; best = { a: -x0, b: x1, d }; }
  } return best;
}

const overlap = (a: number[], b: number[], m = 0) => a[0] < b[1] + m && a[1] > b[0] - m && a[2] < b[3] + m && a[3] > b[2] - m;
/** The ground a thing covers: x from and to, z from and to. Everything stands square to the walls. */
export const foot = (q: Item): [number, number, number, number] => { const [w, d] = size(q), side = Math.abs(Math.sin(q.r)) > .5, X = (side ? d : w) / 2, Z = (side ? w : d) / 2; return [q.x - X, q.x + X, q.z - Z, q.z + Z]; };
const flat = (k: string) => !!PIECES[k]?.flat;

/** Whether somebody can walk from the front door through every doorway into every room. */
export function walkable(H: Pick<House, 'a' | 'b' | 'd' | 'cells' | 'parts' | 'items'>): boolean {
  const S = .2, w = Math.ceil((H.b - H.a) / S), n = Math.ceil(H.d / S), shut = new Uint8Array(w * n), block = (x0: number, x1: number, z0: number, z1: number) => { for (let j = Math.max(0, Math.ceil((z0 - BODY) / S - .5)); j < n && (j + .5) * S < z1 + BODY; j++) for (let i = Math.max(0, Math.ceil((x0 - BODY - H.a) / S - .5)); i < w && H.a + (i + .5) * S < x1 + BODY; i++) shut[j * w + i] = 1; };
  for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) { const x = (i + .5) * S, z = (j + .5) * S; if (x < BODY - .08 || z < BODY - .08 || x > H.b - H.a - BODY + .08 || z > H.d - BODY + .08) shut[j * w + i] = 1; }
  for (const p of H.parts) for (const [s, e] of runs(p)) if (p.way === 'x') block(s, e, p.at - .05, p.at + .05); else block(p.at - .05, p.at + .05, s, e);
  for (const q of H.items) if (!flat(q.k)) block(...foot(q));
  const at = (x: number, z: number) => Math.min(n - 1, Math.max(0, Math.floor(z / S))) * w + Math.min(w - 1, Math.max(0, Math.floor((x - H.a) / S))), go = [at(0, .45)]; if (shut[go[0]]) return false; const seen = new Uint8Array(w * n); seen[go[0]] = 1;
  while (go.length) { const c = go.pop()!, i = c % w; for (const k of [i ? c - 1 : -1, i < w - 1 ? c + 1 : -1, c - w, c + w]) if (k >= 0 && k < w * n && !seen[k] && !shut[k]) { seen[k] = 1; go.push(k); } }
  return H.cells.every(c => { let m = 0; for (let z = c.z0 + S; z < c.z1; z += S) for (let x = c.x0 + S; x < c.x1; x += S) if (seen[at(x, z)]) m++; return m * S * S > .3; }); // some floor to stand on in each
}
/** The solid stretches of a wall between rooms. */
export function runs(p: Part): [number, number][] { const o: [number, number][] = []; let s = p.a; for (const [g, e] of [...p.gaps].sort((x, y) => x[0] - y[0])) { if (g - s > .02) o.push([s, g]); s = e; } if (p.b - s > .02) o.push([s, p.b]); return o; }

/** The rooms of a floor. r: numbers from 0 to 1 that are always the same for this house. */
function rooms(a: number, b: number, d: number, r: (k: number) => number): Pick<House, 'type' | 'cells' | 'parts'> {
  const W = b - a, flip = r(1) < .5, second: Kind = r(2) < .4 ? 'den' : 'bed', cells: Cell[] = [], parts: Part[] = [];
  /** Living room and kitchen share a floor with no wall between: side by side, or one behind the other. */
  const open = (x0: number, x1: number, z1: number) => { const w = x1 - x0; if (w > z1 * 1.05 && w > 4.4) { const big = b + a > 0 ? 1 : -1, m = big > 0 ? x0 + w * .42 : x1 - w * .42; cells.push(...(big > 0 ? [{ k: 'kitchen', x0, x1: m, z0: 0, z1 }, { k: 'living', x0: m, x1, z0: 0, z1 }] : [{ k: 'living', x0, x1: m, z0: 0, z1 }, { k: 'kitchen', x0: m, x1, z0: 0, z1 }]) as Cell[]); } else { const m = z1 * .55; cells.push({ k: 'living', x0, x1, z0: 0, z1: m }, { k: 'kitchen', x0, x1, z0: m, z1 }); } };
  /** Rooms in a row behind one wall, each with a doorway. */
  const row = (way: 'x' | 'z', at: number, from: number, to: number, far: number, L: [Kind, number][]) => {
    if (flip && way === 'x') L = [...L].reverse(); const sum = L.reduce((s, q) => s + q[1], 0), gaps: [number, number][] = []; let s = from;
    L.forEach(([k, w], i) => { const e = i === L.length - 1 ? to : s + w / sum * (to - from), m = k === 'bath' || L.length < 2 ? (s + e) / 2 : i && L[i - 1][0] === 'bath' ? s + HALF + .16 : e - HALF - .16; gaps.push([m - HALF, m + HALF]); cells.push((way === 'x' ? { k, x0: s, x1: e, z0: Math.min(at, far), z1: Math.max(at, far) } : { k, x0: Math.min(at, far), x1: Math.max(at, far), z0: s, z1: e }) as Cell); if (i) parts.push(way === 'x' ? { way: 'z', at: s, a: at, b: far, gaps: [] } : { way: 'x', at: s, a: Math.min(at, far), b: Math.max(at, far), gaps: [] }); s = e; });
    parts.push({ way, at, a: from, b: to, gaps });
  };
  // rooms down one side of a wide house, on the side with more of the floor
  if (W > 7.6 && d > 5.2 && Math.max(-a, b) > 4.6 && r(3) < .6) { const w = Math.min(3.7, W * .37), right = b > -a, at = right ? b - w : a + w; open(right ? a : at, right ? at : b, d); row('z', at, 0, d, right ? b : a, d > 7.4 ? [['bed', 3], ['bath', 1.9], [second, 2.7]] : [['bed', 3], ['bath', 2]]); return { type: 'side', cells, parts }; }
  if (d > 5.4 && W > 4.5) { const back = Math.min(3.6, Math.max(2.5, d * .4)), z = d - back; row('x', z, a, b, d, W > 7.4 ? [['bed', 3], ['bath', 1.9], [second, 2.8]] : [['bed', 2.9], ['bath', 1.8]]); open(a, b, z); return { type: d > W * 1.35 ? 'long' : 'cottage', cells, parts }; }
  // one room, with a bed at the far end and a bathroom where it fits
  if (d > 3.9) { const z = d - Math.min(2.6, d * .5), bath = W > 4.3; if (bath) { const w = 1.75, x0 = flip ? a : b - w, x1 = x0 + w, m = flip ? x1 : x0; cells.push({ k: 'bath', x0, x1, z0: z, z1: d }, { k: 'bed', x0: flip ? x1 : a, x1: flip ? b : x0, z0: z, z1: d }); parts.push({ way: 'x', at: z, a: x0, b: x1, gaps: [[(x0 + x1) / 2 - HALF, (x0 + x1) / 2 + HALF]] }, { way: 'z', at: m, a: z, b: d, gaps: [] }); } else cells.push({ k: 'bed', x0: a, x1: b, z0: z, z1: d }); cells.push({ k: 'living', x0: a, x1: b, z0: 0, z1: z }); }
  else if (W > 5) { const m = b > -a ? a + W * .5 : b - W * .5; cells.push({ k: 'living', x0: b > -a ? a : m, x1: b > -a ? m : b, z0: 0, z1: d }, { k: 'bed', x0: b > -a ? m : a, x1: b > -a ? b : m, z0: 0, z1: d }); } else cells.push({ k: 'living', x0: a, x1: b, z0: 0, z1: d });
  return { type: 'studio', cells, parts };
}
/** What goes into a room, the most needed first; a slash means one or the other. */
const WANT: Record<Kind, string[]> = {
  living: ['sofa', 'tv', 'shelf/record', 'armchair/rocker', 'lamp', 'plant', 'console'], kitchen: ['counter', 'fridge', 'set', 'plant'], bed: ['bed', 'wardrobe/dresser', 'nightstand', 'lamp', 'desk/shelf'], bath: ['toilet', 'basin', 'tub'], den: ['desk', 'shelf', 'armchair/rocker', 'easel/globe/guitar', 'plant'],
};
const SNUG = ['bed', 'counter', 'fridge', 'sofa', 'nightstand'];
function furnish(H: House, r: (k: number) => number) {
  let n = 40; const doors: number[][] = [[-.7, .7, 0, 1.25], ...H.parts.flatMap(p => p.gaps.map(([s, e]) => p.way === 'x' ? [s, e, p.at - CLEAR, p.at + CLEAR] : [p.at - CLEAR, p.at + CLEAR, s, e]))];
  const walls = (c: Cell) => ([0, 1, 2, 3] as const).filter(s => [c.z0 < .01, c.x1 > H.b - .01, c.z1 > H.d - .01, c.x0 < H.a + .01][s] || H.parts.some(p => { const [way, at, lo, hi] = s % 2 ? ['z', s === 1 ? c.x1 : c.x0, c.z0, c.z1] : ['x', s ? c.z1 : c.z0, c.x0, c.x1]; return p.way === way && Math.abs(p.at - (at as number)) < .02 && p.a < (lo as number) + .1 && p.b > (hi as number) - .1; }));
  const free = (q: Item, c: Cell, s = -1) => { const f = foot(q); if (f[0] < c.x0 + .05 || f[1] > c.x1 - .05 || f[2] < c.z0 + .05 || f[3] > c.z1 - .05) return false; if (flat(q.k)) return true; if (doors.some(e => overlap(f, e)) || H.items.some(o => !flat(o.k) && overlap(f, foot(o), .03))) return false;
    if (s >= 0 && tall(q.k)) { const [lo, hi] = s % 2 ? [f[2], f[3]] : [f[0], f[1]]; if (H.wins.some(w => w.s === s && lo < w.at + w.w / 2 + .05 && hi > w.at - w.w / 2 - .05)) return false; } return true; };
  const put = (...L: Item[]) => { H.items.push(...L); if (walkable(H)) return true; H.items.length -= L.length; return false; };
  /** Tries a thing with its back to each wall of the room, in the corners first. */
  const along = (k: string, c: Cell, order: number[], w?: number, near?: Item, with_?: (q: Item) => Item[]) => {
    const [W, D] = size({ k, w }), dye = PIECES[k]?.dye && r(n++) < .7 ? 1 + Math.floor(r(n++) * 8) : undefined;
    for (const s of order) { const [lo, hi] = s % 2 ? [c.z0, c.z1] : [c.x0, c.x1], span = hi - lo - W - .14; if (span < 0) continue; const m = Math.max(1, Math.ceil(span / .3)), T = Array.from({ length: m + 1 }, (_, i) => lo + W / 2 + .07 + span * i / m); if (near) T.sort((p, q) => Math.abs(p - (s % 2 ? near.z : near.x)) - Math.abs(q - (s % 2 ? near.z : near.x))); else if (SNUG.includes(k)) { if (r(n++) < .5) T.reverse(); } else T.sort((p, q) => Math.abs(p - (lo + hi) / 2) - Math.abs(q - (lo + hi) / 2));
      for (const t of T) { const e = D / 2 + .07, q: Item = { k, x: s === 1 ? c.x1 - e : s === 3 ? c.x0 + e : t, z: s === 0 ? c.z0 + e : s === 2 ? c.z1 - e : t, r: [0, -Math.PI / 2, Math.PI, Math.PI / 2][s], ...dye ? { c: dye } : {}, ...w ? { w } : {} }; if (!free(q, c, s)) continue; if (put(q)) { for (const o of with_?.(q) ?? []) if (free(o, c)) put(o); return q; } } }
    return undefined;
  };
  for (const c of [...H.cells].sort((p, q) => ORDER.indexOf(p.k) - ORDER.indexOf(q.k))) {
    const S = walls(c), turn = Math.floor(r(n++) * 4), any = S.map((_, i) => S[(i + turn) % S.length]), alone = !H.cells.some(o => o.k === 'kitchen'); let first: Item | undefined, sofa: Item | undefined;
    for (const w of c.k === 'living' && alone ? ['counter', 'fridge', ...WANT.living] : WANT[c.k]) {
      const O = w.split('/'), k = O[Math.floor(r(n++) * O.length)];
      if (k === 'globe') continue; // some studies stay plain
      if (k === 'counter') { for (const l of [3, 2.4, 1.8, 1.4]) if (first = along('counter', c, [...any].sort((p, q) => +H.wins.some(w => w.s === q) - +H.wins.some(w => w.s === p)), l)) break; }
      else if (k === 'fridge') along(k, c, any, undefined, first);
      else if (k === 'set') { // a table in the open with chairs at it
        const X = (c.x0 + c.x1) / 2, Z = (c.z0 + c.z1) / 2; let done = false; for (const t of [0, Math.PI / 2]) for (const [dx, dz] of [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4], [.8, 0], [-.8, 0], [0, .8], [0, -.8]]) { if (done) break; const q: Item = { k: 'table', x: X + dx, z: Z + dz, r: t }, seats = [-1, 1].flatMap(s => [-.36, .36].map((e): Item => ({ k: 'chair', x: q.x + Math.cos(t) * e + Math.sin(t) * s * .62, z: q.z - Math.sin(t) * e + Math.cos(t) * s * .62, r: t + (s > 0 ? Math.PI : 0) }))); if (free(q, c) && seats.every(o => free(o, c))) done = put(q, ...seats); if (!done && free(q, c)) { const two = seats.filter((o, i) => i % 3 === 0 && free(o, c)); if (two.length > 1) done = put(q, ...two); } }
      }
      else if (k === 'sofa') sofa = along(k, c, any, undefined, undefined, q => { const o = (e: number): [number, number] => [q.x + Math.sin(q.r) * e, q.z + Math.cos(q.r) * e], [x, z] = o(1.15), [X, Z] = o(1.3); return [{ k: 'rug', x: X, z: Z, r: 0, c: 1 + Math.floor(r(n++) * 8) }, { k: 'coffee', x, z, r: q.r }]; });
      else if (k === 'tv') { const back = sofa ? [[2, 3, 0, 1][[0, -Math.PI / 2, Math.PI, Math.PI / 2].findIndex(e => Math.abs(e - sofa!.r) < .01)]] : []; along(k, c, sofa ? [...back.filter(s => S.includes(s as 0)), ...S.filter(s => !back.includes(s))] : any, undefined, sofa); }
      else if (k === 'nightstand') along(k, c, any, undefined, H.items.find(q => q.k === 'bed' && q.x > c.x0 && q.x < c.x1 && q.z > c.z0 && q.z < c.z1));
      else along(k, c, any);
    }
  }
}
const ORDER: Kind[] = ['bath', 'bed', 'den', 'kitchen', 'living'];

/** The rooms of a house, or null where nobody can go in: no front door on the map, or too small to stand in. */
export function houseOf(b: BData, T: Terrain): House | null {
  if (b.s !== 'house') return null; const o = doorOf(b); if (!o) return null; const s = stepOf(b, T)!, f: Frame = { x: o.x, y: s.y, z: o.z, yaw: s.yaw }; const q = floorOf(b, T, f, s.y + .8) ?? floorOf(b, T, f, s.y + 4) /* dug into a hillside: the floor goes above the ground */; if (!q) return null;
  [f.x, f.z] = toMap(f, 0, SKIN); for (let z = 0; z <= q.d + .2; z += .2) for (let x = q.a; x <= q.b + .2; x += .2) f.y = Math.max(f.y, T.at(...toMap(f, Math.min(x, q.b), Math.min(z, q.d))) + .06);
  const r = (k: number) => hash(b.i * 31 + 7, k), H: House = { id: b.i, f, ...q, h: 2.5, ...rooms(q.a, q.b, q.d, r), wins: [], items: [], wall: r(4), floor: r(5), cloth: r(6) };
  for (const c of H.cells) for (const s of [0, 1, 2, 3] as const) { // a window or two in each outer wall that has nothing of the house behind it
    if (![c.z0 < .01, c.x1 > H.b - .01, c.z1 > H.d - .01, c.x0 < H.a + .01][s]) continue; const [lo, hi] = s % 2 ? [c.z0, c.z1] : [c.x0, c.x1], bath = c.k === 'bath'; let L: [number, number][] = [[lo, hi]]; if (!s) L = [[lo, Math.min(hi, -.75)], [Math.max(lo, .75), hi]]; if (bath && H.wins.some(w => w.at > lo && w.at < hi && w.s !== s)) continue;
    for (const [p, e] of L) { const l = e - p, n = l > 4.6 ? 2 : 1, w = bath ? .55 : Math.min(1.35, l / n - .7); if (w < .5) continue; for (let i = 0; i < n; i++) { const at = p + l * (i + .5) / n, out = (t: number) => { const [X, Z] = s === 0 ? toMap(f, t, -.8) : s === 1 ? toMap(f, H.b + .8, t) : s === 2 ? toMap(f, t, H.d + .8) : toMap(f, H.a - .8, t); return !inPoly(X, Z, b.p) && T.at(X, Z) < f.y + 1; }; if (out(at - w / 2) && out(at + w / 2)) H.wins.push({ s, at, w, lo: bath ? 1.35 : .85, hi: Math.min(2.02, H.h - .12) }); } }
  }
  furnish(H, r); return H;
}
/** Square to the wall: the way out that comes with the map data can be a little off. */
const inward = (o: { ux: number; uz: number; nx: number; nz: number }) => { const k = -o.uz * o.nx + o.ux * o.nz > 0 ? -1 : 1; return Math.atan2(-o.uz * k, o.ux * k); };
/** The doorstep of a house: where somebody stands who is about to go in, how high, and the way in. */
export function stepOf(b: BData, T: Terrain): { x: number; y: number; z: number; yaw: number } | null {
  const o = b.s === 'house' ? doorOf(b) : null; if (!o) return null; const bed = (x: number, z: number) => { const h = T.at(x, z); return h < .9 && b.g > 2.5 ? b.g : h; }, x = o.x + o.nx * .72, z = o.z + o.nz * .72; // as in porch.ts, where the door is drawn
  return { x, y: Math.max(levels(b, T).y0, bed(o.x + o.nx, o.z + o.nz) + .03), z, yaw: inward(o) };
}
