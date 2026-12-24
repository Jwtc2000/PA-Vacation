/** The high meadows of Hurricane Ridge. The aerial photograph was taken after they had dried out, and brightened with the rest of the picture they looked like a sand desert. Here sun-burnt
 *  grass above the forest turns back into mountain meadow: green in the hollows, straw on the dry patches. Bare rock and snow are gray or white in the photograph, so they keep its colour.
 *  GLSL for the ground nearby (src/world/materials.ts) and far off (src/world/far.ts), so no line shows between them. */
import { REGION } from '../../core/region';
export const MEADOW = REGION.uw ? '' : `float mh(vec2 p){p=mod(p,289.);p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y);}
float dryGrass(vec3 c,float y){return smoothstep(.10,.32,(c.r-c.b)/max(c.r,.01))*smoothstep(.05,.2,dot(c,vec3(.3,.5,.2)))*smoothstep(650.,1050.,y);}
vec3 meadow(vec3 c,vec3 w){float l=dot(c,vec3(.3,.5,.2)),k=.55*mn(w.xz*.013)+.45*mn(w.xz*.071);return mix(c,l*mix(vec3(.37,.46,.20),vec3(.62,.57,.29),smoothstep(.3,.7,k)),dryGrass(c,w.y));}
`;
