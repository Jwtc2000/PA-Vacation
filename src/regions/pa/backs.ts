/** The backs of Port Angeles shops: plain painted walls with a steel door, a few small windows, meters and pipes, and the painted murals of downtown.
 *  Which walls are backs is in the map data (BData.bk, from tools/pa/back_walls.py). Where the murals are and what they are about was seen in street photos;
 *  the pictures are our own, drawn in the building shader. The campus has none of this. */
import { REGION } from '../../core/region';
import type { Geo, V3 } from '../../world/geo';
import { layer, PLAIN, SIGN } from '../../world/spec';
import type { BData } from '../../world/types';
import { BOARD_AT } from './oldtown';

/** Value of Geo's flag for a back wall, and the style number of a mural (its seed is the scene). */
export const BACK = 2, MURAL = 93;
export interface Mural { /** Building and wall. */ b: number; w: number; /** 0 ferry, 1 sunflowers, 2 mountains at sunset, 3 sun rays, 4 spray-paint tags, 5 a slice of pizza with a door in it, 6 a river under mountains on brick. */ scene: number; /** Middle along the wall (0 to 1), width, height and foot in metres. */ at: number; width: number; tall: number; foot: number; /** On a wall with shop windows, beside them. */ front?: boolean }
/** Shops with a tall coloured band along the top of their walls, as street photos show: building, colour. */
export const FASCIA: Record<number, string> = REGION.uw ? {} : { 4037: '#b06a2a', 560: '#6f2b27' };
export const MURALS: Mural[] = REGION.uw ? [] : [
  { b: 72, w: 1, scene: 0, at: .5, width: 15.4, tall: 4.9, foot: 1.5 }, { b: 402, w: 2, scene: 1, at: .5, width: 14.4, tall: 4.6, foot: .1 },
  { b: 1318, w: 3, scene: 2, at: .55, width: 8.4, tall: 1.7, foot: 2.7 }, { b: 332, w: 3, scene: 3, at: .16, width: 4.2, tall: 3.8, foot: .3 },
  { b: 423, w: 4, scene: 4, at: .55, width: 5.2, tall: 1.5, foot: .5 }, { b: 327, w: 1, scene: 4, at: .3, width: 6.4, tall: 1.9, foot: .5 }, { b: 433, w: 3, scene: 4, at: .6, width: 5.6, tall: 1.7, foot: .4 },
  { b: 1276, w: 3, scene: 5, at: .7, width: 9.4, tall: 4.7, foot: 0 }, { b: 4037, w: 3, scene: 6, at: .77, width: 14, tall: 4.4, foot: 0, front: true },
];
export const isBack = (b: BData, i: number) => !!b.bk?.includes(i);
/** A wall that is dressed here: a back wall, or a front with a mural on part of it. */
/** The stretch of a wall its mural covers, in metres from the wall's start. */
export const muralSpan = (b: BData, i: number, L: number): [number, number] | undefined => { const m = MURALS.find(q => q.b === b.i && q.w === i); return m && [m.at * L - m.width / 2 - .3, m.at * L + m.width / 2 + .3]; };
export const dressed = (b: BData, i: number) => isBack(b, i) || MURALS.some(m => m.front && m.b === b.i && m.w === i);

const P = (l: Parameters<typeof layer>[0]) => PLAIN + layer(l), hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** What stands off a back wall, close up: a steel door with a lamp over it, a power meter with its pipe, a downspout, and a mural if the wall has one. */
export function dressBack(b: BData, i: number, g: Geo, ax: number, az: number, bx: number, bz: number, nx: number, nz: number, top: number, ground: (x: number, z: number) => number) {
  const L = Math.hypot(bx - ax, bz - az); if (L < 4) return; const ux = (bx - ax) / L, uz = (bz - az) / L, h = (k: number) => hash(b.i * 3.7 + i, k), box = (a: number, o: number, y: number, w: number, t: number, d: number) => g.box(ax + ux * a + nx * o, y, az + uz * a + nz * o, w, t, d, ux, uz, true);
  const art = MURALS.find(m => m.b === b.i && m.w === i), y = (a: number) => Math.min(ground(ax + ux * a + nx * .4, az + uz * a + nz * .4), ground(ax + ux * a + nx * 1.1, az + uz * a + nz * 1.1));
  if (art) {
    const W = Math.min(art.width, L - .3), m = Math.min(L - W / 2 - .1, Math.max(W / 2 + .1, art.at * L)), foot = y(m) + art.foot, H = Math.min(art.tall, top - .5 - foot), o = .05, [p, q] = [m - W / 2, m + W / 2]; if (H < .8) return;
    // from left to right for someone who faces the wall
    const flip = ux * nz - uz * nx < 0, [s, e] = flip ? [q, p] : [p, q]; g.set(MURAL, art.scene >= 4 ? wallOf(b.c) : [120, 120, 120], W, H, art.scene); g.wall(ax + ux * s + nx * o, az + uz * s + nz * o, ax + ux * e + nx * o, az + uz * e + nz * o, foot, foot + H, nx, nz, foot); if (art.scene !== 4) return;
  }
  const taken = (a: number, r: number) => !!art && Math.abs(a - art.at * L) < art.width / 2 + r;
  if (h(1) < .7) {
    const a = 1.2 + h(2) * (L - 2.4), f = y(a), c = ([[88, 94, 92], [112, 58, 44], [62, 78, 70], [150, 146, 136], [52, 62, 82]] as V3[])[h(3) * 5 | 0];
    if (top - f > 2.9 && !taken(a, .8)) { g.set(P('metal'), [c[0] * .72, c[1] * .72, c[2] * .72]); box(a, .03, f, 1.12, 2.2, .06); g.set(P('plaster'), c); box(a, .055, f + .04, .94, 2.08, .05); g.set(P('metal'), [176, 178, 178]); box(a + .36, .11, f + 1, .05, .14, .06); g.set(P('concrete'), [166, 163, 155]); box(a, .5, f - .25, 1.5, .33, 1); g.set(P('metal'), [54, 56, 58]); box(a, .12, f + 2.42, .3, .2, .2); g.set(SIGN, [255, 232, 190], 20, 20, BOARD_AT - 1); box(a, .14, f + 2.4, .22, .03, .14); }
  }
  if (h(4) < .55 && L > 6) { const a = .8 + h(5) * (L - 1.6), f = y(a); if (!taken(a, .5)) { g.set(P('metal'), [148, 152, 152]); box(a, .12, f + 1.05, .5, .78, .2); box(a + .42, .1, f + 1.2, .24, .34, .16); if (top - f > 2.4) box(a, .05, f + 1.8, .07, top - f - 1.7, .07); } }
  if (h(6) < .6) { const a = h(7) < .5 ? .22 : L - .22, f = y(a); if (!taken(a, .1)) { g.set(P('metal'), [118, 120, 118]); box(a, .07, f + .1, .1, top - f - .35, .1); } }
}
const wallOf = (c: string): V3 => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)) as V3;

/** GLSL for the building shader (src/world/materials.ts). `rear` is true on a back wall. First: no shop front. */
export const REAR = REGION.uw ? 'const bool rear=false;' : `bool rear=vF.y>1.5&&vF.y<2.5;if(rear)st=0.;
  if(rear&&vU.y>-.5){float rk=h21(vec2(vA.w*19.,L)),rp=max(fwidth(vU.x),fwidth(vU.y)),fine=1.-smoothstep(.02,.09,rp);
   if(rk<.6){float row=floor(vU.y/.2);vec2 c=vec2(fract(vU.x/.4+.5*mod(row,2.)),fract(vU.y/.2));base*=1.-.2*fine*(1.-smoothstep(.0,.03,min(min(c.x,1.-c.x)*.4,min(c.y,1.-c.y)*.2)-.004));base*=1.+.06*fine*(h21(vec2(floor(vU.x/.4+.5*mod(row,2.)),row))-.5);texAmt*=.5;}
   if(rk>.35&&rk<.75)base=mix(base,base*vec3(.52,.46,.42),1.-smoothstep(-.02,.02,vU.y-1.7-1.2*fract(rk*17.)));
   base*=1.-.34*smoothstep(.5,.92,vn(vec2(vU.x*2.3+rk*50.,vU.y*.13)))*smoothstep(-.5,3.,vU.y);
   vec2 pc=vec2(vU.x,vU.y)/vec2(4.2,2.4),pf=(fract(pc)-.5)*vec2(4.2,2.4);float ph=h21(floor(pc)+vA.w*31.);if(ph>.84&&vU.y<2.4)base=mix(base,base*(.8+.5*fract(ph*41.)),step(abs(pf.x),.7+fract(ph*13.))*step(abs(pf.y),.6));}`;
/** After the size of the window is set: small ones here and there. */
export const REAR_WINDOW = REGION.uw ? '' : `if(rear){float rb=h21(vec2(bi*1.7+vA.w*71.,fi*3.1+L));if(fi<.5){w=rb<.24?.95:0.;sill=2.;h=.6;b.x=2.;b.y=1.;}else{w=rb<.55?1.1:0.;sill=1.;h=1.4;b.x=1.;b.y=2.;}h=min(h,fh-sill-.3);}`;
/** The pictures. q: metres from the lower left corner; s: size of the wall in metres; c: the wall's own colour. */
export const MURAL_GLSL = REGION.uw ? '' : /* glsl */`
float ell(vec2 p,vec2 r){return length(p/r)-1.;}
float ridge(float x,float s){return vn(vec2(x*1.7+s,s))*.6+vn(vec2(x*5.1,s+3.))*.28+vn(vec2(x*14.,s+9.))*.12;}
vec3 mural(vec2 q,vec2 s,float id,vec3 wall,float px){
 vec2 p=vec2(q.x-s.x*.5,q.y)/s.y;float A=s.x/s.y*.5,aa=max(px/s.y,.002);vec3 c=wall;
 #define ON(d) (1.-smoothstep(-aa,aa,(d)))
 if(id<.5){ // a silver streamlined ferry on the strait, under the mountains
  c=mix(vec3(.62,.77,.86),vec3(.30,.50,.72),smoothstep(.5,1.,p.y));c=mix(c,vec3(.93,.94,.93),.45*smoothstep(.52,.8,fbm(vec2(p.x*2.,p.y*7.))));
  float r=.60+.36*ridge(p.x*1.9,4.),sn=smoothstep(-.02,.02,p.y-.70+.10*(vn(p*vec2(26.,11.))-.5)-.05*sin(p.x*31.+p.y*24.));c=mix(c,mix(vec3(.30,.40,.56)*(.85+.3*vn(p*vec2(30.,12.))),vec3(.92,.94,.97),sn),ON(p.y-r));
  c=mix(c,vec3(.22,.36,.36),ON(p.y-.55-.09*ridge(p.x*1.1,21.)));c=mix(c,vec3(.14,.27,.22),ON(p.y-.50-.05*ridge(p.x*2.2,33.)));
  float w=.5+.5*sin(p.y*150.+4.*vn(p*vec2(9.,30.)));if(p.y<.46)c=mix(vec3(.10,.27,.42),vec3(.32,.52,.64),w*.45*(1.-p.y*1.4)+.2*p.y);
  vec2 f=(p-vec2(-.12,.27))/1.22;float x=f.x/.95,top=.05+.27*sqrt(max(0.,1.-pow(abs(x),3.2)));float hull=max(abs(f.x)-.95,max(f.y-top,-f.y-.0));
  vec3 m=mix(vec3(.52,.55,.58),vec3(.86,.88,.89),smoothstep(0.,.26,f.y));m*=.93+.07*step(.12,fract(f.y*22.));m*=1.-.3*smoothstep(.55,1.,abs(x));
  for(int i=0;i<2;i++){float yy=.115+.085*float(i),n=floor(f.x/.085)+.5;float d=length(vec2(f.x-n*.085,f.y-yy))-.019;m=mix(m,vec3(.10,.14,.18),ON(d)*step(abs(n*.085),.82-.1*float(i)));}
  m=mix(m,vec3(.08,.10,.12),ON(f.y-.018));c=mix(c,m,ON(hull));
  vec2 h=f-vec2(.12,.335);float br=max(abs(h.x)-.24,abs(h.y)-.045)-.012;c=mix(c,mix(vec3(.84,.86,.87),vec3(.10,.14,.18),step(abs(h.y-.008),.018)*step(.18,fract(h.x*16.))),ON(br));c=mix(c,vec3(.72,.74,.76),ON(max(abs(f.x+.2)-.07,abs(f.y-.37)-.075)-.01));
  c=mix(c,vec3(.93,.96,.97),.85*ON(abs(p.y-.267-.012*vn(vec2(p.x*24.,2.)))-.012)*step(abs(f.x),1.04));
  float b=min(A-abs(p.x),min(p.y,1.-p.y));c=mix(c,vec3(.74,.67,.55)*(.85+.3*vn(q*3.)),1.-smoothstep(.045-aa,.045,b));c=mix(c,vec3(.30,.25,.20),ON(abs(b-.05)-.004));
 }else if(id<1.5){ // a garden of sunflowers
  c=mix(vec3(.66,.69,.55),vec3(.74,.76,.63),vn(q*.7));float g=.16+.12*vn(vec2(q.x*2.,1.))+.06*vn(vec2(q.x*13.,3.));c=mix(c,mix(vec3(.24,.36,.13),vec3(.46,.55,.22),vn(q*vec2(9.,2.))),ON(p.y-g));
  float n=floor(q.x/2.4);for(float k=-1.;k<=1.;k++){float i=n+k,r=h21(vec2(i,5.));vec2 o=vec2((i+.3+.4*r)*2.4,s.y*(.5+.3*h21(vec2(i,9.))));vec2 d=q-o;float st=abs(q.x-o.x-.12*sin(q.y*2.+i))-.045;c=mix(c,vec3(.28,.42,.16),step(q.y,o.y)*(1.-smoothstep(-px,px,st)));
   for(float e=-1.;e<=1.;e+=2.){vec2 l=q-vec2(o.x+e*.36,o.y*.52+e*.16);l=mat2(.86,e*-.5,e*.5,.86)*l;c=mix(c,vec3(.33,.48,.18),1.-smoothstep(-.1,.1,ell(l,vec2(.36,.16))));}
   float a=atan(d.y,d.x),l=length(d),R=.40+.22*abs(cos(a*7.));c=mix(c,mix(vec3(.93,.80,.36),vec3(.96,.90,.62),l*1.6),1.-smoothstep(-px,px,l-R*1.15));c=mix(c,vec3(.36,.22,.10)*(.8+.5*vn(d*30.)),1.-smoothstep(-px,px,l-.24));}
  vec2 w=vec2(q.x/.42,q.y/.3),i=floor(w);float r=h21(i+7.);if(q.y<s.y*.3&&r>.62){vec2 d=(fract(w)-.5)*vec2(.42,.3);c=mix(c,r>.88?vec3(.55,.32,.58):r>.78?vec3(.78,.30,.30):vec3(.95,.94,.88),1.-smoothstep(-px,px,length(d)-.05-.03*abs(cos(atan(d.y,d.x)*2.5))));}
 }else if(id<2.5){ // purple mountains at sunset, fading out at the edges
  float r=.42+.42*ridge(p.x*1.3,12.);vec3 k=mix(vec3(.98,.60,.26),vec3(.62,.20,.32),smoothstep(-.2,.9,p.x/A*.5+.5+.5*(vn(p*vec2(1.6,5.))-.5)));k=mix(k,vec3(1.,.80,.46),.5*smoothstep(.55,.85,vn(p*vec2(3.,13.))));
  k=mix(k,mix(vec3(.24,.16,.42),vec3(.70,.62,.88),smoothstep(.42,.62,vn(vec2(p.x*9.+p.y*8.,p.y*4.)))*smoothstep(-.4,-.02,p.y-r)),ON(p.y-r));float e=min(min(A-abs(p.x),1.-p.y),p.y)+.16*(vn(p*7.)-.5);c=mix(vec3(.86,.85,.82),k,smoothstep(.02,.12,e));
 }else if(id<3.5){ // black and white sun rays
  vec2 d=p-vec2(0.,.55);float a=atan(d.y,d.x),l=length(d),R=.34+.16*h21(vec2(floor(a/6.2832*28.),3.));c=vec3(.06);c=mix(c,vec3(.90,.89,.85),step(.5,fract(a/6.2832*28.))*step(l,R+.1)*step(.17,l));c=mix(c,vec3(.90,.89,.85),ON(l-.145));c=mix(c,vec3(.06),ON(abs(l-.115)-.008));
  float w=abs(d.y+.02-.04*sin(d.x*32.));c=mix(c,vec3(.06),step(l,.108)*ON(w-.012));c=mix(c,vec3(.06),step(l,.108)*step(.02,d.y)*ON(d.y-.03-.05*ridge(d.x*9.,2.)));
 }else if(id>4.5&&id<5.5){ // a slice of pizza as high as the wall: wooden boards, pepperoni, and the back door in it
  float l=mix(-.18*A,-.92*A,p.y),t=mix(1.02,.74,(p.x+.92*A)/(1.92*A)),d=max(l-p.x,p.y-t);vec3 k=mix(vec3(.80,.52,.22),vec3(.86,.60,.27),vn(vec2(p.x*3.,floor(p.y*22.))));k*=.86+.14*smoothstep(.0,.12,abs(fract(p.y*22.)-.5));
  for(float i=0.;i<5.;i++){vec2 m=i<.5?vec2(-.42*A,.80):i<1.5?vec2(.05*A,.78):i<2.5?vec2(.52*A,.70):i<3.5?vec2(-.02*A,.50):vec2(.78*A,.40);k=mix(k,vec3(.66,.12,.10),ON(length(p-m)-.065));}
  vec2 e=abs(p-vec2(.40*A,.235))-vec2(.115,.235);float dr=max(e.x,e.y);k=mix(k,vec3(.60,.62,.64),ON(dr));k=mix(k,vec3(.42,.44,.46),ON(abs(dr)-.008));k=mix(k,vec3(.2),ON(length(p-vec2(.40*A+.085,.23))-.012));c=mix(c,k,ON(d));
 }else if(id>5.5){ // brick, and across it a river coming down from zigzag mountains
  vec2 bq=vec2(q.x/.22+.5*step(.5,fract(q.y/.075*.5)),q.y/.075);c=mix(vec3(.44,.25,.20),vec3(.52,.30,.24),h21(floor(bq)));c=mix(c,vec3(.56,.50,.45),.4*clamp(step(.86,fract(bq.y))+step(.94,fract(bq.x)),0.,1.)*(1.-smoothstep(.01,.04,px)));
  float f=.30+.52*smoothstep(-1.,1.,p.x/A)+.05*sin(p.x*3.),d=p.y-f,z=.15+.24*abs(fract(p.x*2.4)-.5);
  c=mix(c,vec3(.74,.66,.45),ON(d-z)*ON(.05-d));c=mix(c,vec3(.50,.52,.52),ON(d-.06)*ON(-d-.0));c=mix(c,vec3(.90,.90,.86),ON(d)*ON(-.07-d));
  if(d<-.07&&d>-.34){vec3 w=mix(vec3(.24,.52,.68),vec3(.34,.62,.74),vn(p*vec2(5.,14.)));vec2 e=fract(vec2(p.x*1.1,(d+.07)*5.))-.5;w=mix(w,vec3(.93),ON(length(e*vec2(1.,.55))-.13)*step(.55,h21(floor(vec2(p.x*1.1,(d+.07)*5.)))));c=w;}
 }else{ // spray paint: fat round letters with a dark outline, and thin scrawls beside them
  float b=9.;for(float i=0.;i<4.;i++){float w=wall.r*40.+i*3.;vec2 o=vec2((i-1.5)*.42-.42,.5+.06*sin(w)),d=p-o;d=mat2(cos(.2*sin(w*2.)),-sin(.2*sin(w*2.)),sin(.2*sin(w*2.)),cos(.2*sin(w*2.)))*d;vec2 k=abs(d)-vec2(.10,.21);float l=length(max(k,0.))+min(max(k.x,k.y),0.)-.12-.03*sin(d.y*13.+w);
   float cut=length((d-vec2(.05*sin(w*3.),.10*sign(sin(w*5.))))*vec2(1.3,1.))-.055;l=max(l,-cut);float s2=length((d-vec2(.17*sign(cos(w*4.)),-.10))*vec2(.8,1.2))-.05;l=max(l,-s2);b=min(b,l);}
  vec3 F=mix(vec3(.80,.78,.20),vec3(.16,.55,.62),smoothstep(.25,.8,p.y+.2*sin(p.x*5.)));c=mix(c,vec3(.12,.30,.50),.85*(1.-smoothstep(.05-aa,.05+aa,b)));c=mix(c,vec3(.05),ON(b-.018));c=mix(c,F,ON(b+.014));c=mix(c,vec3(.95),ON(abs(b+.045)-.005)*step(.5,p.y)*step(.6,vn(p*8.)));
  vec2 t=p-vec2(1.02,.55);if(abs(t.x)<.5){float y=.13*sin(t.x*21.)+.07*sin(t.x*47.+1.);c=mix(c,vec3(.07),ON(abs(t.y-y)*.45-.012)*step(abs(t.x),.42));}
 }
 return c*(.93+.12*vn(q*5.));}`;
