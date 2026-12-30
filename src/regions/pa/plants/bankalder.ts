/** The alders of Port Angeles's bluffs: a clump of thin pale trunks that lean out of the slope toward the light, bare of limbs halfway up, with a loose crown the sky shows through.
 *  Drawn from street photos of the waterfront trail (Mapillary, CC BY-SA 4.0). Tree kind 4. Unit height, foot on the origin, leaning to -z: the bluffs face north. */
import * as THREE from 'three';
import { Rng } from '../../../world/types';
import type { Bare } from '../seasons';

const V = THREE.Vector3;
/** Heading, height and foot of each trunk in the clump. */
const STEMS = [[-.15, 1, 0, 0], [.75, .86, .035, .02], [-.95, .78, -.035, .015]];
/** `leafy`: cards of leaves on the twigs, or else the cards are the twigs themselves. */
export function bankAlder(leafy: boolean, seed = 77): Bare {
  const R = new Rng(seed), W: number[][] = [[], [], [], []], L: number[][] = [[], [], [], []], u = new V(), v = new V();
  const tube = (a: THREE.Vector3, b: THREE.Vector3, r1: number, r2: number, n: number, y0: number) => {
    const d = b.clone().sub(a).normalize(), k = W[0].length / 3; u.crossVectors(d, new V(1, 0, 0)).normalize(); v.crossVectors(d, u);
    for (const [o, r, t] of [[a, r1, 0], [b, r2, 1]] as const) for (let i = 0; i <= n; i++) { const q = i / n * Math.PI * 2, x = u.clone().multiplyScalar(Math.cos(q)).addScaledVector(v, Math.sin(q)); W[0].push(o.x + x.x * r, o.y + x.y * r, o.z + x.z * r); W[1].push(x.x, x.y, x.z); W[2].push(i / n, (y0 + t * a.distanceTo(b)) * 8); }
    for (let i = 0; i < n; i++) W[3].push(k + i, k + i + n + 1, k + i + 1, k + i + 1, k + i + n + 1, k + i + n + 2);
  };
  const quad = (c: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, m: THREE.Vector3, foot = false) => { const k = L[0].length / 3; for (const [e, g] of [[-1, foot ? 0 : -1], [1, foot ? 0 : -1], [1, foot ? 2 : 1], [-1, foot ? 2 : 1]]) { L[0].push(c.x + x.x * e + y.x * g, c.y + x.y * e + y.y * g, c.z + x.z * e + y.z * g); L[1].push(m.x, m.y, m.z); L[2].push(e / 2 + .5, foot ? g / 2 : g / 2 + .5); } L[3].push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const any = () => new V(R.r(-1, 1), R.r(-1, 1), R.r(-1, 1)).normalize();
  for (const [head, h, fx, fz] of STEMS) {
    // a trunk goes up out of the bank, leans, and bends back up near its top
    const n = 7, at = (t: number) => { const out = .3 * h * Math.sin(Math.min(1, t * 1.05) * 1.45); return new V(fx - Math.sin(head) * out * .55, h * t - .03 * (1 - t), fz - Math.cos(head) * out); }, P = Array.from({ length: n + 1 }, (_, i) => at(i / n)); for (let i = 1; i < n; i++) P[i].add(new V(R.r(-.008, .008), 0, R.r(-.008, .008)));
    for (let i = 0; i < n; i++) tube(P[i], P[i + 1], .0095 * h * (1 - i / n * .75), .0095 * h * (1 - (i + 1) / n * .75), i < 4 ? 7 : 5, h * i / n);
    for (let i = 0; i < 20; i++) { // thin limbs, longer in the middle of the crown, that rise at their ends
      const t = .4 + .6 * (i + R.n()) / 17, a = at(t), q = i * 2.4 + R.r(-.4, .4), l = (.07 + .15 * Math.sin(Math.PI * Math.min(1, (t - .32) * 1.35))) * h * R.r(.75, 1.25), d = new V(Math.sin(q), R.r(.25, .7), Math.cos(q) - .25).normalize(), b = a.clone().addScaledVector(d, l), e = b.clone().addScaledVector(d.clone().add(new V(0, .5, 0)).normalize(), l * .5); tube(a, b, .0042 * h, .0026 * h, 4, 0); tube(b, e, .0026 * h, .001 * h, 3, 0);
      for (let j = 0; j < 13; j++) {
        const c = (j < 6 ? a.clone().lerp(b, R.r(.35, 1)) : b.clone().lerp(e, R.r(0, 1.1))).addScaledVector(any(), .034), s = leafy ? R.r(.045, .075) : R.r(.05, .085);
        if (leafy) { const f = any().lerp(new V(0, 1, 0), .35).normalize(), x = new V().crossVectors(f, any()).normalize(), y = new V().crossVectors(f, x); quad(c, x.multiplyScalar(s * .8), y.multiplyScalar(s * .8), f.lerp(new V(0, 1, 0), .4).normalize()); }
        else if (j % 2) { const g = d.clone().add(any().multiplyScalar(.6)).normalize(), x = new V().crossVectors(g, any()).normalize(); quad(c, x.multiplyScalar(s * .75), g.multiplyScalar(s * .95), new V(0, 1, 0), true); }
      }
    }
  }
  let top = 0; for (const q of [W[0], L[0]]) for (let i = 1; i < q.length; i += 3) top = Math.max(top, q[i]); for (const q of [W[0], L[0]]) for (let i = 0; i < q.length; i++) q[i] /= top;
  const r: number[] = []; for (let i = 0; i < L[0].length; i += 3) r.push(Math.hypot(L[0][i], L[0][i + 2])); r.sort((a, b) => a - b);
  const mk = ([p, n, t, i]: number[][]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(i); return g; }; return { wood: mk(W), leaf: mk(L), cr: r[(r.length * .9) | 0] };
}
/** A loose spray of small young leaves on thin twigs, the sky between them. */
export function alderSpray(): THREE.CanvasTexture {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!, R = new Rng(23); x.fillStyle = 'rgba(96,112,52,0)'; x.fillRect(0, 0, n, n); x.translate(n / 2, n / 2);
  for (let i = 0; i < 9; i++) { const a = R.r(0, 6.28), l = R.r(60, 118); x.strokeStyle = '#6d6451'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * l, Math.sin(a) * l); x.stroke(); for (let j = 0; j < 7; j++) { const t = R.r(.25, 1), w = R.r(9, 16); x.save(); x.translate(Math.cos(a) * l * t + R.r(-14, 14), Math.sin(a) * l * t + R.r(-14, 14)); x.rotate(R.r(0, 6.28)); x.fillStyle = `hsl(${R.r(70, 90)},${R.r(34, 50)}%,${R.r(26, 44)}%)`; x.beginPath(); x.moveTo(0, -w); x.quadraticCurveTo(w * .85, -w * .1, 0, w); x.quadraticCurveTo(-w * .85, -w * .1, 0, -w); x.fill(); x.restore(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Alder bark: grey-white with darker rings and a little moss. */
export function alderBark(): THREE.CanvasTexture {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!, R = new Rng(8); x.fillStyle = '#b3afa4'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) { x.fillStyle = `hsla(${R.r(50, 90)},${R.r(4, 16)}%,${R.r(38, 86)}%,.35)`; x.fillRect(R.r(0, n), R.r(0, n), R.r(5, 34), R.r(1, 5)); } for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(58,54,46,.6)'; x.beginPath(); x.ellipse(R.r(0, n), R.r(0, n), R.r(3, 9), R.r(1, 3), 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
