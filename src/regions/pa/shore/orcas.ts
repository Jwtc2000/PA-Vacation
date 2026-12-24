/** Orcas off Port Angeles: a family that patrols the strait side of Ediz Hook, and a pair that comes into the harbour now and then. Where every whale is
 *  comes from the shared clock alone (the server's when online), so all players see the same back break the same water. They dive for the ferry, and nothing can touch them.
 *  The model is made by tools/pa/make_shore.mjs. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { U } from '../../../world/materials';
import { hash } from '../../../world/types';
import { localClock } from '../transit';
import { shipAt } from '../fleet/sailing';
import { parts } from './things';

/** A closed way through deep water, how many swim it, how long they are (metres), and how often they are there (one lap in `every`). */
interface Pod { way: [number, number][]; size: number[]; every: number }
export const PODS: Pod[] = [
  { way: [[-1300, -2700], [-700, -2800], [0, -2850], [700, -2845], [1400, -2800], [2000, -2740], [2350, -2790], [1950, -2930], [1200, -3010], [300, -3050], [-600, -3000], [-1250, -2860]], size: [7.6, 6.3, 6, 5.6, 3.6], every: 1 },
  { way: [[330, -640], [700, -640], [1100, -800], [1350, -1100], [1200, -1450], [800, -1650], [250, -1300], [-150, -1150], [-300, -850], [0, -700]], size: [7.4, 6], every: 2 },
];
/** Anything else that sends a pod down: true while it should stay there (a motor boat, boats/company.ts). */
export const SCARES: ((pod: number) => boolean)[] = [];
/** Metres a second; seconds from one long dive to the next; the breaths between, each this long. */
export const SPEED = 2.8, CYCLE = 50, BREATHS = [2, 11, 20], RISE = 3.6, LEAP = 3;
const LAPS = PODS.map(p => { const c = new THREE.CatmullRomCurve3(p.way.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); c.arcLengthDivisions = 600; return { c, l: c.getLength() }; });
export interface Whale { x: number; z: number; /** Height of its middle over the sea, negative under it. */ y: number; yaw: number; pitch: number; roll: number; size: number; /** Seconds since it last blew, and since it last fell back in from a leap. */ blow: number; splash: number }
const V = new THREE.Vector3(), D = new THREE.Vector3();
/** Whale i of a pod at a moment, or null when the pod is elsewhere. t: seconds on the shared clock. */
export function whaleAt(pod: number, i: number, t: number): Whale | null {
  const p = PODS[pod], L = LAPS[pod], s = t * SPEED, lap = Math.floor(s / L.l); if (lap % p.every) return null;
  const back = i * 13 + (i % 2) * 6, side = (i % 2 ? 1 : -1) * (i ? 7 + i * 2.2 : 0), u = (((s - back) / L.l) % 1 + 1) % 1; const f = 18 / L.l; L.c.getPointAt((u + f) % 1, D); L.c.getPointAt((u - f + 1) % 1, V); D.sub(V).normalize(); L.c.getPointAt(u, V); // heading over a few whale lengths, so that those on the outside of a bend do not swing round
  const x = V.x - D.z * side, z = V.z + D.x * side, own = t + i * 2.7 + pod * 21, n = Math.floor(own / CYCLE), c = own - n * CYCLE, leaps = hash(n * 7 + i, pod + 3) < .09; let y = -3.4, pitch = 0, roll = 0, blow = 99, splash = 99; const size = p.size[i], k = size / 7;
  /* the ends of a lap a pod is not there for are swum deep */ const edge = p.every > 1 ? Math.min(s - lap * L.l, (lap + 1) * L.l - s) / SPEED : 99;
  if (edge > 40) for (const [j, b] of BREATHS.entries()) {
    const q = c - b; if (q < 0) continue;
    if (leaps && j === 2) { if (q < LEAP) { const v = q / LEAP, a = Math.sin(v * Math.PI); y = -3.4 + a * 6.6 * k; pitch = 1.3 - 2.1 * v; roll = v * v * 1.9; } if (q >= LEAP * .8) splash = q - LEAP * .8; continue; }
    if (q < RISE) { const v = q / RISE; y = -3.4 + Math.sin(v * Math.PI) * (3.4 - .28 * k); pitch = Math.cos(v * Math.PI) * .42; } if (q > RISE * .3) blow = Math.min(blow, q - RISE * .3);
  }
  return { x, z, y, yaw: Math.atan2(D.x, D.z), pitch, roll, size, blow, splash };
}

/** Breath and spray (upright, turned to the camera) and foam (flat). `a`: age in seconds, how long it lasts, a seed, and 1 for foam. */
function mist(n: number, flat: boolean) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); if (flat) q.rotateX(-Math.PI / 2); else q.translate(0, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), sz = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('at', at); g.setAttribute('sz', sz); g.setAttribute('a', a); g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), night: U.uNight }, vertexShader: `attribute vec3 at,a;attribute vec2 sz;varying vec2 v;varying vec3 b;\n#include <fog_pars_vertex>\nvoid main(){v=uv;b=a;vec3 p=position;${flat ? 'p.xz*=sz.x;' : 'vec2 d=normalize(cameraPosition.xz-at.xz);p=vec3(d.y*p.x*sz.x,p.y*sz.y,-d.x*p.x*sz.x);'}vec4 mvPosition=viewMatrix*vec4(at+p,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `varying vec2 v;varying vec3 b;uniform float night;\n#include <fog_pars_fragment>\nfloat h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float t=clamp(b.x/b.y,0.,1.),f;${flat ? 'vec2 q=(v-.5)*2.;float r=length(q),w=n(q*7.+b.z*9.)*.6+n(q*17.+b.z)*.4;f=smoothstep(.35,.75,w+.25*(1.-t))*(1.-smoothstep(.55,1.,r))*mix(1.,smoothstep(.1,.5,r),t)*(1.-t)*.85;' : 'float x=abs(v.x-.5)*2.,w=n(vec2(v.x*6.,v.y*5.-b.x*2.)+b.z*9.)*.6+n(vec2(v.x*15.,v.y*13.-b.x*3.)+b.z)*.4,top=smoothstep(0.,.18,t)*(1.-.6*x*x)*mix(.7,1.,n(vec2(v.x*5.,b.z*31.)));f=(1.-smoothstep(.15,.25+.75*v.y,x))*(1.-smoothstep(top*.35,top,v.y))*smoothstep(.28,.72,w+.2*(1.-t))*(1.-t)*.95;'}f=min(f,.95);if(f<.01)discard;gl_FragColor=vec4(vec3(1.5,1.62,1.68)*(1.-night*.88),f);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; o.visible = false; G.scene.add(o);
  return { clear() { g.instanceCount = 0; }, add(x: number, y: number, z: number, w: number, h: number, age: number, life: number, seed: number) { const i = g.instanceCount; if (age >= life || i >= n) return; at.setXYZ(i, x, y, z); sz.setXY(i, w, h); a.setXYZ(i, age, life, seed); g.instanceCount = i + 1; }, done() { o.visible = g.instanceCount > 0; at.needsUpdate = sz.needsUpdate = a.needsUpdate = true; } };
}

const SEEN = 1500, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(), HEAD = new THREE.Vector3();
class Orcas {
  private body?: THREE.InstancedMesh; private asked = false; private air?: ReturnType<typeof mist>; private foam?: ReturnType<typeof mist>; private was = new Map<string, number>(); private told = false; /** How far down the ferry has sent each pod, 0 to 1. */ private hide = [0, 0]; private beat = { value: 0 };
  /** The nearest whale, for the camera in tests. */ list: Whale[] = [];
  private async load() {
    const o = (await parts('orca')).get('orca')!, n = PODS.reduce((a, p) => a + p.size.length, 0); o.m.onBeforeCompile = s => { s.uniforms.uBeat = this.beat; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBeat;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float k=clamp((.8-transformed.z)/4.3,0.,1.);transformed.y+=sin(uBeat+float(gl_InstanceID)*1.7+transformed.z*.7)*k*k*.42+k*k*.25;}'); }; // the tail drives it, up and down
    const b = this.body = new THREE.InstancedMesh(o.g, o.m, n); b.count = 0; b.visible = false; b.frustumCulled = false; b.castShadow = false; b.receiveShadow = true; G.scene.add(b); this.air = mist(24, false); this.foam = mist(24, true);
  }
  update(dt: number) {
    if (REGION.id !== 'pa') return; const c = G.cam.position; if (c.z > 700) { if (this.body?.visible) { this.body.visible = false; this.air!.clear(); this.air!.done(); this.foam!.clear(); this.foam!.done(); } return; } if (!this.asked) { this.asked = true; void this.load().catch(e => console.warn('orcas', e)); } const b = this.body; if (!b) return;
    const t = G.transit.clock, lake = G.world.meta.lake, now = localClock(t * 1000, REGION.live?.tz ?? 'America/Los_Angeles'), ship = shipAt(now.sec, +now.ymd.slice(4)); this.beat.value += dt * 3.4; this.air!.clear(); this.foam!.clear(); this.list.length = 0; let n = 0;
    for (const [k, p] of PODS.entries()) for (let i = 0; i < p.size.length; i++) {
      const w = whaleAt(k, i, t); if (!w) continue; if (!i) { const near = !!ship && !ship.docked && Math.hypot(ship.x - w.x, ship.z - w.z) < 260 || SCARES.some(f => f(k)); this.hide[k] += ((near ? 1 : 0) - this.hide[k]) * (1 - Math.exp(-.8 * dt)); } const d = Math.hypot(w.x - c.x, w.z - c.z); if (d > SEEN) continue; if (this.hide[k] > .05) { w.y -= this.hide[k] * 5; w.blow = w.splash = 99; }
      this.list.push(w); const s = w.size / 7; E.set(-w.pitch, w.yaw, w.roll); Q.setFromEuler(E); if (w.y > -3.3 && w.y > -3.2 * s - .2) b.setMatrixAt(n++, M.compose(P.set(w.x, lake + w.y, w.z), Q, S.setScalar(s)));
      const fx = Math.sin(w.yaw), fz = Math.cos(w.yaw), id = k * 16 + i, seed = hash(id, Math.floor((t - w.blow) / 4)); HEAD.set(w.x + fx * 2.2 * s - fx * SPEED * w.blow, lake, w.z + fz * 2.2 * s - fz * SPEED * w.blow);
      if (w.blow < 9) { this.air!.add(HEAD.x, lake + .35, HEAD.z, 2.4 * s, 3.6 * s, w.blow, 2.6, seed); this.foam!.add(HEAD.x - fx * 2, lake + .06, HEAD.z - fz * 2, (5 + w.blow * .8) * s, 0, w.blow, 7, seed); }
      if (w.splash < 9) { const x = w.x - fx * SPEED * w.splash, z = w.z - fz * SPEED * w.splash; for (const [j, g] of [[0, 1], [1, 1.15], [2, .8], [3, .9]] as const) this.air!.add(x + (j - 1.5) * 1.9 * fz, lake, z - (j - 1.5) * 1.9 * fx, 5.5 * s * g, 5 * s * g, w.splash, 2.2, seed + j * .31); this.foam!.add(x, lake + .06, z, (11 + w.splash * 1.4) * s, 0, w.splash, 9, seed); }
      /* heard as each begins */ for (const [q, v] of [['blow', w.blow], ['splash', w.splash]] as const) { const o = id + q, old = this.was.get(o) ?? 99; this.was.set(o, v); if (v < old && v < .5 && d < 320) { const loud = Math.min(1, 45 / (d + 15)); G.snd.shore(q, q === 'splash' ? loud * 1.4 : loud); if (!this.told && d < 300 && G.playing) { this.told = true; G.ui.toast('Orcas! Watch for their breath over the water.', 'note'); } } }
    }
    b.count = n; b.visible = n > 0; b.instanceMatrix.needsUpdate = true; this.air!.done(); this.foam!.done();
  }
}
export const orcas = new Orcas();
