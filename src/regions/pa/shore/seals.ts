/** Harbor seals: they sleep on the outer ends of the marina's and City Pier's floats and on the harbour beach of Ediz Hook. Come close and they lift their heads,
 *  then slide into the water, and a round head comes up further out to watch. Like the gulls they are scenery and each screen has its own.
 *  The shape is made by tools/pa/make_shore.mjs; the coat is painted here. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { hash } from '../../../world/types';
import { layout, type Float } from '../fleet/berths';
import { parts } from './things';

/** Where a seal sleeps, which way it lies, the way to the water, and on what. */
export interface Bed { x: number; z: number; yaw: number; dx: number; dz: number; deck: boolean }
/** Beaches they use, each with a point on dry land near the water and how many lie there. */
export const HAULS: [number, number, number][] = [[2150, -2300, 6]];
/** The free ends of some of the narrow finger floats. */
export const floatBeds = (floats: Float[]): Bed[] => floats.flatMap((f, i) => {
  const dx = f.b[0] - f.a[0], dz = f.b[1] - f.a[1], l = Math.hypot(dx, dz), pier = f.a[0] > 0; if (f.w > 1.7 || l < 8 || hash(i, 41) > (pier ? .75 : .1)) return []; const ux = dx / l, uz = dz / l;
  return Array.from({ length: pier || hash(i, 7) < .4 ? 2 : 1 }, (_, n): Bed => { const u = l - 1.1 - n * 2.1; return { x: f.a[0] + ux * u, z: f.a[1] + uz * u, yaw: Math.atan2(ux, uz) + (hash(i, n) - .5) * .5 + (hash(i, n + 5) < .4 ? Math.PI : 0), dx: ux, dz: uz, deck: true }; });
});
/** Dry spots just above the waves near a point, for as many as asked. Null height means no ground is loaded there. */
export function beachBeds(x: number, z: number, n: number, at: (x: number, z: number) => number, lake: number): Bed[] {
  const out: Bed[] = []; for (let i = 0; i < 1200 && out.length < n; i++) {
    const X = x + (hash(i, 3) - .5) * 90, Z = z + (hash(i, 9) - .5) * 90, y = at(X, Z) - lake; if (y < .25 || y > .9 || out.some(b => Math.hypot(b.x - X, b.z - Z) < 1.9)) continue; const gx = at(X + 2, Z) - at(X - 2, Z), gz = at(X, Z + 2) - at(X, Z - 2), g = Math.hypot(gx, gz); if (g < .1 || g > 1.6) continue; const dx = -gx / g, dz = -gz / g; if (at(X + dx * 9, Z + dz * 9) > lake - .4) continue;
    if (out.length && Math.hypot(out[0].x - X, out[0].z - Z) > 14) continue; out.push({ x: X, z: Z, yaw: Math.atan2(dx, dz) + (hash(i, 5) - .5) * 2.2, dx, dz, deck: false });
  } return out;
}

/** How near they are drawn, how near they look up, how near they go, and seals at once. */
const FAR = 170, WARY = 24, SHY = 9, N = 14, rnd = (a: number, b: number) => a + Math.random() * (b - a), turn = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
interface Seal { bed: Bed | null; p: THREE.Vector3; yaw: number; st: 'rest' | 'go' | 'swim'; /** Head and tail up, 0 to 1. */ up: number; wet: number; t: number; ph: number; s: number; /** Swimming: how far its head is out, 0 to 1. */ out: number }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = new THREE.Vector3(), P = new THREE.Vector3();
class Seals {
  private asked = false; private body?: THREE.InstancedMesh; private pose!: THREE.InstancedBufferAttribute; private beds: Bed[] = []; private all: Seal[] = []; private look = 0; private beaches = new Set<number>();
  private async load() {
    const L = await parts('seal'), g = mergeGeometries([L.get('seal')!.g, L.get('face')!.g])!, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }); this.pose = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); g.setAttribute('pose', this.pose);
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pose;varying vec3 vO;varying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vC=pose.yz;{float h=max(0.,transformed.z-.12),b=max(0.,-transformed.z-.25);transformed.y+=pose.x*(h*h*1.1+b*b*.55);transformed.z-=pose.x*(h*h*.3-b*b*.2);}');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vO;varying vec2 vC;float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
        .replace('#include <color_fragment>', `{float skin=step(.5,vColor.r),back=smoothstep(.05,.3,vO.y),q=n3(vO*30.+n3(vO*21.)*2.2+vC.y*31.),w=n3(vO*9.+vC.y*17.);vec3 pale=mix(vec3(.50,.47,.41),vec3(.30,.29,.27),back),c=mix(pale,vec3(.10,.10,.10),smoothstep(.56,.7,q*.75+w*.35)*(.45+.45*back));c=mix(c,vec3(.17,.165,.16),step(.62,fract(vC.y*3.7))*.45);c*=mix(1.,.45,vC.x);diffuseColor.rgb=mix(vec3(.012),c,skin);}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.28,max(vC.x,1.-step(.5,vColor.r)));');
    };
    const b = this.body = new THREE.InstancedMesh(g, m, N); b.count = 0; b.visible = false; b.frustumCulled = false; b.castShadow = b.receiveShadow = true; G.scene.add(b); this.beds = floatBeds(layout().floats);
  }
  /** Fills the beds that come within sight, and forgets seals left far behind. */
  private scout() {
    const p = G.player.p, lake = G.world.meta.lake, T = G.world.T; for (const [i, [x, z, n]] of HAULS.entries()) if (!this.beaches.has(i) && Math.hypot(x - p.x, z - p.z) < 400) { this.beaches.add(i); this.beds.push(...beachBeds(x, z, n, (a, b) => T.at(a, b), lake)); }
    this.all = this.all.filter(s => Math.hypot(s.p.x - p.x, s.p.z - p.z) < FAR && !(s.st === 'swim' && s.bed && Math.hypot(s.bed.x - p.x, s.bed.z - p.z) > 90));
    for (const b of this.beds) { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d > FAR - 15 || d < 45 && this.all.length || this.all.length >= N - 2 || this.all.some(s => s.bed === b)) continue; this.all.push({ bed: b, p: new THREE.Vector3(b.x, b.deck ? lake + .5 : T.at(b.x, b.z), b.z), yaw: b.yaw, st: d < SHY + 3 ? 'swim' : 'rest', up: rnd(0, .5), wet: 0, t: rnd(2, 9), ph: rnd(0, 99), s: rnd(.88, 1.12), out: 0 }); }
    if (this.all.filter(s => s.st === 'swim').length < 2) { const s: Seal = { bed: null, p: new THREE.Vector3(), yaw: 0, st: 'swim', up: 0, wet: 1, t: rnd(1, 12), ph: rnd(0, 99), s: rnd(.9, 1.05), out: 0 }; if (this.dive(s)) this.all.push(s); }
  }
  /** Moves a swimmer under water to somewhere it can come up: near the player if there is water there, or else near where it went in. */
  private dive(s: Seal) { const p = G.player.p, lake = G.world.meta.lake; for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), r = rnd(13, 30), c = i < 20 || !s.bed ? p : s.p, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (Math.hypot(x - p.x, z - p.z) < 12 || G.world.T.at(x, z) > lake - 1.4 || G.world.T.at(x + 3, z) > lake - 1 || G.world.T.at(x, z + 3) > lake - 1 || this.busy(x, z)) continue; s.p.set(x, lake - 2, z); s.yaw = Math.atan2(p.x - x, p.z - z); return true; } return false; }
  private boats?: { x: number; z: number }[]; private floats?: Float[];
  /** Is there a boat or a float where a head would come up? */
  private busy(x: number, z: number) { if (!this.boats) { const L = layout(); this.boats = L.boats; this.floats = L.floats; } return this.boats!.some(b => Math.hypot(b.x - x, b.z - z) < 8) || this.floats!.some(f => { const dx = f.b[0] - f.a[0], dz = f.b[1] - f.a[1], k = Math.max(0, Math.min(1, ((x - f.a[0]) * dx + (z - f.a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(f.a[0] + dx * k - x, f.a[1] + dz * k - z) < f.w / 2 + 1; }); }
  update(dt: number) {
    if (REGION.id !== 'pa' || !G.playing) return; const p = G.player.p; if (!this.asked) { if (p.z > 700) return; this.asked = true; void this.load().catch(e => console.warn('seals', e)); } const B = this.body; if (!B) return; if ((this.look -= dt) < 0) { this.look = 1.5; this.scout(); }
    const lake = G.world.meta.lake, T = G.world.T; let n = 0;
    for (const s of this.all) {
      const dx = p.x - s.p.x, dz = p.z - s.p.z, d = Math.hypot(dx, dz); s.ph += dt; s.t -= dt; let pitch = 0, y = s.p.y, up = 0, wag = 0;
      if (s.st === 'rest') { up = d < WARY ? .95 : .16 + .3 * Math.max(0, Math.sin(s.ph * .13)); if (d < WARY) s.yaw += Math.max(-.25, Math.min(.25, turn(Math.atan2(dx, dz) - s.yaw))) * dt * .3; if (d < SHY && Math.abs(p.y - y) < 5) { s.st = 'go'; s.t = 12; } }
      else if (s.st === 'go') {
        const b = s.bed!, hop = Math.abs(Math.sin(s.ph * 5.2)); s.yaw += turn(Math.atan2(b.dx, b.dz) - s.yaw) * (1 - Math.exp(-3.5 * dt)); up = .2 + hop * .7; const v = 1.1 + hop * 1.3; s.p.x += Math.sin(s.yaw) * v * dt; s.p.z += Math.cos(s.yaw) * v * dt; const off = b.deck ? (s.p.x - b.x) * b.dx + (s.p.z - b.z) * b.dz > (Math.hypot(b.x - s.p.x, b.z - s.p.z) > 2.6 ? .4 : 1.5) : T.at(s.p.x, s.p.z) < lake - .3;
        if (off) { s.p.y -= dt * 1.7; pitch = .5; s.wet = 1; if (y >= lake - .1 && s.p.y < lake - .1) G.snd.shore('splash', Math.min(.35, 4 / (d + 6))); if (s.p.y < lake - 1) { s.st = 'swim'; s.t = rnd(3, 6); s.out = 0; } } else { s.p.y = b.deck ? lake + .5 + hop * .05 : T.at(s.p.x, s.p.z) + hop * .05; pitch = b.deck ? 0 : -Math.atan(T.at(s.p.x + Math.sin(s.yaw) * .5, s.p.z + Math.cos(s.yaw) * .5) - T.at(s.p.x - Math.sin(s.yaw) * .5, s.p.z - Math.cos(s.yaw) * .5)); }
      } else {
        s.wet = 1; if (s.t < 0) { if (s.out > .5) { s.t = -1; s.out -= dt * .7; if (s.out <= .5) s.t = rnd(5, 16); } else if (this.dive(s)) { s.t = rnd(9, 20); s.out = .6; } else s.t = 8; }
        /* out > .5: up and watching. Below that it is under water and not drawn */ if (s.out > .5 && s.t > 0) s.out = Math.min(1, s.out + dt * .35); if (d < SHY) s.t = Math.min(s.t, 0); s.yaw += turn(Math.atan2(dx, dz) - s.yaw) * (1 - Math.exp(-1.2 * dt)); const k = (s.out - .5) * 2; if (s.out <= .5) continue; pitch = -.75; up = -.3; s.p.y = lake - 1.15 * s.s + k * .67 * s.s + Math.sin(s.ph * 1.7) * .025; wag = Math.sin(s.ph * .9) * .05;
      }
      if (s.st === 'rest' && !s.bed!.deck) { const c = Math.sin(s.yaw) * .5, e = Math.cos(s.yaw) * .5; pitch = -Math.atan(T.at(s.p.x + c, s.p.z + e) - T.at(s.p.x - c, s.p.z - e)); } if (s.st === 'rest') s.wet = Math.max(0, s.wet - dt / 60);
      s.up += (up - s.up) * (1 - Math.exp((s.st === 'go' ? -14 : -2.2) * dt)); if (n >= N) break; E.set(pitch, s.yaw, wag); this.pose.setXYZ(n, s.up, s.wet, s.s * 7.31 % 1); B.setMatrixAt(n++, M.compose(P.copy(s.p), Q.setFromEuler(E), S.setScalar(s.s)));
    }
    B.count = n; B.visible = n > 0; B.instanceMatrix.needsUpdate = this.pose.needsUpdate = true;
  }
  /** For tests in the page. */
  stats() { return { beds: this.beds.length, at: this.all.map(s => [...s.p.toArray().map(v => +v.toFixed(2)), s.st, +s.out.toFixed(2)]) }; }
}
export const seals = new Seals();
