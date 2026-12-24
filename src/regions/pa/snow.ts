/** Snow in Port Angeles: when it falls, how it settles, and what it looks like.
 *  It snows when the weather station says so (live.ts), and all day on Christmas Day by the clock in Port Angeles, whatever the station says and for everyone online alike.
 *  One number, U.uSnow (0 bare to 1 covered), whitens the ground, roofs, trees, grass and parked cars. The campus compiles none of this into its shaders.
 *  In the park's winter season the mountains are white above the snow line (events/calendar.ts) whatever falls in town: U.uSnow then goes by how high the camera is, and the far view, which shows all heights at once, by the height of the land. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { REGION, type Region } from '../../core/region';
import { realClock } from '../live';
import { SNOWLINE, soloMs } from './events/calendar';
import { snowAt } from './events/visit';
import { ROOFED, shelter } from './shelter';
import { localClock } from './transit';

/** Seconds of snowfall that cover bare ground, and seconds for it to melt away when it stops (rain is quicker). */
export const SETTLE = 240, MELT = 600;
export const isChristmas = (ms: number, tz: string) => localClock(ms, tz).ymd.endsWith('1225');
/** `&snow` in the address makes it snow for someone playing alone, to look at it on any other day. */
const ASKED = typeof location !== 'undefined' && new URLSearchParams(location.search).has('snow');
/** Whether it snows here no matter what the weather is. */
export const mustSnow = (r: Region, online: boolean, ms: number) => !!r.live && (isChristmas(ms, r.live.tz) || (!online && ASKED));
/** How much snow has already settled on such a day: it started at midnight, so someone arriving later finds it on the ground, and all players find the same. */
export function settled(r: Region, online: boolean, ms: number) { return !mustSnow(r, online, ms) ? 0 : !online && ASKED ? 1 : Math.min(1, realClock(ms, r.live!.tz).hour * 3600 / SETTLE / 2); }
/** The cover a moment later. fall and rain are 0 to 1; already is the least there can be. */
export function settle(cover: number, fall: number, rain: number, already: number, dt: number) {
  return Math.max(already, fall > .3 ? Math.min(1, cover + dt * fall / SETTLE) : Math.max(0, cover - dt * (1 + 3 * rain) / MELT));
}

// ---------------- what it does to surfaces
const ON = !!REGION.live, WHITE = 'vec3(.74,.79,.87)';
/** Snow on the aerial photographs: open land turns white, forest stays dark between white crowns. */
export const FAR_SNOW = ON ? `${ROOFED}uniform float uSnow,uHigh;float snowOn(vec3 ph){return uSnow*mix(.34,.9,smoothstep(.05,.2,dot(ph,vec3(.3,.5,.2))));}` : '';
/** far.ts, land: c is the photograph's colour. */
export const FAR_LAND = ON ? `float sU=max(uSnow,uHigh*smoothstep(${SNOWLINE.map(n => n.toFixed(1)).join()},w.y+(n(w.xz*.006)-.5)*320.));if(sU>.004){float far_=uSnow>.5?1.:0.,open_=mix(.34,.9,smoothstep(.05,.2,dot(ph,vec3(.3,.5,.2)))),lie=mix(open_*smoothstep(.56,.82,N.y+(n(w.xz*.02)-.5)*.22+(n(w.xz*.11)-.5)*.12),.08+.2*n(w.xz*.011)+.24*n(w.xz*.09)*(1.-smoothstep(5000.,12000.,d))+.12*smoothstep(5000.,12000.,d)+.18*smoothstep(1100.,1500.,w.y),wd);c=mix(c,vec3(.13,.135,.14)*(.6+.8*n(w.xz*.05)),sU*(1.-wd)*.85);c=mix(c,${WHITE},sU*mix(lie,mix(open_,.34,wd)*smoothstep(.45,.7,N.y),far_));}` : '';
/** The cover down in town, which is what the far view shows below the snow line. */
export const LOW: THREE.IUniform<number> = { value: 0 };
/** 1 while the mountains are in winter snow for this player, for the far view. */
export const HIGH: THREE.IUniform<number> = { value: 0 };
/** Winter snow on the ground at a height, for this moment. The sky asks every frame. */
export function highSnow(y: number) { if (!ON) return 0; const ms = G.net?.on ? G.net.now() : soloMs(); HIGH.value = snowAt(ms, 1e4); return snowAt(ms, y); }
/** far.ts, buildings: a is the roof's colour. */
export const FAR_ROOF = ON ? `a=mix(a,${WHITE},uSnow*.92*smoothstep(.45,.75,N.y));` : '';
/** materials.ts, ground: after the puddles. Lawns go white first; streets stay part bare, wet and dark where they are driven on, and paint still shows through. */
export const GROUND_SNOW = ON ? `float sk=0.;if(uSnow>.004){float dS=distance(vWP,cameraPosition),fS=smoothstep(150.,620.,dS),hard=(a.r+.45*a.g)/sum,big=fbm(vWP.xz*.16+31.),fine=mix(vn(vWP.xz*2.3),.5,smoothstep(30.,120.,dS));
 float th=mix((big*.6+fine*.4)*.95,1.1+(big-.5)*1.7+(fine-.5)*.22,hard);sk=smoothstep(0.,mix(.3,.6,hard),uSnow*1.3-th+.1*hard)*mix(1.,.88,hard)*(1.-.45*max(wl,yl)*hard);sk=mix(sk,snowOn(photo(vWP.xz)),fS);
 sk*=(1.-roofed(vWP.xz))*smoothstep(.45,.7,normalize(vWN).y)*smoothstep(1.3,2.2,vWP.y);c=mix(c,${WHITE}*(.86+.1*mic+.16*mac)*mix(.62,1.,ao),sk);r=mix(r,.82,sk);n.xy*=1.-.75*sk;}` : '';
/** materials.ts, buildings: whatever faces the sky. */
export const ROOF_SNOW = ON ? `if(uSnow>.004&&N.y>.4&&lay!=10){float sk=smoothstep(0.,.3,uSnow*1.3-(fbm(vWP.xz*.5)*.6+vn(vWP.xz*3.)*.4)*.95)*smoothstep(.4,.62,N.y);base=mix(base,${WHITE}*(.95+.08*vn(vWP.xz*.9)),sk);gRough=mix(gRough,.82,sk);gN=normalize(mix(gN,N,.7*sk));}` : '';
/** grass.ts: the tufts are half buried and frosted. */
export const TUFT_SNOW = ON ? `transformed.y*=1.-.5*uSnow;vG=mix(vG,${WHITE}*.9,uSnow*(.45+.4*step(.35,v)));` : '';
/** Dusts what faces the sky on any standard material. from and to: how steep it may be (1 is level). leaves: the gaps between leaves stay dark. Call it inside onBeforeCompile. */
export function dust(s: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }, snow: THREE.IUniform, most: number, from: number, to: number, leaves = false) {
  if (!ON) return; s.uniforms.uSnow = snow;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;').replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\nif(uSnow>.004)diffuseColor.rgb=mix(diffuseColor.rgb,${WHITE},uSnow*${most.toFixed(3)}*smoothstep(${from.toFixed(3)},${to.toFixed(3)},dot(normalize(vNormal),viewMatrix[1].xyz))${leaves ? '*(.3+.7*smoothstep(.02,.16,dot(diffuseColor.rgb,vec3(.33))))' : ''});`);
}

// ---------------- falling snow
const NEAR = 11000, FAR = 5000;
/** Flakes in a box that travels with the camera, and larger, sparser ones further out. All the motion is in the vertex shader, so it costs one draw call and nothing on the processor. */
export class Snowfall {
  mesh?: THREE.Points; private u = { t: { value: 0 }, c: { value: new THREE.Vector3() }, a: { value: 0 }, l: { value: 1 }, H: { value: 800 } };
  constructor(scene: THREE.Scene, time: THREE.IUniform) {
    if (!ON) return; const n = NEAR + FAR, p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); k[i] = i % 16 < 11 ? 1 : 3; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1)); this.u.t = time as { value: number };
    const m = this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `uniform float t,a,H;uniform vec3 c;attribute float k;varying float v;void main(){vec3 B=vec3(28.,15.,28.)*k,p=position*B;float s=fract(position.x*71.3+position.z*37.7);p.y-=t*(.95+.7*s)*sqrt(k);p.x+=t*.75+sin(t*.9+s*40.)*.3;p.z+=t*.3+cos(t*.7+s*63.)*.3;
vec3 q=mod(p-c,B)-B*.5;float d=length(q);vec4 e=viewMatrix*vec4(q+c,1.);gl_Position=projectionMatrix*e;float w=(.022+.026*s)*mix(1.,1.5,step(2.,k))*projectionMatrix[1][1]*H*.5/max(.1,-e.z);gl_PointSize=clamp(w,1.5,H*.03);v=min(1.,w/1.5)*smoothstep(.5,1.6,d)*(1.-smoothstep(.38,.5,max(abs(q.x),abs(q.z))/B.x))*a;}`,
      fragmentShader: 'uniform float l;varying float v;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.93,.96,1.)*l,v*(1.-smoothstep(.2,.5,r))*.92);}' }));
    const sz = new THREE.Vector2(); m.onBeforeRender = r => { this.u.H.value = r.getRenderTarget()?.height ?? r.getDrawingBufferSize(sz).y; }; m.frustumCulled = false; m.renderOrder = 20; m.visible = false; shelter(m, 'q+c'); scene.add(m);
  }
  update(fall: number, cam: THREE.Vector3, light: number, low: boolean) { const m = this.mesh; if (!m) return; m.visible = fall > .02; if (!m.visible) return; this.u.a.value = Math.min(1, fall * 1.5); this.u.c.value.copy(cam); this.u.l.value = light; m.geometry.setDrawRange(0, Math.ceil((NEAR + FAR) * fall * (low ? .5 : 1))); }
}
