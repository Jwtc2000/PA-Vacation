/** Who walks around Port Angeles: older locals as well as young ones, in flannel, hoodies, sweaters and work clothes, some with beards, beanies and caps, in place of the campus crowd.
 * The bodies, clothes and hats are made by tools/pa/make_people.py and listed in pa_people.json. */
import { REGION } from '../../core/region';
import type { Look, Manifest } from '../../npc/chars';

/** Adds this region's bodies, outfits, skins and headwear to the shared list. New outfits go after the shared ones, so saved looks keep theirs. */
export async function addPeople(m: Manifest) {
  if (REGION.id !== 'pa') return; const P = await (await fetch('assets/chars/pa_people.json')).json() as Manifest;
  for (const s in P.shapes) m.shapes[s] = [...m.shapes[s] ?? [], ...P.shapes[s]]; Object.assign(m.hair, P.hair); Object.assign(m.skins, P.skins); m.extra = P.extra;
}

const GREY = '#a9a9ac', WHITE = '#d3d1cc', PEPPER = '#6b6a6c', BLACK = '#3a2e29', BROWN = '#553a2a', LIGHT = '#74502f', SAND = '#8f6640', HAT = ['#2f4a3a', '#1f2c40', '#5a2a26', '#3b3d42', '#8a6a3c', '#22242a'];
/** One line per kind of local: body, outfit by name, hair by name ('' for none), what is worn, skin, hair colour. The first ones are on every quality setting. */
type Kind = [shape: string, outfit: string, hair: string, x: string, skin: number, tint: string];
const LOCALS: Kind[] = [
  ['m2', 'Flannel Shirt', '', 'cap under beard', 0, GREY], ['f0', 'Harbor Hoodie', 'ponytail01', '', 0, SAND], ['m0', 'Harbor Hoodie', '', 'beanie under', 0, BROWN], ['f2', 'Cable Sweater', 'bob02', '', 1, WHITE],
  ['m1', 'Facilities', '', 'cap under beard', 4, LIGHT], ['f1', 'Flannel Shirt', 'long01', '', 3, BROWN], ['m2', 'Layered', 'short02', 'moustache', 1, PEPPER], ['f0', 'Easy Layers', '', 'beanie under', 2, BLACK],
  ['m0', 'Flannel Shirt', 'short04', 'beard', 3, LIGHT], ['f2', 'Easy Layers', 'ponytail01', '', 2, GREY],
  ['m1', 'Cable Sweater', 'afro01', '', 1, BLACK], ['f1', 'Harbor Hoodie', 'braid01', '', 5, BLACK], ['m2', 'Work Clothes', '', 'beanie under', 2, PEPPER], ['f2', 'Flannel Shirt', '', 'cap under', 0, GREY],
  ['m0', 'Plaid & Denim', 'short01', '', 2, BLACK], ['f0', 'Cable Sweater', 'long01', '', 1, BLACK],
];
/** The crowd's looks. The older men and women share outfit names with the young ones where both have them. */
export function paLooks(n: number, m: Manifest): Look[] {
  return LOCALS.slice(0, n).map(([shape, outfit, hair, x, skin, hairTint], i) => ({ shape, outfit: Math.max(0, m.shapes[shape].findIndex(o => o.name === outfit)), hair: hair ? Math.max(0, m.hair[shape].findIndex(h => h.name === hair)) : -1, x: x ? x.split(' ') : undefined, hat: HAT[i % HAT.length], skin, hairTint, h: 1 }));
}
