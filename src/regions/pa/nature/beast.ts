/** The four-legged pets of Port Angeles: the trail dog, the beagle and the tabby cat. Bodies come from tools/pa/make_beasts.py; everything they do is worked out here, step by step, with no recorded clips.
 * How fast the legs go, how long a stride is and when a walk turns into a trot and a gallop follow from speed and leg length, the way it does for real animals (Alexander's rule), so one set of numbers fits all three.
 * Set speed (metres per second) and call update every frame; the owner moves root. Front is +z, the ground is y = 0. */
import * as THREE from 'three';
import { gone, small } from '../../../core/small';

type V3 = THREE.Vector3; type Quat = THREE.Quaternion;
const V = THREE.Vector3, Q = THREE.Quaternion, X = new V(1, 0, 0), st = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, near = (a: number, b: number, r: number, dt: number) => a + (b - a) * (1 - Math.exp(-r * dt));
export type BeastKind = 'dog' | 'beagle' | 'cat'; export type Trick = '' | 'shake' | 'roll' | 'dead';
interface Part { v: number; i: number } interface Body { bones: [string, string, number, number, number][]; parts: [Part, Part]; at: number; eye: [number, number, number]; nose: [number, number, number] }
/** What the shape alone does not say. eye: how big. nose: how wide, how flat. tail: how high it is carried. wag: how much it swings. sit: height of the hips, lean of the back, how far the hind paws reach forward. girth: half the height and half the width of the trunk. */
interface Look { eye: number; iris: string; slit: boolean; nose: [number, number]; tail: number; curl: number; wag: number; sit: [number, number, number]; girth: [number, number]; hair: number; r: number }
const LOOK: Record<BeastKind, Look> = {
  dog: { eye: .0112, iris: '#5a3216', slit: false, nose: [.0175, .8], tail: -.25, curl: .1, wag: 1, sit: [.155, -.82, .19], girth: [.13, .1], hair: 230, r: .8 },
  beagle: { eye: .0096, iris: '#4a2a14', slit: false, nose: [.0155, .8], tail: .1, curl: .12, wag: 1, sit: [.105, -.78, .14], girth: [.105, .08], hair: 420, r: .6 },
  cat: { eye: .0092, iris: '#a9b83f', slit: true, nose: [.0052, .75], tail: -.05, curl: -.16, wag: .3, sit: [.062, -.86, .075], girth: [.055, .045], hair: 520, r: .5 },
};
interface Made { of: Body; skin: THREE.BufferGeometry; fur: THREE.BufferGeometry; skinM: THREE.Material; furM: THREE.Material }
let file: Promise<Map<BeastKind, Made>> | undefined; const SHELLS = 10;

/** Hair: the skin drawn again in thin layers, each a little further out. Hairs stand on a jittered grid in the animal's own space, thin out towards their tips and are combed back along the body. */
function hair(perM: number) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float shell;attribute float hairs;varying vec3 vAt;varying float vUp;varying float vLen;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vUp=shell;vLen=hairs*.03;{vec3 lie=normalize(mix(vec3(0.,-.4,-.8),vec3(0.,-1.,-.15),step(vLen,.0045)));lie-=normal*dot(lie,normal);transformed+=(normal*(1.-.45*shell)+lie*shell*.9)*vLen*shell;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vAt;varying float vUp;varying float vLen;vec3 rnd(vec3 c){return fract(sin(vec3(dot(c,vec3(127.1,311.7,74.7)),dot(c,vec3(269.5,183.3,246.1)),dot(c,vec3(113.5,271.9,124.6))))*43758.5453);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{if(vLen<.0012)discard;vec3 g=vAt*${perM.toFixed(1)},b=floor(g-.5);float d=9.,k=0.;for(int i=0;i<8;i++){vec3 c=b+vec3(i&1,(i>>1)&1,(i>>2)&1),r=rnd(c);float e=length(g-c-.25-r*.5)/(.45+.4*r.x);if(e<d){d=e;k=r.y;}}
if(d>1.25*(1.-pow(vUp,1.6)*.86)||vUp>.55+.45*k)discard;diffuseColor.rgb*=mix(.55,1.1,vUp)*(.86+.28*k);}`);
  }; m.customProgramCacheKey = () => 'beast-hair' + perM; return m;
}
function load() {
  return file ??= fetch('assets/models/pa/beasts.bin').then(r => r.arrayBuffer()).then(B => {
    const n = new DataView(B).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, n))) as Record<BeastKind, Body>, out = new Map<BeastKind, Made>();
    for (const [k, b] of Object.entries(H) as [BeastKind, Body][]) {
      let o = 4 + n + b.at; const geo = b.parts.map(p => {
        const g = new THREE.BufferGeometry(), N = p.v, P = new Int16Array(B.slice(o, o += N * 6)), q = new Float32Array(N * 3), c = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) q[i] = P[i] / 32767 * .7;
        g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(B.slice(o, o += N * 3)), 3, true)); const C = new Uint8Array(B, o, N * 3); o += N * 3; for (let i = 0; i < N * 3; i++) c[i] = (C[i] / 255) ** 2;
        g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('hairs', new THREE.BufferAttribute(new Uint8Array(B.slice(o, o += N)), 1, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(B.slice(o, o += N * 4)), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(B.slice(o, o += N * 4)), 4, true));
        o += (4 - (o - 4 - n - b.at) % 4) % 4; g.setIndex(new THREE.BufferAttribute(new Uint16Array(B.slice(o, o += p.i * 2)), 1)); o += (4 - (o - 4 - n - b.at) % 4) % 4; return g;
      }), I = new THREE.InstancedBufferGeometry(); I.index = geo[1].index; for (const a in geo[1].attributes) I.setAttribute(a, geo[1].attributes[a]); I.instanceCount = SHELLS; I.setAttribute('shell', new THREE.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, i) => (i + 1) / SHELLS), 1));
      out.set(k, { of: b, skin: geo[0], fur: I, skinM: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), furM: hair(LOOK[k].hair) });
    } return out;
  });
}

const LEGS = [['FL', 'chest', true], ['FR', 'chest', true], ['HL', 'hips', false], ['HR', 'hips', false]] as const;
/** When each leg starts its step, as a share of the stride: left front, right front, left hind, right hind. */
const WALK = [.25, .75, 0, .5], TROT = [.5, 0, 0, .5], GALLOP = [.5, .62, 0, .13];

export class Beast {
  root = new THREE.Group(); speed = 0; /** 0 standing to 1 sitting. */ sit = 0; /** Tail and ear fuss: 0 calm to 1 excited. */ joy = .5; /** Counts paw falls, for sounds. */ steps = 0; ready: Promise<void>;
  private L: Look; private b: Record<string, THREE.Bone> = {}; private up: Record<string, string> = {}; /** Where each joint is when standing, and from its parent. */ private at: Record<string, V3> = {}; private off: Record<string, V3> = {}; private R: Record<string, Quat> = {}; private P: Record<string, V3> = {}; private on = false; private skeleton?: THREE.Skeleton;
  private t = Math.random() * 9; private ph = Math.random(); private v = 0; private s = 0; private lie = 0; private turn = 0; private paw = 0; private w = 0; private j = .5; private phase = [...WALK]; private down = [true, true, true, true]; private trick: Trick = ''; private tt = 0;
  constructor(public kind: BeastKind) {
    this.L = LOOK[kind]; small(this.root, this.L.r); this.ready = load().then(M => {
      const m = M.get(kind)!, list = m.of.bones.map(([n, up, x, y, z]) => { const o = new THREE.Bone(); o.name = n; this.b[n] = o; this.up[n] = up; this.at[n] = new V(x, y, z); this.off[n] = up ? this.at[n].clone().sub(this.at[up]) : this.at[n].clone(); o.position.copy(this.off[n]); if (up) this.b[up].add(o); this.R[n] = new Q(); this.P[n] = this.at[n].clone(); return o; });
      const sk = this.skeleton = new THREE.Skeleton(list, m.of.bones.map(b => new THREE.Matrix4().makeTranslation(-b[2], -b[3], -b[4]))), one = new THREE.Matrix4(); this.root.add(list[0]);
      for (const [g, a] of [[m.skin, m.skinM], [m.fur, m.furM]] as const) { const o = new THREE.SkinnedMesh(g, a); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = g === m.skin; o.bind(sk, one); this.root.add(o); }
      this.face(m.of); this.on = true; this.update(0);
    });
  }
  private face(of: Body) {
    const L = this.L, h = this.at.head, H = this.b.head, S = (r: number, c: string, rough: number, at: [number, number, number], sc: [number, number, number]) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), new THREE.MeshStandardMaterial({ color: c, roughness: rough })); o.position.set(at[0] - h.x, at[1] - h.y, at[2] - h.z); o.scale.set(...sc); H.add(o); return o; }, [x, y, z] = of.eye, r = L.eye;
    for (const s of [1, -1]) { const out = new V(s * .4, .05, .9).normalize(); S(r, L.iris, .12, [s * x, y, z], [1, 1, 1]); S(r * .66, '#070504', .08, [s * x + out.x * r * .5, y + out.y * r * .5, z + out.z * r * .5], L.slit ? [.38, .95, .9] : [1, 1, 1]); }
    S(L.nose[0], L.slit ? '#b8736a' : '#0e0b0a', .32, [of.nose[0], of.nose[1], of.nose[2] + r * (L.slit ? .1 : .5)], [1.15, L.nose[1], .7]);
    if (L.slit) { const m = new THREE.MeshBasicMaterial({ color: '#efe8da', transparent: true, opacity: .7 }); for (const s of [1, -1]) for (const a of [-.22, 0, .2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.0005, .0002, .05, 4), m); w.rotation.set(0, s * .5, Math.PI / 2 + s * a); w.position.set(s * .032, .184 + a * .02 - h.y, .222 - h.z); H.add(w); } }
  }
  /** Starts a trick, or ends it with ''. */
  perform(t: Trick) { if (t !== this.trick) { this.trick = t; this.tt = 0; if (t !== 'roll' && t !== 'dead') return; this.turn %= Math.PI * 2; } }
  private set(n: string, q: Quat) { this.R[n].copy(q); this.P[n].copy(this.off[n]).applyQuaternion(this.R[this.up[n]]).add(this.P[this.up[n]]); }
  /** Turns a joint a little from the one it hangs on. */
  private bend(n: string, x: number, y = 0, z = 0) { this.set(n, E1.setFromEuler(EU.set(x, y, z, 'YXZ')).premultiply(this.R[this.up[n]])); }
  /** Points a bone's length from where it is to a place, turning no more than it has to. */
  private aim(n: string, kid: string, to: V3) { const r = this.R[this.up[n]], a = A1.copy(this.off[kid]).applyQuaternion(r).normalize(), b = B1.copy(to).sub(this.P[n]).normalize(); this.R[n].copy(r).premultiply(E1.setFromUnitVectors(a, b)); }

  update(dt: number) {
    if (!this.on) return; const L = this.L, at = this.at, P = this.P, R = this.R; this.t += dt; this.tt += dt; this.v = near(this.v, Math.max(0, this.speed), 10, dt);
    const go = st(this.v, .04, .3), T = this.v > .3 ? '' : this.trick, flat = T === 'dead' || T === 'roll' && this.tt < 2.3 ? 1 : 0; this.s = near(this.s, go < .5 && !flat && (this.sit > .5 || T === 'shake') ? 1 : 0, 6, dt); this.lie = near(this.lie, flat, flat ? 7 : 5, dt); this.paw = near(this.paw, T === 'shake' ? 1 : 0, 7, dt); this.j = near(this.j, this.joy, 3, dt);
    const roll = T === 'dead' ? Math.PI * .5 : T === 'roll' ? Math.PI * 2 * st(this.tt, .35, 1.9) : this.turn > Math.PI ? Math.PI * 2 : 0; this.turn = T === 'roll' ? roll : near(this.turn, roll, 7, dt); if (!T && Math.abs(this.turn - Math.PI * 2) < .02) this.turn = 0;
    // the stride, from speed and leg length
    const H = at.upHL.y, u = this.v / Math.sqrt(9.81 * H), stride = Math.max(1, 2.3 * Math.pow(u, .6)) * H, f = this.v / stride, trot = st(u, .75, 1.05), run = st(u, 1.7, 2.2), duty = lerp(lerp(.64, .45, trot), .3, run), lift = H * lerp(lerp(.13, .2, trot), .3, run); this.ph = (this.ph + dt * f) % 1;
    const want = run > .5 ? GALLOP : trot > .5 ? TROT : WALK; this.phase.forEach((o, i) => { let d = (want[i] - o) % 1; if (d > .5) d--; if (d < -.5) d++; this.phase[i] = o + d * (1 - Math.exp(-6 * dt)); });
    const c1 = Math.cos((this.ph - .1) * 2 * Math.PI), c2 = Math.cos((this.ph * 2 - .15) * 2 * Math.PI), s = this.s * (1 - this.lie), l = this.lie, bob = go * (1 - s) * H * (lerp(lerp(.012, .035, trot) * -c2, .07 * -c1, run) - .03), arch = go * run;
    // trunk
    const mid = at.hips.y - L.girth[0] * .55, wide = Math.abs(Math.sin(this.turn)), ground = lerp(L.girth[0], L.girth[1], wide) * .96, hips = P.hips; HQ.setFromAxisAngle(X, L.sit[1] * s - arch * .13 * c1 + Math.sin(this.t * 1.7) * .004); RQ.setFromAxisAngle(ZA, this.turn); R.hips.copy(RQ).multiply(HQ);
    hips.set(0, at.hips.y + bob, at.hips.z); hips.y = lerp(hips.y, L.sit[0], s); /* sitting back until the shoulders are over the front paws */ if (s > .001) { C1.copy(at.upFL).sub(at.hips); C1.x = 0; C1.applyQuaternion(HQ); hips.z = lerp(hips.z, at.toeFL.z - .035 * H / .38 - C1.z, s); }
    if (l > .001) { C1.set(0, at.hips.y - mid, 0).applyQuaternion(RQ); hips.y = lerp(hips.y, ground + C1.y, l); hips.x = C1.x * l; }
    const sway = go * (1 - run) * Math.sin(this.ph * 2 * Math.PI) * .05, breath = Math.sin(this.t * 2.2) * .008; this.bend('loin', arch * .3 * c1 + s * .12 + l * .08, sway); this.bend('chest', arch * .2 * c1 + s * .2 + breath + l * .06, -sway * 1.6);
    // head: level whatever the back does, with a slow look about when standing still
    const calm = (1 - go) * (1 - l), look = calm * Math.sin(this.t * .53) * Math.sin(this.t * .23 + 1) * .7, nod = Math.sin(this.t * .9) * .03; this.bend('neck', -s * .02 - arch * .15 * c1 + go * .12 * (1 + run) + nod * calm + l * .75 + trot * c2 * .03, look * .4); this.bend('head', s * .46 + arch * -.2 * c1 - go * .1 - l * .35 + this.paw * -.1, look * .5, look * .2 + this.paw * .22);
    const flick = (o: number) => Math.max(0, Math.sin(this.t * 1.9 + o) * 14 - 13.2), flop = go * (trot * c2 * .12 + arch * c1 * .35); for (const [k, q, o] of [['L', 1, 0], ['R', -1, 2.4]] as const) { const e = L.slit ? 0 : 1; this.bend('ear' + k, -flop * .5 * e - .25 * run * (1 - e), 0, q * (e * (Math.max(0, flop) * .9 + l * .1) + flick(o) * .3)); this.bend('tip' + k, -flop * .6 * e, 0, q * e * Math.max(0, flop)); }
    // tail
    this.w += dt * (L.slit ? 1.6 + this.j * 2 : 5 + this.j * 13); const swing = L.wag * (.12 + this.j * .5) * (1 - l * .8) * (L.slit ? 1 : 1 - run * .6), low = L.tail + s * (L.slit ? -.95 : -.35) - run * .5 - l * .4; for (let i = 0; i < 5; i++) this.bend('tail' + i, (i ? L.curl * (i > 2 && L.slit ? -2.4 : 1) * (1 - run) * (1 - s * .5) : low + (HX(HQ) * -1) * .55), Math.sin(this.w - i * .6) * swing * (i ? .45 : .7) + (L.slit ? s * .35 : 0));
    // legs
    LEGS.forEach(([k, , front], i) => {
      const x = i % 2 ? -1 : 1, toe = at['toe' + k], pw = at['paw' + k], q = (((this.ph - this.phase[i]) % 1) + 1) % 1, on = q < duty, reach = Math.min(stride * duty, H * 1.5); let z: number, y = 0, tip: number;
      if (on) { const a = q / duty; z = reach * (.5 - a); tip = lerp(-.1, front ? .55 : .6, Math.pow(a, 2.4)); } else { const a = (q - duty) / (1 - duty), e = a * a * (3 - 2 * a); z = reach * (e - .5); y = Math.sin(Math.PI * Math.pow(a, .85)) * lift; tip = lerp(front ? .55 : .6, -.1, e) + Math.sin(a * Math.PI) * (front ? 1.15 : .35); }
      if (on && !this.down[i] && go > .6) this.steps++; this.down[i] = on; z = (z + (front ? .02 : .03) * run * H) * go; y *= go; tip *= go;
      const t = C1.set(toe.x * (1 - .3 * run * go), toe.y + y + Math.max(0, on ? tip : 0) * .012, toe.z + z), flatq = 1 - l; let paw = 0;
      if (front) { if (i === 1 && this.paw > .01) { const k = this.paw * s; t.lerp(D1.set(toe.x * .5, H * (.86 + Math.sin(this.tt * 9) * .07), toe.z + H * .52), k); tip = lerp(tip, .5, k); paw = -.5 * k; } } else if (s > .001) { t.lerp(D1.set(toe.x * 1.45, toe.y, hips.z + L.sit[2]), s); tip = lerp(tip, -1.22, s); }
      // lying down the legs go with the body, loosely folded
      const base = R[front ? 'chest' : 'hips']; if (l > .001) { const root = P[front ? 'chest' : 'hips'], from = at[front ? 'chest' : 'hips'], wob = Math.sin(this.t * 7 + i * 1.7) * .02 * wide * (this.trick === 'roll' ? 1 : 0); D1.set(toe.x * (1 + .2 * Math.abs(Math.cos(this.turn))), (toe.y - from.y) * .74 + wob, toe.z - from.z + H * (front ? .16 : .06)).applyQuaternion(base).add(root); D1.y = Math.max(D1.y, .012); t.lerp(D1, l); tip = lerp(tip, front ? .7 : -.1, l); }
      // the last joint before the paw stands on the toes; the two above it follow
      const mw = E2.setFromAxisAngle(X, tip); if (l > .001) mw.slerp(E3.copy(base).multiply(E1.setFromAxisAngle(X, tip)), l); const wrist = D1.copy(pw).sub(toe).applyQuaternion(mw).add(t);
      this.set('up' + k, base); const a = P['up' + k], l1 = this.off['lo' + k].length(), l2 = this.off['paw' + k].length(), d = F1.copy(wrist).sub(a), far = Math.min(Math.max(d.length(), Math.abs(l1 - l2) * 1.05), (l1 + l2) * .995); d.normalize(); const along = (l1 * l1 - l2 * l2 + far * far) / (2 * far), h = Math.sqrt(Math.max(0, l1 * l1 - along * along)), pole = G1.set(x * (front ? .04 : .12 + s * .55), 0, front ? -1 : 1); if (l > .001) pole.lerp(H1.set(0, 0, front ? -1 : 1).applyQuaternion(base), l); pole.addScaledVector(d, -pole.dot(d)).normalize();
      const knee = H1.copy(a).addScaledVector(d, along).addScaledVector(pole, h); this.aim('up' + k, 'lo' + k, knee); this.set('lo' + k, R['up' + k]); wrist.copy(a).addScaledVector(d, far); this.aim('lo' + k, 'paw' + k, wrist); this.set('paw' + k, R['lo' + k]); this.aim('paw' + k, 'toe' + k, t);
      this.set('toe' + k, on || !go ? ONE : E1.setFromAxisAngle(X, tip * .7 * go)); if (paw || s > .01 && front) R['toe' + k].setFromAxisAngle(X, paw); if (l > .001) R['toe' + k].slerp(E3.copy(base).multiply(E1.setFromAxisAngle(X, front ? .9 : .3)), 1 - flatq);
    });
    for (const n in this.b) { const o = this.b[n], up = this.up[n]; if (up) o.quaternion.copy(E1.copy(R[up]).invert()).multiply(R[n]); else { o.quaternion.copy(R[n]); o.position.copy(P[n]); } }
  }
  dispose() { gone(this.root); this.root.removeFromParent(); this.skeleton?.dispose(); }
}
const EU = new THREE.Euler(), E1 = new Q(), E2 = new Q(), E3 = new Q(), HQ = new Q(), RQ = new Q(), ONE = new Q(), ZA = new V(0, 0, 1), A1 = new V(), B1 = new V(), C1 = new V(), D1 = new V(), F1 = new V(), G1 = new V(), H1 = new V(), HX = (q: Quat) => 2 * Math.atan2(q.x, q.w);
