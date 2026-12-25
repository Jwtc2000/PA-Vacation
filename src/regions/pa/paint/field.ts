/** Splat Creek Paintball as it stands on the gravel by Valley Creek: the bunkers, the net round the field, the booth where a match starts, and what is solid about them.
 *  Where everything stands comes from the rules (server/paint.js), so what a player sees is what stops a paintball. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { G } from '../../../core/ctx';
import { CG, grp } from '../../../world/world';
import { BUNKERS, FIELD, NAME, NET, toWorld, type Bunker } from '../../../../server/paint.js';

/** Where the booth stands, beside the middle of the field. */
export const BOOTH = toWorld(0, -(FIELD.W / 2 + 8));
/** The gap in the net by the booth, along the field, and how wide. */
const GATE = 2.2;
const INK = '#0b2530', SEA = '#11596b', SOCKEYE = '#ff8a66', SNOW = '#eef3ef', TIDE = '#2f8f97', FOG = '#a9d3d6', WOOD = '#8a6a48', BARK = '#5b4634';
const mat = (c: string, rough = .7) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });
const y0 = (x: number, z: number) => G.world.T.at(x, z);
/** The turn that lays the field's long side along a model's x. */
const turn = (t = 0) => -(FIELD.yaw + t);

function canvas(w: number, hgt: number, f: (q: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = hgt; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
/** Air-filled bunkers have a seam and a number, like the real ones. */
function skin(c: string, n: number) { return new THREE.MeshStandardMaterial({ roughness: .55, map: canvas(256, 128, q => { q.fillStyle = c; q.fillRect(0, 0, 256, 128); q.fillStyle = 'rgba(11,37,48,.22)'; q.fillRect(0, 60, 256, 5); q.fillRect(0, 118, 256, 10); q.fillStyle = 'rgba(238,243,239,.9)'; q.font = '800 44px "Bricolage Grotesque Variable",sans-serif'; q.textAlign = 'center'; q.fillText(String(n), 64, 48); q.fillText(String(n), 192, 48); }) }); }

function bunker(b: Bunker, i: number): THREE.Object3D {
  const g = new THREE.Group(), tone = [FOG, SNOW, TIDE, SOCKEYE][i % 4], add = (m: THREE.Mesh) => { m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  if (b.k === 'can') { add(new THREE.Mesh(new THREE.CylinderGeometry(b.r!, b.r!, b.h - .25, 24), skin(tone, i))).position.y = (b.h - .25) / 2; const top = add(new THREE.Mesh(new THREE.SphereGeometry(b.r!, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(tone, .55))); top.scale.y = .3; top.position.y = b.h - .25; }
  else if (b.k === 'wedge') { const m = add(new THREE.Mesh(new THREE.ConeGeometry(b.r! * 1.12, b.h, 4, 1), skin(tone, i))); m.position.y = b.h / 2; m.rotation.y = Math.PI / 4; }
  else if (b.k === 'wall') add(new THREE.Mesh(new RoundedBoxGeometry(b.a! * 2, b.h, b.b! * 2, 4, .16), skin(tone, i))).position.y = b.h / 2;
  else if (b.k === 'low' || b.k === 'logs') { const bark = mat(BARK, .95), cut = mat(WOOD, .9), r = b.k === 'low' ? b.h / 2 : .4, L: [number, number][] = b.k === 'low' ? [[0, r]] : [[-.42, r], [.42, r], [0, r * 2.7]];
    for (const [z, y] of L) { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, b.a! * 2, 14), [bark, cut, cut])); m.rotation.z = Math.PI / 2; m.position.set(0, y, z); } }
  else { const frame = mat(INK, .6), mesh = new THREE.MeshStandardMaterial({ roughness: .8, transparent: true, alphaTest: .4, side: THREE.DoubleSide, map: canvas(64, 64, q => { q.strokeStyle = SOCKEYE; q.lineWidth = 5; for (let k = 0; k <= 64; k += 16) { q.beginPath(); q.moveTo(k, 0); q.lineTo(k, 64); q.moveTo(0, k); q.lineTo(64, k); q.stroke(); } }) }); mesh.map!.wrapS = mesh.map!.wrapT = THREE.RepeatWrapping; mesh.map!.repeat.set(4, 2);
    for (let k = 0; k < 2; k++) { const box = add(new THREE.Mesh(new THREE.BoxGeometry(b.a! * 2 - .06, b.h / 2 - .05, b.b! * 2 - .06), mesh)); box.position.y = b.h / 4 + k * b.h / 2; const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(b.a! * 2, b.h / 2 - .02, b.b! * 2)), new THREE.LineBasicMaterial({ color: INK })); e.position.copy(box.position); g.add(e); const core = add(new THREE.Mesh(new THREE.BoxGeometry(b.a! * 2 - .3, b.h / 2 - .3, b.b! * 2 - .3), frame)); core.position.copy(box.position); } }
  const [x, z] = toWorld(b.u, b.v); g.position.set(x, y0(x, z), z); g.rotation.y = turn(b.t); return g;
}
/** Posts and a net round the field, with a way in by the booth. */
function net(g: THREE.Group, solid: (x: number, z: number, a: number, hgt: number, b: number, t: number) => void) {
  const post = mat(SEA, .5), web = new THREE.MeshBasicMaterial({ transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false, map: canvas(64, 64, q => { q.strokeStyle = INK; q.lineWidth = 1.5; for (let k = 0; k <= 64; k += 8) { q.beginPath(); q.moveTo(k, 0); q.lineTo(k, 64); q.moveTo(0, k); q.lineTo(64, k); q.stroke(); } }) }); web.map!.wrapS = web.map!.wrapT = THREE.RepeatWrapping;
  const hl = FIELD.L / 2, hw = FIELD.W / 2, run = (u0: number, v0: number, u1: number, v1: number) => {
    const len = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(len / 6.5)), [mx, mz] = toWorld((u0 + u1) / 2, (v0 + v1) / 2), t = Math.atan2(v1 - v0, u1 - u0), m = web.clone(); m.map = web.map!.clone(); m.map.repeat.set(len * 2, NET * 2); m.map.needsUpdate = true;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(len, NET), m); p.position.set(mx, y0(mx, mz) + NET / 2, mz); p.rotation.y = turn(t); g.add(p); solid(mx, mz, len / 2, NET / 2, .06, t);
    for (let i = 0; i <= n; i++) { const [x, z] = toWorld(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n), q = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, NET + .2, 8), post); q.position.set(x, y0(x, z) + NET / 2, z); q.castShadow = true; g.add(q); }
  };
  run(-hl, hw, hl, hw); run(-hl, -hw, -hl, hw); run(hl, -hw, hl, hw); run(-hl, -hw, -GATE / 2, -hw); run(GATE / 2, -hw, hl, -hw);
}
function booth(g: THREE.Group, solid: (x: number, z: number, a: number, hgt: number, b: number, t: number) => void) {
  const [x, z] = BOOTH, y = y0(x, z), B = new THREE.Group(), add = (m: THREE.Mesh, px: number, py: number, pz: number) => { m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true; B.add(m); return m; };
  add(new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.5, 2.6), mat(SEA, .85)), 0, 1.25, 0); add(new THREE.Mesh(new THREE.BoxGeometry(4.8, .16, 3.4), mat(INK, .6)), 0, 2.62, .25).rotation.x = .07; add(new THREE.Mesh(new THREE.BoxGeometry(3.4, .1, .7), mat(WOOD, .8)), 0, 1.05, 1.5); add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, .06), mat(INK, .9)), 0, 1.72, 1.31);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.05), new THREE.MeshStandardMaterial({ roughness: .7, map: canvas(736, 168, q => { q.fillStyle = SNOW; q.fillRect(0, 0, 736, 168); for (const [c, px, py, r] of [[SOCKEYE, 70, 60, 46], [TIDE, 668, 104, 52], [SOCKEYE, 630, 40, 16], [TIDE, 112, 126, 14]] as [string, number, number, number][]) { q.fillStyle = c; q.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, k = r * (i % 2 ? .62 : 1); q.lineTo(px + Math.cos(a) * k, py + Math.sin(a) * k); } q.fill(); } q.fillStyle = INK; q.textAlign = 'center'; q.font = '800 76px "Bricolage Grotesque Variable",sans-serif'; q.fillText('SPLAT CREEK', 368, 84); q.font = '700 40px "Bricolage Grotesque Variable",sans-serif'; q.fillText('PAINTBALL · WALK ON PLAY', 368, 138); }) })); sign.position.set(0, 3.3, 1.2); B.add(sign); const back = sign.clone(); back.rotation.y = Math.PI; back.position.z = 1.16; B.add(back);
  for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.1, 6), mat(INK)), s * 2.2, 3.2, 1.18);
  // air tanks and a rack of masks on the counter
  for (let i = 0; i < 4; i++) { const t = add(new THREE.Mesh(new THREE.CapsuleGeometry(.07, .28, 4, 10), mat(i % 2 ? SOCKEYE : TIDE, .35)), -1.3 + i * .32, 1.3, 1.55); t.rotation.z = .12 * (i - 1.5); }
  for (let i = 0; i < 3; i++) add(new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8, 0, Math.PI), mat(INK, .3)), .5 + i * .42, 1.2, 1.6).rotation.x = -.3;
  B.position.set(x, y, z); B.rotation.y = turn(); g.add(B); solid(x, z, 2.1, 1.3, 1.3, 0);
  // benches for whoever is out
  for (const s of [-1, 1]) { const [bx, bz] = toWorld(s * 10.5, -(FIELD.W / 2 + 4.6)), bench = new THREE.Mesh(new THREE.BoxGeometry(5.5, .08, .42), mat(WOOD, .85)); bench.position.set(bx, y0(bx, bz) + .46, bz); bench.rotation.y = turn(); bench.castShadow = true; g.add(bench); for (const k of [-2.4, 2.4]) { const [lx, lz] = toWorld(s * 10.5 + k, -(FIELD.W / 2 + 4.6)), leg = new THREE.Mesh(new THREE.BoxGeometry(.08, .46, .4), mat(INK)); leg.position.set(lx, y0(lx, lz) + .23, lz); leg.rotation.y = turn(); g.add(leg); } }
}
/** Builds the place. Everything goes into one group. */
export function build(): THREE.Group {
  const g = new THREE.Group(); g.name = 'paintball'; const R = G.R, q = (t: number) => { const a = turn(t) / 2; return { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }; };
  const solid = (x: number, z: number, a: number, hgt: number, b: number, t: number) => { G.phys.createCollider(R.ColliderDesc.cuboid(a, hgt, b).setTranslation(x, y0(x, z) + hgt, z).setRotation(q(t)).setCollisionGroups(grp(CG.PROP, 0xffff))); };
  BUNKERS.forEach((b, i) => { g.add(bunker(b, i)); const [x, z] = toWorld(b.u, b.v); if (b.r !== undefined) G.phys.createCollider(R.ColliderDesc.cylinder(b.h / 2, b.k === 'wedge' ? b.r * .8 : b.r).setTranslation(x, y0(x, z) + b.h / 2, z).setCollisionGroups(grp(CG.PROP, 0xffff))); else solid(x, z, b.a!, b.h / 2, b.b!, b.t); });
  net(g, solid); booth(g, solid);
  // the two ends, in their team's colour
  for (const s of [-1, 1]) { const [x, z] = toWorld(s * (FIELD.L / 2 - 3.2), 0), m = new THREE.Mesh(new THREE.BoxGeometry(1.2, .02, FIELD.W - 6), new THREE.MeshBasicMaterial({ color: s < 0 ? SOCKEYE : TIDE, transparent: true, opacity: .5, depthWrite: false })); m.rotation.y = turn(); m.position.set(x, y0(x, z) + .04, z); g.add(m); }
  void NAME; G.scene.add(g); return g;
}
