/** What the ground and the houses are made of in Port Angeles: its own textures and tints, read by src/world/materials.ts.
 *  The textures come from tools/pa/fetch_surfaces.py. Only this region downloads them, and it does not download the campus ones they stand in for. */
import { REGION } from '../../core/region';
import { WASH } from './shore/beach';

/** Textures with a Port Angeles version (public/assets/tex/pa_*.webp): old grey street asphalt, poured concrete, asphalt-shingle-like roofs, lap siding, damp lawn, mossy forest floor and beach gravel. */
const OWN = ['asphalt', 'g_concrete', 'shingle', 'siding', 'grass', 'soil', 'gravel'];
export const texName = (n: string, uw = REGION.uw) => !uw && OWN.includes(n) ? 'pa_' + n : n;

/** Most streets here run 32 degrees off the map's axes (half of all street length), so the pavement joints do too. */
const GRID = 32 * Math.PI / 180;
/** Tints of the ground layers, as GLSL. They depend on each texture's own average colour. */
export interface Ground { asphalt: string; concrete: string; soil: string; gravel: string; turf: string; grass: string; /** Sports courts. */ court: string; /** More GLSL, after the layers are mixed: `c` is the colour, `a.g` the share of concrete, `p.b` a painted court. */ after: string }
const PA: Ground = {
  asphalt: 'vec3(.27)', concrete: 'vec3(1.42,1.9,2.85)', soil: 'vec3(.23,.27,.20)', gravel: 'vec3(.66,.65,.80)', turf: 'vec3(.9,1.5,1.6)',
  grass: 'mix(vec3(.80,.90,1.35),vec3(1.14,1.10,1.95),mac*.9)', court: 'vec3(.035,.10,.07)',
  // Sidewalks and plazas are poured slabs, 1.5 m square with a tooled joint. The joints fade before they get thinner than a pixel.
  after: `if(a.g>.01&&p.b<.5){vec2 jp=mat2(${Math.cos(GRID).toFixed(4)},${(-Math.sin(GRID)).toFixed(4)},${Math.sin(GRID).toFixed(4)},${Math.cos(GRID).toFixed(4)})*vWP.xz/1.5;vec2 jd=(.5-abs(fract(jp)-.5))*1.5;float jw=max(length(gx.xy),length(gy.xy));float jl=1.-smoothstep(.006,.012+jw,min(jd.x,jd.y));c*=1.-a.g*.38*jl*(1.-smoothstep(.02,.12,jw));c*=1.+a.g*.09*(h21(floor(jp))-.5);}` + WASH,
};
export const ground = (campus: Ground, uw = REGION.uw): Ground => uw ? campus : PA;
