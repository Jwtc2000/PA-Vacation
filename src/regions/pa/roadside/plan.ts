/** What stands beside the roads and trails of the Port Angeles waterfront, as street photos show it: fences, guard rails, sea walls, pipes, signs, gates and single things.
 *  tools/pa/make_roadside.py writes it to roadside.json. Plain numbers with no scene, so they can be tested. Metres: x east, z south; heights are above the ground unless `y` gives them. */
export type XZ = [number, number];
/** Things that run along a line. k: what it is. p: corners (x, z, x, z, …). h: how high. y: a height above sea level for each corner, where it stands on a bridge. c: its colour.
 *  s: which side of the line its posts or its curb are on (1 is right of the way it runs); 2 for chain link, plain or with slats, puts barbed wire on top; for weeds it is half the width of the band; for a wall 2 gives it a dark sloping foot on the left, 3 on the right; for strips, steps, paint and paving it is their width, and `y` is their top. */
export interface Run { k: RunKind; p: number[]; h?: number; y?: number[]; c?: string; s?: number }
export const RUNS = ['link', 'guard', 'timber', 'lattice', 'pipe', 'blocks', 'sheet', 'curb', 'rope', 'wall', 'reeds', 'daisies', 'weeds', 'slats', 'blind', 'strip', 'tread', 'cable', 'glass', 'bars', 'spear', 'paint', 'paved', 'planter', 'navy', 'windwall', 'dune', 'herbs', 'cobbles', 'lava', 'split', 'bull', 'arcade', 'planks', 'rockery', 'parapet', 'picket', 'latticed', 'stacked', 'longbrick'] as const;
export type RunKind = typeof RUNS[number];
/** One board of a sign: width, height, height of its middle, its colour, the colour of the letters, the words (a line each), and a border. */
export interface Plate { w: number; h: number; y: number; c: string; i: string; t: string[]; b?: 1; /** 'dia' stands on its corner, 'round' is a disc, 'dots' are three orange discs, 'walk' is a diamond with a person walking, 'chev' and 'arrow' point to the left; any other is a picture of highway.ts. */ f?: string }
/** One thing. yaw: it faces (sin yaw, cos yaw). n: its measures, as its model in things.ts takes them. */
export interface Thing { k: string; x: number; z: number; yaw: number; n?: number[]; c?: string; b?: Plate[]; y?: number }
export interface Plan { runs: Run[]; things: Thing[] }

/** Side of a square of the plan. A square is built and dropped as one. */
export const CELL = 64;
/** A straight piece of a run, no longer than `most`: its two ends with their heights, how far along the run it starts, and whether the run ends there. */
export interface Piece { r: Run; a: [number, number, number]; b: [number, number, number]; l: number; from: number; first: boolean; last: boolean }
export function pieces(r: Run, ground: (x: number, z: number) => number, most: number): Piece[] {
  const o: Piece[] = [], n = r.p.length / 2; let from = 0;
  for (let i = 0; i + 1 < n; i++) {
    const ax = r.p[i * 2], az = r.p[i * 2 + 1], bx = r.p[i * 2 + 2], bz = r.p[i * 2 + 3], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / most - .05)); if (L < .05) continue;
    const at = (j: number): [number, number, number] => { const t = j / m, x = ax + (bx - ax) * t, z = az + (bz - az) * t; return [x, r.y ? r.y[i] + (r.y[i + 1] - r.y[i]) * t : ground(x, z), z]; };
    for (let j = 0; j < m; j++) o.push({ r, a: at(j), b: at(j + 1), l: L / m, from: from + L * j / m, first: i === 0 && j === 0, last: i + 2 === n && j === m - 1 }); from += L;
  }
  return o;
}
/** How long the pieces of each kind are: from one post to the next, one block to the next, or as long as the ground stays straight enough. */
export const STEP: Record<RunKind, number> = { link: 3, guard: 1.9, timber: 2.3, lattice: 2.4, pipe: 5, blocks: 1.9, sheet: 3, curb: 4, rope: 2.4, wall: 3, reeds: 3, daisies: 4, weeds: 4, slats: 2.8, blind: 2.8, strip: 3, tread: 5, cable: 1.55, glass: 1.12, bars: 2.4, spear: 2.4, paint: 6, paved: 1.55, planter: 1.6, navy: 1.9, windwall: 1.45, dune: 3, herbs: 3, cobbles: 3, lava: 3, split: 2.4, bull: 4.6, arcade: 6, planks: 2.4, rockery: 3.2, parapet: 2.7, picket: 2.4, latticed: 2.4, stacked: 2.4, longbrick: 2.6 };
export const key = (x: number, z: number) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
export interface Square { x: number; z: number; pieces: Piece[]; things: Thing[] }
export function squares(p: Plan, ground: (x: number, z: number) => number): Map<string, Square> {
  const o = new Map<string, Square>(), at = (x: number, z: number) => { const k = key(x, z); let s = o.get(k); if (!s) o.set(k, s = { x: (Math.floor(x / CELL) + .5) * CELL, z: (Math.floor(z / CELL) + .5) * CELL, pieces: [], things: [] }); return s; };
  for (const r of p.runs) for (const q of pieces(r, ground, STEP[r.k])) at((q.a[0] + q.b[0]) / 2, (q.a[2] + q.b[2]) / 2).pieces.push(q);
  for (const t of p.things) at(t.x, t.z).things.push(t); return o;
}
