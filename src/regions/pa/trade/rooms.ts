/** The homes for rent in Port Angeles: where each room is inside its building, how furniture may stand in it, and what there is to buy. Numbers only, so tests can check them.
 *  The rooms are made up. They sit on the upper floors of real downtown shop buildings, never in anybody's house. */
import type { Placed } from '../../../../server/market.js';

export interface Unit {
  n: string; t: string; /** Dollars a week. */ rent: number; /** To have it for good. */ usd: number; /** The building's number in the map data. */ b: number; /** The street door: where to stand, and the way in. */ door: [number, number, number];
  /** The wall with the windows: its two ends on the map, so that the room lies to the left of the line from the first to the second as seen from above; and how far along it the middle of the room is. */ wall: [number, number, number, number]; at: number;
  /** The room: along the windows, away from them, and up. */ w: number; d: number; h: number; /** Metres from the building's ground floor (g in the map data) to this floor. */ up: number; g: number; windows: number;
}
export const HOMES: Unit[] = [
  { n: 'The Crow’s Nest studio', t: 'One small room over First Street. Everything is within reach, because it has to be.', rent: 180, usd: 3600, b: 357, door: [-161.6, -64.2, 2.6], wall: [-164.46, -67.1, -157.76, -63.01], at: 3.92, w: 6.4, d: 6.4, h: 2.7, up: 4.5, g: 6.82, windows: 2 },
  { n: 'Laurel Street flat', t: 'Room for a table and friends, with three windows over the street.', rent: 320, usd: 6400, b: 322, door: [-190.15, -143.02, 2.6], wall: [-200.49, -150.2, -179.1, -137.02], at: 12.5, w: 9, d: 7.6, h: 2.8, up: 4.9, g: 5.55, windows: 3 },
  { n: 'Harbor loft', t: 'The top floor. The whole harbor out of the window, and a long way to carry a sofa.', rent: 650, usd: 13000, b: 302, door: [-63.3, -22.1, -2.1], wall: [-56.69, -34.95, -83.4, -51.02], at: 17.15, w: 12.4, d: 9.6, h: 3.1, up: 14.7, g: 10.72, windows: 4 },
];
/** Metres between the building's wall and the room's. */
export const GAP = .3;
export interface Frame { x: number; y: number; z: number; yaw: number }
/** Middle of the room's floor on the map, and its turn: +z in the room looks out of the windows. */
export function frame(u: Unit): Frame { const [a, b, c, d] = u.wall, l = Math.hypot(c - a, d - b), dx = (c - a) / l, dz = (d - b) / l, nx = -dz, nz = dx, k = u.d / 2 + GAP; return { x: a + dx * u.at - nx * k, y: u.g + u.up, z: b + dz * u.at - nz * k, yaw: Math.atan2(nx, nz) }; }
export const out = (f: Frame, x: number, z: number): [number, number] => { const c = Math.cos(f.yaw), s = Math.sin(f.yaw); return [f.x + x * c + z * s, f.z - x * s + z * c]; };
export const into = (f: Frame, X: number, Z: number): [number, number] => { const c = Math.cos(f.yaw), s = Math.sin(f.yaw), x = X - f.x, z = Z - f.z; return [x * c - z * s, x * s + z * c]; };
/** The door inside: in the wall opposite the windows, near its right end. */
export const doorX = (u: Unit) => u.w / 2 - .95;
/** The kitchen: along the same wall from the left end. Its length and depth. */
export const kitchen = (u: Unit): [number, number] => [Math.min(3.4, u.w - 3.2), .68];

export const WALLS = ['#e9e3d6', '#cfd9d2', '#b9cbd6', '#d9b9a0', '#8fa58c', '#5f7f8f', '#c9a24a', '#7a4a4a', '#a8794f', '#e9d9c4', '#a9bfca', '#c9d6c6'], FLOORS = ['#a9774a', '#7a4f2e', '#cbb08a', '#4b3a30', '#8d8d8a', '#6c7f86', '#e8e4da', '#dfe6e4'];
/** The last walls and floors have a pattern (models.ts). The number of the first of each. */
export const PAPER = 8, TILE = 6;
export const WALL_N = ['Cream', 'Sea mist', 'Pale blue', 'Clay', 'Fern', 'Harbor blue', 'Mustard', 'Barn red', 'Cabin boards', 'Awning stripe', 'Beadboard and blue', 'Evergreens'], FLOOR_N = ['Fir', 'Walnut', 'Maple', 'Dark oak', 'Concrete', 'Slate', 'Black and white tile', 'Harbor tile'];
/** What furniture can be dyed or painted. 0 leaves a piece as it is sold. */
export const DYES = ['', '#8a3b2e', '#2f5a6a', '#c9a24a', '#4d6b3c', '#5a3f6a', '#e9e3d6', '#33383b', '#c9765a'], DYE_N = ['As sold', 'Barn red', 'Harbor blue', 'Mustard', 'Fern', 'Plum', 'Cream', 'Charcoal', 'Salmon'];
/** Until when a home that was bought is paid for, and the share of the price that comes back when its owner moves out. */
export const FOREVER = 9e14, BACK = .75;
export const owns = (h: { until: number } | null | undefined) => !!h && h.until >= FOREVER;

/** A piece of furniture. w, d: its footprint. flat: others may stand on it. wall: hangs on the nearest wall. sit: how high a seat it has, and how far forward. shop: comes from the market, not the catalogue. small: may stand on others. top: how high small things stand on it. dye: its own colors that can be changed, the main one first.
 *  earn: a keepsake, never sold: which count in the save it takes (every one that starts so, if it ends in a colon), how many, and what that is in words. */
export interface Piece { n: string; usd: number; w: number; d: number; h: number; flat?: boolean; wall?: boolean; sit?: [number, number]; shop?: boolean; small?: boolean; top?: number; dye?: string[]; earn?: [string, number, string] }
export const PIECES: Record<string, Piece> = {
  bed: { n: 'Bed', usd: 320, w: 1.5, d: 2.05, h: .55, sit: [.5, .75], dye: ['#3f6a7a'] }, sofa: { n: 'Sofa', usd: 380, w: 2, d: .9, h: .8, sit: [.44, .12], dye: ['#6b7f6a', '#7b9079'] }, armchair: { n: 'Armchair', usd: 190, w: .9, d: .9, h: .9, sit: [.44, .1], dye: ['#a5532f', '#b8653f'] }, table: { n: 'Dining table', usd: 160, w: 1.5, d: .85, h: .76, top: .76, dye: ['#8f6239', '#a9774a'] },
  chair: { n: 'Kitchen chair', usd: 45, w: .46, d: .48, h: .9, sit: [.46, .04], dye: ['#8f6239', '#b98a58'] }, coffee: { n: 'Coffee table', usd: 90, w: 1.1, d: .55, h: .42, top: .425, dye: ['#5a3a22', '#7a4f2e'] }, desk: { n: 'Desk', usd: 170, w: 1.3, d: .65, h: .76 }, shelf: { n: 'Bookshelf', usd: 140, w: .95, d: .34, h: 1.9 },
  dresser: { n: 'Dresser', usd: 150, w: 1.1, d: .5, h: .87, top: .87, dye: ['#cfc6b4', '#dfd7c6'] }, nightstand: { n: 'Nightstand', usd: 55, w: .45, d: .42, h: .55, dye: ['#8f6239', '#a57848'] }, lamp: { n: 'Floor lamp', usd: 65, w: .36, d: .36, h: 1.65, dye: ['#3a3f42'] }, plant: { n: 'Big fern', usd: 40, w: .6, d: .6, h: 1.1 }, rug: { n: 'Round rug', usd: 70, w: 2.2, d: 2.2, h: .02, flat: true, dye: ['#2f5a6a'] },
  tv: { n: 'Television', usd: 420, w: 1.3, d: .42, h: 1.2 }, record: { n: 'Record player', usd: 210, w: .8, d: .45, h: .8 }, tank: { n: 'Fish tank', usd: 260, w: 1.1, d: .45, h: 1.25 }, stove: { n: 'Wood stove', usd: 480, w: .7, d: .6, h: 1.1 }, guitar: { n: 'Guitar on a stand', usd: 180, w: .45, d: .4, h: 1.05 },
  kayak: { n: 'Kayak for the wall', usd: 350, w: 2.9, d: .34, h: .5, wall: true, dye: ['#d8552a'] }, trophy: { n: 'Mounted salmon', usd: 240, w: .95, d: .14, h: .4, wall: true }, clock: { n: 'Tide clock', usd: 60, w: .4, d: .08, h: .4, wall: true }, potlamp: { n: 'Crab pot lamp', usd: 120, w: .6, d: .6, h: .75 },
  rocker: { n: 'Rocking chair', usd: 130, w: .66, d: .9, h: 1.1, sit: [.45, .06], dye: ['#7a4f2e', '#8f6239'] }, bench: { n: 'Window bench', usd: 110, w: 1.3, d: .42, h: .47, sit: [.47, .02], dye: ['#4f7a86'] }, wardrobe: { n: 'Wardrobe', usd: 260, w: 1.1, d: .56, h: 1.95, dye: ['#6d4a2f', '#835a3a'] },
  console: { n: 'Long side table', usd: 120, w: 1.4, d: .36, h: .8, top: .8, dye: ['#8a6642', '#a07a4f'] }, scope: { n: 'Telescope', usd: 290, w: .75, d: .75, h: 1.5 }, easel: { n: 'Easel and a half-done painting', usd: 95, w: .7, d: .6, h: 1.6 }, tree: { n: 'Little fir with lights', usd: 75, w: .9, d: .9, h: 1.7 },
  ledge: { n: 'Wall shelf', usd: 45, w: 1, d: .24, h: .04, wall: true, top: 1.42, dye: ['#8a6642'] }, mirror: { n: 'Porthole mirror', usd: 85, w: .62, d: .08, h: .62, wall: true }, neon: { n: 'Neon wave', usd: 150, w: .95, d: .06, h: .5, wall: true, dye: ['#58c8e8'] }, oars: { n: 'Crossed oars', usd: 70, w: 1.3, d: .1, h: 1, wall: true, dye: ['#b5452c'] }, chart: { n: 'Chart of the Strait', usd: 55, w: 1.1, d: .05, h: .75, wall: true },
  bowl: { n: 'Bowl of apples', usd: 18, w: .3, d: .3, h: .12, small: true, dye: ['#2f6f8a'] }, vase: { n: 'Lavender in a vase', usd: 22, w: .2, d: .2, h: .32, small: true, dye: ['#3f7a8a'] }, books: { n: 'Stack of books', usd: 15, w: .28, d: .22, h: .14, small: true }, candles: { n: 'Three candles', usd: 16, w: .28, d: .16, h: .2, small: true }, radio: { n: 'Kitchen radio', usd: 60, w: .32, d: .16, h: .22, small: true, dye: ['#b5452c'] },
  globe: { n: 'Globe', usd: 48, w: .28, d: .28, h: .4, small: true }, gull: { n: 'Carved gull', usd: 35, w: .34, d: .16, h: .28, small: true }, tower: { n: 'Little lighthouse', usd: 40, w: .2, d: .2, h: .42, small: true, dye: ['#b5452c'] }, ship: { n: 'Ship in a bottle', usd: 65, w: .36, d: .16, h: .18, small: true }, cactus: { n: 'Cactus', usd: 12, w: .16, d: .16, h: .26, small: true }, desklamp: { n: 'Shell lamp', usd: 44, w: .24, d: .24, h: .38, small: true, dye: ['#d9a08a'] },
  jar: { n: 'Jar of beach glass', usd: 0, w: .2, d: .2, h: .28, small: true, earn: ['bf:n:', 12, 'Pick up 12 beach finds'] }, float: { n: 'Glass fishing float', usd: 0, w: .26, d: .26, h: .26, small: true, earn: ['fished', 25, 'Land 25 fish'] }, boots: { n: 'Working boots', usd: 0, w: .34, d: .34, h: .3, small: true, earn: ['gig:', 20, 'Finish 20 odd jobs'] },
  beacon: { n: 'Brass ship lamp', usd: 0, w: .24, d: .24, h: .42, small: true, earn: ['light', 9, 'See The Homecoming Light to its end'] }, prop: { n: 'Old propeller', usd: 0, w: 1.7, d: .16, h: .3, wall: true, earn: ['gig:air:', 3, 'Finish 3 flying jobs'] }, chute: { n: 'Retired parachute', usd: 0, w: 2.2, d: .16, h: 1.1, wall: true, earn: ['jump:n', 5, 'Jump with a parachute 5 times'] },
  quilt: { n: 'Patchwork quilt rug', usd: 0, w: 1.8, d: 1.2, h: .02, flat: true, shop: true }, drift: { n: 'Driftwood lamp', usd: 0, w: .4, d: .4, h: 1.3, shop: true }, print: { n: 'Ferry print', usd: 0, w: .8, d: .05, h: .6, wall: true, shop: true },
};
/** Eight ways to turn a thing. */
export const TURN = Math.PI / 4;
type Box = [x: number, z: number, w: number, d: number, r: number];
const corners = ([x, z, w, d, r]: Box) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const p = a * w / 2, q = b * d / 2; return [x + p * Math.cos(r) + q * Math.sin(r), z - p * Math.sin(r) + q * Math.cos(r)]; });
/** Whether two turned boxes overlap by more than a hair. */
export function hits(a: Box, b: Box) { const A = corners(a), B = corners(b); for (const r of [a[4], b[4]]) for (const [ux, uz] of [[Math.cos(r), -Math.sin(r)], [Math.sin(r), Math.cos(r)]]) { const p = A.map(c => c[0] * ux + c[1] * uz), q = B.map(c => c[0] * ux + c[1] * uz); if (Math.max(...p) < Math.min(...q) + .02 || Math.max(...q) < Math.min(...p) + .02) return false; } return true; }
/** What is built in: the way in through the door, and the kitchen. */
export const fixed = (u: Unit): Box[] => { const [l, d] = kitchen(u); return [[doorX(u), -u.d / 2 + .5, 1, 1, 0], [-u.w / 2 + l / 2, -u.d / 2 + d / 2, l, d, 0]]; };
/** Nudges a thing into the room, or onto the nearest wall if it hangs. */
export function settle(u: Unit, k: string, x: number, z: number, r: number, c = 0): Placed {
  const q = place(u, k, x, z, r); if (c && PIECES[k].dye) q.c = c; return q;
}
function place(u: Unit, k: string, x: number, z: number, r: number): Placed {
  const p = PIECES[k], W = u.w / 2, D = u.d / 2; if (p.wall) {
    const L: [number, number, number, number][] = [[W - x, W - p.d / 2, z, -Math.PI / 2], [W + x, -W + p.d / 2, z, Math.PI / 2], [D + z, x, -D + p.d / 2, 0]]; /* never over the windows */ const [, X, Z, R] = L.sort((a, b) => a[0] - b[0])[0], side = Math.abs(R) > 1, lim = (side ? D : W) - p.w / 2 - .05, c = (v: number) => Math.max(-lim, Math.min(lim, v)); return { k, x: side ? X : c(X), z: side ? c(Z) : Z, r: R };
  }
  r = Math.round(r / TURN) * TURN; const C = corners([0, 0, p.w, p.d, r]), ex = Math.max(...C.map(c => c[0])), ez = Math.max(...C.map(c => c[1])); return { k, x: Math.max(-W + ex, Math.min(W - ex, x)), z: Math.max(-D + ez, Math.min(D - ez, z)), r };
}
/** Whether a thing may stand there: clear of the door, the kitchen and everything else of its sort. Rugs only mind the kitchen; what hangs only minds what hangs, the door and the kitchen. */
export function fits(u: Unit, q: Placed, others: Placed[]) {
  const p = PIECES[q.k]; if (!p) return false; const b: Box = [q.x, q.z, p.w, p.d, q.r], F = fixed(u); if (hits(b, F[1]) || !p.flat && hits(b, F[0]) && !(p.small && under(q, others))) return false;
  const on = p.small ? under(q, others) : undefined;
  return !others.some(o => {
    const e = PIECES[o.k]; if (!e) return false; const B: Box = [o.x, o.z, e.w, e.d, o.r]; if (!hits(b, B)) return false;
    if (p.small && e.small) return on === under(o, others); /* one may be on the shelf and one below it */ if (p.small || e.small) { const [s, t, T, S] = p.small ? [q, o, e, p] : [o, q, p, e]; if (T.flat) return false; if (T.top && holds(s, S, t, T)) return false; return !T.wall && (p.small ? on === undefined || on === o : under(s, others) === undefined); }
    return !!e.flat === !!p.flat && !!e.wall === !!p.wall;
  });
}
/** Whether a small thing stands with its whole foot on another. */
const holds = (s: Placed, S: Piece, t: Placed, T: Piece) => corners([s.x, s.z, S.w, S.d, s.r]).every(([x, z]) => { const dx = x - t.x, dz = z - t.z, c = Math.cos(t.r), k = Math.sin(t.r); return Math.abs(dx * c - dz * k) < T.w / 2 + .02 && Math.abs(dx * k + dz * c) < T.d / 2 + .02; });
/** What a small thing stands on, the highest if there are two, or nothing for the floor. */
export function under(q: Placed, items: Placed[]) { const p = PIECES[q.k]; let best: Placed | undefined; if (p?.small) for (const o of items) { const e = PIECES[o.k]; if (o !== q && e?.top && holds(q, p, o, e) && e.top > (best ? PIECES[best.k].top! : 0)) best = o; } return best; }
/** Metres from the floor to its foot. */
export const foot = (q: Placed, items: Placed[]) => { const o = under(q, items); return o ? PIECES[o.k].top! : 0; };
/** How far along a keepsake is, by the counts in the save. */
export const count = (stats: Record<string, number>, k: string) => { const e = PIECES[k]?.earn; return !e ? 0 : e[0].endsWith(':') ? Object.keys(stats).reduce((a, n) => n.startsWith(e[0]) ? a + (+stats[n] || 0) : a, 0) : +stats[e[0]] || 0; };
export const earned = (stats: Record<string, number>, k: string) => !!PIECES[k]?.earn && count(stats, k) >= PIECES[k].earn![1];
