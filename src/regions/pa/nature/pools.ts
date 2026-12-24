/** Tide pools: eight rocky basins along the harbor and Ediz Hook. Four creatures live in each, and every tide (12 hours and 25 minutes) brings others, the same for all
 *  players. Look into a pool to meet them one at a time. Real pools this rich lie just west of here at Salt Creek, outside the map, so these are placed by rule on
 *  rocky shore. Kept in stats: ng:c: + id (how many of each), ng:tide and ng:p: + pool (which of its four were met this tide, as bits). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../../../core/ctx';
import type { Prompt } from '../../../game/game';
import { hash } from '../../../world/types';
import { CG, grp } from '../../../world/world';
import { nowMs, roll } from '../life/life';
import { parts } from '../shore/things';
import type { Mark } from '../town';
import { log, put, st, whole } from './log';

type Form = 'star' | 'urchin' | 'anemone' | 'crab' | 'shell' | 'fish' | 'oval' | 'slug' | 'cluster';
export interface Creature { id: string; n: string; r: 0 | 1 | 2; f: Form; c: string; c2?: string; /** Arms of a star, or tentacles. */ k?: number; t: string }
export const CREATURES: Creature[] = [
  { id: 'ochre', n: 'Ochre star', r: 0, f: 'star', c: '#6b3f86', k: 5, t: 'Comes in purple and orange. Eats mussels by pushing its stomach out, which is rude but works.' },
  { id: 'purple', n: 'Purple urchin', r: 0, f: 'urchin', c: '#5a2f78', t: 'Slowly chews its own round hole into the rock.' },
  { id: 'green', n: 'Giant green anemone', r: 0, f: 'anemone', c: '#57b56a', c2: '#3c6b46', k: 26, t: 'The green is partly algae living inside it, paying rent in sugar.' },
  { id: 'hermit', n: 'Hermit crab', r: 0, f: 'shell', c: '#a88b67', c2: '#c1572e', t: 'Always house hunting.' },
  { id: 'mussel', n: 'California mussel', r: 0, f: 'cluster', c: '#26314d', t: 'Glues itself down with threads stronger than you would think.' },
  { id: 'shore', n: 'Purple shore crab', r: 0, f: 'crab', c: '#5b3a5e', c2: '#8a6b7d', t: 'Runs sideways, and holds a grudge in each claw.' },
  { id: 'sculpin', n: 'Tidepool sculpin', r: 0, f: 'fish', c: '#6f6a4c', t: 'Carried off, it can find the way home to its own pool by smell.' },
  { id: 'aggre', n: 'Aggregating anemone', r: 0, f: 'anemone', c: '#c98aa0', c2: '#7d8a5c', k: 18, t: 'A whole crowd of copies of itself, at war with the crowd next door.' },
  { id: 'blood', n: 'Blood star', r: 1, f: 'star', c: '#c8351f', k: 5, t: 'Thin arms, bright red, eats sponges.' },
  { id: 'chiton', n: 'Gumboot chiton', r: 1, f: 'oval', c: '#9a4a34', t: 'The largest chiton in the world. Some call it the wandering meatloaf.' },
  { id: 'red', n: 'Red urchin', r: 1, f: 'urchin', c: '#a02a34', t: 'Can live a hundred years, and looks the same all the way.' },
  { id: 'kelp', n: 'Kelp crab', r: 1, f: 'crab', c: '#7c6a2c', c2: '#9c8a3e', t: 'All legs. Smooth on top, so nothing gets a grip on it.' },
  { id: 'lemon', n: 'Sea lemon', r: 1, f: 'slug', c: '#e8c22c', c2: '#8f7a22', t: 'A sea slug the color, shape and smell of a lemon.' },
  { id: 'opal', n: 'Opalescent nudibranch', r: 2, f: 'slug', c: '#bfe3ee', c2: '#e8772e', t: 'Eats stinging animals and wears the stingers on its back.' },
  { id: 'sun', n: 'Sunflower star', r: 2, f: 'star', c: '#d97a35', k: 20, t: 'Two dozen arms and once common here. A sickness took nearly all of them, so this is a very good day.' },
  { id: 'octopus', n: 'Young red octopus', r: 2, f: 'star', c: '#b5472f', k: 8, t: 'It saw you first.' },
];
export const PAY = [4, 15, 60], XP = [5, 12, 35], ALL = 600, PER = 4, TIDE = 44712000 /* ms from one high water to the next */;
const RARE = ['', 'Uncommon', 'Rare'];
export interface Pool { n: string; x: number; z: number }
export const POOLS: Pool[] = [
  { n: 'Hollywood Beach', x: 150, z: -162 }, { n: 'the estuary', x: -525, z: -489 }, { n: 'the waterfront trail', x: 1932, z: 141 }, { n: 'the trail by Ennis Creek', x: 2547, z: 471 },
  { n: 'the start of Ediz Hook', x: -2838, z: -1881 }, { n: 'the middle of Ediz Hook', x: -1797, z: -2367 }, { n: 'Sail and Paddle Park', x: -888, z: -2526 }, { n: 'Harborview Park', x: 240, z: -2643 },
];
export const tideNo = (ms = nowMs()) => Math.floor(ms / TIDE);
/** Who lives in pool i during a tide: four different creatures. */
export function living(tide: number, i: number): Creature[] {
  const L: Creature[] = []; for (let k = 0; L.length < PER; k++) { const r = roll(tide, 7000 + i * 40 + k), q = r < .035 ? 2 : r < .27 ? 1 : 0, C = CREATURES.filter(c => c.r === q && !L.includes(c)); if (C.length) L.push(C[Math.floor(roll(tide, 9000 + i * 40 + k) * C.length)]); } return L;
}
export const have = (c: Creature) => st('c:' + c.id), kinds = () => CREATURES.filter(have).length;
let tide = -1;
/** A new tide washes the old notes away. */
function turn() { const t = tideNo(); if (t === tide) return false; tide = t; if (st('tide') !== t) { put('tide', t); POOLS.forEach((_, i) => put('p:' + i, 0)); } return true; }
/** Creatures of a pool not met this tide. */
export const left = (i: number) => { turn(); return living(tide, i).filter((_, k) => !(st('p:' + i) & 1 << k)); };

/** A creature, about twice its real size so that it reads from standing height. Lies on y = 0. */
export function shape(c: Creature): THREE.Object3D {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c.c, roughness: .5 }), m2 = new THREE.MeshStandardMaterial({ color: c.c2 ?? c.c, roughness: .55 }), add = (o: THREE.BufferGeometry, q = m) => { const e = new THREE.Mesh(o, q); e.castShadow = true; g.add(e); return e; }, ball = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 10, 7).scale(sx, sy, sz).translate(x, y, z), one = (L: THREE.BufferGeometry[], q = m) => add(mergeGeometries(L)!, q);
  if (c.f === 'star') { const n = c.k!, eight = c.id === 'octopus', R = eight ? .2 : n > 9 ? .26 : .19, w = eight ? .02 : n > 9 ? .024 : c.id === 'blood' ? .026 : .045, L: THREE.BufferGeometry[] = [ball(eight ? .065 : n > 9 ? .1 : .055, 0, eight ? .06 : .025, 0, 1, eight ? 1.2 : .5, 1)]; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (hash(i, n) - .5) * .25, k = R * (.85 + hash(i, 3) * .3); L.push(new THREE.ConeGeometry(w, k, 7).scale(1, 1, .6).rotateX(Math.PI / 2).translate(0, .018, k / 2 + .02).rotateY(a)); } one(L); if (eight) { m2.color.set('#f1e7c8'); one([ball(.012, .03, .11, .045), ball(.012, -.03, .11, .045)], m2); } }
  else if (c.f === 'urchin') { const L: THREE.BufferGeometry[] = [ball(.075, 0, .06, 0, 1, .75, 1)]; for (let i = 0; i < 90; i++) { const u = hash(i, 5) * .95, a = i * 2.39996, s = Math.sqrt(1 - u * u); L.push(new THREE.ConeGeometry(.006, .11, 4).translate(0, .11, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * s, u, Math.sin(a) * s))).translate(0, .05, 0)); } one(L); }
  else if (c.f === 'anemone') { const many = c.id === 'aggre', at = many ? [[0, 0, .6], [.14, .05, .5], [-.1, .11, .55], [.03, -.14, .5], [-.13, -.06, .45]] : [[0, 0, 1]]; for (const [x, z, s] of at) { one([new THREE.CylinderGeometry(.085 * s, .07 * s, .09 * s, 14).translate(x, .045 * s, z)], m2); const L = [new THREE.CylinderGeometry(.05 * s, .05 * s, .01, 12).translate(x, .092 * s, z)]; for (let i = 0; i < c.k!; i++) { const a = i / c.k! * 6.283, o = i % 2 ? .8 : 1.15; L.push(new THREE.ConeGeometry(.011 * s, .1 * s, 5).translate(0, .05 * s, 0).rotateX(o).rotateY(a).translate(x + Math.sin(a) * .06 * s, .09 * s, z + Math.cos(a) * .06 * s)); } one(L); } }
  else if (c.f === 'crab') { const long = c.id === 'kelp' ? 1.5 : 1, L: THREE.BufferGeometry[] = []; add(ball(.08, 0, .055, 0, 1.15, .45, .9)); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { const a = (i - 1.5) * .42, l = .1 * long; L.push(new THREE.CylinderGeometry(.008, .01, l, 5).rotateZ(-s * 1.05).translate(s * (.07 + l * .42), .07, 0).rotateY(-s * a), new THREE.CylinderGeometry(.003, .008, l, 5).rotateZ(s * .5).translate(s * (.07 + l), .04, 0).rotateY(-s * a)); } L.push(ball(.03, s * .07, .05, .11, .8, .7, 1.4), ball(.018, s * .055, .055, .155, .6, .6, 1.5)); } one(L, m2); }
  else if (c.f === 'shell') { one([0, 1, 2, 3].map(i => ball(.07 - i * .015, 0, .065 + i * .012, -.02 - i * .045, 1, .95, .9))); const L: THREE.BufferGeometry[] = [ball(.03, 0, .035, .06)]; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) L.push(new THREE.CylinderGeometry(.004, .008, .08, 5).rotateZ(-s * 1).translate(s * .05, .03, .05 + i * .025)); one(L, m2); }
  else if (c.f === 'fish') { one([ball(.05, 0, .04, .08, 1.1, .8, 1.1), ball(.04, 0, .04, 0, .9, .8, 2), ball(.018, 0, .04, -.1, .7, .9, 2.4), new THREE.ConeGeometry(.04, .06, 3).scale(.25, 1, 1).rotateX(Math.PI / 2).translate(0, .04, -.16), ...[-1, 1].map(s => new THREE.ConeGeometry(.045, .07, 6).scale(1, 1, .2).rotateZ(s * 1.9).rotateX(.3).translate(s * .07, .03, .05))]); m2.color.set('#111'); one([ball(.01, .03, .075, .11), ball(.01, -.03, .075, .11)], m2); }
  else if (c.f === 'oval') { add(ball(.11, 0, .02, 0, .75, .5, 1.5)); one(Array.from({ length: 7 }, (_, i) => ball(.03, 0, .066 - Math.abs(i - 3) * .004, (i - 3) * .036, 1, .25, .5)), m2); m2.color.set('#6f3324'); }
  else if (c.f === 'slug') { add(ball(.05, 0, .03, 0, .9, .6, 2.3)); const L: THREE.BufferGeometry[] = [-1, 1].map(s => new THREE.ConeGeometry(.007, .05, 5).translate(s * .02, .07, .08)); if (c.id === 'opal') for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; L.push(new THREE.ConeGeometry(.007, .055, 5).rotateZ(-s * (.3 + hash(i, 2) * .7)).translate(s * (.015 + hash(i, 3) * .025), .065, .05 - i / 46 * .14)); } else for (let i = 0; i < 9; i++) L.push(new THREE.ConeGeometry(.008, .04, 5).rotateX(.5).rotateY(i * .7).translate(0, .06, -.08)); one(L, m2); }
  else one(Array.from({ length: 15 }, (_, i) => ball(.034, (hash(i, 1) - .5) * .26, .035, (hash(i, 2) - .5) * .24, .55, 1.3, .8)));
  return g;
}
const DRAW = 130, LOOK = 3.3, free = (o: THREE.Object3D) => { o.removeFromParent(); o.traverse(q => { if (q instanceof THREE.Mesh && !q.userData.keep) { q.geometry.dispose(); (q.material as THREE.Material).dispose(); } }); };
/** Rough stone for the shelf: bumps the town already loads for its concrete. */
let bumps: THREE.Texture | undefined;
const grain = () => { if (!bumps) { bumps = new THREE.TextureLoader().load('assets/tex/pa_g_concrete_n.webp'); bumps.wrapS = bumps.wrapT = THREE.RepeatWrapping; bumps.anisotropy = 4; } return bumps; };
class Pools {
  private near = -1; private set?: THREE.Group; private solid?: ReturnType<typeof G.phys.createCollider>; private life?: THREE.Group; private shown = -1; private t = 0; private rocks?: Awaited<ReturnType<typeof parts>>; private asked = false;
  /** Pool i in the world: a bowl of dark rock with a ring of boulders and clear water, level whatever the beach does. */
  private build(i: number) {
    const P = POOLS[i], T = G.world.T, g = new THREE.Group(); let y = 0; for (let k = 0; k < 8; k++) y = Math.max(y, T.at(P.x + Math.cos(k * .785) * 1.05, P.z + Math.sin(k * .785) * 1.05)); g.position.set(P.x, y + .1, P.z);
    // one shelf of rock: a hollow in the middle, a rough rim, and sides that run down to the beach, whatever way it slopes
    const L = [...this.rocks!.entries()].filter(([n]) => /^rock\d$/.test(n)).map(([, q]) => q), R = [0, .3, .6, .85, 1, 1.12, 1.26, 1.45, 1.7, 2, 2.4], Y = [0, .01, .02, .05, .13, .2, .2, .14], N = 48, pos: number[] = [], col: number[] = [], uv: number[] = [], ix: number[] = [], wet = new THREE.Color('#454b43'), dry = new THREE.Color('#77756f'), C = new THREE.Color();
    R.forEach((r, a) => { for (let k = 0; k < N; k++) {
      const e = k / N * Math.PI * 2, n = Math.sin(e * 3 + i) * .5 + Math.sin(e * 7 + i * 2.3) * .35 + (hash(k + i * 50, a) - .5) * .8, q = r * (1 + (a > 3 ? n * .09 : 0)), x = Math.cos(e) * q, z = Math.sin(e) * q, land = T.at(P.x + x, P.z + z) - g.position.y, f = Math.min(1, Math.max(0, (r - 1.26) / .74)), h = a < Y.length ? Y[a] : .14;
      pos.push(x, h * (1 - f) + (land - (a === R.length - 1 ? .25 : .02)) * f + (a > 3 ? n * .06 * (1 - f * .4) : a ? n * .012 : 0), z); uv.push(x * .55 + i * .3, (z + h) * .55); C.copy(wet).lerp(dry, a < 4 ? 0 : a < 5 ? .35 : .9).multiplyScalar(.7 + .5 * hash(k, a + i * 9)); col.push(C.r, C.g, C.b); } });
    for (let a = 0; a + 1 < R.length; a++) for (let k = 0; k < N; k++) { const u = a * N + k, v = a * N + (k + 1) % N; ix.push(u, v, u + N, v, v + N, u + N); }
    const rock = new THREE.BufferGeometry(); rock.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rock.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); rock.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rock.setIndex(ix); rock.computeVertexNormals();
    const bed = new THREE.Mesh(rock, new THREE.MeshStandardMaterial({ normalMap: grain(), normalScale: new THREE.Vector2(2, 2), vertexColors: true, roughness: .85, side: THREE.DoubleSide })); bed.receiveShadow = bed.castShadow = true;
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.1, 28).rotateX(-Math.PI / 2).translate(0, .12, 0), new THREE.MeshStandardMaterial({ color: '#2f6f75', roughness: .06, metalness: .1, transparent: true, opacity: .28, depthWrite: false })); water.renderOrder = 2; g.add(bed, water);
    for (let k = 0; k < 13; k++) { const q = L[Math.floor(hash(k, i + 60) * L.length)], m = new THREE.Mesh(q.g, q.m), e = (k + hash(k, i + 31) * .8) / 13 * 6.283, s = .55 + hash(k, i + 9) * .75, r = 1.75 + hash(k, i) * .55; m.userData.keep = true; m.position.set(Math.cos(e) * r, T.at(P.x + Math.cos(e) * r, P.z + Math.sin(e) * r) - y - .1, Math.sin(e) * r); m.rotation.set(hash(k, 3) * .8, hash(k, 4) * 6.28, hash(k, 5) * .8); m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; g.add(m); }
    const at = Float32Array.from(pos, (v, k) => v + [g.position.x, g.position.y, g.position.z][k % 3]); this.solid = G.phys.createCollider(G.R.ColliderDesc.trimesh(at, Uint32Array.from(ix)).setCollisionGroups(grp(CG.BUILD, 0xffff)));
    G.scene.add(g); return g;
  }
  private fill() { if (this.life) free(this.life); const g = this.life = new THREE.Group(); living(tide, this.near).forEach((c, k) => { const o = shape(c), a = k * 1.57 + hash(tide % 1e6, k + this.near) * .9, r = .5 + hash(k, tide % 1e6) * .22; o.position.set(Math.cos(a) * r, .03, Math.sin(a) * r); o.rotation.y = hash(k, 77 + this.near) * 6.28; o.scale.setScalar(1.35); g.add(o); }); this.set!.add(g); this.shown = tide; }
  update(dt: number) {
    if (this.life) for (const [k, o] of this.life.children.entries()) o.rotation.y += Math.sin(G.t * .5 + k * 2) * .04 * dt; if ((this.t -= dt) > 0) return; this.t = 1; const p = G.player.p; turn();
    const i = POOLS.findIndex(q => Math.hypot(q.x - p.x, q.z - p.z) < DRAW); if (i >= 0 && !this.asked) { this.asked = true; void parts('shore').then(r => { this.rocks = r; }).catch(e => console.warn('tide pools', e)); } if (!this.rocks) return;
    if (i !== this.near) { if (this.set) free(this.set); if (this.solid) G.phys.removeCollider(this.solid, false); this.solid = undefined; this.set = this.life = undefined; this.near = i; if (i >= 0) { this.set = this.build(i); this.fill(); } } else if (i >= 0 && this.shown !== tide) this.fill();
  }
  prompts(L: Prompt[]) { const i = this.near; if (i < 0 || !this.set || G.veh.cur) return; const p = G.player.p, d = Math.hypot(POOLS[i].x - p.x, POOLS[i].z - p.z); if (d > LOOK || Math.abs(p.y - this.set.position.y) > 2) return; const n = left(i).length; if (n) L.push({ label: n === PER ? 'Look into the tide pool' : 'Look closer', go: () => this.look(i), d }); }
  look(i: number) {
    const L = living(tide, i), k = L.findIndex((_, q) => !(st('p:' + i) & 1 << q)); if (k < 0) return; const c = L[k], first = !have(c); put('p:' + i, st('p:' + i) | 1 << k); put('c:' + c.id, have(c) + 1);
    log(c.n, first ? `${c.t}\n${RARE[c.r] ? RARE[c.r] + ' · ' : ''}${kinds()} of ${CREATURES.length} creatures` : `You have met ${have(c)} of these.`, PAY[c.r] * (first ? 2 : 1), XP[c.r], first); if (!left(i).length) G.ui.toast('That is everyone in this pool until the tide turns.', 'note'); whole('pools', kinds() === CREATURES.length, 'Every tide pool creature', ALL);
  }
  marks(): Mark[] { return POOLS.map((q, i) => ({ x: q.x, z: q.z, n: 'Tide pool', done: tide >= 0 && !left(i).length, c: '#6fd0c4' })); }
}
export const pools = new Pools();
