/** Fifteen birds of Port Angeles to find and photograph, besides the gulls, the heron and the eagle. Each keeps to its own places, some to part of the year, and the owl to the
 *  night. They feed, turn and paddle about, and fly off when someone walks up, later if that someone crouches. Drawn in code, no colliders, and each screen has its own.
 *  Rough sizes, places and months follow the real birds of the strait and the ridge. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../../../core/ctx';
import { today } from '../life/life';
import { GLADES as D } from './ground';

/** How it is built, in parts of its body's length. */
interface Look { legs: number; neck: number; bill: number; tail: number; /** How far it sits up, in radians. */ up: number; fat?: number; /** The head's size, 1 being usual. */ big?: number; crest?: number; back: string; belly: string; head: string; beak: string; leg: string; /** Other colors: t runs from the tail (0) to the breast (1), or is 2 on the neck and 3 on the head; n is how far the feather faces up, h how far forward on the head. */ mark?: (t: number, n: number, h: number) => string | undefined }
/** A place: x, z, and 1 where the water is deep all round, such as beside a pier. */
export type Site = [number, number, 1?];
export interface Bird { id: string; n: string; /** Its body in metres, without the tail. */ L: number; /** Its size in metres, the way it fills a picture. */ size: number; where: string; t: string; on: 'land' | 'water' | 'post'; many: number; /** Months it is here (1 to 12); left out, all year. */ in?: number[]; night?: boolean; /** How near someone on their feet may come, in metres. */ shy: number; sites: Site[]; look: Look }
const COLD = [10, 11, 12, 1, 2, 3, 4], WARM = [3, 4, 5, 6, 7, 8, 9], W = '#f1efe8', K = '#17181b';
export const WILD: Bird[] = [
  { id: 'harlequin', n: 'Harlequin duck', L: .3, size: .5, on: 'water', many: 4, shy: 8, sites: [[240, -2643], [-1797, -2367]], where: 'Close to the rocks on the Spit’s ocean side', t: 'Dressed for a parade, and lives in the roughest water it can find.', look: { legs: 0, neck: .1, bill: .16, tail: .25, up: 0, back: '#3f5570', belly: '#46576a', head: '#33475e', beak: '#6d747b', leg: K, mark: (t, n, h) => t === 3 ? h > .55 ? W : undefined : t === 2 ? W : t > .8 && t < .87 ? W : t < .62 && n < .35 && n > -.6 ? '#a4502f' : undefined } },
  { id: 'bufflehead', n: 'Bufflehead', L: .25, size: .42, on: 'water', many: 6, shy: 9, in: COLD, sites: [[-525, -489], [-888, -2526]], where: 'The estuary and the harbor side of the Spit, October to April', t: 'The smallest diving duck on the strait. Blink and it is under.', look: { legs: 0, neck: .02, bill: .11, tail: .22, up: 0, big: 1.35, back: K, belly: W, head: '#22333a', beak: '#7f8c96', leg: '#c98a7a', mark: (t, n, h) => t === 3 ? n > -.3 && h < .1 ? W : undefined : t < 2 && n < .75 ? W : undefined } },
  { id: 'scoter', n: 'Surf scoter', L: .36, size: .55, on: 'water', many: 7, shy: 10, in: COLD, sites: [[1932, 141], [150, -162]], where: 'Off Hollywood Beach and the waterfront trail, October to April', t: 'Black all over, with a nose that somebody painted for fun.', look: { legs: 0, neck: .06, bill: .2, tail: .22, up: 0, back: K, belly: '#202226', head: K, beak: '#e27a2a', leg: '#a8432c', mark: (t, n, h) => t === 3 && (h > .6 && n > .2 || h < -.6) ? W : undefined } },
  { id: 'guillemot', n: 'Pigeon guillemot', L: .26, size: .42, on: 'water', many: 4, shy: 8, in: WARM, sites: [[214, -262, 1], [-997, -2478]], where: 'Beside City Pier and Sail and Paddle Park, March to September', t: 'Nests under the pier. The bright red feet are not a costume.', look: { legs: 0, neck: .1, bill: .2, tail: .15, up: 0, back: '#1b1a1a', belly: '#1f1d1c', head: '#1b1a1a', beak: K, leg: '#d8332a', mark: (t, n) => t > .35 && t < .68 && n > -.3 && n < .8 ? W : undefined } },
  { id: 'cormorant', n: 'Double-crested cormorant', L: .5, size: .85, on: 'post', many: 1, shy: 8, sites: [[-318, -418], [226, -250, 1]], where: 'On a pile at Pebble Beach or beside City Pier', t: 'Hangs its wings out to dry. Nobody told it that feathers can be waterproof.', look: { legs: .16, neck: .5, bill: .26, tail: .45, up: .95, back: '#1d211f', belly: '#1b1d1d', head: '#1d211f', beak: '#c79a55', leg: K, mark: (t, n, h) => t === 3 && h > .45 && n < .4 ? '#e08a2c' : undefined } },
  { id: 'oyster', n: 'Black oystercatcher', L: .3, size: .5, on: 'land', many: 2, shy: 9, sites: [[240, -2643], [-1797, -2367]], where: 'The stony outer shore of the Spit', t: 'Opens mussels with a bill like a carrot, and shouts about it.', look: { legs: .34, neck: .12, bill: .42, tail: .2, up: .12, back: '#2a2422', belly: '#211d1c', head: '#171515', beak: '#e4481f', leg: '#e0b7a4', mark: (t, _n, h) => t === 3 && Math.abs(h - .25) < .12 ? '#e4481f' : undefined } },
  { id: 'dunlin', n: 'Dunlin', L: .15, size: .3, on: 'land', many: 9, shy: 7, in: COLD, sites: [[166, -146], [-2830, -1881]], where: 'The water’s edge at Hollywood Beach and the start of the Spit, October to April', t: 'Nine small birds with one plan: run at the wave, run from the wave.', look: { legs: .38, neck: .06, bill: .4, tail: .18, up: .08, back: '#8c8275', belly: W, head: '#988d7f', beak: K, leg: K } },
  { id: 'goose', n: 'Canada goose', L: .55, size: .95, on: 'land', many: 6, shy: 5, sites: [[-3299, 330], [-500, -455]], where: 'Lincoln Park and the grass by the estuary', t: 'Not afraid of you. You should think about that.', look: { legs: .34, neck: .62, bill: .13, tail: .2, up: .08, back: '#6f5c49', belly: '#cbbda6', head: '#15140f', beak: '#15140f', leg: '#22211d', mark: (t, n, h) => t === 2 ? '#15140f' : t === 3 ? h < .35 && h > -.35 && n < .3 ? W : undefined : t < .16 && n < .3 ? W : undefined } },
  { id: 'kingfisher', n: 'Belted kingfisher', L: .22, size: .42, on: 'post', many: 1, shy: 9, sites: [[-525, -489], [1932, 141]], where: 'On a post by the estuary or the waterfront trail', t: 'All head and haircut. Rattles like a bad engine before it dives.', look: { legs: .08, neck: .03, bill: .42, tail: .35, up: .75, big: 1.5, crest: .3, back: '#58758f', belly: W, head: '#4f6c87', beak: K, leg: K, mark: (t, n) => t === 2 ? W : t > .72 && t < .86 && n < .4 ? '#58758f' : undefined } },
  { id: 'jay', n: 'Steller’s jay', L: .2, size: .4, on: 'land', many: 3, shy: 5, sites: [D.jay, [-3640, 262]], where: 'Under the firs on the Living Forest Trail and in Lincoln Park', t: 'Knows what a sandwich is, and which one is yours.', look: { legs: .3, neck: .06, bill: .2, tail: .62, up: .35, crest: .38, back: '#24509a', belly: '#2d62b4', head: '#1a1c22', beak: K, leg: K, mark: (t, n) => t > .55 && t < 2 && n > .2 ? '#262b38' : t === 2 ? '#1a1c22' : undefined } },
  { id: 'thrush', n: 'Varied thrush', L: .17, size: .34, on: 'land', many: 2, shy: 7, sites: [D.thrush, D.deep], where: 'The shade of the Peabody Creek and Heart of the Forest trails', t: 'One long, odd note from deep in the trees. That was it.', look: { legs: .34, neck: .05, bill: .18, tail: .42, up: .35, back: '#5a6677', belly: '#df8430', head: '#4c5665', beak: K, leg: '#b98a5c', mark: (t, n, h) => t === 3 ? Math.abs(n - .35) < .2 && h < .5 ? '#df8430' : n < 0 ? '#df8430' : undefined : t > .84 && t < .95 && n < .3 ? K : t < .6 && t > .3 && Math.abs(n - .3) < .16 ? '#df8430' : undefined } },
  { id: 'owl', n: 'Barred owl', L: .34, size: .6, on: 'post', many: 1, shy: 7, night: true, sites: [D.owl, [-3650, 262]], where: 'Peabody Creek and Lincoln Park, after dark', t: 'Asks who cooks for you. It is a fair question.', look: { legs: .06, neck: 0, bill: .07, tail: .4, up: 1.15, fat: 1.2, big: 1.8, back: '#7b6650', belly: '#d9ccb4', head: '#8f7a62', beak: '#d9b04a', leg: '#cdbf9f', mark: (t, n, h) => t === 3 ? h > .3 ? Math.abs(n) < .5 ? '#d8cbb2' : undefined : undefined : t < 2 && n < 0 && Math.sin(t * 44) > .35 ? '#7b6650' : t < 2 && n > 0 && Math.sin(t * 40) > .6 ? '#d9ccb4' : undefined } },
  { id: 'camp', n: 'Canada jay', L: .19, size: .38, on: 'land', many: 3, shy: 3.5, sites: [D.camp, D.rim], where: 'The meadows and last trees of Hurricane Ridge', t: 'Also called the camp robber. It has read your lunch’s ingredients.', look: { legs: .3, neck: .05, bill: .13, tail: .6, up: .3, back: '#6e7379', belly: '#c3c4c2', head: '#eceae4', beak: K, leg: K, mark: (t, n, h) => t === 3 && h < -.05 && n > -.2 ? '#33363b' : t === 2 && n > 0 ? '#4b4f55' : undefined } },
  { id: 'grouse', n: 'Sooty grouse', L: .36, size: .55, on: 'land', many: 2, shy: 4, in: [4, 5, 6, 7, 8, 9], sites: [D.hill, D.high], where: 'Beside the Hurricane Hill and High Ridge trails, April to September', t: 'Hoots from somewhere near your feet, and is sure you cannot see it.', look: { legs: .2, neck: .12, bill: .09, tail: .45, up: .2, fat: 1.15, back: '#5b5a5c', belly: '#77767a', head: '#525154', beak: '#3a3a3c', leg: '#8b8272', mark: (t, n, h) => t === 3 && n > .5 && Math.abs(h) < .5 ? '#e6a52e' : t < 2 && Math.sin(t * 60 + n * 9) > .75 ? '#8d8172' : undefined } },
  { id: 'raven', n: 'Common raven', L: .42, size: .75, on: 'land', many: 2, shy: 7, sites: [D.raven, D.top], where: 'Hurricane Ridge, all year', t: 'Bigger than a crow, and smarter than the parking meter.', look: { legs: .3, neck: .12, bill: .26, tail: .5, up: .25, back: '#1a1b22', belly: '#17181d', head: '#191a20', beak: '#101114', leg: '#101114' } },
];
export const here = (b: Bird, month: number, night: boolean) => (!b.in || b.in.includes(month)) && (!b.night || night);
export const month = () => new Date((today() + 4) * 864e5).getUTCMonth() + 1;

// ---------------- models
type V3 = [number, number, number];
const N = 12;
/** A tube through points, each with its radius, colored point by point: k is how far along, n how far that side faces up. */
function tube(pts: V3[], r: number[], col: (k: number, n: number) => string): THREE.BufferGeometry {
  const back = pts[pts.length - 1][2] < pts[0][2] - .001 ? -1 : 1, P = pts.map(p => new THREE.Vector3(...p)), C = new THREE.CatmullRomCurve3(P), S = pts.length * 5, pos: number[] = [], c: number[] = [], ix: number[] = [], q = new THREE.Color(), d = new THREE.Vector3(), a = new THREE.Vector3(1, 0, 0), b = new THREE.Vector3(), o = new THREE.Vector3(), R = new THREE.CatmullRomCurve3(r.map((v, i) => new THREE.Vector3(i, v, 0)));
  for (let i = 0; i <= S; i++) { const k = i / S, rad = Math.max(.0004, R.getPoint(k).y); C.getPoint(k, o); C.getTangent(k, d); b.crossVectors(d, a).normalize(); for (let j = 0; j < N; j++) { const t = j / N * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); pos.push(o.x + (a.x * x + b.x * y) * rad, o.y + (a.y * x + b.y * y) * rad, o.z + (a.z * x + b.z * y) * rad); q.set(col(k, y * back)); c.push(q.r, q.g, q.b); } }
  for (let i = 0; i < S; i++) for (let j = 0; j < N; j++) { const u = i * N + j, v = i * N + (j + 1) % N; ix.push(u, u + N, v, v, u + N, v + N); }
  return geo(pos, c, ix);
}
function geo(pos: number[], c: number[], ix: number[]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
function ball(p: V3, r: number, col: (n: number, h: number) => string, sx = 1) { const g = new THREE.SphereGeometry(r, 16, 12), c: number[] = [], q = new THREE.Color(), a = g.attributes.normal; for (let i = 0; i < a.count; i++) { q.set(col(a.getY(i), a.getZ(i))); c.push(q.r, q.g, q.b); } g.scale(sx, 1, 1.08).translate(...p); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }
/** Looks along +z. On its feet y = 0 is the ground, afloat the water, in the air its middle. */
export function shape(b: Bird, pose: 'sit' | 'fly'): THREE.BufferGeometry {
  const k = b.look, L = b.L, fly = pose === 'fly', up = fly ? 0 : k.up, f = k.fat ?? 1, big = (k.big ?? 1) * .115, y0 = fly ? 0 : b.on === 'water' ? .1 : k.legs + .17 * f + Math.sin(up) * .28, cu = Math.cos(up), su = Math.sin(up), m = (t: number, n: number, h = 0) => k.mark?.(t, n, h);
  const B = (z: number, y: number): V3 => [0, (y0 + y * cu + z * su) * L, (z * cu - y * su) * L], parts: THREE.BufferGeometry[] = [];
  parts.push(tube([B(-.55, .04), B(-.42, .03), B(-.2, 0), B(.08, -.01), B(.3, .02), B(.44, .08)], [.02, .09 * f, .17 * f, .21 * f, .17 * f, .07].map(r => r * L), (t, n) => m(t, n) ?? (n > -.05 ? k.back : k.belly)));
  { const a = B(-.42, .06), e = B(-.5 - k.tail, .05), w = .07 * L, W2 = .1 * L, th = .012 * L, q = new THREE.Color(m(.02, .5) ?? k.back), pos = [-w, a[1] + th, a[2], w, a[1] + th, a[2], W2, e[1], e[2], -W2, e[1], e[2], -w, a[1] - th * 3, a[2], w, a[1] - th * 3, a[2]]; parts.push(geo(pos, Array(6).fill([q.r, q.g, q.b]).flat(), [0, 1, 2, 0, 2, 3, 4, 2, 5, 4, 3, 2])); }
  const neck = fly ? k.neck * .5 : k.neck, base = B(.4, .06), hd: V3 = fly ? [0, base[1] + .05 * L, base[2] + (neck + .13) * L] : [0, base[1] + (neck + .1) * L, base[2] + .05 * L];
  parts.push(tube([B(.28, .03), base, [0, (base[1] + hd[1]) / 2, (base[2] + hd[2]) / 2 + (fly ? 0 : -.02 * L)], hd], [.15 * f, .105, .066, .075].map(r => r * L), (t, n) => t < .4 ? m(.96, n) ?? (n > -.05 && !k.mark ? k.back : n > -.05 ? k.back : k.belly) : m(2, n) ?? k.head));
  parts.push(ball(hd, big * L, (n, h) => m(3, n, h) ?? k.head, .88));
  const bz = hd[2] + big * L * .85; parts.push(tube([[0, hd[1] - .01 * L, bz], [0, hd[1] - .018 * L, bz + k.bill * L * .55], [0, hd[1] - .035 * L, bz + k.bill * L]], [.042, .03, .006].map(r => r * L * Math.max(.7, k.big ?? 1)), () => k.beak));
  if (k.crest) parts.push(tube([[0, hd[1] + big * L * .7, hd[2]], [0, hd[1] + big * L * 1.25, hd[2] - big * L * .6], [0, hd[1] + big * L * (1 + k.crest * 1.8), hd[2] - big * L * 1.5]], [.05, .045, .004].map(r => r * L), () => k.head));
  for (const s of [-1, 1]) {
    const E: V3 = b.id === 'owl' ? [.4, .16, .92] : [.76, .2, .5]; parts.push(ball([s * big * L * E[0], hd[1] + big * L * E[1], hd[2] + big * L * E[2]], (b.id === 'owl' ? .034 : .02) * L, () => '#050505'));
    if (fly) { const c = new THREE.Color(k.back), d = new THREE.Color(k.back).multiplyScalar(.6), e: V3[] = [[.1, .04, .22], [.62, .1, .3], [1.12, .06, .05], [1.05, .05, -.1], [.6, .07, -.17], [.1, .04, -.22]], pos = e.flatMap(q => [s * q[0] * L, q[1] * L, q[2] * L]); parts.push(geo(pos, [c, c, d, d, d, c].flatMap(q => [q.r, q.g, q.b]), s > 0 ? [0, 5, 4, 0, 4, 1, 1, 4, 3, 1, 3, 2] : [0, 4, 5, 0, 1, 4, 1, 3, 4, 1, 2, 3])); }
    else {
      parts.push(tube([B(.24, .02), B(0, .035), B(-.44, .07)].map(p => [s * .155 * f * L, p[1], p[2]] as V3), [.05, .085 * f, .008].map(r => r * L), (t, n) => m(.75 - t * .6, n) ?? k.back));
      if (k.legs) { const x = s * .075 * L, h = B(-.02, -.12); parts.push(tube([[x, h[1], h[2]], [x, k.legs * L * .5, h[2] - .02 * L], [x, .012 * L, h[2] + .02 * L]], [.026, .015, .014].map(r => r * L), () => k.leg), tube([[x, .012 * L, h[2] - .05 * L], [x, .012 * L, h[2] + .15 * L]], [.012, .012].map(r => r * L), () => k.leg)); }
    }
  }
  for (const g of parts) for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'color') g.deleteAttribute(n);
  return mergeGeometries(parts)!;
}

// ---------------- where they stand
/** Places for a flock near a site: open ground, or water a little way out from the shore. at: the ground's height. Always the same ones. */
export function spots(b: Bird, s: Site, at: (x: number, z: number) => number, lake: number, n = 14): [number, number][] {
  const out: [number, number][] = [], wet = b.on === 'water', far = b.on === 'post' ? 26 : wet ? 34 : 14; if (b.on === 'post' && !s[2] && at(s[0], s[1]) > lake + 3) return [[s[0], s[1]]]; // a snag in the woods
  for (let i = 0; i < 1600 && out.length < n; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + .5) / 1600) * far, x = s[0] + Math.sin(a) * r, z = s[1] + Math.cos(a) * r, y = at(x, z) - lake; if (out.some(q => Math.hypot(q[0] - x, q[1] - z) < (b.L < .2 ? .9 : 1.7))) continue;
    if (wet || b.on === 'post') { if (y > (wet ? -.45 : -.2) || b.on === 'post' && !s[2] && y < -1.6) continue; if (!s[2] && ![0, 1, 2, 3, 4, 5, 6, 7].some(k => at(x + Math.sin(k * .785) * 13, z + Math.cos(k * .785) * 13) > lake + .1)) continue; }
    else if (y < .12 || Math.abs(at(x + 1, z) - at(x - 1, z)) > .9 || Math.abs(at(x, z + 1) - at(x, z - 1)) > .9) continue;
    out.push([x, z]);
  } return out;
}

interface One { p: THREE.Vector3; to: [number, number]; yaw: number; t: number; ph: number; st: 'sit' | 'fly' | 'gone'; dip: number; sit: THREE.Mesh; wing: THREE.Mesh; v: THREE.Vector3 }
const REACH = 130, turn = (d: number) => Math.atan2(Math.sin(d), Math.cos(d)), rnd = (a: number, b: number) => a + Math.random() * (b - a), POST = 1.35;
class Flock {
  one: One[] = []; private g = new THREE.Group(); private S: [number, number][]; private geo: THREE.BufferGeometry[]; private skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.DoubleSide }); private fly: THREE.MeshStandardMaterial; private flap = { value: 0 }; private t = 0;
  constructor(public b: Bird, public s: Site) {
    const T = G.world.T; this.S = spots(b, s, (x, z) => T.at(x, z), G.world.meta.lake); this.geo = [shape(b, 'sit'), shape(b, 'fly')]; this.fly = this.skin.clone(); this.fly.customProgramCacheKey = () => 'wild-wings'; const root = (b.L * .12).toFixed(3);
    this.fly.onBeforeCompile = q => { q.uniforms.uFlap = this.flap; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float uFlap;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{float k=max(0.,abs(transformed.x)-${root});transformed.y+=uFlap*k;transformed.x*=1.-abs(uFlap)*.18*step(.0001,k);}`); };
    for (let i = 0; i < Math.min(b.many, this.S.length); i++) { const q = this.S[i], m = [new THREE.Mesh(this.geo[0], this.skin), new THREE.Mesh(this.geo[1], this.fly)]; for (const e of m) { e.castShadow = e.receiveShadow = true; this.g.add(e); } m[1].visible = false; this.one.push({ p: new THREE.Vector3(q[0], this.y(q[0], q[1]), q[1]), to: q, yaw: rnd(0, 6.28), t: rnd(1, 6), ph: rnd(0, 9), st: 'sit', dip: 0, sit: m[0], wing: m[1], v: new THREE.Vector3() }); }
    if (b.on === 'post' && this.S[0]) { const [x, z] = this.S[0], y = Math.min(T.at(x, z), G.world.meta.lake), top = this.y(x, z), h = top - y + .5, o = new THREE.Mesh(new THREE.CylinderGeometry(.11, .16, h, 10), new THREE.MeshStandardMaterial({ color: '#5b4b3a', roughness: 1 })); o.position.set(x, top - h / 2, z); o.castShadow = o.receiveShadow = true; this.g.add(o); }
    G.scene.add(this.g);
  }
  /** Height of whatever it stands or floats on. */
  private y(x: number, z: number) { const g = G.world.T.at(x, z), l = G.world.meta.lake; return this.b.on === 'water' ? l : this.b.on === 'post' ? Math.max(g, l) + POST : g; }
  update(dt: number) {
    const p = G.player.p, low = G.player.crouch.on, b = this.b, car = !!G.veh.cur, shy = b.shy * (car ? 1.8 : low ? .45 : Math.hypot(G.player.v.x, G.player.v.z) > 3 ? 1.35 : 1); this.t += dt; this.flap.value = Math.sin(this.t * (b.L < .24 ? 34 : b.L < .4 ? 24 : 15)) * .75;
    const scared = this.one.some(o => o.st === 'sit' && Math.hypot(o.p.x - p.x, o.p.z - p.z) < shy && Math.abs(o.p.y - p.y) < 9);
    for (const o of this.one) {
      o.t -= dt; o.ph += dt;
      if (o.st === 'sit') {
        if (scared) { const a = Math.atan2(o.p.x - p.x, o.p.z - p.z) + rnd(-.5, .5), v = 5 + b.L * 8; o.v.set(Math.sin(a) * v, rnd(1.6, 2.8), Math.cos(a) * v); o.st = 'fly'; o.t = rnd(5, 7); o.yaw = a; }
        else {
          if (o.t < 0) { o.t = rnd(2, 7); o.dip = Math.random() < .55 && b.on !== 'post' ? 1 : 0; if (Math.random() < .6 && b.on !== 'post') { const c = this.S[Math.floor(Math.random() * this.S.length)]; if (Math.hypot(c[0] - o.p.x, c[1] - o.p.z) < 9 && !this.one.some(e => e !== o && Math.hypot(e.to[0] - c[0], e.to[1] - c[1]) < .5)) o.to = c; } else if (b.on === 'post') o.yaw += rnd(-.9, .9); }
          const dx = o.to[0] - o.p.x, dz = o.to[1] - o.p.z, l = Math.hypot(dx, dz), go = l > .08; if (go) { const s = Math.min(l, dt * (b.on === 'water' ? .45 : b.L < .2 ? 1.5 : .55)); o.yaw += turn(Math.atan2(dx, dz) - o.yaw) * Math.min(1, dt * 5); o.p.x += dx / l * s; o.p.z += dz / l * s; }
          o.p.y = this.y(o.p.x, o.p.z) + (b.on === 'water' ? Math.sin(o.ph * 1.3) * .025 : go ? Math.abs(Math.sin(o.ph * 9)) * b.L * .06 : 0); const peck = o.dip && !go ? Math.max(0, Math.sin(o.ph * 2.6)) ** 2 * (b.on === 'water' ? .3 : .55) : 0; o.sit.rotation.set(peck, o.yaw, b.on === 'water' ? Math.sin(o.ph * 1.7) * .05 : 0, 'YXZ');
        }
      } else if (o.st === 'fly') { o.p.addScaledVector(o.v, dt); if (o.t < 3) o.v.y *= 1 - dt * .5; o.wing.rotation.set(-.25, o.yaw, 0, 'YXZ'); if (o.t < 0) { o.st = 'gone'; o.t = rnd(25, 45); } }
      else if (o.t < 0) { if (Math.hypot(this.s[0] - p.x, this.s[1] - p.z) < 26) { o.t = 4; continue; } const q = this.S[this.one.indexOf(o)]; o.st = 'sit'; o.to = q; o.p.set(q[0], this.y(q[0], q[1]), q[1]); }
      o.sit.visible = o.st === 'sit'; o.wing.visible = o.st === 'fly'; o.sit.position.copy(o.p); o.wing.position.copy(o.p);
    }
  }
  drop() { this.g.removeFromParent(); this.g.traverse(o => { if (o instanceof THREE.Mesh && !this.geo.includes(o.geometry)) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); for (const g of this.geo) g.dispose(); this.skin.dispose(); this.fly.dispose(); }
}
class Wild {
  private out: Flock[] = []; private t = 0;
  update(dt: number) {
    const p = G.player.p; if ((this.t -= dt) < 0) {
      this.t = 1; const m = month(), night = G.world.sky.night > .5, near = (f: { s: Site }, r: number) => Math.hypot(f.s[0] - p.x, f.s[1] - p.z) < r;
      this.out = this.out.filter(f => { if (near(f, REACH + 25) && here(f.b, m, night)) return true; f.drop(); return false; });
      for (const b of WILD) if (here(b, m, night)) for (const s of b.sites) if (near({ s }, REACH) && !this.out.some(f => f.s === s && f.b === b)) { this.out.push(new Flock(b, s)); return; } // one a second, so that none of it is felt
    }
    for (const f of this.out) f.update(dt);
  }
  /** Where a kind is right now, for the camera. */
  at(id: string) { return this.out.filter(f => f.b.id === id).flatMap(f => f.one.filter(o => o.st !== 'gone').map(o => ({ x: o.p.x, y: o.p.y + f.b.L * .35, z: o.p.z }))); }
  /** The nearest bird, how far off it is, and its kind. */
  nearest() { const p = G.player.p; let d = 1e9, b: Bird | undefined; for (const f of this.out) for (const o of f.one) if (o.st === 'sit') { const q = Math.hypot(o.p.x - p.x, o.p.z - p.z); if (q < d) { d = q; b = f.b; } } return b && { b, d }; }
}
export const wild = new Wild();
