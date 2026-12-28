/** What walls are made of where that is not their style's own material: a shop with wooden siding, a hall of concrete block, a brick house. Read by eye from street photos, see tools/pa/make_walls.py.
 *  Houses in wood have boards of their own height, measured from the photos where one shows them. Both travel with each wall's flag (Geo.set), in sixteens above the kinds of wall that backs.ts and
 *  motels.ts number: materials first, then from BOARD the siding of a house. */
import { REGION } from '../../core/region';
import { LAYERS, layer, STYLES } from '../../world/spec';
import { hash, type BData } from '../../world/types';

export const STEP = 16, BOARD = 20, UPRIGHT = 1, SMOOTH = 2;
/** Siding for houses in no photo, drawn in the shares measured on 331 houses: stucco, upright boards, and boards and shakes from 6 to 35 cm. */
export const SIDINGS = [2, 2, 1, 1, 6, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 26, 28, 30, 35];
/** The siding of a house, or of another building whose boards were read off a photo (`sd`), 0 for the rest. */
export const siding = (b: BData, uw = REGION.uw) => uw || b.mt ? 0 : b.sd ?? (b.s === 'house' ? SIDINGS[Math.floor(hash(b.i, 83) * SIDINGS.length)] : 0);
/** What to add to a wall's flag. */
export const clad = (b: BData, uw = REGION.uw) => { const k = b.mt ? LAYERS.indexOf(b.mt as typeof LAYERS[number]) : -1, s = siding(b, uw); return k >= 0 ? STEP * (k + 1) : s ? STEP * (BOARD + s) : 0; };
/** The same for a wall whose windows are known one by one: the building's own siding and nothing else on it. */
export const ownWall = (b: BData) => clad(b) || STEP * (STYLES[b.s].layer + 1);
const ON = !REGION.uw, SIDE = layer('siding');
/** For the wall shader: takes the material over, and gives siding the white window frames such buildings have. `brd` is a house's siding. */
export const CLAD = ON ? `if(brd>.5){lay=brd==${SMOOTH}.?${layer('stucco')}:${SIDE};if(plainW&&lay==${SIDE})texAmt=1.;}else if(vMt>.5){lay=int(vMt-.5);if(plainW)texAmt=1.;if(lay==${SIDE}&&st<.5){frame=vec3(.78);trim=vec3(.62,.6,.55);}}` : '';
/** Before the shader's branches. */
export const CLAD_KIND = ON ? `float brd=max(0.,vMt-${BOARD}.);` : '';
/** Once `tuv` is set: the picture of siding has 13 boards to its 2.4 m, stretched here to the height the house's boards have. The shadow under each board is drawn as well, since the picture's own is
 *  faint, and two in five houses with boards of 17 cm or more have shakes, with upright joints. */
export const CLAD_BOARDS = ON ? `if(brd>.5&&brd!=${SMOOTH}.&&lay==${SIDE}){float bh=brd<1.5?.2+.1*h21(vec2(vA.w*57.,2.)):brd*.01;vec2 q=brd<1.5?vU.yx:vU;tuv=vec2(q.x/2.4,q.y*.1846/bh/2.4);
 float pb=max(fwidth(q.y),.001),fd=1.-smoothstep(.12,.45,pb/bh),up=bh-fract(q.y/bh)*bh,sh=(brd<1.5?.3:.42)*(1.-smoothstep(.007,.007+pb*1.5,up));
 if(brd>16.5&&h21(vec2(vA.w*19.,7.))<.4){float rw=floor(q.y/bh),jx=q.x/.21+h21(vec2(rw,vA.w*31.))*9.,pj=max(fwidth(q.x),.001);sh=max(sh,.2*step(.3,h21(vec2(floor(jx+.5),rw)))*(1.-smoothstep(.002,.002+pj*1.2,abs(fract(jx+.5)-.5)*.21)));}
 base*=1.-sh*fd*texAmt;}` : '';
/** Upstream draws the laps of siding itself; not on a house whose boards are drawn above. */
export const CLAD_OWN = ON ? '&&brd<.5' : '';
/** For the bumps of upright boards. */
export const CLAD_BUMP = ON ? `if(brd>.5&&brd<1.5&&lay==${SIDE})nn.xy=nn.yx;` : '';
