/** The walls of Port Angeles houses, as GLSL for the building shader in src/world/materials.ts. The map data has one kind of house, so all 8,300 had the same windows in the same rhythm.
 *  Here each house draws its own from its seed (vA.w): the kind of window, light or dark frames, casings, corner boards, and battens on upright boards; the siding itself comes with the house (walls.ts). A few places along a wall
 *  have a small high window or none. The bays stay as they are and at least GAP stays free between windows, since front doors stand there (porch.ts). The campus keeps its own look. */
import { REGION } from '../../core/region';
import { layer } from '../../world/spec';

/** Metres of wall kept free between two windows. */
export const GAP = 1.5;
/** Kinds of window: width, sill, height, panes across, panes up. Double-hung, a pair of those, a slider, a tall single one, and small panes. */
export const KINDS = [[.95, .85, 1.45, 1, 2], [1.7, .85, 1.4, 2, 2], [1.55, 1.15, 1.05, 2, 1], [1.7, .75, 1.45, 1, 1], [1.15, .95, 1.35, 2, 2]];
const ON = !REGION.uw, f = (n: number) => n.toFixed(2);
/** After the window size `w`, `sill`, `h` and the panes `b.xy` are set, before they are used: `bw` is the bay's width, `bi` and `fi` its place, `L` the wall, `fh` the storey. */
export const HOUSE_WINDOW = ON ? `if(sid==0){float hk=floor(h21(vec2(vA.w*61.,3.))*${KINDS.length}.),hb=h21(vec2(bi*3.1+vA.w*47.,fi*5.3+L));
 ${KINDS.map(([w, s, h, x, y], i) => `${i ? 'else ' : ''}if(hk<${i}.5){w=${f(w)};sill=${f(s)};h=${f(h)};b.x=${x}.;b.y=${y}.;}`).join('')}
 if(hb<.13){w=.6;sill=1.45;h=.6;b.x=1.;b.y=1.;}else if(hb>.9&&nb>2.5)w=0.;
 h=min(h,fh-sill-.35);w=min(w,bw-${f(GAP)});frame=mix(frame,vec3(.045,.04,.036),step(.74,h21(vec2(vA.w*29.,5.))));}` : '';
/** Before the glass: `d` is the distance to the window's edge, `inw` how much of the pixel is window, `px` its size. */
export const HOUSE_WALL = ON ? `if(sid==0){float hw=h21(vec2(vA.w*83.,11.)),fine=1.-smoothstep(.06,.2,px);if(brd>.5&&brd<1.5&&hw<.35&&inw<.5){float bt=abs(fract(vU.x/.42)-.5)*.42;base*=1.+fine*(.1*(1.-smoothstep(.022,.022+aa,bt))-.3*(1.-smoothstep(.012,.012+aa,abs(bt-.032))));lay=${layer('stucco')};texAmt*=.5;}
 vec3 tc=hw<.7?vec3(.78,.76,.70):hw<.88?base*.55:vec3(.09,.08,.07);float cw=hw<.88?.1:.07,cs=w<.1?0.:(1.-smoothstep(cw-aa,cw,d))+step(abs(p.x),w*.5+.16)*step(sill-.13,p.y)*step(p.y,sill);
 if(hw<.7&&lay==${layer('siding')})cs+=1.-smoothstep(.12,.12+aa,min(vU.x,L-vU.x));cs=min(cs,1.)*(1.-inw);base=mix(base,tc,cs);texAmt*=1.-.8*cs;}` : '';
