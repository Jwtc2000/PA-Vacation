/** The place where Strait Face is played: a compass rose on the ground, bollards with a rope between them and four lanterns. Only there while a match is on. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { C } from '../palette';

const R = 3.45, GAP = .3, TAU = Math.PI * 2;
/** A compass rose, painted as if with a brush on worn ground. */
function rose() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!; g.translate(512, 512); const ring = (r: number, w: number, s = C.snow) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
  ring(492, 12); ring(430, 5); for (let i = 0; i < 72; i++) { g.save(); g.rotate(i / 72 * TAU); g.fillStyle = i % 2 ? C.snow : C.sockeye; g.fillRect(-19, -486, 38, i % 6 ? 26 : 50); g.restore(); }
  for (const [n, r, w, o] of [[8, 250, 34, .5 / 8], [4, 300, 50, .5 / 4], [4, 408, 66, 0]] as const) for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n + o) * TAU); for (const s of [-1, 1]) { g.fillStyle = s > 0 ? C.snow : n === 4 && !o ? C.sockeye : C.tide; g.beginPath(); g.moveTo(0, -r); g.lineTo(s * w, -w * 1.25); g.lineTo(0, 0); g.fill(); } g.restore(); }
  g.fillStyle = C.ink; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill(); ring(58, 8); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 510, q = Math.random(); g.globalAlpha = .1 + q * .5; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 1 + q * q * 16, 1 + Math.random() * 5, Math.random() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const glow = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, f = g.createRadialGradient(64, 64, 2, 64, 64, 64); f.addColorStop(0, 'rgba(255,214,150,.9)'); f.addColorStop(.25, 'rgba(255,180,100,.32)'); f.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
/** Builds it around x, z. The two people walk in through the gaps at each end of z. */
export function makeRing(x: number, z: number): THREE.Group {
  const o = new THREE.Group(), T = (a: number, b: number) => G.world.T.at(a, b), std = (c: string, rough = .8, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }), wood = std('#6b5138', .95), iron = std('#26343a', .5, .6), hemp = std('#c9b384', 1), add = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Vector3Tuple) => { const q = new THREE.Mesh(g, m); q.position.set(...p); q.castShadow = q.receiveShadow = true; o.add(q); return q; };
  // the paint follows the ground
  const f = new THREE.RingGeometry(.01, 3.1, 64, 14); f.rotateX(-Math.PI / 2); const P = f.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) P.setXYZ(i, x + P.getX(i), T(x + P.getX(i), z + P.getZ(i)) + .022, z + P.getZ(i)); f.computeVertexNormals();
  const paint = new THREE.Mesh(f, new THREE.MeshStandardMaterial({ map: rose(), transparent: true, opacity: .9, roughness: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); paint.receiveShadow = true; paint.renderOrder = 1; o.add(paint);
  const post = new THREE.CylinderGeometry(.1, .125, .92, 14), cap = new THREE.CylinderGeometry(.125, .125, .07, 14), band = new THREE.CylinderGeometry(.118, .12, .06, 14), halo = new THREE.SpriteMaterial({ map: glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.75, .85) });
  for (const s of [0, 1]) {
    const L = Array.from({ length: 5 }, (_, i) => { const a = s * Math.PI + GAP + (Math.PI - GAP * 2) * i / 4, px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R; return new THREE.Vector3(px, T(px, pz), pz); });
    L.forEach((p, i) => {
      add(post, wood, [p.x, p.y + .44, p.z]); add(cap, iron, [p.x, p.y + .93, p.z]); add(band, hemp, [p.x, p.y + .74, p.z]);
      if (i % 4 === 0) { add(new THREE.CylinderGeometry(.085, .1, .05, 10), iron, [p.x, p.y + .99, p.z]); add(new THREE.CylinderGeometry(.055, .055, .15, 10), flame, [p.x, p.y + 1.09, p.z]).castShadow = false; for (let j = 0; j < 4; j++) { const a = j * TAU / 4 + .4; add(new THREE.CylinderGeometry(.007, .007, .18, 5), iron, [p.x + Math.sin(a) * .078, p.y + 1.1, p.z + Math.cos(a) * .078]); } add(new THREE.ConeGeometry(.115, .09, 10), iron, [p.x, p.y + 1.23, p.z]); add(new THREE.TorusGeometry(.05, .008, 6, 14), iron, [p.x, p.y + 1.31, p.z]); const h = new THREE.Sprite(halo); h.position.set(p.x, p.y + 1.1, p.z); h.scale.setScalar(1.25); o.add(h); }
      const n = L[i + 1]; if (n) for (const up of [.74, .42]) { const m = p.clone().lerp(n, .5); m.y += up - .16; const a = p.clone(), b = n.clone(); a.y += up; b.y += up; const q = new THREE.QuadraticBezierCurve3(a, m, b); add(new THREE.TubeGeometry(q, 14, .021, 7), hemp, [0, 0, 0]); }
    });
  }
  return o;
}
export function dropRing(o: THREE.Group) { o.removeFromParent(); o.traverse(q => { const m = q as THREE.Mesh; if (!m.material) return; if ((m as unknown as THREE.Sprite).isSprite !== true) m.geometry?.dispose(); const t = m.material as THREE.MeshStandardMaterial; t.map?.dispose(); t.dispose(); }); }
