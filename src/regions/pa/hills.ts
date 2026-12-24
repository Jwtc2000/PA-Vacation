/** The Olympic foothills behind Port Angeles, as you see them from town: dark woods with their crowns showing, gullies, and snow that lies on open slopes but only dusts the trees and slides off cliffs.
 *  The aerial photograph was taken in summer from above, where the same woods are bright teal. Colours were matched by eye to street photos that look south. GLSL for the far view (src/world/far.ts). */
import { REGION } from '../../core/region';
const ON = !REGION.uw;
/** woody: how much of a place is forest, from the photograph's own colour. gully: tilts the ground's normal by folds the coarse height map leaves out. */
export const HILLS = ON ? `float woody(vec3 c){float l=dot(c,vec3(.3,.5,.2));return smoothstep(.12,.34,(c.g-c.r)/max(c.g,.004))*(1.-smoothstep(.09,.2,l));}
vec3 gully(vec3 N,vec2 p,float s){vec2 e=vec2(1.,0.);vec2 g=vec2(0.);float f=.0045,a=1.;for(int i=0;i<3;i++){vec2 q=p*f+float(i)*17.;float o=mn(q);g+=a*(vec2(mn(q+e*.35),mn(q+e.yx*.35))-o);f*=2.6;a*=.62;}return normalize(N-vec3(g.x,0.,g.y)*s);}
` : '';
/** After the photograph's colour c is known: N and c change. wd stays for the snow. d is the distance, y the height. */
export const HILL_WOODS = ON ? `float wd=woody(ph),up=smoothstep(60.,300.,y);N=gully(N,w.xz,up*1.5*smoothstep(1.,.93,N.y)*mix(.4,1.,smoothstep(1500.,6000.,d)));
 {float l=dot(c,vec3(.3,.5,.2)),px=d*.0012,cr=mix(.5,mn(w.xz*.085),1.-smoothstep(4.,12.,px))*.5+mix(.5,mn(w.xz*.021),1.-smoothstep(16.,48.,px))*.5;c=mix(c,mix(l,.04,.55)*vec3(.46,.68,.70)*(.3+1.1*cr),wd*mix(.55,1.,up));}` : '';
