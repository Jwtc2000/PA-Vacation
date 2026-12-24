/** What The Homecoming Light builds: the post with its radio box, the lamp that goes on it, its beam in the fog, the log rafts, and Josie's tug. */
import * as THREE from 'three';
import { Kit, KM, kitMat } from '../../../world/kit';
import { tug } from '../fleet/boats';
import { RAFTS } from './plan';

const BRASS = '#c79a3e', WOOD = '#5b4630';
/** How high the light burns over the foot of the post. */
export const UP = 2.55;
const mesh = (k: Kit, m: THREE.Material = KM) => { const o = new THREE.Mesh(k.geo(), m); o.castShadow = o.receiveShadow = true; return o; };

/** The post is always there. */
export function post() {
  const k = new Kit(); k.box(.34, 2.2, .34, { p: [0, 1.1, 0], c: WOOD, g: .95 }).box(.5, .08, .5, { p: [0, 2.2, 0], c: '#4a4f52', m: .6, g: .5 }); for (const s of [1, -1]) k.box(.06, .16, .06, { p: [s * .18, 2.3, 0], c: '#4a4f52', m: .6, g: .5 });
  k.box(.42, .5, .24, { p: [0, 1.25, -.29], c: '#8f9a98', m: .3, g: .55 }).box(.04, .1, .03, { p: [.13, 1.25, -.42], c: '#33383a' }).box(.62, .03, .42, { p: [0, 1.72, -.36], r: [-.5, 0, 0], c: '#16263f', g: .2 }).cyl(.012, .012, .9, { p: [.16, 1.95, -.34], c: '#2b2e30' }, 6);
  const g = mesh(k); g.name = 'light:post'; return g;
}
/** The lamp: a brass drum with a hood, a ringed lens on the side it shines from (+z), and the crank. */
export function lamp() {
  const g = new THREE.Group(), k = new Kit(); k.cyl(.27, .3, .1, { p: [0, -.3, 0], c: BRASS, m: .8, g: .3 }, 20).cyl(.25, .25, .52, { p: [0, 0, -.06], c: BRASS, m: .8, g: .32 }, 20).cyl(.06, .3, .22, { p: [0, .36, -.04], c: BRASS, m: .8, g: .28 }, 20).sph(.06, { p: [0, .5, -.04], c: BRASS, m: .8, g: .25 }, 10);
  k.cyl(.02, .02, .26, { p: [.36, -.12, -.06], r: [0, 0, Math.PI / 2], c: BRASS, m: .8, g: .3 }, 8).cyl(.02, .02, .2, { p: [.48, -.03, -.06], c: BRASS, m: .8, g: .3 }, 8).cyl(.035, .035, .1, { p: [.53, .07, -.06], r: [0, 0, Math.PI / 2], c: '#3a2416' }, 8); for (const r of [.24, .17, .1]) k.tor(r, .022, { p: [0, 0, .2], c: BRASS, m: .8, g: .3 });
  const glass = new THREE.Mesh(new THREE.CircleGeometry(.23, 28), new THREE.MeshBasicMaterial({ color: '#8fa6a4' })); glass.position.z = .205; g.add(mesh(k), glass); g.name = 'light:lamp'; g.position.y = UP + .02; return g;
}
export const glow = (lamp: THREE.Group, on: number) => ((lamp.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setRGB(.28 + 2.6 * on, .34 + 2.1 * on, .33 + 1.2 * on);

/** Metres the beam reaches, and its half width there. */
const LONG = 620, WIDE = 34;
/** The beam: a long cone of lit fog, brightest near the lamp and through its middle. Seen from above (`high` 1) it is thin and even, so what is in it shows. */
export function beam() {
  const g = new THREE.ConeGeometry(WIDE, LONG, 40, 24, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, LONG / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 }, high: { value: 0 } },
    vertexShader: 'varying float u;varying vec3 n,e;void main(){u=position.z/' + LONG.toFixed(1) + ';vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying float u;varying vec3 n,e;uniform float k,high;void main(){float f=abs(dot(normalize(n),normalize(e))),a=k*mix((.14+.86*pow(1.-u,1.6))*smoothstep(0.,.35,f),(.42+.18*(1.-u))*smoothstep(0.,.9,f),high)*smoothstep(0.,.004,u)*.85;gl_FragColor=vec4(vec3(1.,.86,.58),a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; m.renderOrder = 12; m.name = 'light:beam'; return m;
}
/** A soft ball of light, for lamps seen from far away. */
let soft: THREE.CanvasTexture | undefined;
export function halo(color: string, size: number) {
  if (!soft) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.12, 'rgba(255,255,255,.75)'); q.addColorStop(.4, 'rgba(255,255,255,.18)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); soft = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(size); s.renderOrder = 13; return s;
}

export interface Lit { g: THREE.Group; /** 0 to 1: how much of the beam falls on it. */ lit(k: number): void; free(): void }
const own = (g: THREE.Group, m: THREE.MeshStandardMaterial, c: string): Lit => { m.emissive.set(c); m.emissiveIntensity = 0; return { g, lit(k) { m.emissiveIntensity = k; }, free() { g.removeFromParent(); g.traverse(o => { const q = o as THREE.Mesh; if (q.isMesh) q.geometry.dispose(); }); m.dispose(); } }; };
/** Logs chained together, adrift, with an amber lamp that blinks (its second child). */
export function raft(i: number): Lit {
  const R = RAFTS[i], g = new THREE.Group(), k = new Kit(), m = kitMat(), n = Math.floor(R.r * 2 / 1.5); let q = 11 + i * 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let j = 0; j < n; j++) { const x = (j + .5) * 1.5 - R.r, l = 2 * Math.sqrt(Math.max(4, R.r * R.r - x * x)) * (.86 + .14 * r()); k.cyl(.5 + .16 * r(), .55 + .16 * r(), l, { p: [x, .12 + .16 * r(), (r() - .5) * 1.6], r: [Math.PI / 2, 0, 0], c: ['#6e4a2e', '#7f5a3a', '#5c4029', '#8f6a45'][r() * 4 | 0], g: .9 }, 8); }
  for (const z of [-.45, .45]) k.box(R.r * 1.8, .14, .3, { p: [0, .78, z * R.r], c: '#4a4f52', g: .8 }); k.cyl(.05, .05, 1.7, { p: [0, 1.4, 0], c: '#c9ccc9' }, 6); g.add(mesh(k, m), halo('#ffab3a', 13)); g.children[1].position.y = 2.4; g.rotation.y = i * 1.3; g.name = 'light:raft'; return own(g, m, '#6b5136');
}
/** The Stubborn Josephine: a small tug, with her lights: red to port, green to starboard, white at the mast. */
export function josephine(): Lit {
  const g = new THREE.Group(), m = kitMat(), b = new THREE.Mesh(tug(), m), S = .56; b.castShadow = b.receiveShadow = true; b.scale.setScalar(S); g.add(b); for (const [c, x, y, z, s] of [['#ff4a3a', 3.4, 9, 4, 9], ['#3aff86', -3.4, 9, 4, 9], ['#fff3d8', 0, 16.6, 2.4, 15]] as const) { const h = halo(c, s); h.position.set(x * S, y * S, z * S); g.add(h); } g.name = 'light:tug'; return own(g, m, '#5a5348');
}
