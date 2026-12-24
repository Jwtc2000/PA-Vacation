/** Two animals for the Field Guide: a great blue heron that fishes at the water's edge, and the Olympic marmots of the ridge, which sleep under their mounds from
 *  October to April and sit out on them in summer. Drawn in code, no colliders, and like the gulls each screen has its own. */
import { visiting } from '../events/visit';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../../../core/ctx';
import { hash } from '../../../world/types';
import { season } from '../seasons';

type V3 = [number, number, number];
/** A rounded tube through points, each with its radius, in one colour a point. */
function limb(pts: V3[], r: number[], col: string[], flat = 1): THREE.BufferGeometry {
  const N = 9, pos: number[] = [], c: number[] = [], ix: number[] = [], K = new THREE.Color(), P = pts.map(p => new THREE.Vector3(...p)), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  P.forEach((p, i) => { d.copy(P[Math.min(P.length - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); a.set(1, 0, 0).addScaledVector(d, -d.x).normalize(); b.crossVectors(d, a); K.set(col[i]); for (let k = 0; k < N; k++) { const t = k / N * Math.PI * 2, q = r[i], x = Math.cos(t) * q * flat, y = Math.sin(t) * q; pos.push(p.x + a.x * x + b.x * y, p.y + a.y * x + b.y * y, p.z + a.z * x + b.z * y); c.push(K.r, K.g, K.b); } });
  for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < N; k++) { const u = i * N + k, v = i * N + (k + 1) % N; ix.push(u, v, u + N, v, v + N, u + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const SLATE = '#75869a', PALE = '#a9b2bb', DARK = '#2b3440', BILL = '#c39a3c', LEG = '#6b6248';
/** Looks along +z, 1.15 m tall standing. */
function heron(fly: boolean) {
  const both = (f: (s: number) => THREE.BufferGeometry[]) => [-1, 1].flatMap(f), G_: THREE.BufferGeometry[] = [];
  if (fly) {
    G_.push(limb([[0, 0, -.42], [0, .01, -.25], [0, .02, 0], [0, .03, .2], [0, .05, .3]], [.01, .07, .1, .08, .03], [SLATE, SLATE, SLATE, PALE, PALE]), limb([[0, .05, .24], [0, -.02, .38], [0, .09, .4], [0, .1, .5]], [.05, .045, .035, .04], [PALE, PALE, PALE, '#e8ebee']), limb([[0, .1, .5], [0, .095, .57], [0, .085, .72]], [.035, .016, .002], ['#e8ebee', BILL, BILL]));
    G_.push(...both(s => [limb([[s * .03, 0, -.35], [s * .035, -.01, -.6], [s * .035, -.01, -.86]], [.014, .009, .012], [LEG, LEG, LEG])]));
    for (const s of [-1, 1]) { const q = (x: number, y: number, z: number): V3 => [s * x, y, z]; const A = [q(.06, .05, .16), q(.45, .1, .24), q(.95, .06, .06), q(.92, .05, -.1), q(.55, .07, -.24), q(.08, .04, -.22)], c = [SLATE, SLATE, DARK, DARK, DARK, SLATE], g = new THREE.BufferGeometry(), K = new THREE.Color(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.flat(), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c.flatMap(h => { K.set(h); return [K.r, K.g, K.b]; }), 3)); g.setIndex(s > 0 ? [0, 1, 5, 1, 4, 5, 1, 2, 3, 1, 3, 4] : [0, 5, 1, 1, 5, 4, 1, 3, 2, 1, 4, 3]); g.computeVertexNormals(); G_.push(g); }
  } else {
    G_.push(limb([[0, .5, -.36], [0, .57, -.24], [0, .66, -.04], [0, .73, .12], [0, .78, .2]], [.012, .07, .105, .085, .04], [DARK, SLATE, SLATE, SLATE, PALE]), limb([[0, .75, .17], [0, .82, .25], [0, .92, .21], [0, 1.01, .16], [0, 1.09, .2], [0, 1.1, .28]], [.05, .036, .028, .027, .036, .03], [PALE, PALE, PALE, '#c9ced3', '#eef0f1', '#e4e7ea']), limb([[0, 1.1, .28], [0, 1.093, .34], [0, 1.07, .47]], [.026, .015, .002], ['#d9c27c', BILL, BILL]), limb([[0, 1.125, .24], [0, 1.13, .15], [0, 1.08, 0]], [.016, .018, .003], [DARK, DARK, DARK]));
    G_.push(...both(s => [limb([[s * .085, .74, .1], [s * .1, .66, -.05], [s * .06, .54, -.3]], [.03, .075, .01], [SLATE, '#66778b', DARK], .45), limb([[s * .045, .62, 0], [s * .05, .32, -.03], [s * .05, .3, -.03], [s * .05, 0, .02]], [.02, .011, .014, .01], [LEG, LEG, LEG, LEG]), limb([[s * .05, .012, -.05], [s * .05, .012, .1]], [.008, .006], [LEG, LEG])]));
    G_.push(new THREE.SphereGeometry(.007, 6, 5).translate(.031, 1.105, .24), new THREE.SphereGeometry(.007, 6, 5).translate(-.031, 1.105, .24));
  }
  return join(G_);
}
/** Merges parts; those without colours are black (eyes). */
function join(L: THREE.BufferGeometry[]) { for (const g of L) { g.deleteAttribute('uv'); if (!g.attributes.color) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(.01), 3)); if (!g.attributes.normal) g.computeVertexNormals(); } return mergeGeometries(L)!; }
/** Sits up like a sentry, 45 cm tall, looking along +z. */
function marmot() {
  const F = '#8a6a48', L = '#b08d62', D = '#5b432d', N = '#241a12';
  return join([limb([[0, 0, -.06], [0, .07, -.05], [0, .17, -.02], [0, .27, .01], [0, .34, .03]], [.07, .125, .125, .095, .06], [D, F, F, L, L]), limb([[0, .32, .0], [0, .385, .03], [0, .39, .09], [0, .37, .145], [0, .365, .165]], [.05, .068, .06, .036, .014], [F, F, L, '#cdb591', N]), limb([[0, .04, -.14], [0, .04, -.24], [0, .06, -.36]], [.035, .042, .012], [F, D, D]),
    ...[-1, 1].flatMap(s => [limb([[s * .07, .26, .05], [s * .075, .2, .11], [s * .04, .18, .15]], [.03, .024, .014], [F, F, N]), limb([[s * .08, .05, .02], [s * .085, .02, .1], [s * .08, .015, .14]], [.055, .032, .014], [F, D, N]), new THREE.SphereGeometry(.016, 6, 5).translate(s * .055, .435, .02), new THREE.SphereGeometry(.008, 6, 5).translate(s * .046, .4, .095)])]);
}
const fur = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide });
const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.visible = false; G.scene.add(o); return o; };
const turn = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));

/** Shores where a heron fishes. */
export const FISHING: { x: number; z: number }[] = [{ x: -560, z: -430 }, { x: 150, z: -165 }, { x: -1000, z: -2500 }, { x: 180, z: -2574 }, { x: 1880, z: 104 }];
/** Spots at the water's edge near a point: just dry, with the sea a step away. */
export function edges(x: number, z: number, at: (x: number, z: number) => number, lake: number, n = 6): V3[] {
  const o: V3[] = []; for (let i = 0; i < 1500 && o.length < n; i++) { const X = x + (hash(i, 21) - .5) * 150, Z = z + (hash(i, 27) - .5) * 150, y = at(X, Z) - lake; if (y < .04 || y > .45 || o.some(q => Math.hypot(q[0] - X, q[1] - Z) < 14)) continue; let best = -1, low = 0; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, h = at(X + Math.sin(a) * 3.5, Z + Math.cos(a) * 3.5) - lake; if (h < low) { low = h; best = a; } } if (low < -.25 && best >= 0) o.push([X, Z, best]); } return o;
}
const SHY = 13, SIGHT = 170;
class Heron {
  private stand?: THREE.Mesh; private wings?: THREE.Mesh; private flap = { value: 0 }; private site = -1; private spots: V3[] = []; private at = -1; private t = 0; private p = new THREE.Vector3(); private from = new THREE.Vector3(); private to = new THREE.Vector3(); private yaw = 0; private fly = 0; private span = 1; private ph = 0;
  /** For the camera: where it is, or null. */
  here() { return this.site < 0 ? null : { x: this.p.x, y: this.p.y + (this.fly ? 0 : .6), z: this.p.z }; }
  private make() { const w = fur(); w.onBeforeCompile = s => { s.uniforms.uFlap = this.flap; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uFlap;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float k=max(0.,abs(transformed.x)-.07);transformed.y+=uFlap*k*(.6+k*.7);transformed.x*=1.-abs(uFlap)*k*.25;}'); }; this.stand = add(heron(false), fur()); this.wings = add(heron(true), w); }
  update(dt: number) {
    const p = G.player.p; this.ph += dt; if ((this.t -= dt) < 0) {
      this.t = 1; const i = FISHING.findIndex(q => Math.hypot(q.x - p.x, q.z - p.z) < SIGHT); if (i !== this.site) { this.site = i; this.at = -1; this.fly = 0; if (i >= 0) { this.spots = edges(FISHING[i].x, FISHING[i].z, (x, z) => G.world.T.at(x, z), G.world.meta.lake); const L = this.spots.map((_, k) => k).filter(k => this.off(k) > 28); if (L.length) this.land(L[Math.floor(Math.random() * L.length)]); else this.site = -1; } } }
    if (this.site < 0 || this.at < 0) { if (this.stand) this.stand.visible = this.wings!.visible = false; return; } if (!this.stand) this.make();
    if (!this.fly && this.off(this.at) < SHY) { const L = this.spots.map((_, k) => k).filter(k => k !== this.at && this.off(k) > 25).sort((a, b) => this.off(b) - this.off(a)); if (L.length) { this.at = L[Math.floor(Math.random() * Math.min(3, L.length))]; this.from.copy(this.p); this.to.copy(this.spot(this.at)); this.span = Math.max(2.5, this.from.distanceTo(this.to) / 8); this.fly = .001; G.snd.shore('gull', .12); } }
    if (this.fly) { this.fly += dt / this.span; const u = Math.min(1, this.fly); this.p.lerpVectors(this.from, this.to, u); this.p.y += Math.sin(u * Math.PI) * 6 + .7; this.yaw = Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z); this.flap.value = Math.sin(this.ph * 7) * .7; if (u >= 1) this.land(this.at); }
    this.stand!.visible = !this.fly; this.wings!.visible = !!this.fly; const o = this.fly ? this.wings! : this.stand!; o.position.copy(this.p); o.rotation.set(this.fly ? 0 : .05 + Math.sin(this.ph * .35) * .06, this.yaw + (this.fly ? 0 : Math.sin(this.ph * .23) * .3), 0);
  }
  private spot(k: number) { const [x, z] = this.spots[k]; return new THREE.Vector3(x, G.world.T.at(x, z) - .02, z); }
  private off(k: number) { return Math.hypot(this.spots[k][0] - G.player.p.x, this.spots[k][1] - G.player.p.z); }
  private land(k: number) { this.at = k; this.fly = 0; this.p.copy(this.spot(k)); this.yaw = this.spots[k][2]; }
}
export const herons = new Heron();

/** Marmot mounds in the high meadows, beside the trails. */
export const MOUNDS: [number, number][] = [[-4793, 16342], [-5089, 16320], [-5204, 16411], [-4640, 16250], [-6951, 15199], [-7287, 14983]];
/** Awake from May to early October, or whenever someone asks for them on the Events page. Not under the snow someone asked for. */
export const awake = () => visiting() === 'marmot' || season() === 'summer' && visiting() !== 'snow';
class Marmots {
  private body: THREE.Mesh[] = []; private earth: THREE.Mesh[] = []; private up = MOUNDS.map(() => 1); private t = 0;
  here() { return this.body.flatMap((m, i) => m.visible && this.up[i] > .7 ? [{ x: m.position.x, y: m.position.y + .22, z: m.position.z }] : []); }
  update(dt: number) {
    const p = G.player.p; if (p.z < 13500) { if (this.body[0]) for (const m of [...this.body, ...this.earth]) m.visible = false; return; }
    if (!this.body.length) { const b = marmot(), f = fur(), e = new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), a = e.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + (hash(Math.round(a.getX(i) * 40), Math.round(a.getZ(i) * 40)) - .5) * .22; a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } e.computeVertexNormals(); const s = new THREE.MeshStandardMaterial({ color: '#6d5a42', roughness: 1 }), hole = new THREE.MeshStandardMaterial({ color: '#17110c', roughness: 1 }); for (const _ of MOUNDS) { this.body.push(add(b, f)); const m = add(e, s), h = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), hole); h.scale.set(1 / 1.1, .7 / .38, .6 / .9); h.position.set(0, .3, .93); m.add(h); this.earth.push(m); } }
    this.t += dt; const on = awake() && G.world.sky.night < .5; MOUNDS.forEach(([x, z], i) => {
      const d = Math.hypot(x - p.x, z - p.z), m = this.body[i], e = this.earth[i], T = G.world.T, y = T.at(x, z); e.visible = d < 180; if (!e.visible) { m.visible = false; return; } const gx = T.at(x + 1, z) - T.at(x - 1, z), gz = T.at(x, z + 1) - T.at(x, z - 1), yaw = Math.atan2(-gx, -gz); e.position.set(x, y - .06, z); e.rotation.set(0, yaw, 0); e.scale.set(1.1, .38, .9);
      this.up[i] += ((on && d > 9 ? 1 : 0) - this.up[i]) * (1 - Math.exp(-(d > 9 ? .5 : 9) * dt)); m.visible = this.up[i] > .05; m.position.set(x, y + .28 - (1 - this.up[i]) * .5, z); m.rotation.y = d < 40 ? m.rotation.y + turn(Math.atan2(p.x - x, p.z - z) - m.rotation.y) * (1 - Math.exp(-2 * dt)) : yaw + Math.sin(this.t * .3 + i) * .8; });
  }
}
export const marmots = new Marmots();
