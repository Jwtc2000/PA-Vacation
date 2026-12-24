/** Which trick a button and a direction give. The names and points are in server/skate/tricks.js; these are only their ids. */
import type { Side, Stance, Way } from '../contracts';

type Ways = Record<Way, string>;
const FLIP: Ways = { '': 'kickflip', l: 'kickflip', r: 'heelflip', d: 'shuvit', u: 'impossible', dl: 'varial-kickflip', dr: 'varial-heelflip', ul: 'hardflip', ur: 'inward-heelflip' };
const TWICE: Record<string, string> = { kickflip: 'double-kickflip', heelflip: 'double-heelflip', shuvit: '360-shuvit', impossible: 'double-impossible', 'varial-kickflip': '360-flip', 'varial-heelflip': 'laser-flip', hardflip: '360-hardflip', 'inward-heelflip': '360-inward-heelflip' };
const THRICE: Record<string, string> = { kickflip: 'triple-kickflip', heelflip: 'triple-heelflip', shuvit: '540-shuvit', impossible: 'triple-impossible' };
/** Held down instead of tapped. */
export const PRESSURE: Record<string, string> = { kickflip: 'pressure-flip', heelflip: 'pressure-heelflip' };
export const flipFor = (w: Way) => FLIP[w];
/** The first trick after quick presses in a row. */
export const more = (first: string, taps: number) => taps >= 3 ? THRICE[first] ?? TWICE[first] ?? first : taps === 2 ? TWICE[first] ?? first : first;

const GRAB: Ways = { '': 'indy', r: 'indy', l: 'melon', u: 'nosegrab', d: 'tailgrab', ul: 'mute', ur: 'crail', dl: 'method', dr: 'stalefish' };
const GRAB_LOW: Partial<Ways> = { u: 'rocket', d: 'airwalk', l: 'japan', r: 'crossbone' };
export const grabFor = (w: Way, low: boolean) => low && GRAB_LOW[w] || GRAB[w];

/** rail is which side of the rider the rail is on: +1 right, -1 left. A push toward it puts the nose over, away from it the tail. */
export function grindFor(w: Way, rail: 1 | -1, other: boolean) {
  if (w === '') return other ? 'darkslide' : 'fifty'; if (w === 'u') return other ? 'nosebluntslide' : 'nosegrind'; if (w === 'd') return other ? 'bluntslide' : 'five-o';
  const over = (w.endsWith('r') ? 1 : -1) === rail; if (w === 'l' || w === 'r') return other ? over ? 'noseslide' : 'tailslide' : over ? 'boardslide' : 'lipslide';
  return w[0] === 'u' ? over ? 'crooked' : 'overcrook' : over ? 'feeble' : 'smith';
}
/** How far the board is turned from the rail, nose toward the far side positive. */
export const ANGLE: Record<string, number> = { boardslide: 1.57, lipslide: -1.57, noseslide: 1.57, tailslide: -1.57, bluntslide: -1.57, nosebluntslide: 1.57, darkslide: 1.57, crooked: .45, overcrook: -.45, feeble: .35, smith: -.35 };

const FLAT: Ways = { '': '', u: 'nose-manual', d: 'manual', l: 'one-foot', r: 'spacewalk', ul: 'pogo', ur: 'truckstand', dl: 'casper', dr: 'anti-casper' };
export const flatFor = (w: Way) => FLAT[w];
export const endOf = (t: string): 'nose' | 'tail' => ['nose-manual', 'anti-casper', 'pogo'].includes(t) ? 'nose' : 'tail';

const LIP: Ways = { '': 'axle-stall', u: 'nose-stall', d: 'tail-stall', l: 'board-stall', r: 'disaster', ul: 'nose-blunt-stall', ur: 'nose-blunt-stall', dl: 'blunt-stall', dr: 'blunt-stall' };
export const lipFor = (w: Way, hand: boolean) => hand ? 'handplant' : LIP[w];

/** Needs a full special meter: two buttons at once. */
export const SPECIAL = { flip: 'riptide-flip', grab: 'crab-grab', grind: 'log-roll', manual: 'crab-walk', lip: 'lighthouse', roll: 'ridge-runner' } as const;
/** Steps a flip or roll takes when the trick list does not say. */
export const STEPS: Record<string, number> = { shuvit: 40, 'front-roll': 84, 'back-roll': 84, 'riptide-flip': 96, 'ridge-runner': 96 };
export const stepsFor = (t: string) => STEPS[t] ?? (/^(double|360|laser)/.test(t) ? 62 : /^(triple|540)/.test(t) ? 80 : 46);

/** Every id the rider can send. */
export const ALL: readonly string[] = [...new Set([...Object.values(FLIP), ...Object.values(TWICE), ...Object.values(THRICE), ...Object.values(PRESSURE), ...Object.values(GRAB), ...Object.values(GRAB_LOW), 'fifty', 'five-o', 'nosegrind', ...Object.keys(ANGLE), ...Object.values(FLAT).filter(Boolean), ...Object.values(LIP), 'handplant', ...Object.values(SPECIAL),
  'ollie', 'nollie', 'wallride', 'wallplant', 'wall-push', 'wall-slap', 'revert', 'post-spin', 'palm-slide', 'spine-transfer', 'hip-transfer', 'bank-drop', 'front-roll', 'back-roll', 'steam'])];

/** Which side the rider's chest is on, +1 right: a regular rider goes left foot first and so faces right. */
export const chest = (s: Stance, goofy: boolean): 1 | -1 => (s === 'regular') !== goofy ? 1 : -1;
/** Front when the chest is toward the thing. where: the side of the rider it is on, +1 right. */
export const sideOf = (s: Stance, goofy: boolean, where: 1 | -1): Side => chest(s, goofy) === where ? 'front' : 'back';
export const other = (s: Stance): Stance => s === 'regular' ? 'switch' : 'regular';
