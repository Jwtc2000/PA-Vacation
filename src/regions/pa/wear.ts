/** Age on the asphalt of Port Angeles, as GLSL for the ground shader (surfaces.ts puts it in): utility cuts filled with darker or paler asphalt, tar poured along cracks,
 *  and streets that differ in tone. Where they are is made up, from the place alone, so everyone sees the same. `q` is the place turned to the street grid. */
export const WEAR = (turn: string) => `if(a.r>.3){vec2 q=${turn}*vWP.xz;float pw=max(length(gx.xy),length(gy.xy)),old=vn(mod(q*.013,256.)),as=smoothstep(.55,.95,a.r);
 c*=mix(1.,.86+.3*old,as);
 if(pw<.5){float ed=1.-smoothstep(.05,.3,pw);
  for(int i=0;i<2;i++){vec2 z=i==0?vec2(23.,13.):vec2(9.,31.),k=floor(q/z)+float(i)*57.;k=mod(k,512.);float h=h21(k+.5);if(h<.34+.4*old){vec2 s=i==0?vec2(1.+4.5*h21(k+3.1),.45+.9*h21(k+5.7)):vec2(.4+.5*h21(k+3.1),2.+9.*h21(k+5.7)),o=(fract(q/z)-.5)*z-(vec2(h21(k+8.3),h21(k+9.9))-.5)*(z-2.*s-.4);
   float e=max(abs(o.x)-s.x,abs(o.y)-s.y),f=1.-smoothstep(-pw,.02+pw,e);c*=1.+as*(f*((h21(k+2.2)<.6?.58+.16*h21(k+1.4):1.3)-1.)-ed*.34*(1.-smoothstep(.03,.05+pw,abs(e))));}}
  if(pw<.16){float tar=0.;for(int i=0;i<2;i++){/* along the street, then across it */vec2 u=i==0?q:q.yx;float n=mod(u.y,512.),x=u.x+1.1*(vn(vec2(n*.31,3.+float(i)*9.))-.5)+.34*(vn(vec2(n*1.7,8.))-.5)+.09*(vn(vec2(n*7.,5.))-.5),g=i==0?6.5:8.5,k=floor(x/g),j=floor(u.y/21.);vec2 id=mod(vec2(k,j)+float(i)*131.,512.);
   if(h21(id+.7)<.34+.5*old){float m=abs((fract(x/g)-.15-.7*h21(id+4.3))*g),en=1.-2.*abs(fract(u.y/21.)-.5),wd=.026*smoothstep(0.,.25,en-.5*h21(id+6.1))*(.7+.6*vn(vec2(n*2.9,2.)));tar=max(tar,(1.-smoothstep(wd*.7,wd+.012+pw*.7,m))*step(.002,wd));}}
   c*=1.-.5*tar*(1.-smoothstep(.06,.16,pw))*as;}
 }}`;
