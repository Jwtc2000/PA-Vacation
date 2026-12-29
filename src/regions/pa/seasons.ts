/** Port Angeles's trees through the year, by its own calendar. Broadleaf trees stand bare from the middle of November to the end of March, turn in October and
 *  are green between; ornamental cherries bloom in April and are green after. Conifers stay as they are. The season is read once, when the trees are made.
 *  `&season=winter` (or spring, summer, autumn) in the address shows another one. */
import * as THREE from 'three';
import { REGION } from '../../core/region';
import { Rng } from '../../world/types';
import { soloMs } from './events/calendar';

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
/** The season on a month and day (January is 1). Average leaf fall and leaf out near sea level on the north Olympic Peninsula. */
export const seasonOn = (m: number, d: number): Season => { const q = m * 100 + d; return q >= 1115 || q < 401 ? 'winter' : q < 501 ? 'spring' : q < 1008 ? 'summer' : 'autumn'; };
/** The last answer, and the minute it is for. */
const last = { min: NaN, s: 'winter' as Season };
/** Today's season where the region really is, or null on the campus, which keeps its own look. */
export function season(now = new Date(soloMs()), search = typeof location === 'undefined' ? '' : location.search): Season | null {
  if (!REGION.live) return null; const w = search.includes('season') ? new URLSearchParams(search).get('season') : null; if (w === 'winter' || w === 'spring' || w === 'summer' || w === 'autumn') return w;
  const min = Math.floor(+now / 60000); if (min === last.min) return last.s; // asked for every tree of every block that loads, and a date formatter is slow to make
  const p = new Intl.DateTimeFormat('en-US', { timeZone: REGION.live.tz, month: 'numeric', day: 'numeric' }).formatToParts(now), n = (t: string) => +(p.find(q => q.type === t)?.value ?? 1); last.min = min; return last.s = seasonOn(n('month'), n('day'));
}

export interface Bare { wood: THREE.BufferGeometry; leaf: THREE.BufferGeometry; cr: number }
const V = THREE.Vector3;
/** A leafless broadleaf tree of unit height: forking limbs, with cards of fine twigs at their ends where the leaves would be. */
export function bare(seed: number): Bare {
  const R = new Rng(seed), W: number[][] = [[], [], [], []], L: number[][] = [[], [], [], []], u = new V(), v = new V(), up = new V(0, 1, 0);
  const tube = (a: THREE.Vector3, b: THREE.Vector3, r1: number, r2: number, n: number) => {
    const d = b.clone().sub(a), l = d.length(), k = W[0].length / 3; d.normalize(); u.crossVectors(d, Math.abs(d.y) < .95 ? up : new V(1, 0, 0)).normalize(); v.crossVectors(d, u);
    for (const [o, r, t] of [[a, r1, 0], [b, r2, 1]] as const) for (let i = 0; i <= n; i++) { const q = i / n * Math.PI * 2, x = u.x * Math.cos(q) + v.x * Math.sin(q), y = u.y * Math.cos(q) + v.y * Math.sin(q), z = u.z * Math.cos(q) + v.z * Math.sin(q); W[0].push(o.x + x * r, o.y + y * r, o.z + z * r); W[1].push(x, y, z); W[2].push(i / n * Math.max(1, Math.round(r1 * 60)), t * l * 8); }
    for (let i = 0; i < n; i++) W[3].push(k + i, k + i + n + 1, k + i + 1, k + i + 1, k + i + n + 1, k + i + n + 2);
  };
  const twig = (p: THREE.Vector3, d: THREE.Vector3, s: number) => {
    const w = new V(R.r(-1, 1), R.r(-.3, .3), R.r(-1, 1)).cross(d).normalize(), n = new V().crossVectors(w, d).normalize(), k = L[0].length / 3; if (n.y < 0) n.negate();
    for (const [a, b] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { L[0].push(p.x + (w.x * a + d.x * b) * s, p.y + (w.y * a + d.y * b) * s, p.z + (w.z * a + d.z * b) * s); L[1].push(n.x * .5, .8, n.z * .5); L[2].push(a + .5, b); } L[3].push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const grow = (a: THREE.Vector3, d: THREE.Vector3, l: number, r: number, deep: number) => {
    const b = a.clone().addScaledVector(d, l); tube(a, b, r, r * .7, deep > 3 ? 8 : deep > 2 ? 5 : 3); if (deep <= 2) for (let i = 0; i < 3; i++) { const t = R.r(.3, .9), e = d.clone().add(new V(R.r(-.8, .8), R.r(0, .7), R.r(-.8, .8))).normalize(); twig(a.clone().lerp(b, t), e, R.r(.11, .17)); }
    if (!deep) { twig(b, d, R.r(.13, .19)); return; }
    const n = deep > 3 ? 6 : 3, o = R.r(0, 6.28), s = Math.abs(d.y) < .95 ? new V().crossVectors(d, up).normalize() : new V(1, 0, 0), t = new V().crossVectors(d, s);
    for (let i = 0; i < n; i++) { // from a short trunk one or two limbs go up and the others out; every fork bends a little back to the light
      const q = o + (i + R.r(-.3, .3)) / n * Math.PI * 2, sp = i === 0 ? R.r(.05, .3) : deep > 3 ? R.r(.55, 1.12) : R.r(.4, .9), e = d.clone().multiplyScalar(Math.cos(sp)).addScaledVector(s, Math.cos(q) * Math.sin(sp)).addScaledVector(t, Math.sin(q) * Math.sin(sp)); e.y = Math.max(e.y + (deep > 2 ? .1 : .16), deep > 2 ? .3 : .02);
      const at = deep > 3 && i > 1 ? a.clone().lerp(b, R.r(.62, 1)) : b; grow(at, e.normalize(), deep > 3 ? R.r(.2, .27) : l * R.r(.66, .86), r * (i === 0 ? .72 : .56), deep - 1);
    }
  };
  grow(new V(0, -.02, 0), new V(R.r(-.05, .05), 1, R.r(-.05, .05)).normalize(), R.r(.17, .24), .024, 4);
  let my = 0, cr = .1; for (let i = 0; i < L[0].length; i += 3) { my = Math.max(my, L[0][i + 1]); cr = Math.max(cr, Math.hypot(L[0][i], L[0][i + 2]) * .92); } for (const q of [W[0], L[0]]) for (let i = 1; i < q.length; i += 3) q[i] /= my;
  const mk = ([p, n, t, i]: number[][]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(i); return g; };
  return { wood: mk(W), leaf: mk(L), cr };
}
/** A spray of twigs, growing up from the middle of the bottom edge. */
export function twigTex(): THREE.CanvasTexture {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!, R = new Rng(41); x.fillStyle = 'rgba(92,78,66,0)'; x.fillRect(0, 0, n, n); x.lineCap = 'round';
  const go = (a: number, b: number, q: number, l: number, w: number, k: number) => { const e = a + Math.sin(q) * l, f = b - Math.cos(q) * l; x.strokeStyle = `hsl(${30 + R.r(-6, 8)},${11 + R.r(-4, 5)}%,${29 + R.r(-7, 9)}%)`; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(e, f); x.stroke(); if (!k) return; go(e, f, q + R.r(-.22, .22), l * .84, w * .8, k - 1); go(e, f, q + (k % 2 ? 1 : -1) * R.r(.4, .8), l * .74, w * .7, k - 1); };
  go(n / 2, n, 0, 50, 7, 5); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Twigs thinner than a pixel used to be cut away in the smaller sizes of their picture, all but where two crossed: a crown of black dots. Their share of the pixel grows with the size used, and goes to the multisampling. `m` is a leaf material that wears twigTex(). */
export function fineTwigs(m: THREE.Material, size = 256) {
  const was = m.onBeforeCompile; m.alphaToCoverage = true; m.userData.cut = m.alphaTest; /* for the far picture */ m.alphaTest = 0;
  m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n{vec2 q=vMapUv*${size}.,a=dFdx(q),b=dFdy(q);float far=clamp(.5*log2(max(max(dot(a,a),dot(b,b)),1.)),0.,5.);diffuseColor.a=smoothstep(.42-far*.08,.62-far*.03,diffuseColor.a);if(diffuseColor.a<.04)discard;}`); }; m.customProgramCacheKey = () => 'twigs';
}
/** Leaf tints for the three broadleaf trees as they turn: bigleaf maple gold, orange and a browner one. They multiply green leaf pictures, so they go past 1. */
const TURNED = [new THREE.Color(1.45, .82, .22), new THREE.Color(1.75, .72, .28), new THREE.Color(1.35, .78, .4)], BARK = [new THREE.Color('#5f584f'), new THREE.Color('#534b42'), new THREE.Color('#6d675d')];
let twigs: THREE.CanvasTexture | undefined;
/** What a tree wears: `k` 0 broadleaf, 1 conifer, 2 cherry, `i` its place in the list of trees. Null leaves it as the campus has it, in full green (or blossom). */
export function wear(s: Season | null, k: number, i: number): { tint: THREE.Color; bark: THREE.Color; /** A cherry out of blossom. */ green?: boolean; bare?: Bare & { wt: null; lt: THREE.Texture } } | null {
  if (!s || k === 1) return null; const q = i % 3;
  if (s === 'winter') return { tint: new THREE.Color(1, 1, 1), bark: BARK[q], bare: { ...bare(101 + i * 7), wt: null, lt: twigs ??= twigTex() } };
  if (s === 'autumn') return { tint: TURNED[q], bark: BARK[q], green: k === 2 }; return k === 2 && s === 'summer' ? { tint: new THREE.Color(1, 1, 1), bark: BARK[q], green: true } : null;
}
/** What the season multiplies lawns by, as red, green and blue: a wet winter lawn is darker and duller than a summer one, but still green here. */
const LAWN: Record<Season, number[]> = { winter: [.60, .66, .66], spring: [1, 1, 1], summer: [1, 1, 1], autumn: [.88, .87, .85] };
/** The same as GLSL, or 1 where nothing changes. Shaders are written once, so this is read once too. */
export const lawn = (s = season()): string => !s || LAWN[s][0] === 1 ? 'vec3(1.)' : `vec3(${LAWN[s].map(n => n.toFixed(2)).join()})`;
/** What it multiplies the wild shrubs and ferns by. Many here are evergreen (salal, Oregon grape, sword fern), so they only dull and brown a little. */
export const brush = (s = season()): THREE.Color | null => s === 'winter' ? new THREE.Color(.80, .68, .56) : s === 'autumn' ? new THREE.Color(1.12, .86, .56) : null;

/** The original's drifting petals, leaves and bird flocks (src/world/ambience.ts), away from the campus: cherries shed only while they blossom, bare trees shed nothing, and its flocks, which circle fixed spots of the campus, stay there (the shore has its own gulls). */
export function air(a: object, s = season()) {
  if (REGION.uw) return; const q = a as { petals: { kinds: number[] }; leaves: { kinds: number[] }; birds: { mesh: THREE.Object3D } };
  if (s !== 'spring') q.petals.kinds = []; if (s === 'winter') q.leaves.kinds = []; q.birds.mesh.removeFromParent();
}
