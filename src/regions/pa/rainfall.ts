/** Falling rain in Port Angeles: thin blurred streaks of many sizes, some of them far off, that lean into the way you move. The campus keeps its short upright lines. */
import * as THREE from 'three';
import { G } from '../../core/ctx';

/** Drops around the camera, and larger, sparser ones farther out. */
export const NEAR = 9000, FAR = 9000;
/** How long the eye sees a drop, in seconds: its streak is this long times its speed. And the breeze it falls in, metres per second to the east and the south. */
const BLUR = .034, WIND = [1.3, .5], /** The most speed that slants the rain. */ MOST = 26;
/** How many of the drops fall. fall is 0 to 1. */
export const drops = (fall: number, low: boolean) => Math.ceil((NEAR + FAR) * Math.min(1, fall) * (low ? .5 : 1));
/** The camera's speed for the slant, smoothed. from and to: places dt seconds apart. A jump (a door, the map) is not speed. */
export function drift(v: THREE.Vector3, from: THREE.Vector3, to: THREE.Vector3, dt: number) {
  const d = from.distanceTo(to); if (dt <= 0) return v; if (dt > .3 || d > 90 * dt) return v.set(0, 0, 0);
  const k = Math.min(1, dt * 8); v.x += ((to.x - from.x) / dt - v.x) * k; v.y += ((to.y - from.y) / dt - v.y) * k; v.z += ((to.z - from.z) / dt - v.z) * k; return v.clampLength(0, MOST);
}
/** One mesh, one draw call; all the motion is in the vertex shader. In the shader p + c is the drop's place, which shelter.ts asks for. Its uniforms a (how hard it rains), c (the camera) and l (light) are set in src/world/sky.ts. */
export function rainfall(time: THREE.IUniform): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const n = NEAR + FAR, o = new Float32Array(n * 4); for (let i = 0; i < n; i++) o.set([Math.random(), Math.random(), Math.random(), i % 2 ? 1 : 3], i * 4);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = 0;
  const u = { t: time, a: { value: 0 }, c: { value: new THREE.Vector3() }, l: { value: 1 }, H: { value: 800 }, cv: { value: new THREE.Vector3() } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `uniform float t,H;uniform vec3 c,cv;attribute vec4 o;varying float v;varying vec2 s;void main(){float k=o.w,z=fract(o.x*71.3+o.z*37.7);vec3 B=vec3(24.,14.,24.)*k,V=vec3(${WIND[0].toFixed(2)},-6.5-3.5*z,${WIND[1].toFixed(2)}),p=mod(o.xyz*B+V*t-c,B)-B*.5,T=(V-cv)*${BLUR.toFixed(3)};
vec4 h=viewMatrix*vec4(p+c,1.),e=viewMatrix*vec4(p+c-T,1.);s=position.xy;float d=length(p),px=-h.z*2./(projectionMatrix[1][1]*H),w=(.0022+.0026*z)*sqrt(k);v=0.;
if(h.z>-.3||e.z>-.3){gl_Position=vec4(2.,2.,2.,1.);}else{vec3 r=normalize(cross(e.xyz-h.xyz,h.xyz));vec4 b=mix(h,e,position.y);b.xyz+=r*position.x*max(w,px*.75);gl_Position=projectionMatrix*b;
v=sqrt(min(1.,w/(px*.75)))*smoothstep(.6,2.2,d)*(1.-smoothstep(.36,.5,max(abs(p.x),abs(p.z))/B.x));}}`,
    fragmentShader: 'uniform float a,l;varying float v;varying vec2 s;void main(){float x=1.-s.x*s.x;gl_FragColor=vec4(vec3(.74,.79,.84)*l,min(1.,a*1.4)*.42*v*x*smoothstep(0.,.25,s.y)*(1.-smoothstep(.45,1.,s.y)));}' }));
  const sz = new THREE.Vector2(), was = new THREE.Vector3(); let at = 0;
  m.onBeforeRender = r => { u.H.value = r.getRenderTarget()?.height ?? r.getDrawingBufferSize(sz).y; g.instanceCount = drops(u.a.value, G.set?.quality === 'low'); const now = time.value as number; if (now === at) return; drift(u.cv.value, was, u.c.value, now - at); was.copy(u.c.value); at = now; };
  return m;
}
