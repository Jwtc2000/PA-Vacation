/** The Strait of Juan de Fuca and Port Angeles harbour: waves, sky reflections, shallows, foam and rain rings.
 *  The near sheet (src/world/sky.ts) and the distant sea (src/world/far.ts) share one shading function, so no edge shows between them.
 *  Methods, written anew here: a wave spectrum turned into a tiling slope map (Tessendorf, "Simulating Ocean Water"), copies of it scrolled over each other
 *  (as Water.js in three.js does, MIT), rough-sea reflectance (Bruneton, Neyret and Holzschuch 2010, "Real-time Realistic Ocean Lighting"),
 *  how wind roughens the sea (Cox and Munk 1954), and rings of drops in cells (Tatarchuk 2006, "Artist-Directable Real-Time Rain Rendering"). */
import * as THREE from 'three';
import type { Sky } from '../../world/sky';

/** Side of the slope map in texels, and the height of the sea's sheet. */
const N = 256, LEVEL = .9;
/** Shore map: metres per texel, and the depth and distance from land that a full channel stands for. */
export const SHORE = { cell: 4, deep: 8, out: 64 };

/** Inverse FFT in place, over n values from `o` in steps of `st`. */
function ifft(re: Float32Array, im: Float32Array, o: number, st: number, n: number) {
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const a = o + i * st, c = o + j * st; let t = re[a]; re[a] = re[c]; re[c] = t; t = im[a]; im[a] = im[c]; im[c] = t; } }
  for (let l = 2; l <= n; l <<= 1) for (let k = 0; k < l / 2; k++) {
    const w = 2 * Math.PI * k / l, c = Math.cos(w), s = Math.sin(w);
    for (let i = k; i < n; i += l) { const a = o + i * st, b = a + l / 2 * st, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; }
  }
}

/** One tile of wind waves: slope along x and z (red, green) and height (blue), each scaled so that a quarter of the range is its own spread. */
export function waves(n = N): Uint8Array<ArrayBuffer> {
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + .5) / 4294967296; }, gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
  const f = [0, 1, 2].map(() => [new Float32Array(n * n), new Float32Array(n * n)]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const kx = i < n / 2 ? i : i - n, kz = j < n / 2 ? j : j - n, k = Math.hypot(kx, kz), a = gauss(), b = gauss(); if (!k || k > n * .42) continue;
    const along = (kx * .94 + kz * .34) / k /* the wind comes in from the west */, amp = Math.exp(-6 / (k * k)) / (k * k) * (.25 + .75 * along * along), x = a * amp, y = b * amp, o = j * n + i;
    f[0][0][o] = -kx * y; f[0][1][o] = kx * x; f[1][0][o] = -kz * y; f[1][1][o] = kz * x; f[2][0][o] = x; f[2][1][o] = y;
  }
  const out = new Uint8Array(n * n * 4).fill(255);
  f.forEach(([re, im], c) => {
    for (let j = 0; j < n; j++) ifft(re, im, j * n, 1, n); for (let i = 0; i < n; i++) ifft(re, im, i, n, n);
    let v = 0; for (const q of re) v += q * q; const s = 64 / Math.sqrt(v / re.length); for (let i = 0; i < re.length; i++) out[i * 4 + c] = Math.max(0, Math.min(255, Math.round(127.5 + re[i] * s)));
  });
  return out;
}

/** Depth of the water and distance from land for a w by h grid of ground heights, as two bytes a cell. */
export function shoreMap(at: (i: number, j: number) => number, w: number, h: number, cell = SHORE.cell): Uint8Array<ArrayBuffer> {
  const d = new Float32Array(w * h), o = new Uint8Array(w * h * 2), D = cell * Math.SQRT2;
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { const y = LEVEL - at(i, j); o[k * 2] = Math.max(0, Math.min(255, y / SHORE.deep * 255)); d[k] = y > 0 ? 1e6 : 0; }
  const see = (k: number, q: number, s: number) => { if (d[q] + s < d[k]) d[k] = d[q] + s; };
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { if (i) see(k, k - 1, cell); if (j) { see(k, k - w, cell); if (i) see(k, k - w - 1, D); if (i < w - 1) see(k, k - w + 1, D); } }
  for (let j = h - 1, k = w * h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--, k--) { if (i < w - 1) see(k, k + 1, cell); if (j < h - 1) { see(k, k + w, cell); if (i < w - 1) see(k, k + w + 1, D); if (i) see(k, k + w - 1, D); } o[k * 2 + 1] = Math.min(255, d[k] / SHORE.out * 255); }
  return o;
}

/** Widens a mask of n by n cells by one cell each way. Each cell of the sea's mask is judged at its middle only, so a cell with a bank in the middle would cut a square hole in the water along the shore; the ground itself hides the water that is not wanted. */
export function grow(m: Uint8Array<ArrayBuffer>, n: number): Uint8Array<ArrayBuffer> {
  const o = m.slice(); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) if (m[k]) for (let b = Math.max(0, j - 1); b <= Math.min(n - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(n - 1, i + 1); a++) o[b * n + a] = m[k];
  return o;
}

/** Shared by every material that shows the sea, or the sky's colour in the distance. */
export const SEA = { seaW: { value: null as THREE.Texture | null }, seaS: { value: null as THREE.Texture | null }, seaB: { value: new THREE.Vector4(0, 0, 1, 1) }, seaE: { value: null as THREE.Texture | null }, seaL: { value: new THREE.Vector3(0, 1, 0) }, seaC: { value: new THREE.Color() }, /** Wind, rain, and night. */ seaX: { value: new THREE.Vector3(1, 0, 0) }, seaT: { value: 0 } };

/** Builds the two maps once the ground is known. */
export function initSea(g: { x0: number; z0: number; w: number; h: number; cell: number; hmin: number; hs: number }, d: Uint16Array) {
  const t = SEA.seaW.value = new THREE.DataTexture(waves(), N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  const k = Math.round(SHORE.cell / g.cell), w = Math.floor(g.w / k), h = Math.floor(g.h / k), s = SEA.seaS.value = new THREE.DataTexture(shoreMap((i, j) => g.hmin + g.hs * d[j * k * g.w + i * k], w, h), w, h, THREE.RGFormat); s.magFilter = s.minFilter = THREE.LinearFilter; s.unpackAlignment = 1; s.needsUpdate = true;
  SEA.seaB.value.set(g.x0, g.z0, w * SHORE.cell, h * SHORE.cell);
}

/** Follows the sky once a frame. */
export function seaSky(s: Sky, env: THREE.Texture | undefined, t: number) {
  SEA.seaT.value = t; SEA.seaE.value = env ?? null; const L = s.sun, c = s.cur; SEA.seaL.value.copy(L.position).sub(L.target.position).normalize(); SEA.seaC.value.copy(L.color).multiplyScalar(L.visible ? L.intensity : 0);
  SEA.seaX.value.set(Math.max(.4, .8 + .45 * c.rain - 90 * Math.max(0, c.fog - .002)), c.rain, s.night);
}

/** Rings spreading from drops: one drop to a cell, two layers, as a slope. Fades out with distance before the rings get smaller than a pixel. */
export const RINGS = /* glsl */`
float rgH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 ring1(vec2 p,float t){vec2 c=floor(p);float a=t+rgH(c)*7.,k=fract(a),q=floor(a);vec2 o=vec2(rgH(c+q*.37+3.),rgH(c+q*.71+9.))*.4+.3,d=fract(p)-o;float l=length(d),x=(l-k*.3)*34.;return d/(l+1e-3)*sin(x)*exp(-x*x*.12)*(1.-k)*(1.-k);}
vec2 rings(vec2 p,float t){return ring1(p*2.6,t*1.5)+ring1(p*3.7+5.3,t*1.8);}`;

/** The sky's light from a direction, read from the same blurred map that lights the streets. That map is made with half the colour; this puts it back.
 *  r is roughness, turned into a level of the map as three.js does (its last level is 5). */
const SKYLIGHT = /* glsl */`
uniform samplerCube seaE;uniform vec3 seaX;
vec3 skyAt(vec3 v,float r){vec3 q=textureLod(seaE,v,5.*r*(2.-r)).rgb/mix(vec3(1.05,1.,.92),vec3(1.),seaX.z);float l=dot(q,vec3(.25,.6,.15));return max(vec3(0.),l+(q-l)*1.7);}`;

/** The colour of the sea at w seen along V from d away. sh: depth and distance from land in metres. a: how much of the bottom it hides. */
const SHADE = /* glsl */`
uniform sampler2D seaW;uniform vec3 seaL,seaC;uniform float seaT;
${RINGS}
vec3 wv(vec2 p){return (texture2D(seaW,p).xyz-.5)*4.;}
vec3 seaAt(vec3 w,vec3 V,float d,vec2 sh,out float a){
 float open=smoothstep(0.,60.,sh.y),am=seaX.x*mix(.4,1.,open),foot=d*.0015/max(V.y,.012),lost=smoothstep(.2,9.,foot),t=seaT;vec2 p=w.xz;
 vec3 A=wv(p/38.+t*vec2(.021,.006)),B=wv(vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8)/13.7+t*vec2(.05,-.022)),C=wv(p.yx/173.+t*vec2(-.004,.006)),L=wv(p/5.3+t*vec2(.012,.02));/* L: lace in the foam */
 vec2 s=(A.xy*.075+vec2(B.x*.8+B.y*.6,B.y*.8-B.x*.6)*.055+C.yx*.035)*am;if(seaX.y>.02&&d<45.)s+=rings(p,t)*.22*seaX.y*(1.-smoothstep(12.,45.,d));
 float va=.0004+.021*am*am*lost,sv=sqrt(va);vec3 n=normalize(vec3(-s.x,1.,-s.y));
 float F=.02+.98*pow(1.-max(dot(n,V),0.),5.*exp(-2.69*sv))/(1.+22.7*pow(sv,1.5));vec3 R=reflect(-V,n);R.y=abs(R.y)+sv*.7;R=normalize(R);
 vec3 up=skyAt(vec3(0.,1.,0.),1.),c=skyAt(R,clamp(.1+sv*2.,0.,.5));
 vec3 h=normalize(V+seaL);vec2 q=h.xz/max(h.y,.05)+s;c+=min(seaC*exp(-dot(q,q)/(2.*va+.0012))/(6.2832*(va+.0006)*4.*max(V.y,.08)*pow(max(h.y,.2),4.))*step(0.,seaL.y),vec3(9.));
 float T=exp(-sh.x*.85/max(.45,V.y));vec3 b=mix(vec3(.030,.085,.075),vec3(.008,.034,.044),1.-exp(-sh.x*.45))*up*(1.+.22*clamp(A.z+C.z,-2.,2.)*(1.-lost));
 float nz=.5+.16*(B.z*.6+A.z*.5)+.2*L.z+.12*abs(L.x),wash=.5+.5*sin(t*.5+C.z*2.+p.x*.03),e=.8+2.6*wash,f=(1.-smoothstep(e*.4,e+1.2,sh.y))*smoothstep(.3,.62,nz);
 float r=fract(sh.y/11.+t*.055+C.z*.12);f=max(f,smoothstep(.0,.05,r)*(1.-smoothstep(.05,.22,r))*(1.-smoothstep(5.,20.,sh.y))*smoothstep(.5,.75,nz)*.8);
 f=max(f,smoothstep(1.8,2.6,A.z+B.z*.45+(am-1.)*3.)*smoothstep(.35,.65,nz)*open*.8*(1.-lost));
 f*=mix(.3,1.,exp(-L.z*L.z*2.2));a=1.-(1.-F)*T*(1.-f);c=c*F+b*(1.-F)*(1.-T);c=mix(c/max(a,.02),up*.62+seaC*max(seaL.y,0.)*.10,clamp(f/max(a,.02),0.,1.)*.9);return c;}`;

/** Still water inland (still.ts), seen along V from d away. kind: 0 a pond, dark and a little green, 1 a swimming pool, 2 a fountain's basin. lane: metres along and across the pool; way.z: 1 with lanes painted on the floor. */
export const STILL = SKYLIGHT + /* glsl */`
uniform sampler2D seaW;uniform vec3 seaL,seaC;uniform float seaT;
${RINGS}
vec3 wv(vec2 p){return (texture2D(seaW,p).xyz-.5)*4.;}
vec3 stillAt(vec3 w,vec3 V,float d,float kind,vec3 way,vec2 lane){
 float t=seaT,am=(kind>.5?.5:.7)*seaX.x*(1.-smoothstep(40.,220.,d)*.7);vec2 p=w.xz;vec2 s=(wv(p/7.+t*vec2(.02,.011)).xy*.022+wv(p.yx/2.3+t*vec2(-.03,.024)).yx*.016)*am;if(seaX.y>.02&&d<45.)s+=rings(p,t)*.22*seaX.y*(1.-smoothstep(12.,45.,d));
 vec3 n=normalize(vec3(-s.x,1.,-s.y));float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);R.y=abs(R.y)+.02;R=normalize(R);vec3 up=skyAt(vec3(0.,1.,0.),1.),c=skyAt(R,.06),L=up+seaC*max(seaL.y,0.)*.32;
 vec3 h=normalize(V+seaL);float g=max(dot(n,h),0.);c+=min(seaC*pow(g,900.)*30.*step(0.,seaL.y),vec3(6.));vec3 b;
 if(kind<.5){float k=.5+.5*wv(p/61.).z*.5;b=mix(vec3(.016,.024,.013),vec3(.030,.038,.017),clamp(k,0.,1.))*L;}
 else{vec3 r=refract(-V,n,.75);float D=kind>1.5?.35:1.4;vec2 o=r.xz/max(-r.y,.3)*D,q=lane+vec2(o.x*way.x+o.y*way.y,o.y*way.x-o.x*way.y),e=abs(fract(q/.6)-.5);float px=smoothstep(12.,3.,d);
  vec3 f=kind>1.5?vec3(.13,.14,.10):vec3(.50,.70,.74);f*=1.-.10*px*step(.47,max(e.x,e.y));if(way.z>.5){float l=abs(fract(q.y/2.1)-.5)*2.1;f=mix(f,vec3(.05,.12,.24),1.-smoothstep(.11,.15,l));}
  float u=wv(p/3.1+t*.03).z+wv(p.yx/2.3-t*.026).z,k=pow(max(0.,1.-abs(u)*.55),5.);f*=1.+.55*k*clamp(dot(seaC,vec3(.3)),0.,1.)*(1.-smoothstep(15.,60.,d));b=f*L*exp(-D*1.6*vec3(.42,.075,.045))*.62;}
 return c*F+b*(1.-F);}`;

/** For src/world/far.ts: haze takes the colour of the sky behind it, as light scattered into the view does. */
export const FAR_HAZE = `uniform vec3 haze,sunC,ambC,sun;uniform float hz,night,wet;${SKYLIGHT}
vec3 hazed(vec3 c,float d,float y){float k=1.-exp(-d*hz*exp(-max(y,0.)*.00028));vec3 v=w-cameraPosition;return mix(c,mix(haze*.8,skyAt(normalize(vec3(v.x,length(v.xz)*.05,v.z)),.2),.8),clamp(k,0.,.985));}`;
export const FAR_SEA = SHADE;

/** The sheet of sea around the camera. */
export function seaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...SEA, hz: { value: 1e-5 }, view: { value: 900 }, mask: { value: null } },
    vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 w;uniform float view,hz,fogDensity;uniform vec3 fogColor;uniform sampler2D mask,seaS;uniform vec4 seaB;${SKYLIGHT}${SHADE}
void main(){vec3 v=cameraPosition-w;if(length(v.xz)>view||texture2D(mask,w.xz/15000.+.5).r<.5)discard;float d=length(v),a;vec3 V=v/d;vec2 u=(w.xz-seaB.xy)/seaB.zw,sh=texture2D(seaS,u).rg*vec2(${SHORE.deep.toFixed(1)},${SHORE.out.toFixed(1)});
if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)sh=vec2(${SHORE.deep.toFixed(1)},${SHORE.out.toFixed(1)});
vec3 c=seaAt(w,V,d,sh,a);float far=smoothstep(view*.35,view*.95,d),x=d*fogDensity,k=mix(1.-exp(-x*x),1.-exp(-d*hz),far);c=mix(c,mix(fogColor,skyAt(normalize(vec3(-V.x,.05,-V.z)),.2),.8),k);gl_FragColor=vec4(c,mix(max(a,k),1.,far));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
  });
}
