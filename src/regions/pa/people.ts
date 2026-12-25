/** Everyone in Port Angeles, players included: bodies, faces, hair and clothes of this game's own in place of the campus people, for a town where it rains sideways.
 * The meshes and sheets are made by tools/pa/make_people.py and listed in pa_people.json. The body names (f0 to m2) are the ones the campus uses, so saved characters and every named role keep working and simply look like they live here. */
import { REGION } from '../../core/region';
import type { Look, Manifest } from '../../npc/chars';

/** Puts this region's bodies, outfits, skins, hair and headwear in place of the campus ones. */
export async function addPeople(m: Manifest) { if (!REGION.uw) Object.assign(m, await (await fetch('assets/chars/pa_people.json')).json() as Manifest); }

const SHIRT: [number, number, number, number] = [2, 2, 2, 2], LEGS: [number, number, number, number] = [0, 0, 1, 1];
/** Which colour dyes each sheet, for PB in chars.ts: the first one, or the second (trousers, and the jumper under the bibs). Sheets not listed keep their own colours. */
export const dyes: Record<string, [number, number, number, number]> = { pw_shell: SHIRT, pw_vest: SHIRT, pw_plaid: SHIRT, pw_hoodie: SHIRT, pw_cable: SHIRT, pw_nordic: SHIRT, pw_tee: SHIRT, pw_bibs: SHIRT, pw_coverall: SHIRT, pw_duck: SHIRT, pw_fleece: SHIRT, pw_knit: LEGS, pw_jeans: LEGS, pw_jeans2: LEGS, pw_hike: LEGS };

export const HATS = ['beanie', 'cap', 'bucket'], FACE = ['beard', 'moustache'], GLASSES = ['glasses', 'shades'];
/** Only what is drawn here counts: the campus has no such hats, and the duck hat and the mascot suit (wear 1 and 2) take their place. */
export const hatted = (l: Look) => !REGION.uw && !((l.wear ?? 0) & 3) && !!l.x?.some(k => HATS.includes(k));
/** A look with a body this map has: the campus has no older ones. */
export const atHome = (l: Look, m: Manifest): Look => m.shapes[l.shape] ? l : { ...l, shape: (l.shape?.[0] === 'm' ? 'm' : 'f') + '0' };
/** What the town's police wear in place of the campus uniform: the rain shell and a cap, both navy. */
export const officer: Partial<Look> = REGION.uw ? {} : { outfit: 2, x: ['cap'], hat: '#161f36' };
/** The things on a head to draw: what the look lists, and with a hat the part of the hair that shows under it. */
export function worn(l: Look, m: Manifest): string[] { const x = (l.wear ?? 0) & 3 ? (l.x ?? []).filter(k => !HATS.includes(k)) : l.x ?? []; if (!hatted(l) || l.hair < 0 || x.includes('under')) return x; const H = m.hair[l.shape]; return [...x, 'u_' + H[l.hair % H.length].name]; }

/** Colours made for these cloths: rain gear, wool, denim and duck canvas. */
export const CLOTH = ['#d9a01f', '#c4532b', '#a5322e', '#7c3b4f', '#2f5d8a', '#22384f', '#2b6f73', '#3f6b4a', '#6b7148', '#b7a27c', '#a87a45', '#d8d3c6', '#7d858b', '#34393d'];
export const LEGWEAR = ['#4a668c', '#2c3f5c', '#24282e', '#6e7478', '#8d7a58', '#5a4433', '#4c5a43', '#b8a88a'];
export const HATC = ['#c4532b', '#d9a01f', '#a5322e', '#22384f', '#2b6f73', '#2f4a3a', '#8a6a3c', '#d8d3c6', '#6e7478', '#22242a'];
const LIKES: Record<string, string[]> = { 'Rain Shell': ['#d9a01f', '#2b6f73', '#c4532b', '#22384f', '#3f6b4a'], 'Deckhand Bibs': ['#c4532b', '#d9a01f', '#3f6b4a'], 'Shop Coveralls': ['#22384f', '#6b7148', '#7d858b'], 'Flannel Shirt': ['#a5322e', '#3f6b4a', '#2f5d8a', '#b7a27c'], 'Cable Sweater': ['#d8d3c6', '#22384f', '#7c3b4f'], 'Work Jacket': ['#a87a45', '#6b7148', '#22384f', '#34393d'], 'Hi-Vis Vest': ['#22384f', '#34393d', '#a5322e'], 'Trail Shorts': ['#2b6f73', '#3f6b4a', '#c4532b', '#d9a01f', '#7c3b4f'] };
const named = (m: Manifest, shape: string, outfit: string) => Math.max(0, m.shapes[shape].findIndex(o => o.name === outfit));

const GREY = '#a9a9ac', WHITE = '#d3d1cc', PEPPER = '#6b6a6c', BLACK = '#3a2e29', BROWN = '#553a2a', LIGHT = '#74502f', SAND = '#8f6640', RED = '#a04c28';
/** One line per kind of local: body, outfit by name, hair by name ('' for none), what is worn, skin, hair colour. The first ones are on every quality setting. The crowd's picture sheet holds nine pieces, so a vest or shorts go with a hat or a beard, not both. */
type Kind = [shape: string, outfit: string, hair: string, x: string, skin: number, tint: string];
const LOCALS: Kind[] = [
  ['m2', 'Flannel Shirt', 'crew', 'cap beard', 0, GREY], ['f0', 'Rain Shell', 'waves', '', 0, SAND], ['m0', 'Puffer Vest', 'swept', 'beanie', 3, BROWN], ['f2', 'Cable Sweater', 'tidebob', '', 1, WHITE],
  ['m1', 'Deckhand Bibs', 'crew', 'beanie beard', 4, LIGHT], ['f1', 'Harbor Hoodie', 'puffs', '', 5, BLACK], ['m2', 'Rain Shell', 'crew', 'bucket moustache', 1, PEPPER], ['f0', 'Trail Shorts', 'long', 'beanie', 2, BLACK],
  ['m0', 'Work Jacket', 'swept', 'beard', 0, LIGHT], ['f2', 'Puffer Vest', 'shoulder', 'cap', 2, GREY],
  ['m1', 'Cable Sweater', 'rows', '', 1, BLACK], ['f1', 'Nordic Cardigan', 'fringe', 'glasses', 3, RED], ['m2', 'Hi-Vis Vest', 'crew', 'cap', 2, PEPPER], ['f2', 'Rain Shell', 'tidebob', 'bucket', 0, GREY],
  ['m0', 'Trail Shorts', 'sidepart', 'shades', 2, BLACK], ['f1', 'Work Jacket', 'plait', '', 4, BROWN],
];
/** The crowd's looks. */
export function paLooks(n: number, m: Manifest): Look[] {
  return LOCALS.slice(0, n).map(([shape, outfit, hair, x, skin, hairTint], i) => ({ shape, outfit: named(m, shape, outfit), hair: hair ? Math.max(0, m.hair[shape].findIndex(h => h.name === hair)) : -1, x: x ? x.split(' ') : undefined, hat: HATC[(i * 3 + 3) % HATC.length], skin, hairTint, h: 1 }));
}
/** A first look for a new player: dressed for the weather, in colours that suit the clothes. */
export function freshLook(m: Manifest, r: () => number = Math.random): Look {
  const pick = <T>(a: readonly T[]) => a[Math.min(a.length - 1, Math.floor(r() * a.length))], male = r() < .5, shape = (male ? 'm' : 'f') + pick([0, 0, 1, 1, 2]), outfit = Math.floor(r() * m.shapes[shape].length), name = m.shapes[shape][outfit].name, skin = Math.floor(r() * 6), old = shape[1] === '2', dark = [1, 2, 5].includes(skin), x: string[] = [];
  if (r() < .4) x.push(pick(HATS)); if (male && r() < .4) x.push(pick(FACE)); if (r() < .15) x.push('glasses');
  return { shape, outfit, hair: Math.floor(r() * (m.own?.[shape] ?? 1)), skin, tint: pick(LIKES[name] ?? CLOTH), pant: pick(LEGWEAR), hairTint: old ? pick([GREY, '#85858c', BROWN]) : pick(dark ? [BLACK, BROWN] : [BLACK, BROWN, LIGHT, SAND, '#cfa464', RED]), hat: pick(HATC), h: male ? 1 : .97, ...x.length ? { x } : {} };
}
