/** What swims off Port Angeles in this game, where and when it bites, what it fetches at the pier, and how crab pots fill. Numbers only, so tests can check them.
 *  The kinds, sizes and seasons follow the real Strait of Juan de Fuca loosely. They are for playing, not a guide to the state's fishing rules. */
import { GOODS, type GoodId } from '../../../../server/market.js';
import { roll } from '../life/life';

export type Water = 'pier' | 'beach' | 'hook' | 'creek';
export interface Fish {
  id: string; n: string; /** Usual least and most, in pounds, and dollars a pound. */ lb: [number, number]; usd: number; /** How often it bites in each kind of water. */ at: Partial<Record<Water, number>>; /** Months it is about (1 to 12); left out, all year. */ in?: number[];
  /** 0 to 1: how hard it pulls. */ pull: number; /** Bites mostly after dark. */ night?: boolean; /** Goes straight back, with this said about it. */ back?: string; /** What the smokehouse makes of it. */ make?: GoodId;
}
export const FISH: Fish[] = [
  { id: 'perch', n: 'Striped perch', lb: [.8, 3], usd: 5, at: { pier: 9, beach: 6, hook: 3 }, pull: .2, make: 'chowder' },
  { id: 'flounder', n: 'Starry flounder', lb: [1, 8], usd: 5, at: { beach: 9, creek: 8, pier: 4, hook: 3 }, pull: .35, make: 'chowder' },
  { id: 'greenling', n: 'Kelp greenling', lb: [1, 4], usd: 6, at: { hook: 8, pier: 5 }, pull: .3, make: 'chowder' },
  { id: 'herring', n: 'Pacific herring', lb: [.2, .5], usd: 4, at: { pier: 6, creek: 3 }, pull: .05, make: 'chowder' },
  { id: 'cabezon', n: 'Cabezon', lb: [3, 14], usd: 6, at: { hook: 3, pier: 1.5 }, pull: .6, make: 'chowder' },
  { id: 'lingcod', n: 'Lingcod', lb: [6, 32], usd: 7, at: { hook: 1.6, pier: .5 }, pull: .85, make: 'chowder' },
  { id: 'squid', n: 'Market squid', lb: [.2, .6], usd: 8, at: { pier: 12 }, in: [10, 11, 12, 1, 2], night: true, pull: .05, make: 'chowder' },
  { id: 'pink', n: 'Pink salmon', lb: [3, 6], usd: 7, at: { beach: 6, hook: 7, creek: 4, pier: 4 }, in: [7, 8, 9], pull: .5, make: 'smoked' },
  { id: 'coho', n: 'Coho salmon', lb: [5, 13], usd: 10, at: { hook: 5, creek: 5, beach: 4, pier: 2.5 }, in: [8, 9, 10, 11], pull: .7, make: 'smoked' },
  { id: 'chinook', n: 'Chinook salmon', lb: [8, 34], usd: 12, at: { hook: 2.2, pier: .9, beach: .8 }, in: [12, 1, 2, 3, 4, 7, 8], pull: .95, make: 'smoked' },
  { id: 'sculpin', n: 'Staghorn sculpin', lb: [.2, .8], usd: 0, at: { pier: 3, beach: 4, creek: 6 }, pull: .1, back: 'All head and spikes. It looked at you like you owed it money, and went back.' },
  { id: 'dogfish', n: 'Spiny dogfish', lb: [4, 12], usd: 0, at: { hook: 2, pier: 1.5 }, pull: .65, back: 'A small shark with a big opinion. Back it goes.' },
  { id: 'rockfish', n: 'Copper rockfish', lb: [1, 5], usd: 0, at: { hook: 2.5, pier: 1 }, pull: .4, back: 'Rockfish grow slowly and live for decades. You let it go.' },
  { id: 'boot', n: 'One rubber boot', lb: [2, 4], usd: 0, at: { pier: 1, beach: 1, creek: 1.5, hook: .6 }, pull: .02, back: 'Left foot. Somewhere out there is the right one.' },
];
export const CRABS: Fish[] = [{ id: 'dungeness', n: 'Dungeness crab', lb: [1.6, 3.2], usd: 9, at: {}, pull: 0, make: 'cakes' }, { id: 'redrock', n: 'Red rock crab', lb: [1, 1.9], usd: 5, at: {}, pull: 0, make: 'cakes' }];
export const ALL = [...FISH, ...CRABS];
export const kind = (id: string) => ALL.find(f => f.id === id);

export interface Spot { id: string; n: string; w: Water; /** Where to stand, and the way out to the water. */ x: number; z: number; yaw: number }
export const SPOTS: Spot[] = [
  { id: 'pier', n: 'City Pier', w: 'pier', x: 194.3, z: -241.5, yaw: 1.6 }, { id: 'holly', n: 'Hollywood Beach', w: 'beach', x: 173, z: -182, yaw: 2 }, { id: 'pebble', n: 'Pebble Beach Park', w: 'beach', x: -318, z: -415.3, yaw: 2.8 },
  { id: 'creek', n: 'Valley Creek Estuary', w: 'creek', x: -506, z: -481.5, yaw: 2.5 }, { id: 'sail', n: 'Sail and Paddle Park', w: 'hook', x: -997.1, z: -2490.7, yaw: .4 }, { id: 'hook', n: 'Harborview Park, Ediz Hook', w: 'hook', x: 153.3, z: -2571.7, yaw: 0 },
];
/** Other parts of the town can make a kind bite more or less often, such as a salmon run: push a function that takes a fish's id and gives a multiplier. */
export const RUNS: ((id: string) => number)[] = [];
export interface When { month: number; night: boolean }
/** Rods: what each does for the bigger ones, how much pull it takes, and its price. The first is free to borrow. */
export const RODS = [{ n: 'Borrowed rod', usd: 0, luck: 1, hold: 1 }, { n: 'Good spinning rod', usd: 180, luck: 1.5, hold: .82 }, { n: 'Salmon rod', usd: 650, luck: 2.2, hold: .66 }];

/** What is left of a kind's chances out of its season, and by day if it bites after dark: a stray now and then, so that nobody has to wait for a month or an hour. */ export const STRAY = .08;
/** How likely each kind is here and now, as shares of 1. A better rod favours what pulls hard. */
export function chances(w: Water, t: When, rod = 0): [Fish, number][] {
  const L = FISH.filter(f => f.at[w]).map((f): [Fish, number] => [f, f.at[w]! * (f.in && !f.in.includes(t.month) ? STRAY : 1) * (f.night && !t.night ? STRAY : 1) * (f.pull > .45 && f.usd ? RODS[rod].luck : 1) * RUNS.reduce((a, r) => a * r(f.id), 1)]), s = L.reduce((a, q) => a + q[1], 0); return L.map(([f, k]) => [f, k / s]);
}
export function bite(w: Water, t: When, rod = 0, r = Math.random()): Fish { const L = chances(w, t, rod); for (const [f, k] of L) if ((r -= k) < 0) return f; return L[L.length - 1][0]; }
/** Pounds: mostly near the small end, now and then a monster. */
export const weigh = (f: Fish, r = Math.random()) => Math.max(.1, Math.round((f.lb[0] + (f.lb[1] - f.lb[0]) * r ** 2.2) * 10) / 10);

/** What the pier pays for a pound today: everyone sees the same, it moves by up to a quarter, and one kind a day is wanted for half as much again. Whole cents. */
export const wanted = (day: number) => { const L = ALL.filter(f => f.usd && !f.in); return L[Math.floor(roll(day, 700) * L.length)].id; };
export const price = (id: string, day: number) => { const i = ALL.findIndex(f => f.id === id), f = ALL[i]; return f ? Math.round(f.usd * (.8 + roll(day, 710 + i) * .45) * (wanted(day) === id ? 1.5 : 1) * 100) / 100 : 0; };

// ---------------- crab pots
export const POT = { usd: 45, bait: 4, own: 3, /** Minutes before anything has found it. */ least: 10, /** Crabs it holds. */ full: 6 };
/** A pot dropped from a boat is kept in the save by its place, next to the ones at fishing spots, which are kept by the spot's name. */
export const potAt = (x: number, z: number) => `sea:${Math.round(x)},${Math.round(z)}`;
export function potPlace(at: string): [number, number] | null { const m = /^sea:(-?\d{1,5}),(-?\d{1,5})$/.exec(at); return m ? [+m[1], +m[2]] : null; }
/** Crabs a pot holds: more in deep water than off a beach. */
export const holds = (depth: number) => 6 + Math.round(Math.max(0, Math.min(1, (depth - 2) / 2.8)) * 4);
/** Pots from a boat, in metres: the least water, how near the buoy has to be to haul, and how far apart they go. */
export const SEA_POT = { least: 2, reach: 4.2, apart: 15 };
/** What is in a pot after so many minutes. It fills quickly at first; past four hours it is as full as it gets. seed: the pot's own luck, so looking twice changes nothing. */
export function haul(min: number, seed: number, full = POT.full): { f: Fish; lb: number }[] {
  if (min < POT.least) return []; const most = full * (.6 + .4 * roll(seed, 1)), n = Math.max(1, Math.round(most * (1 - Math.exp(-min / 75)))); return Array.from({ length: n }, (_, i) => { const f = CRABS[roll(seed, 10 + i) < .62 ? 0 : 1]; return { f, lb: weigh(f, roll(seed, 30 + i)) }; });
}
/** Pieces of goods the smokehouse makes out of so many pounds of a catch, and which. */
export const makes = (id: string, lb: number): [GoodId, number] | null => { const g = kind(id)?.make; return g ? [g, Math.floor(lb * (g === 'smoked' ? 1 : .85))] : null; };
export const lbs = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)} lb`;
export const goodName = (k: GoodId) => GOODS[k].n;

// ---------------- bringing one in
/** A fish on the line. d: line still out, 1 to 0. t: how tight the line is, 0 to 1. slack: seconds it has hung loose. */
export interface Fight { d: number; t: number; slack: number; time: number; pull: number; hold: number }
export const LOOSE = 1.6;
export const hooked = (f: Fish, lb: number, rod: number): Fight => ({ d: 1, t: .35, slack: 0, time: 0, pull: Math.min(1, f.pull * (.75 + .3 * lb / f.lb[1])), hold: RODS[rod].hold });
/** One moment of it. Reeling (on) brings the fish in and tightens the line; letting go loosens it. Tells how it ended: in, snapped, or off the hook. */
export function reel(q: Fight, on: boolean, dt: number): '' | 'in' | 'snap' | 'off' {
  q.time += dt; const s = Math.max(0, q.pull * (.55 + .4 * Math.sin(q.time * 1.9) + .2 * Math.sin(q.time * 4.7 + 1)));
  if (on) { q.t += (.05 + s * .85) * q.hold * dt; q.d -= (.3 - .17 * q.pull) * dt; } else { q.t = Math.max(0, q.t - .6 * dt); q.d = Math.min(1, q.d + s * .05 * dt); }
  q.slack = q.t < .03 ? q.slack + dt : 0; return q.d <= 0 ? 'in' : q.t >= 1 ? 'snap' : q.slack > LOOSE ? 'off' : '';
}
