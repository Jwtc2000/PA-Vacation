/** What the ground and the houses are made of in Port Angeles: its own textures and tints, read by src/world/materials.ts.
 *  The textures come from tools/pa/fetch_surfaces.py. Only this region downloads them, and it does not download the campus ones they stand in for. */
import { REGION } from '../../core/region';
import { WASH } from './shore/beach';
import { lawn } from './seasons';
import { WEAR } from './wear';

/** Textures with a Port Angeles version (public/assets/tex/pa_*.webp): old grey street asphalt, poured concrete, asphalt-shingle-like roofs, lap siding, damp lawn, mossy forest floor and beach gravel; the walls of brick, stone, concrete, stucco and sheet metal, tar and gravel roofs, canvas awnings, planks, brick paving, mud and bark. */
const OWN = ['asphalt', 'g_concrete', 'shingle', 'siding', 'grass', 'soil', 'gravel', 'rock', 'brick', 'brickold', 'stone', 'concrete', 'stucco', 'metal', 'panel', 'gravelroof', 'carpet', 'plaster', 'planks', 'rubble', 'redsq', 'dirt', 'bark', 'bark2'];
export const texName = (n: string, uw = REGION.uw) => uw ? n === 'rubble' ? 'stone' : n : OWN.includes(n) ? 'pa_' + n : n; // field stone is Port Angeles's alone

/** How many metres one of them covers, where it is not what the original's covers. Rows of brick come out 7 to 8 cm high, as they are. */
export const OWN_TILE = { brick: 1.85, brickold: 1.6, stone: 2.2, concrete: 2.7, stucco: 2, metal: 3.4, panel: 2.6, gravelroof: 2.6, carpet: .5, plaster: 2.2, rubble: 3.4 };

/** Most streets here run 32 degrees off the map's axes (half of all street length), so the pavement joints do too. */
const GRID = 32 * Math.PI / 180, TURN = `mat2(${Math.cos(GRID).toFixed(4)},${(-Math.sin(GRID)).toFixed(4)},${Math.sin(GRID).toFixed(4)},${Math.cos(GRID).toFixed(4)})`;
/** Tints of the ground layers, as GLSL. They depend on each texture's own average colour. */
export interface Ground { asphalt: string; concrete: string; soil: string; gravel: string; turf: string; grass: string; /** Sports courts. */ court: string; /** More GLSL, after the layers are mixed: `c` is the colour, `a.g` the share of concrete, `p.b` a painted court. */ after: string }
const LAWN = lawn();
/** Trails (surfaces V and E in gen.worker.ts): chip seal gone brown, and packed earth. No other ground mixes pavement or gravel with a little turf. */
const TRAIL = 'float tb=smoothstep(.07,.15,b.r)*(1.-smoothstep(.3,.42,b.r))*smoothstep(.45,.65,a.r+b.g);if(tb>0.)c=mix(c,dot(c,vec3(.34,.4,.26))*mix(vec3(1.27,1.08,1.02),vec3(1.34,1.,.78)*.9,step(a.r,b.g))*(.86+.28*mic),tb);';
/** Beds with nothing tall in them (surfaces O, K, Z, F and f in gen.worker.ts): brown pine needles under the shore pines, red bark mulch in front of a building, crushed dark rock along the esplanade, the low red stonecrop across from it, and last year's brown leaves with moss on the banks of the Truck Route. Street photos show them. */
const BEDS = 'float sb=smoothstep(.3,.7,a.a),bq=a.b/max(a.a,.05),nb=sb*smoothstep(.1,.17,bq)*(1.-smoothstep(.27,.35,bq)),rb=sb*smoothstep(.36,.43,bq)*(1.-smoothstep(.52,.58,bq)),kb=sb*smoothstep(.58,.62,bq)*(1.-smoothstep(.73,.78,bq)),fb=sb*smoothstep(.78,.82,bq)*(1.-smoothstep(.91,.96,bq)),lb=sb*smoothstep(.91,.96,bq)*(1.-smoothstep(1.1,1.4,bq)),hq=b.r/max(a.a,.05),hb=sb*smoothstep(.13,.2,hq)*(1.-smoothstep(.36,.5,hq))*(1.-smoothstep(.03,.1,bq));if(nb+rb+kb+fb+lb+hb>0.){float f=.55+.6*vn(vWP.xz*9.)+.35*vn(vWP.xz*37.);c=mix(c,vec3(.135,.088,.052)*f,nb);c=mix(c,vec3(.125,.042,.028)*f,rb);c=mix(c,vec3(.052,.056,.062)*(.35+1.3*vn(vWP.xz*31.)),kb);c=mix(c,mix(vec3(.14,.075,.048),vec3(.16,.042,.042),smoothstep(.35,.95,vn(vWP.xz*.45)*.7+vn(vWP.xz*2.3)*.4))*f,fb);c=mix(c,mix(vec3(.056,.040,.029),vec3(.042,.053,.023),smoothstep(.56,.86,vn(vWP.xz*.4)*.65+vn(vWP.xz*1.9)*.4))*(.45+.7*vn(vWP.xz*7.)+.5*vn(vWP.xz*29.)),lb);c=mix(c,mix(vec3(.085,.078,.034),vec3(.052,.066,.022),smoothstep(.3,.75,vn(vWP.xz*.35)*.6+vn(vWP.xz*1.7)*.4))*(.5+.55*vn(vWP.xz*6.)+.5*vn(vWP.xz*31.)),hb);}';
const PA: Ground = {
  asphalt: 'vec3(.34)', concrete: 'vec3(.94,1.24,1.72)', soil: 'vec3(.23,.27,.20)', gravel: 'vec3(.66,.65,.80)', turf: 'vec3(.9,1.5,1.6)',
  grass: `mix(vec3(.80,.90,1.35),vec3(1.14,1.10,1.95),mac*.9)*${LAWN}`, court: 'vec3(.035,.10,.07)',
  // Sidewalks and plazas are poured slabs, 1.5 m square with a tooled joint. The joints fade before they get thinner than a pixel.
  after: TRAIL + BEDS + `if(a.g>.01&&p.b<.5){vec2 jp=${TURN}*vWP.xz/1.5;vec2 jd=(.5-abs(fract(jp)-.5))*1.5;float jw=max(length(gx.xy),length(gy.xy));float jl=1.-smoothstep(.006,.012+jw,min(jd.x,jd.y));c*=1.-a.g*.38*jl*(1.-smoothstep(.02,.12,jw));c*=1.+a.g*.09*(h21(floor(jp))-.5);}` + WEAR(TURN) + WASH,
};
export const ground = (campus: Ground, uw = REGION.uw): Ground => uw ? campus : PA;

/** Colour of the aerial photographs, as GLSL at the end of photo() in materials.ts: `c` is the photograph, `p` the place. The campus's own balance, made for its darker pictures, bleached the lawns and roofs of Port Angeles to sand.
 *  Its picture was also taken in a dry summer, so sun-burnt grass in and around town is turned back to green. The mountains keep the brighter balance; the two meet in the foothills. */
export const PHOTO_GRADE = REGION.uw ? 'float l=dot(c,vec3(.3,.5,.2));c=mix(vec3(l),c,1.12)*vec3(1.42,1.30,.98);return min(c,vec3(.86));'
  : `float l=dot(c,vec3(.3,.5,.2)),hill=smoothstep(4000.,9000.,p.y),dry=smoothstep(.04,.3,(c.r-c.b)/max(c.r,.01))*smoothstep(-.02,.1,(c.r-c.b*1.05)/max(c.r,.01))*(1.-hill);c=mix(vec3(l),c,1.12);c=mix(c,l*vec3(.74,1.06,.48)*${LAWN},dry*.8);return min(c*mix(vec3(.70,.74,.66),vec3(1.42,1.30,.98),hill),vec3(.86));`;
