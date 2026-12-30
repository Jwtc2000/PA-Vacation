/** The dust that wheels raise on the gravel, and the stones they throw. One pool of points; the oldest are written over. In rain there is no dust, only stones. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { U } from '../../../world/materials';

const MOST = 900, LIFE = 3.4;
/** Puffs a second behind one vehicle at v m/s that slides sideways at `side`: none at a walk, thick at speed and in a slide. */
export const puffs = (v: number, side: number, wet: number, snow: number) => Math.min(46, Math.max(0, Math.abs(v) - 2.5) * 2.1 + Math.abs(side) * 9) * Math.max(0, 1 - wet * 2.4) * Math.max(0, 1 - snow * 3);
class Dust {
  private p = new Float32Array(MOST * 3); private v = new Float32Array(MOST * 4); private b = new Float32Array(MOST).fill(-99); private g = new THREE.BufferGeometry(); private next = 0; private dirty = false; private last = -99; private owed = new Map<unknown, number>(); private mesh?: THREE.Points;
  private u = { uT: { value: 0 }, uH: { value: 700 }, uNight: U.uNight };
  init() {
    const A = (n: string, a: Float32Array, s: number) => this.g.setAttribute(n, new THREE.BufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage)); A('position', this.p, 3); A('vel', this.v, 4); A('born', this.b, 1);
    this.mesh = new THREE.Points(this.g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 vel;attribute float born;uniform float uT,uH;varying float k,stone,seed;void main(){float a=uT-born;stone=step(.9,vel.w);seed=vel.w*61.;float l=mix(${LIFE.toFixed(1)},.7,stone);k=a<0.||a>l?0.:1.-a/l;vec3 p=position+vel.xyz*mix((1.-exp(-a*1.5))/1.5,a,stone);p.y+=mix(.10*a,-4.9*a*a,stone);p.x+=(1.-stone)*a*.35;p.y=max(p.y,position.y-.05);vec4 v=modelViewMatrix*vec4(p,1.);float s=mix(.5+1.15*sqrt(a+.02),.035,stone);gl_PointSize=min(s*uH/max(.6,-v.z),420.);k*=smoothstep(1.1,3.2,-v.z);gl_Position=k>0.?projectionMatrix*v:vec4(2.,2.,2.,1.);}`,
      fragmentShader: `uniform float uNight;varying float k,stone,seed;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){vec2 q=(gl_PointCoord-.5)*2.;float r=length(q);if(r>1.)discard;if(stone>.5){gl_FragColor=vec4(vec3(.24,.225,.2)*mix(1.,.15,uNight),1.);return;}float w=n(q*2.3+seed)*.6+n(q*5.1-seed)*.4,a=smoothstep(1.,.15,r+(w-.5)*.7)*min(1.,(1.-k)*9.)*k*k*.3;gl_FragColor=vec4(vec3(.60,.545,.455)*(.86+.28*w)*mix(1.,.07,uNight),a);}` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false; G.scene.add(this.mesh);
  }
  private one(x: number, y: number, z: number, vx: number, vy: number, vz: number, w: number) { const k = this.next; this.next = (k + 1) % MOST; this.p.set([x, y, z], k * 3); this.v.set([vx, vy, vz, w], k * 4); this.b[k] = G.t; this.dirty = true; this.last = G.t; }
  /** Behind one vehicle, every frame: who it is, the ground under its rear wheels, the way it points, half its track, its speeds along and sideways. */
  behind(who: unknown, x: number, y: number, z: number, yaw: number, half: number, v: number, side: number, dt: number) {
    const cur = G.world.sky.cur, rate = puffs(v, side, cur.wet, U.uSnow.value), R = () => Math.random() - .5, fx = Math.sin(yaw), fz = Math.cos(yaw); let n = (this.owed.get(who) ?? 0) + rate * dt; if (n > 6) n = 6;
    for (; n >= 1; n--) { const s = (Math.random() < .5 ? 1 : -1) * half + R() * .25, back = Math.random() * v * dt; this.one(x + fz * s - fx * back, y + .12, z - fx * s - fz * back, fx * v * .16 + R() * 1.1, .5 + Math.random() * .8, fz * v * .16 + R() * 1.1, Math.random() * .88); } this.owed.set(who, n);
    if (Math.random() < dt * Math.min(16, Math.abs(v) * .35 + Math.abs(side) * 5) * (1 - Math.min(1, U.uSnow.value * 2))) { const s = Math.random() < .5 ? half : -half, t = -Math.sign(v || 1) * (1 + Math.random() * 2.5); this.one(x + fz * s, y + .05, z - fx * s, fx * t + R() * 3, 1.2 + Math.random() * 1.8, fz * t + R() * 3, .95 + Math.random() * .05); }
  }
  /** A small burst, where a bullet or an arrow meets the ground. */
  hit(x: number, y: number, z: number, n = 5) { for (let i = 0; i < n; i++) this.one(x, y, z, (Math.random() - .5) * 1.4, .6 + Math.random() * 1.6, (Math.random() - .5) * 1.4, i % 2 ? .95 : Math.random() * .8); }
  update() { this.u.uT.value = G.t; if (this.mesh) { this.mesh.visible = G.t - this.last < LIFE; this.u.uH.value = G.r.domElement.height / (2 * Math.tan(G.cam.fov * Math.PI / 360)); } if (!this.dirty) return; this.dirty = false; for (const n of ['position', 'vel', 'born']) (this.g.attributes[n] as THREE.BufferAttribute).needsUpdate = true; if (this.owed.size > 60) this.owed.clear(); }
}
export const dust = new Dust();
