/** The van that gets bashed: a wedge-nosed minivan of the middle eighties, painted by hand in the other team's orange and blue. Its shape comes from server/bash.js. Its sheet metal
 *  is a fine net that every hit pushes in and scrapes bare, its panes crack and fall out, and lamps, mirrors, bumpers and hubcaps come off and roll away. The same hits always make
 *  the same van, so somebody who comes late sees the one everybody else has. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { Kit, KM } from '../../../world/kit';
import { hash } from '../../../world/types';
import { BELT, EDGE, KNOT, LONG, LOT, PARTS, SILL, WAIST, WINDOWS, along, skin, toMap } from '../../../../server/bash.js';
import { BLUE, ORANGE, SNOW, canvas, shoe, text } from './colors';

const NA = 108, NT = 92, W = 2048, H = 2048, AXLES = [1.42, -1.5], WHEEL = .33, DEEP = .32;
type C2 = CanvasRenderingContext2D; type V3 = [number, number, number];
const V = new THREE.Vector3(), U = new THREE.Vector3(), N = new THREE.Vector3();
/** Which way is out of the body at a, t. */
export function outward(a: number, t: number, o = new THREE.Vector3()) { const e = .004, p = skin(a - e, t), q = skin(a + e, t), r = skin(a, t - e * 2), s = skin(a, t + e * 2); return o.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).cross(V.set(s[0] - r[0], s[1] - r[1], s[2] - r[2])).normalize().negate(); }

/** The paint job, one picture for the whole body: along it from the front to the back, down it from the right sill over the roof to the left one. */
function paint(c: C2) {
  const X = (a: number) => a * W, Y = (t: number) => (t + 1) / 2 * H, low = (y: number) => WAIST + (1 - WAIST) * (BELT - y) / (BELT - SILL); c.fillStyle = ORANGE; c.fillRect(0, 0, W, H);
  c.fillStyle = BLUE; for (const s of [1, -1]) { c.beginPath(); const L: [number, number][] = [[KNOT[2], .8], [along(.6), .72], [along(-.6), .62], [along(-2), .5], [1, .5], [1, .4], [along(-2), .4], [along(-.6), .52], [along(.6), .62], [KNOT[2], .72]]; for (const [a, y] of L) c.lineTo(X(a), Y(s * low(y))); c.fill(); } // a stripe that rises to the back
  c.fillStyle = BLUE; c.fillRect(X(KNOT[2]), Y(-.09), X(KNOT[8]) - X(KNOT[2]), Y(.09) - Y(-.09)); c.fillStyle = SNOW; for (const t of [-.12, .105]) c.fillRect(X(KNOT[2]), Y(t), X(KNOT[8]) - X(KNOT[2]), 14);
  // brush marks and runs: it was painted in a week, with donated paint
  for (let i = 0; i < 900; i++) { c.globalAlpha = .05 + hash(i, 4) * .06; c.fillStyle = hash(i, 1) < .5 ? '#fff' : '#000'; c.fillRect(hash(i, 2) * W, hash(i, 3) * H, 40 + hash(i, 5) * 160, 2 + hash(i, 6) * 4); } c.globalAlpha = 1;
  /** Draws upright on one side of the van: s 1 the left, -1 the right. */
  const on = (s: number, z: number, y: number, f: () => void) => { c.save(); c.translate(X(along(z)), Y(s * low(y))); if (s < 0) c.rotate(Math.PI); f(); c.restore(); };
  for (const s of [1, -1]) { on(s, -.1, .85, () => text(c, 'PONIES', 0, 0, 100, SNOW, 520)); on(s, -.05, .45, () => text(c, 'PLEASE HIT HERE', 0, 0, 40, SNOW, 480)); on(s, -1.62, .88, () => shoe(c, 0, 0, 46, SNOW, BLUE)); on(s, .98, .82, () => text(c, 'NEIGH', 0, 0, 44, SNOW, 200)); }
  c.save(); c.translate(X((KNOT[2] + KNOT[3]) / 2), Y(0)); c.rotate(Math.PI / 2); shoe(c, 0, 0, 88, SNOW, BLUE); c.restore(); c.save(); c.translate(X((KNOT[5] + KNOT[6]) / 2), Y(0)); c.rotate(-Math.PI / 2); text(c, 'BOO', 0, 0, 230, SNOW); c.restore(); c.save(); c.translate(X(KNOT[8] + .045), Y(0)); c.rotate(-Math.PI / 2); text(c, 'MILE HIGH, FIVE BUCKS', 0, 0, 50, SNOW, 560); c.restore();
  // grille
  c.fillStyle = '#16181b'; c.fillRect(X(KNOT[1] + .006), Y(-.17), X(KNOT[2] - .004) - X(KNOT[1] + .006), Y(.17) - Y(-.17)); c.fillStyle = '#54595f'; for (let i = 0; i < 4; i++) c.fillRect(X(KNOT[1] + .009 + i * .008), Y(-.165), 3, Y(.165) - Y(-.165));
  // door gaps, handles, the sliding door's rail
  c.strokeStyle = 'rgba(12,12,16,.75)'; c.lineWidth = 4; const seam = (s: number, z: number, t0 = EDGE + .02) => { c.beginPath(); c.moveTo(X(along(z)), Y(s * t0)); c.lineTo(X(along(z)), Y(s * .97)); c.stroke(); }; for (const s of [1, -1]) { for (const z of [1, -.05, ...s < 0 ? [-1.05] : []]) seam(s, z); c.fillStyle = '#1b1d20'; c.fillRect(X(along(s < 0 ? -.05 : .12)), Y(s * low(.93)) - 6, 44, 12); } c.beginPath(); c.moveTo(X(along(-1.05)), Y(-low(.9))); c.lineTo(X(along(-1.95)), Y(-low(.9))); c.stroke();
  c.beginPath(); c.moveTo(X(KNOT[3] - .004), Y(-.36)); c.lineTo(X(KNOT[3] - .004), Y(.36)); c.stroke(); c.strokeRect(X(KNOT[7] + .003), Y(-.35), X(KNOT[9]) - X(KNOT[7]) - 40, Y(.35) - Y(-.35));
  // rubber round the panes, then holes where they are, and holes for the wheels
  for (const w of WINDOWS) { const x = X(w.a0), y = Y(w.t0), a = X(w.a1) - x, b = Y(w.t1) - y; c.fillStyle = '#15171a'; c.beginPath(); c.roundRect(x - 12, y - 12, a + 24, b + 24, 26); c.fill(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.beginPath(); c.roundRect(x, y, a, b, 18); c.fill(); c.globalCompositeOperation = 'source-over'; }
  c.globalCompositeOperation = 'destination-out'; for (const s of [1, -1]) for (const z of AXLES) { c.beginPath(); for (let i = 0; i <= 24; i++) { const k = i / 24 * Math.PI, yy = WHEEL + Math.sin(k) * .4; c.lineTo(X(along(z + Math.cos(k) * .4)), Y(s * Math.min(1, low(yy)))); } c.lineTo(X(along(z - .4)), Y(s * 1.05)); c.lineTo(X(along(z + .4)), Y(s * 1.05)); c.fill(); } c.globalCompositeOperation = 'source-over';
}
/** Cracks that run out from a few blows. */
const cracks = () => canvas(256, 256, c => { c.clearRect(0, 0, 256, 256); c.fillStyle = 'rgba(214,228,232,.3)'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(245,250,250,.95)'; for (const [x, y] of [[88, 104], [178, 160]]) { for (let i = 0; i < 17; i++) { let a = i / 17 * 6.283 + hash(i, x) * .3, u = x, v = y; c.lineWidth = 1.8; c.beginPath(); c.moveTo(u, v); for (let j = 0; j < 7; j++) { a += (hash(i * 9 + j, y) - .5) * .7; u += Math.cos(a) * 20; v += Math.sin(a) * 20; c.lineTo(u, v); } c.stroke(); } for (const r of [9, 20, 34, 52]) { c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i <= 17; i++) { const a = i / 17 * 6.283, q = r * (.85 + hash(i, r) * .3); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.stroke(); } } });

/** A net over part of the body. lift: metres off the skin. */
class Net {
  g = new THREE.BufferGeometry(); pos: Float32Array; home: Float32Array; wear: Float32Array; private P: THREE.BufferAttribute; private dirty = false;
  constructor(a0: number, a1: number, t0: number, t1: number, na: number, nt: number, lift = 0, flip = false) {
    const n = (na + 1) * (nt + 1), uv = new Float32Array(n * 2), ix: number[] = []; this.pos = new Float32Array(n * 3); this.wear = new Float32Array(n);
    /* more lines where the shape turns sharply: at its corners */ const at = (i: number) => { if (a0 > 0) return a0 + (a1 - a0) * i / na; const L = [0, .025, KNOT[1] - .012, KNOT[1] + .012, KNOT[2] - .012, KNOT[2] + .012, KNOT[7] - .02, KNOT[7] + .02, KNOT[8] - .01, KNOT[8] + .01, 1], Q = [0, 3, 6, 9, 13, 17, na - 24, na - 18, na - 9, na - 5, na]; let k = 1; while (k < Q.length - 1 && Q[k] < i) k++; return L[k - 1] + (L[k] - L[k - 1]) * (i - Q[k - 1]) / (Q[k] - Q[k - 1]); };
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nt; j++) { const a = at(i), t = t0 + (t1 - t0) * j / nt, o = i * (nt + 1) + j, p = skin(a, t); if (lift) { outward(Math.max(.005, Math.min(.995, a)), t, N); p[0] += N.x * lift; p[1] += N.y * lift; p[2] += N.z * lift; } this.pos.set(p, o * 3); uv.set(a0 > 0 ? [i / na, j / nt] : [a, 1 - (t + 1) / 2], o * 2); if (i < na && j < nt) { const q = o + nt + 1; ix.push(...flip ? [o, q, o + 1, q, q + 1, o + 1] : [o, o + 1, q, q, o + 1, q + 1]); } }
    this.home = this.pos.slice(); this.P = new THREE.BufferAttribute(this.pos, 3); this.P.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute('position', this.P); this.g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.g.setAttribute('wear', new THREE.BufferAttribute(this.wear, 1)); this.g.setIndex(ix); this.g.computeVertexNormals();
  }
  /** Pushes everything within r of p in along d. */
  dent(p: V3, d: THREE.Vector3, r: number, deep: number, seed: number) {
    const P = this.pos, H0 = this.home; for (let i = 0, k = 0; i < P.length; i += 3, k++) {
      const x = H0[i] - p[0], y = H0[i + 1] - p[1], z = H0[i + 2] - p[2], q = (x * x + y * y + z * z) / (r * r); if (q >= 1) continue; const f = (1 - q) ** 2, was = Math.hypot(P[i] - H0[i], P[i + 1] - H0[i + 1], P[i + 2] - H0[i + 2]), m = deep * f * (1 + (hash(k, seed) - .5) * .5) * Math.max(0, 1 - was / DEEP) /* bent metal bends less and less */; P[i] += d.x * m; P[i + 1] += d.y * m; P[i + 2] += d.z * m; const u = P[i] - H0[i], v = P[i + 1] - H0[i + 1], w = P[i + 2] - H0[i + 2], l = Math.hypot(u, v, w); if (l > DEEP) { const s = DEEP / l; P[i] = H0[i] + u * s; P[i + 1] = H0[i + 1] + v * s; P[i + 2] = H0[i + 2] + w * s; } if (q < .3) this.wear[k] = Math.min(1, this.wear[k] + (1 - q / .3) * (.18 + deep * 1.6)); this.dirty = true;
    }
  }
  flush() { if (!this.dirty) return; this.dirty = false; this.P.needsUpdate = true; this.g.attributes.wear.needsUpdate = true; this.g.computeVertexNormals(); }
  reset() { this.pos.set(this.home); this.wear.fill(0); this.dirty = true; this.flush(); }
}

interface Loose { m: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; r: number; still: boolean }
const SHARDS = 420;
export class Van {
  root = new THREE.Group(); private body: Net; private panes: { net: Net; m: THREE.Mesh }[]; private parts: THREE.Mesh[] = []; private loose: Loose[] = []; private clear: THREE.Material; private broken: THREE.Material; private n = 0; private tilt = 0;
  private shards: THREE.InstancedMesh; private S = Array.from({ length: SHARDS }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), r: new THREE.Euler(), s: 0, live: false })); private nS = 0; private o = new THREE.Object3D(); private rock = 0; private away = new THREE.Vector3();
  constructor(scene: THREE.Object3D) {
    const map = canvas(W, H, paint), skinM = new THREE.MeshStandardMaterial({ map, roughness: .5, metalness: .1, alphaTest: .5, side: THREE.DoubleSide }); skinM.onBeforeCompile = s => { // scraped to primer and bare metal where the bats land, dark on the inside
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wear;varying float vWear;varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWear=wear;vAt=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWear;varying vec3 vAt;float bare;float hsh(vec3 p){return fract(sin(dot(floor(p),vec3(12.99,78.23,37.72)))*43758.55);}').replace('#include <color_fragment>', '#include <color_fragment>\n{float n=hsh(vAt*vec3(46.,60.,30.))*.45+hsh(vAt*vec3(150.,170.,90.))*.3+hsh(vAt*17.)*.25;bare=smoothstep(n-.06,n+.06,vWear*.82);float rim=smoothstep(n-.2,n-.08,vWear*.82);diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.34,.33,.32),rim),vec3(.52,.54,.56),bare);if(!gl_FrontFacing)diffuseColor.rgb=vec3(.035);}').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.42,bare);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(metalness,.75,bare);');
    }; skinM.customProgramCacheKey = () => 'bashvan';
    this.body = new Net(0, 1, -1, 1, NA, NT); const add = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => { const q = new THREE.Mesh(g, m); q.castShadow = shadow; q.receiveShadow = true; q.frustumCulled = false; this.root.add(q); return q; }; const b = add(this.body.g, skinM); b.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .5, side: THREE.DoubleSide });
    this.clear = new THREE.MeshStandardMaterial({ color: '#18262b', roughness: .06, metalness: .5, transparent: true, opacity: .62, side: THREE.DoubleSide }); this.broken = new THREE.MeshStandardMaterial({ map: cracks(), roughness: .3, metalness: .2, transparent: true, side: THREE.DoubleSide });
    this.panes = WINDOWS.map(w => { const net = new Net(w.a0 - .002, w.a1 + .002, w.t0 - .006, w.t1 + .006, 14, 12, -.012); return { net, m: add(net.g, this.clear, false) }; });
    // what can be seen through the windows, and what it stands on
    const k = new Kit(), dark = { c: '#1a1b1d', g: .95 }; k.box(1.68, .08, 3.9, { p: [0, .4, -.1], ...dark }); k.box(1.5, .34, .4, { p: [0, .82, 1.12], c: '#26282b', g: .9 }); k.tor(.19, .018, { p: [.38, 1, .84], r: [-.5, 0, 0], c: '#111' }); for (const [x, z, w] of [[.4, .3, .5], [-.4, .3, .5], [0, -.62, 1.3], [0, -1.45, 1.3]]) { k.rbox(w, .18, .5, .05, { p: [x, .62, z], c: '#5b5148', g: 1 }); k.rbox(w, .62, .15, .05, { p: [x, .95, z - .28], r: [-.14, 0, 0], c: '#64594f', g: 1 }); }
    for (const z of AXLES) { k.cyl(.05, .05, 1.5, { p: [0, .32, z], r: [0, 0, Math.PI / 2], ...dark }, 8); for (const s of [1, -1]) { k.cyl(WHEEL, WHEEL, .19, { p: [s * .8, WHEEL - .05, z], r: [0, 0, Math.PI / 2], c: '#17181a', g: .95 }, 26); k.cyl(.2, .2, .2, { p: [s * .802, WHEEL - .05, z], r: [0, 0, Math.PI / 2], c: '#6b6f73', m: .6, g: .5 }, 18); k.box(.05, .62, .86, { p: [s * .62, .62, z], ...dark }); } }
    add(k.geo(), KM);
    PARTS.forEach(q => { const m = add(part(q.id), KM); this.seat(m, q); this.parts.push(m); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, -.4, .5, 0, -.2, -.1, 0, .6], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); this.shards = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#cfe3e4', roughness: .08, metalness: .4, side: THREE.DoubleSide }), SHARDS); this.shards.frustumCulled = false; for (let i = 0; i < SHARDS; i++) this.lay(i);
    this.root.position.set(LOT.x, 0, LOT.z); this.root.rotation.order = 'YXZ'; this.root.rotation.y = LOT.yaw; scene.add(this.root, this.shards);
  }
  /** Stands it on the ground, leaning with it. */
  place() { const h = (x: number, z: number) => G.world.T.at(...toMap(x, z)), f = h(0, 1.5), b = h(0, -1.5), l = h(.8, 0), r = h(-.8, 0); this.root.position.y = (f + b + l + r) / 4 + .05; this.root.rotation.x = -Math.atan2(f - b, 3); this.tilt = Math.atan2(l - r, 1.6); this.root.rotation.z = this.tilt; }
  show(on: boolean) { this.root.visible = this.shards.visible = on; }
  private seat(m: THREE.Object3D, q: { a: number; t: number }) { const p = skin(q.a, q.t); m.position.set(...p); outward(Math.max(.01, Math.min(.99, q.a)), q.t, N); m.rotation.set(0, Math.abs(q.a - .5) > .38 ? N.z > 0 ? 0 : Math.PI : q.t > 0 ? Math.PI / 2 : -Math.PI / 2, 0); m.visible = true; }
  reset() { this.n = 0; this.body.reset(); for (const q of this.panes) { q.net.reset(); q.m.visible = true; q.m.material = this.clear; } this.parts.forEach((m, i) => { this.root.add(m); this.seat(m, PARTS[i]); }); this.loose = []; this.S.forEach((s, i) => { s.s = 0; s.live = false; this.lay(i); }); this.shards.instanceMatrix.needsUpdate = true; }
  /** A bat lands. quiet: it happened before the player came, so nothing flies. */
  hit(a: number, t: number, p: number, quiet = false) {
    const at = skin(a, t), d = outward(Math.max(.01, Math.min(.99, a)), t, U).negate().clone(), r = .2 + .24 * p, deep = .022 + .085 * p, seed = ++this.n; this.body.dent(at, d, r, deep, seed); for (const q of this.panes) if (q.m.visible) q.net.dent(at, d, r, deep, seed); if (!quiet) { this.flush(); this.rock = Math.min(1, this.rock + .25 + p * .5); this.away.copy(d); }
  }
  flush() { this.body.flush(); for (const q of this.panes) q.net.flush(); }
  pane(i: number, s: number, quiet = false) { const q = this.panes[i]; if (s === 1) { q.m.material = this.broken; return; } if (!q.m.visible) return; q.m.visible = false; if (!quiet) this.burst(i, 64); }
  off(i: number, quiet = false) {
    const m = this.parts[i], id = PARTS[i].id; this.root.updateMatrixWorld(true); const p = m.getWorldPosition(new THREE.Vector3()), q = m.getWorldQuaternion(new THREE.Quaternion()), d = p.clone().sub(this.root.position).setY(0).normalize(); m.position.copy(p); m.quaternion.copy(q); this.root.parent!.add(m); const k: Loose = { m, v: d.multiplyScalar(quiet ? .6 : 1.4 + Math.random() * 1.8).setY(quiet ? .5 : 1.6 + Math.random() * 1.6), w: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(id.startsWith('bumper') ? 2 : 11), r: id.startsWith('bumper') ? .09 : id.startsWith('cap') ? .03 : .07, still: false }; this.loose.push(k); if (quiet) for (let n = 0; n < 90 && !k.still; n++) this.fly(k, .033);
  }
  private burst(i: number, n: number) { const w = WINDOWS[i]; this.root.updateMatrixWorld(true); for (let j = 0; j < n; j++) { const s = this.S[this.nS++ % SHARDS], a = w.a0 + Math.random() * (w.a1 - w.a0), t = w.t0 + Math.random() * (w.t1 - w.t0); s.p.set(...skin(a, t)).applyMatrix4(this.root.matrixWorld); outward(a, t, N).transformDirection(this.root.matrixWorld); s.v.copy(N).multiplyScalar(Math.random() * 2.6 - .5); s.v.x += Math.random() - .5; s.v.y += Math.random() * 1.6; s.v.z += Math.random() - .5; s.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); s.s = .025 + Math.random() * .06; s.live = true; } }
  private lay(i: number) { const s = this.S[i], o = this.o; o.position.copy(s.p); o.rotation.copy(s.r); o.scale.setScalar(s.s); o.updateMatrix(); this.shards.setMatrixAt(i, o.matrix); }
  private fly(k: Loose, dt: number) { k.v.y -= 9.8 * dt; k.m.position.addScaledVector(k.v, dt); k.m.rotateOnWorldAxis(N.copy(k.w).normalize(), k.w.length() * dt); const g = G.world.T.at(k.m.position.x, k.m.position.z) + k.r; if (k.m.position.y < g) { k.m.position.y = g; k.v.y = Math.abs(k.v.y) * .3; k.v.x *= .6; k.v.z *= .6; k.w.multiplyScalar(.55); if (Math.abs(k.v.y) < .35) { k.still = true; if (k.r < .05) k.m.rotation.set(-Math.PI / 2, 0, k.m.rotation.z); else k.m.rotation.set(0, k.m.rotation.y, 0); } } }
  update(dt: number) {
    for (const k of this.loose) if (!k.still) this.fly(k, dt); let any = false; this.S.forEach((s, i) => { if (!s.live) return; any = true; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.r.x += dt * 9; s.r.y += dt * 7; const g = G.world.T.at(s.p.x, s.p.z) + .02 + (i % 7) * .001; if (s.p.y < g) { s.p.y = g; s.live = false; s.r.set(0, s.r.y, 0); } this.lay(i); }); if (any) this.shards.instanceMatrix.needsUpdate = true;
    this.rock *= Math.exp(-dt * 6); this.root.rotation.z = this.tilt + this.away.x * -.018 * this.rock * Math.cos(G.t * 32); // it rocks on its springs
  }
}
/** Lamps, bumpers, mirrors and hubcaps, each looking along +z from its own middle. */
function part(id: string) {
  const k = new Kit(); if (id.startsWith('bumper')) { k.rbox(1.84, .2, .2, .06, { p: [0, 0, .06], c: '#2a2c30', g: .8 }); k.rbox(1.7, .05, .03, .01, { p: [0, .02, .165], c: '#a9adb1', m: .8, g: .3 }); k.box(.42, .13, .01, { p: [0, -.01, .185], c: '#efeee6', g: .6 }); k.box(.3, .05, .012, { p: [0, -.01, .186], c: '#33507a', g: .6 }); }
  else if (id.startsWith('lamp')) { k.rbox(.38, .17, .08, .02, { p: [0, 0, 0], c: '#85898d', m: .7, g: .3 }); k.rbox(.34, .13, .03, .01, { p: [0, 0, .045], c: '#e6edf0', g: .1, m: .2 }); k.rbox(.08, .13, .05, .01, { p: [id.endsWith('L') ? .22 : -.22, 0, .03], c: '#e58a1c', g: .3 }); }
  else if (id.startsWith('tail')) { k.rbox(.17, .36, .06, .02, { c: '#a5171c', g: .25 }); k.box(.13, .07, .065, { p: [0, -.08, .002], c: '#f0e6dc', g: .3 }); }
  else if (id.startsWith('mirror')) { k.box(.05, .05, .14, { p: [0, -.02, .05], c: '#1d1f22' }); k.rbox(.13, .15, .2, .03, { p: [0, .02, .16], c: '#1d1f22', g: .7 }); }
  else { k.cyl(.21, .215, .025, { r: [Math.PI / 2, 0, 0], p: [0, -.02, .02], c: '#c3c8cc', m: .85, g: .28 }, 24); k.cyl(.07, .08, .04, { r: [Math.PI / 2, 0, 0], p: [0, -.02, .035], c: '#8d9297', m: .8, g: .35 }, 14); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.box(.018, .1, .012, { p: [Math.sin(a) * .135, Math.cos(a) * .135 - .02, .036], r: [0, 0, -a], c: '#5e6367', g: .5 }); } }
  return k.geo();
}
export const METRES = LONG;
