/** Walls of another material than their style's own: a shop with wooden siding, a hall of concrete block. Read by eye from street photos, see tools/pa/make_walls.py.
 *  The material travels with each wall's flag (Geo.set), in sixteens above the kinds of wall that backs.ts and motels.ts number. */
import { REGION } from '../../core/region';
import { LAYERS, layer } from '../../world/spec';
import type { BData } from '../../world/types';

export const STEP = 16;
/** What to add to a wall's flag. */
export const clad = (b: BData) => { const k = b.mt ? LAYERS.indexOf(b.mt as typeof LAYERS[number]) : -1; return k < 0 ? 0 : STEP * (k + 1); };
/** For the wall shader: takes the material over, and gives siding the white window frames such buildings have. */
export const CLAD = REGION.uw ? '' : `if(vMt>.5){lay=int(vMt-.5);if(lay==${layer('siding')}&&st<.5){frame=vec3(.78);trim=vec3(.62,.6,.55);}}`;
