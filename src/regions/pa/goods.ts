/** What stands behind the panes of a named shop, by its trade: books in a bookstore, tables in a diner, chairs in a salon. The trade is read from the shop's own name; what lies where is made up.
 *  gen.worker.ts packs the trade, the pane and a number for the shop into one value (packed), and the building shader draws the room from it (GOODS). */
import { REGION } from '../../core/region';

export const TRADES = ['goods', 'books', 'clothes', 'counter', 'dining', 'flowers', 'tools', 'bikes', 'salon', 'office', 'shelves', 'pictures', 'laundry'] as const;
export type Trade = typeof TRADES[number];
/** First match wins, so the narrow words come before the wide ones. Checked against the plain names in pois.json, before the joke names go on. */
const WORDS: [RegExp, Trade][] = [
  [/laundromat|cleaners|laundry/, 'laundry'], [/bikes?\b|cycles?\b/, 'bikes'], [/flowers?\b|florist/, 'flowers'], [/books?\b|library/, 'books'], [/galler|studio|museum|photograph|\barts?\b|antique|craft/, 'pictures'],
  [/salon|barber|nails|\bspa\b|tattoo|grooming/, 'salon'], [/cloth|boutique|shoes|vintage|outfitters|fabric|thrift/, 'clothes'], [/bakery|espresso|coffee|cafe|bagel|donut|scoops|sweets|smoothie|bean there/, 'counter'],
  [/kitchen|diner|pizza|bbq|grill|bistro|trattoria|chicken|tavern|\bpub\b|\bbar\b|lounge|seafood|burger|taqueria|tacos|thai|\bpho\b|sushi|chips|subs|drive-in|wok|taproom|teriyaki|brewing|taco |optimal|mcclammy|mcdawgal|timmy|guac/, 'dining'],
  [/hardware|parts|automotive|motors|repair|transmission|tires?\b|body shop|car wash|lumber|\brv\b|supply|tools|collision|flooring|\bservice\b/, 'tools'], [/grocery|market|mart\b|pharmacy|cannabis|wholesale|fuel|gas\b|discount|department|wallgreens|shevron|^77$|arko/, 'shelves'],
  [/clinic|office|church|school|dental|realty|financial|insurance|care\b|wellness|counseling|bank|credit|center|travel|escrow|therapy|chiropractic|station|academy|police|emergency|hall\b|courthouse|living|lab\b|motel|hotel|\binn\b|lodge|law\b|massage|yoga|fitness|acupuncture|bonds|savings|rental|shipping|storage|sales\b|\bpool\b|marina|theater|lanes|services|forgot|probablysafe|print shop/, 'office'],
];
export const tradeOf = (name: string): number => { const n = name.toLowerCase(), hit = WORDS.find(([w]) => w.test(n)); return hit ? TRADES.indexOf(hit[1]) : 0; };
/** From this value on, the fourth number of a pane says what is behind it. pane: -1, 0 or 1 along the front; shop: any whole number. */
export const FIRST = 10;
export const packed = (trade: number, pane: number, shop: number) => FIRST + trade * 3 + pane + 1 + 64 * (shop % 97);
export const unpacked = (v: number) => { const k = (v - FIRST) % 64; return { trade: Math.floor(k / 3), pane: k % 3 - 1, shop: Math.floor((v - FIRST) / 64) }; };

interface Shop { b: number; x: number; z: number; t?: number }
/** The wall of building b from a to b, shared out between the named shops on it: from, to and trade of each part, in metres along it. Every shop has the windows nearest to its sign, so parts end where a bay of windows does. bays: how many the wall has. */
export function wallTrades(shops: Shop[], b: number, ax: number, az: number, bx: number, bz: number, bays: number): [number, number, number][] {
  const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L, w = L / Math.max(1, bays), at = shops.filter(s => s.b === b && s.t !== undefined).map(s => ({ u: (s.x - ax) * ux + (s.z - az) * uz, v: (s.z - az) * ux - (s.x - ax) * uz, t: s.t! })).filter(s => s.u > 0 && s.u < L && Math.abs(s.v) < 1).sort((p, q) => p.u - q.u);
  const out: [number, number, number][] = []; let from = 0;
  at.forEach((s, i) => { const n = at[i + 1], to = n ? Math.min(bays, Math.max(0, Math.round((s.u + n.u) / 2 / w))) * w : L, last = out.at(-1); if (to - from < .01) return; if (last && last[2] === s.t) last[1] = to; else out.push([from, to, s.t]); from = to; });
  return out.length ? out : [[0, L, 0]];
}

/** p: the place on the front in metres, from the middle of the shop and the floor. d: the way you look, into the room. px: how much of the front one pixel covers. */
export const GOODS = REGION.uw ? '' : /* glsl */`
float seg(vec2 p,vec2 a,vec2 b){vec2 e=b-a,q=p-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
float box2(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return step(max(q.x,q.y),0.);}
vec3 tradeRoom(int t,vec2 p,vec3 d,float id,float px){
 vec3 r=room(p,d,3.8,3.2,id)*vec3(1.,.95,.86);float z=max(d.z,.12),fine=1.-smoothstep(.02,.08,px),in3=0.;vec3 wood=mix(vec3(.30,.19,.11),vec3(.46,.34,.22),h21(vec2(id,2.)));
 #define AT(k) (p+d.xy*((k)/z))
 #define IN(q) step(abs((q).x),1.9)
 vec2 b,a;float c,h,x,o;
 if(t==1){b=AT(1.5);float row=floor(b.y/.36);c=floor(b.x/.05);h=h21(vec2(c+id*31.,row));x=fract(b.y/.36);in3=IN(b)*step(.2,b.y)*step(b.y,2.16);r=mix(r,mix(wares(.5)*.5,wares(h)*step(.1,fract(b.x/.05)),fine*step(x,.55+.3*fract(h*7.)))*.8,in3);r=mix(r,wood*.7,in3*step(.9,x));
  a=AT(.55);c=floor(a.x/.3);h=h21(vec2(c,id+5.));x=(fract(a.x/.3)-.5)*.3;r=mix(r,wood,IN(a)*step(a.y,.72));vec3 cv=wares(h);cv=mix(cv,vec3(.88,.85,.76),fine*step(abs(x),.06)*step(abs(a.y-.92),.018));r=mix(r,cv,IN(a)*box2(vec2(x,a.y),vec2(0.,.86),vec2(.09,.13))*step(.15,h));}
 else if(t==2){b=AT(1.8);c=floor(b.x/.1);h=h21(vec2(c,id));r=mix(r,wares(h)*(.7+.3*fine*step(.15,fract(b.x/.1))),IN(b)*step(b.y,1.62)*step(.75+.25*h,b.y)*step(.15,h21(vec2(floor(b.x/.8),id))));r=mix(r,vec3(.55),IN(b)*step(abs(b.y-1.66),.015));
  a=AT(.6);c=floor(a.x/1.16+.5);a.x-=c*1.16;h=h21(vec2(c,id+9.));if(c!=0.){vec3 top=wares(h),low=wares(fract(h*7.3));float y=a.y;float w=y>1.5?.07:y>1.38?.21:y>1.02?mix(.13,.19,(y-1.02)/.36):y>.5?mix(h>.5?.3:.17,.14,(y-.5)/.52):.02;
   r=mix(r,y>1.5||y<.5?vec3(.74,.70,.64):y>1.02?top:low,step(abs(a.x),w)*step(y,1.56)*step(.05,y));r=mix(r,vec3(.74,.70,.64),step(length((a-vec2(0.,1.67))*vec2(1.25,1.)),.12));r=mix(r,vec3(.3),step(abs(a.x),.17)*step(y,.05));}}
 else if(t==3){b=AT(2.4);r=mix(r,mix(vec3(.05,.055,.05),vec3(.75,.72,.62),fine*step(.55,fract(b.y*9.))*step(.35,h21(vec2(floor(b.x*14.),floor(b.y*9.))))*step(.12,fract(b.x/.9))),box2(b,vec2(0.,1.98),vec2(1.35,.3)));r=mix(r,vec3(.62,.64,.66)*(.7+.5*fract(b.y*3.)),box2(b,vec2(.7*(h21(vec2(id,4.))>.5?1.:-1.),1.28),vec2(.32,.2)));
  a=AT(1.);r=mix(r,wood,IN(a)*step(a.y,1.08));if(a.y>.55&&a.y<1.03&&abs(a.x)<1.75){float row=floor((a.y-.55)/.24);c=floor(a.x/.15);h=h21(vec2(c,row+id));vec2 q=vec2((fract(a.x/.15)-.5)*.15,mod(a.y-.55,.24)-.055);vec3 bun=mix(vec3(.62,.36,.14),h>.6?vec3(.85,.62,.60):vec3(.80,.60,.32),fract(h*5.));r=mix(vec3(.52,.47,.38),bun,step(length(q*vec2(1.,1.25)),.062)*step(.12,h));r=mix(r,vec3(.7),step(mod(a.y-.55,.24),.012));}
  r=mix(r,vec3(.72,.70,.66),step(length((a-vec2(1.1,1.18))*vec2(1.,.8)),.08));}
 else if(t==4){b=AT(2.8);c=floor(b.x/.11);h=h21(vec2(c,floor(b.y/.34)+id));r=mix(r,wares(h)*.7,fine*step(abs(b.x),1.4)*step(1.02,b.y)*step(b.y,2.04)*step(fract(b.y/.34),.35+.45*h)*step(abs(fract(b.x/.11)-.5),.32));
  a=AT(1.);c=floor(a.x/1.3);x=(fract(a.x/1.3)-.5)*1.3;h=h21(vec2(c,id));vec2 q=vec2(x,a.y);vec3 seat=wares(h21(vec2(id,6.)))*.75;float ax=abs(x);r=mix(r,seat,IN(a)*(step(abs(ax-.5),.035)*step(.42,a.y)*step(a.y,.96)+step(abs(ax-.38),.14)*step(abs(a.y-.45),.03)));r=mix(r,vec3(.16),IN(a)*step(abs(ax-.5),.015)*step(a.y,.42));
  r=mix(r,wood*1.2,IN(a)*(step(ax,.33)*step(abs(a.y-.75),.022)+step(ax,.03)*step(a.y,.74)));r=mix(r,vec3(.80,.16,.11),IN(a)*box2(q,vec2(.06,.85),vec2(.022,.08)));r=mix(r,vec3(.9,.88,.8),IN(a)*box2(q,vec2(-.07,.83),vec2(.035,.055)));}
 else if(t==5){for(int i=0;i<2;i++){float k=i==0?1.35:.6,base=i==0?.75:.0,s=i==0?.3:.36;a=AT(k);c=floor(a.x/s);h=h21(vec2(c+id,float(i)));x=(fract(a.x/s)-.5)*s;float y=a.y-base;r=mix(r,wood*.8,float(1-i)*IN(a)*step(a.y,base));r=mix(r,vec3(.42,.47,.48)*(.8+x*2.),IN(a)*step(abs(x),.1+.04*y)*step(0.,y)*step(y,.34));
   vec2 g=floor(vec2(x,y)/.075),f=(fract(vec2(x,y)/.075)-.5);float dome=step(length(vec2(x,y-.5)*vec2(1.15,.8)),.18),bl=h21(g+c*3.+id);vec3 leaf=vec3(.10,.24,.08)*(.7+.6*bl);vec3 pet=h<.2?vec3(.86,.22,.30):h<.4?vec3(.92,.74,.20):h<.6?vec3(.88,.84,.80):h<.8?vec3(.56,.30,.68):vec3(.93,.50,.28);r=mix(r,mix(leaf,pet,step(length(f),.42)*step(.35,bl)),IN(a)*dome*step(.33,y));}}
 else if(t==6){b=AT(1.7);r=mix(r,vec3(.58,.50,.38),IN(b)*step(.8,b.y)*step(b.y,2.25));vec2 g=floor(b/vec2(.26,.36)),f=(fract(b/vec2(.26,.36))-.5)*vec2(.26,.36);h=h21(g+id);float to=h<.35?max(step(abs(f.x),.013)*step(abs(f.y),.13),step(abs(f.x),.06)*step(abs(f.y-.11),.022)):h<.65?step(abs(length(f-vec2(0.,.04))-.05),.014)+step(abs(f.x),.014)*step(abs(f.y+.06),.07):step(abs(f.x),.07)*step(abs(f.y),.09);r=mix(r,h<.65?vec3(.13,.14,.15):wares(fract(h*9.)),min(to,1.)*IN(b)*step(.8,b.y)*step(b.y,2.25));
  a=AT(.7);c=floor(a.x/1.16+.5);x=a.x-c*1.16;h=h21(vec2(c,id+3.));if(c!=0.&&abs(a.x)<1.9){if(h>.5){for(int i=0;i<3;i++){float y=a.y-.12-float(i)*.23;r=mix(r,vec3(.035)+.03*step(.5,fract(x*24.)),step(abs(x),.32)*step(abs(y),.105));}}else{g=floor(vec2(x+.45,a.y)/vec2(.3,.27));r=mix(r,wares(h21(g+id+c))*(.75+.4*fine*step(.4,fract(a.y/.27))*step(fract(a.y/.27),.62)),step(abs(x),.45)*step(a.y,1.08-.27*step(.15,x)));}}}
 else if(t==7){for(int i=0;i<2;i++){float k=i==0?1.6:.7;a=AT(k);x=a.x+(i==0?.55:0.);c=floor(x/1.8+.5);x-=c*1.8;h=h21(vec2(c+id,float(i)));vec2 q=vec2(x,a.y);float wl=min(abs(length(q-vec2(-.5,.35))-.32),abs(length(q-vec2(.5,.35))-.32));r=mix(r,vec3(.03),IN(a)*step(wl,.022));
   float f=min(min(seg(q,vec2(-.5,.35),vec2(-.18,.85)),seg(q,vec2(-.5,.35),vec2(-.08,.33))),min(min(seg(q,vec2(-.08,.33),vec2(-.2,.92)),seg(q,vec2(-.08,.33),vec2(.36,.82))),min(seg(q,vec2(-.18,.84),vec2(.36,.86)),seg(q,vec2(.5,.35),vec2(.34,.98)))));r=mix(r,wares(h)*1.5+.05,IN(a)*step(f,.021));r=mix(r,vec3(.05),IN(a)*(box2(q,vec2(-.21,.95),vec2(.11,.022))+box2(q,vec2(.38,1.),vec2(.1,.018))));}}
 else if(t==8){b=AT(2.2);c=floor(b.x/1.05+.5);x=b.x-c*1.05;r=mix(r,vec3(.9,.86,.78),IN(b)*box2(vec2(x,b.y),vec2(0.,1.5),vec2(.36,.56)));r=mix(r,vec3(.40,.47,.50)+.18*step(.3,fract((x+b.y)*1.1)),IN(b)*box2(vec2(x,b.y),vec2(0.,1.5),vec2(.31,.51)));r=mix(r,wood,IN(b)*step(abs(b.y-.86),.04));r=mix(r,wares(h21(vec2(floor(b.x/.09),id))),fine*IN(b)*step(abs(b.y-.98),.08)*step(abs(fract(b.x/.09)-.5),.3)*step(.4,h21(vec2(floor(b.x/.09),id+2.))));
  a=AT(1.2);c=floor(a.x/1.05+.5);x=a.x-c*1.05;vec3 lea=wares(h21(vec2(id,8.)))*.45;r=mix(r,vec3(.6),IN(a)*(step(abs(x),.03)*step(a.y,.5)+step(abs(x),.22)*step(a.y,.035)));r=mix(r,lea,IN(a)*(box2(vec2(x,a.y),vec2(0.,.55),vec2(.27,.07))+box2(vec2(x,a.y),vec2(0.,.86),vec2(.21,.25))+box2(vec2(x,a.y),vec2(0.,1.19),vec2(.11,.06))));}
 else if(t==9){b=AT(2.2);c=floor(b.x/1.7+.5);x=b.x-c*1.7;h=h21(vec2(c,id));r=mix(r,wood*1.1,IN(b)*step(abs(x),.7)*step(b.y,.74)*step(.05,b.y));r=mix(r,vec3(.05,.06,.07),IN(b)*(box2(vec2(x,b.y),vec2(.2,1.03),vec2(.27,.17))+box2(vec2(x,b.y),vec2(.2,.8),vec2(.03,.07))));r=mix(r,vec3(.85,.84,.8),IN(b)*box2(vec2(x,b.y),vec2(-.4,.78),vec2(.14,.035)));
  a=AT(.5);x=a.x-(h21(vec2(id,12.))>.5?1.2:-1.2);r=mix(r,vec3(.72,.70,.66),step(abs(x),.12+.05*a.y)*step(a.y,.36));float an=atan(x,a.y-.4),ln=length(vec2(x,a.y-.4));r=mix(r,vec3(.09,.22,.09)*(1.+.5*sin(an*3.)),step(.34,a.y)*step(ln,.5+.32*abs(sin(an*5.+id)))*step(.25,abs(sin(an*8.+id)))*step(abs(an),1.5));
  a=AT(.06);h=2.45-1.*h21(vec2(id,14.));r=mix(r,vec3(.68,.66,.60)*(1.-.35*fine*step(.72,fract(a.y/.05))),step(h,a.y)*step(.3,h21(vec2(id,15.))));}
 else if(t==10){b=AT(1.1);float row=floor(b.y/.38);x=fract(b.y/.38);c=floor(b.x/.1);h=h21(vec2(floor(c/3.)+id*13.,row));in3=IN(b)*step(b.y,1.9)*step(.1,b.y);r=mix(r,vec3(.16,.15,.14),in3);r=mix(r,wares(h)*(1.05+.25*fract(h*17.)),in3*step(x,.45+.35*fract(h*5.))*mix(.8,step(abs(fract(b.x/.1)-.5),.42),fine));r=mix(r,vec3(.78,.76,.70),in3*step(.92,x));r=mix(r,vec3(.9,.8,.15),fine*in3*step(.93,x)*step(fract(b.x/.45),.2));}
 else if(t==11){b=AT(1.6);r=mix(r,vec3(.80,.78,.73)*(.82+.18*sin(b.x*4.)),IN(b)*step(.1,b.y)*step(b.y,2.7));c=floor(b.x/.92);x=(fract(b.x/.92)-.5)*.92;h=h21(vec2(c,id));vec2 s=vec2(.24+.12*h,.2+.2*fract(h*7.)),q=vec2(x,b.y-1.48);r=mix(r,vec3(.10,.08,.07),IN(b)*box2(q,vec2(0.),s+.035));
  if(max(abs(q.x)-s.x,abs(q.y)-s.y)<0.&&abs(b.x)<1.9){float hl=.06*sin(q.x*9.+h*40.)+.05*sin(q.x*23.+h*9.);r=q.y>hl+.04?mix(vec3(.75,.62,.48),vec3(.36,.52,.66),fract(h*3.)):q.y>hl-.08?wares(fract(h*5.))*.8:mix(vec3(.10,.26,.32),vec3(.18,.30,.14),step(.5,fract(h*11.)));}
  a=AT(.6);x=abs(a.x)-1.16;h=h21(vec2(sign(a.x),id+1.));r=mix(r,vec3(.88,.87,.84),step(abs(x),.17)*step(a.y,.92));r=mix(r,wares(h)*1.2,step(abs(x),.03+.09*sqrt(max(0.,sin(clamp((a.y-.92)/.42,0.,1.)*2.7))))*step(.92,a.y)*step(a.y,1.34));}
 else if(t==12){b=AT(1.5);float row=floor(b.y/.88);vec2 q=vec2((fract(b.x/.7)-.5)*.7,b.y-row*.88);h=length(q-vec2(0.,.42));in3=IN(b)*step(b.y,1.76)*step(0.,b.y);r=mix(r,vec3(.80,.82,.83)*step(abs(q.x),.335)*step(.015,q.y),in3);r=mix(r,vec3(.45,.48,.5),in3*step(h,.235));r=mix(r,mix(vec3(.05,.07,.09),wares(h21(vec2(floor(b.x/.7),row+id)))*.7,step(q.y,.36+.04*sin(q.x*30.))),in3*step(h,.19));r=mix(r,vec3(.12,.2,.3),in3*box2(q,vec2(.1,.78),vec2(.17,.04)));}
 // lamps
 a=AT(1.2);r+=vec3(1.,.82,.55)*.7*fine*(1.-smoothstep(.0,.07,length(vec2((fract(a.x/1.2)-.5)*1.2,a.y-2.28))));return r;}
`;
/** The room behind a pane that carries a trade, for the shader's glass surfaces: x and y on the pane, w its width. */
export const GOODS_PANE = (plain: string) => REGION.uw ? plain : `vec3 r;if(vA.w>${FIRST}.-.5){float k=vA.w-${FIRST}.,s=floor(k/64.+.001),m=floor(k-s*64.+.5);int t=int(floor(m/3.+.01));vec2 q=vec2(x-w*.5+(m-3.*float(t)-1.)*1.16,y);r=(t==0?shopWindow(q,vt,3.8,3.4,s,0.):tradeRoom(t,q,vt,s,max(fwidth(vU.x),fwidth(vU.y))))*1.6;}else{${plain.replace(/^vec3 r=/, 'r=')}}`;
