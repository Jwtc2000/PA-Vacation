/** What shows behind the windows of houses from the street: a made-up room with painted walls, a floor, a picture, a sofa, bed or bookshelf and a lamp, and curtains at the glass.
 *  It is drawn by the wall's own shader from the window's number, so it costs no triangles. The rooms you can walk into are not these ones: nobody can compare them through the glass. */
import { REGION } from '../../../core/region';
import { SID } from '../../../world/spec';

/** homeRoom: p the place on the wall inside its bay, d the way the eye looks, bw and fh the bay's width and the storey's height, id the window's number. */
export const HOME_GLSL = REGION.uw ? '' : `
vec3 homeRoom(vec2 p,vec3 d,float bw,float fh,float id){
 vec3 o=vec3(p.x+bw*.5,p.y,0.),b=vec3(bw,fh,3.8);vec3 t=(step(0.,d)*b-o)/(d+vec3(1e-5));float k=min(t.x,min(t.y,t.z));vec3 q=o+d*k;
 float h=h21(vec2(id,3.7)),g=h21(vec2(id,9.1)),f=h21(vec2(id,5.3));
 vec3 wall=h<.2?vec3(.86,.82,.72):h<.4?vec3(.62,.72,.70):h<.6?vec3(.83,.69,.56):h<.8?vec3(.70,.74,.80):vec3(.78,.80,.68);
 vec3 c;
 if(k==t.z){c=wall;float x=q.x,y=q.y,a=bw*(.12+.3*g);
  if(y<.09)c=vec3(.9,.89,.85);
  vec2 e=abs(vec2(x-bw*(.75-.4*g),y-1.62))-vec2(.34,.24);float pic=max(e.x,e.y);if(pic<0.)c=pic>-.04?vec3(.32,.24,.17):mix(vec3(.55,.68,.74),vec3(.80,.62,.42),step(1.6,y+.1*sin(x*9.+id)));
  if(f<.4){if(x>a&&x<a+1.9&&y<.82)c=(y<.45||x<a+.2||x>a+1.7?vec3(.36,.44,.38):vec3(.44,.53,.46))*(.7+.6*g);}
  else if(f<.7){if(x>a&&x<a+1.5&&y<1.05)c=y>.55?vec3(.34,.25,.18):y>.4?vec3(.88,.86,.8):mix(vec3(.3,.42,.5),vec3(.55,.3,.28),step(.5,g));}
  else{if(x>a&&x<a+1.&&y<1.9){vec2 s=vec2(fract((x-a)*14.),fract(y/.38));c=s.y>.86||x<a+.05||x>a+.95?vec3(.36,.26,.17):mix(vec3(.6,.3,.25),mix(vec3(.25,.4,.5),vec3(.8,.72,.5),h21(vec2(floor((x-a)*14.),floor(y/.38)+id))),step(.3,h21(vec2(floor((x-a)*14.)+3.,floor(y/.38)))));}}
  float lx=bw*(.9-.75*g*step(.5,f)-.05);if(abs(x-lx)<.015&&y<1.25)c=vec3(.2);vec2 sh=abs(vec2(x-lx,y-1.4))-vec2(.17,.14);if(max(sh.x,sh.y)<0.)c=vec3(1.5,1.3,.95);
 }else if(k==t.x){c=wall*.82;if(q.y<.09)c=vec3(.8);}
 else if(d.y>0.){c=vec3(.9,.89,.86);float r=length(q.xz-vec2(bw*.5,1.9));if(r<.2)c=vec3(1.6,1.5,1.25);}
 else{c=mix(vec3(.45,.3,.18),vec3(.62,.47,.3),h)*(.85+.15*step(.5,fract(q.z*5.)));vec2 r=abs(q.xz-vec2(bw*.5,2.))-vec2(.9,.6);if(max(r.x,r.y)<0.&&g>.4)c=mix(vec3(.55,.25,.22),vec3(.25,.35,.5),f);}
 vec3 up=q-vec3(bw*.5,fh-.25,1.9);/* at night the lamp on the ceiling leaves the corners and the floor dimmer */
 return c*(1.-.12*q.z)*mix(1.,1.5/(1.+.3*dot(up,up)),uNight);}
`;
const HOMES = ['house', 'brick'].map(s => `sid==${SID.indexOf(s)}`).join('||');
/** The light in a home at night, in place of an office's `tone`, which was cold white in 4 windows of 10 and so bright that the warm ones paled too: a yellow lamp, in some houses a whiter one, each room as bright as it likes,
 *  and here and there only a television, which flickers. Everyone sees the same rooms lit. */
const HOME_LIGHT = `{float hl=h21(vec2(id,17.)),hw=h21(vec2(vA.w*19.,2.));vec3 glow=mix(vec3(1.,.61,.29),vec3(1.,.76,.50),step(.7,hw))*(.45+.5*hl);if(h21(vec2(id,23.))<.09)glow=vec3(.20,.33,.62)*(.55+.3*vn(vec2(uTime*2.3,id*50.)));tone=mix(tone,glow,uNight);}`;
/** In place of the plain room behind a home's window, and curtains at its sides. dayK is how much of an unlit room shows by day. */
export const HOME_ROOM = REGION.uw ? '' : `if((${HOMES})&&st<.5){r=homeRoom(q,vt,bw,fh,id*97.);dayK=.3;float cu=h21(vec2(id,31.));vec3 cl=cu<.25?vec3(.78,.74,.62):cu<.5?vec3(.5,.58,.68):vec3(.7,.45,.4);float side=step(w*.5-.19,abs(p.x))*step(cu,.75);r=mix(r,cl*(.7+.3*sin(p.x*95.)),side);r=mix(r,vec3(.7,.69,.64)*(.8+.2*step(.5,fract(q.y*14.))),blind*(1.-side));${HOME_LIGHT}}`;
export const HOME_DAY = REGION.uw ? '.05' : 'dayK';
