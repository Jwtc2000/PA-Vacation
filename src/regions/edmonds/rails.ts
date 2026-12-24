/** The railway that runs along the Edmonds waterfront, past the head of the ferry dock: track on its ballast, and crossings with gates and lights where streets cross it.
 *  The lines are OpenStreetMap's, from rails.json (tools/edmonds/clear_terminal.py). */
import * as THREE from 'three';
import { Kit, KM } from '../../world/kit';
import { quad } from '../pa/fleet/hull';
interface Rails { lines: number[][]; /** x, z, the street's width, the railway's heading. */ cross: [number, number, number, number][] }
const BED = 1.75, GAUGE = .76, H = .1;

/** Sleepers in ballast, repeating every 2.4 m. */
function bed() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#77736c'; g.fillRect(0, 0, 256, 256); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) { const v = 78 + rnd() * 90 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 3); } for (let i = 0; i < 4; i++) { const y = i * 64 + 20, v = 62 + rnd() * 16 | 0; g.fillStyle = `rgb(${v + 6},${v - 4},${v - 14})`; g.fillRect(38, y, 180, 24); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(38, y + 22, 180, 3); for (const x of [74, 182]) { g.fillStyle = '#5a3f33'; g.fillRect(x - 8, y + 4, 16, 15); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export async function rails(url: string, at: (x: number, z: number) => number) {
  const d = await (await fetch(url)).json() as Rails, g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ map: bed(), roughness: .98 }), street = (x: number, z: number) => d.cross.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] / 2 + .8);
  for (const L of d.lines) {
    // points every 4 m; the track rises and falls gently, not with every bump of the ground
    const P: [number, number, number, number][] = []; let S = 0; for (let i = 0; i + 3 < L.length; i += 2) { const l = Math.hypot(L[i + 2] - L[i], L[i + 3] - L[i + 1]), n = Math.max(1, Math.round(l / 4)); for (let j = 0; j < n + (i + 5 > L.length ? 1 : 0); j++) { const x = L[i] + (L[i + 2] - L[i]) * j / n, z = L[i + 1] + (L[i + 3] - L[i + 1]) * j / n; P.push([x, z, at(x, z), S + l * j / n]); } S += l; } if (P.length < 2) continue;
    const y = P.map((_, i) => { let a = 0, n = 0, top = -99; for (let j = Math.max(0, i - 4); j <= Math.min(P.length - 1, i + 4); j++) { a += P[j][2]; n++; if (Math.abs(i - j) < 2) top = Math.max(top, P[j][2]); } return street(P[i][0], P[i][1]) ? P[i][2] + .02 : Math.max(a / n, top - .1) + H; });
    for (let k0 = 0; k0 < P.length - 1; k0 += 40) { // pieces that can be left out when they are behind the camera
      const k1 = Math.min(P.length - 1, k0 + 40), v: number[] = [], uv: number[] = [], ix: number[] = [], kit = new Kit(); for (let i = k0; i <= k1; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; for (const [w, dy, u] of [[-BED - .8, -.45, -.2], [-BED, 0, 0], [BED, 0, 1], [BED + .8, -.45, 1.2]]) { v.push(P[i][0] + nx * w, y[i] + (street(P[i][0], P[i][1]) ? Math.min(0, dy) - .05 : dy), P[i][1] + nz * w); uv.push(u, P[i][3] / 2.4); } if (i > k0) { const o = (i - k0) * 4; for (let q = 0; q < 3; q++) ix.push(o + q - 4, o + q - 3, o + q, o + q - 3, o + q + 1, o + q); }
        if (i < k1) { const c = P[i + 1], L2 = Math.hypot(c[0] - P[i][0], c[1] - P[i][1]) || 1, mx = -(c[1] - P[i][1]) / L2, mz = (c[0] - P[i][0]) / L2; for (const s of [GAUGE, -GAUGE]) { const f = (e: number, w: number, h: number): [number, number, number] => { const p = e ? c : P[i]; return [p[0] + mx * (s + w), y[i + e] + h, p[1] + mz * (s + w)]; }, T = .14; quad(kit, f(0, .036, T), f(1, .036, T), f(1, -.036, T), f(0, -.036, T), { c: '#aeb2b3', m: .8, g: .3 }); quad(kit, f(0, -.036, T), f(1, -.036, T), f(1, -.07, 0), f(0, -.07, 0), { c: '#5d4334', g: .85 }); quad(kit, f(1, .036, T), f(0, .036, T), f(0, .07, 0), f(1, .07, 0), { c: '#5d4334', g: .85 }); } } }
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); b.setIndex(ix); b.computeVertexNormals(); { const N = b.attributes.normal; if (N.getY(1) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; b.setIndex(ix); b.computeVertexNormals(); } } const m = new THREE.Mesh(b, mat); m.receiveShadow = true; const r = new THREE.Mesh(kit.geo(), KM); r.receiveShadow = true; g.add(m, r);
    }
  }
  // crossings: panels between the rails, raised gates and lights on each side, on the right of each lane
  for (const [x, z, w, h] of d.cross) {
    const k = new Kit(), y = at(x, z), q = new THREE.Group(); for (const [a, b] of [[-1.7, -.86], [-.66, .66], [.86, 1.7]]) k.box(b - a, .05, w + 1, { p: [(a + b) / 2, .115, 0], c: '#4c4d4c', g: .9 });
    for (const s of w > 5.5 ? [1, -1] : [1]) { const X = s * 4.4, Z = -s * (w / 2 + 1.1); k.cyl(.09, .11, 4.1, { p: [X, 2, Z], c: '#c6cac9', m: .4 }, 8); k.box(.5, 1, .5, { p: [X, .5, Z], c: '#b9bdbb' }); for (const r of [.78, -.78]) k.box(.05, .22, 1.3, { p: [X + s * .13, 3.6, Z], r: [r, 0, 0], c: '#f3f2ec' }); k.box(.12, .1, 1.1, { p: [X, 2.75, Z], c: '#2a2e30' }); for (const e of [-.42, .42]) for (const f of [1, -1]) { k.cyl(.24, .24, .04, { p: [X + f * .1, 2.75, Z + e], r: [0, 0, Math.PI / 2], c: '#1b1e20' }, 12); k.cyl(.12, .12, .05, { p: [X + f * .13, 2.75, Z + e], r: [0, 0, Math.PI / 2], c: '#6e1a16' }, 10); }
      for (let i = 0; i < 8; i++) k.box(.07, .55, .11, { p: [X, 1.3 + i * .55, Z + s * (.12 + i * .03)], r: [s * .05, 0, 0], c: i % 2 ? '#c8342a' : '#f3f2ec' }); }
    const m = new THREE.Mesh(k.geo(), KM); m.castShadow = m.receiveShadow = true; q.add(m); q.position.set(x, y, z); q.rotation.y = h; /* z lies along the railway, x across it */ g.add(q);
  }
  return g;
}
