/** Bare rock where the country round Hurricane Ridge is too steep for soil: the banks cut for the road, and the cliffs. The map has no material for them, so the shader finds them by their slope.
 *  The texture (pa_rock, one more layer of the ground's stack) is laid on from the sides, or it would smear down the slope. It is a tan sandstone; only its light and dark are used, with the
 *  gray of the sandstone and slate up there. Beds lean one way, as the real ones do. GLSL for the ground nearby (src/world/materials.ts); it fades out before the far ground begins. */
import { REGION } from '../../core/region';
/** The rock's place among the ground's textures. */
export const ROCK_LAYER = 6;
export const CRAGS = REGION.uw ? '' : `/* how much rock shows: up is the ground's normal, d the distance */
float crag(vec3 w,float up,float d){if(up>.82)return 0.;float e=.10*(vn(w.xz*.31+w.y*.4)-.5)+.12*(vn(w.xz*.07)-.5);return (1.-smoothstep(.69,.735,up+e))*(1.-smoothstep(420.,800.,d));}
vec4 cragSide(vec2 p,float s,out vec2 nn){vec2 u=mat2(.96,.28,-.28,.96)*vec2(p.x,-p.y)/s,a=dFdx(u),b=dFdy(u);nn=textureGrad(uGN,vec3(u,${ROCK_LAYER}.),a,b).xy*2.-1.;return textureGrad(uG,vec3(u,${ROCK_LAYER}.),a,b);}
/* colour, and N bent by the rock's relief */
vec3 cragged(vec3 w,vec3 V,float k,inout vec3 N){vec2 m=abs(V.xz);m*=m;m/=m.x+m.y+1e-4;vec2 p,q,o;const vec3 L=vec3(.3,.5,.2);
float a=dot(cragSide(w.zy,7.,p).rgb,L)*m.x+dot(cragSide(w.xy,7.,q).rgb,L)*m.y,b=dot(cragSide(w.zy,31.,o).rgb,L)*m.x;b+=dot(cragSide(w.xy,31.,o).rgb,L)*m.y;
float l=clamp(a/.13,.25,2.)*mix(1.,clamp(b/.13,.4,1.7),.6);N=normalize(N+k*.9*(vec3(0.,p.y,p.x)*m.x+vec3(q.x,q.y,0.)*m.y));
return l*mix(vec3(.105,.104,.098),vec3(.135,.112,.082),smoothstep(.45,.8,vn(w.xz*.11+w.y*.2)));}
`;
