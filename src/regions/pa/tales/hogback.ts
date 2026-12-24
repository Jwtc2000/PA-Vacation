/** The Hill in the Street: how downtown was raised in 1914. Three places where it still shows, then a turn on the hose that washed the hill down into the streets. */
import * as THREE from 'three';
import { G, clamp, damp } from '../../../core/ctx';
import { livePlace } from '../../live';
import { REGION } from '../../../core/region';
import type { Prompt } from '../../../game/game';
import { wear } from '../outfit';
import { away, Tale, type Spot, type Step } from './tale';

export const OPAL = { x: -6, z: -233, yaw: -2.4 }, FOOT = { x: 266, z: 25, yaw: 1.2 };
/** Where the player stands with the hose, and the hose itself, looking up at the bluff. */
export const STAND = { x: 262, z: 24 }, NOZZLE = { x: 260.6, z: 24.6 };
export const SIGNS: (Spot & { n: string; t: string[] })[] = [
  { x: -18, z: -239, n: 'Railroad Avenue', t: ['*|A flat street beside the water. You are standing where the tide used to come in.', '*|Before 1914, high water and heavy rain flooded downtown, and the sewage came up with it.'] },
  { x: -120, z: -201, n: 'Laurel Street', t: ['*|A stairwell goes down from the sidewalk, to a room with a street-side window that looks at a concrete wall.', 'me|That was the ground floor.', '*|The walls along the streets were poured first, up to 15 feet high. The dirt went in between them.'] },
  { x: -155, z: -175, n: 'Front Street', t: ['*|An old building with a front door in what was built as its second floor.', 'me|They didn’t move the building. They moved the street.'] },
];
/** Lumps of the hill, left to right and from the bottom up. Each one washed down is a foot of street. */
export const CLODS: [number, number][] = [[236, 19], [230, 29], [238, 27], [244, 27], [234, 33], [240, 33], [246, 33], [250, 29], [243, 38], [249, 38], [259, 36], [262, 41], [268, 42], [270, 31]];
/** Seconds of water a lump takes, how near the water must land, and the time there is for all of them. */
export const SOAK = 1.6, WET = 2.6, LIMIT = 90;
const FEET = CLODS.length;

interface Run { t: number; aim: THREE.Vector3; set: THREE.Group; gun: THREE.Group; jet: THREE.Points; left: { m: THREE.Mesh; k: number }[]; hour: number }
export class Hogback extends Tale {
  id = 'hogback'; n = 'The Hill in the Street'; done = 4;
  teller = { id: 'opal', n: 'Opal Rusk', look: () => wear({ shape: 'f2', hair: 1, skin: 2, hairTint: '#d3d1cc', h: .98 }, 'Flannel Shirt') };
  fact = 'In 1914 Port Angeles washed a hill called the Hogback into its own downtown, and raised the streets by more than 10 feet in about six months.';
  run: Run | null = null;
  where() { return this.at >= 2 ? FOOT : OPAL; }
  get left() { return SIGNS.filter((_, i) => !(this.stat('seen') >> i & 1)); }
  next(): Step | null {
    if (this.at === 0) return { ...OPAL, n: 'Opal, Railroad Avenue', t: 'Opal gives tours of the old town, and one of them starts under your feet.' };
    if (this.at === 1) { const s = [...this.left].sort((a, b) => away(a) - away(b))[0]; return s ? { x: s.x, z: s.z, n: s.n, t: `Find what is left of the old streets. ${SIGNS.length - this.left.length} of ${SIGNS.length} found.` } : null; }
    return this.over ? null : { ...FOOT, n: 'Opal, foot of the bluff', t: this.at === 2 ? 'Meet Opal at the foot of the bluff, east of Lincoln Street.' : 'Tell Opal how it went.' };
  }
  marks() { return this.at === 1 ? this.left.map(s => ({ x: s.x, z: s.z, n: s.n, c: '#ff8f6b' })) : this.run ? [] : super.marks(); }
  offers(L: Prompt[]) {
    if (this.run) { L.push({ label: 'Put the hose down', go: () => void this.end(''), d: -9 }); return; } if (G.player.mode !== 'foot') return; const by = away(this.where()) < 3;
    if (this.at === 0 && by) this.ask(L, () => this.hello()); if (this.at === 1) SIGNS.forEach((s, i) => { if (!(this.stat('seen') >> i & 1) && away(s) < 3) L.push({ label: 'Look closer', go: () => void this.scene(() => this.look(i)), d: -6 }); });
    if (this.at === 2 && by && !Tale.elsewhere()) this.ask(L, () => this.hose()); if (this.at === 3 && by) this.ask(L, () => this.bye());
  }
  private async hello() {
    const n = await this.say(['them|Mind your head. Oh, you’re outside. Habit. I spend my days under the sidewalk.', 'them|This whole downtown used to be a good deal lower. Then, in 1914, they lifted the streets and left the buildings to sort themselves out.', 'them|It still shows, if you know where to look. Find me three places and I’ll show you how they did it.'], ['Show me', 'Another time']);
    if (n !== 0) return; this.keep('seen', 0); this.go(1); G.ui.banner(this.n, 'Find three places where the old streets still show.', true);
  }
  private async look(i: number) {
    await this.say(SIGNS[i].t); this.keep('seen', this.stat('seen') | 1 << i); G.snd.ui('found'); const n = this.left.length; this.go(n ? 1 : 2);
    if (n) G.ui.toast(`${SIGNS.length - n} of ${SIGNS.length} places.`, 'note', this.n); else G.ui.banner('So where did the dirt come from?', 'Meet Opal at the foot of the bluff, east of Lincoln Street.', true);
  }
  private async hose() {
    const n = await this.say(['them|There was a hill here called the Hogback, right at the edge of downtown.', 'them|The town had streets that were too low and a hill that was in the way. So they aimed big hoses at the hill and ran the mud downtown through pipes.', 'them|Close your eyes. It’s the spring of 1914, and somebody has just handed you the hose.'], ['Take the hose', 'Give me a minute']); if (n === 0) await this.begin();
  }
  private async bye() {
    await this.say(['them|Not bad! You’d have been hired. The whole job took them about six months.', 'them|Then the mud took six years to dry out enough to pave. They walked on planks until 1920.', 'them|At last count, seven of the buildings from back then are still standing. Some were lifted, and some just cut a new front door upstairs.', 'me|And the rest of downtown is on top of a hill that isn’t there anymore.', 'them|Now you can give the tour.']); this.finish('The hill is in the street');
  }
  /** 1914, on the hose. The real street stays as it is: only the light, the lumps of hill and the crew are from then. */
  private async begin() {
    const P = G.player, y = (x: number, z: number) => G.world.T.at(x, z); await G.ui.fade(true); const set = new THREE.Group(), gun = monitor(), jet = spray(); gun.position.set(NOZZLE.x, y(NOZZLE.x, NOZZLE.z), NOZZLE.z); set.add(gun, jet); set.name = 'tale:hogback';
    const left = CLODS.map(([x, z], i) => { const m = clod(i); m.position.set(x, y(x, z) + .5, z); set.add(m); return { m, k: 1 }; }); G.scene.add(set); P.teleport(STAND.x, y(STAND.x, STAND.z), STAND.z, -Math.PI / 2); P.mode = 'busy'; P.person.play('Idle_Loop', .1); P.cy = Math.PI / 2; P.cp = -.12;
    G.r.domElement.style.filter = 'sepia(.7) contrast(1.05)'; this.run = { t: 0, aim: new THREE.Vector3(238, y(238, 19), 19), set, gun, jet, left, hour: G.s.hour }; await G.ui.fade(false); G.ui.banner('Spring, 1914', 'Look at the lumps of hill to wash them down.', true);
  }
  /** Puts today back. 'won', 'late', or '' when the player gave up. */
  private async end(how: 'won' | 'late' | '') {
    const R = this.run; if (!R) return; this.run = null; this.hud(); G.snd.kitchen('sizzle', 0); await G.ui.fade(true); G.r.domElement.style.filter = ''; R.set.removeFromParent(); R.set.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
    if (!livePlace(REGION, G.set.live)) G.s.hour = R.hour; if (G.player.mode === 'busy') G.player.mode = 'foot'; await G.ui.fade(false); if (how === 'won') { this.go(3); G.snd.ui('good'); G.ui.banner('Fourteen feet of new street', 'Talk to Opal.', true); } else if (how) G.ui.banner('The whistle blew', 'The shift is over and there is still hill left. Talk to Opal to try again.', true);
  }
  private V = new THREE.Vector3(); private D = new THREE.Vector3(); private W = new THREE.Vector3();
  update(dt: number) {
    const R = this.run; if (!R || G.game.scene) return; if (G.player.mode !== 'busy' || away(STAND) > 6) { void this.end(''); return; } R.t += dt; if (livePlace(REGION, G.set.live)) G.s.hour = 11; // the real clock is read again every frame
    // the water lands where the player looks, a little late, like something heavy
    const c = G.cam, d = c.getWorldDirection(this.D), v = this.V, T = G.world.T; let s = 5; for (; s < 75; s += 1) { v.copy(c.position).addScaledVector(d, s); if (v.y < T.at(v.x, v.z)) break; }
    // a lump under the middle of the view takes the water, even where the hill in front of it hides its foot: looking up brings the camera down low
    let hit = 60; for (const q of R.left) { const k = this.W.copy(q.m.position).sub(c.position).dot(d); if (k > 5 && k < hit && this.W.copy(c.position).addScaledVector(d, k).distanceTo(q.m.position) < 1.9) { hit = k; v.copy(q.m.position); } }
    R.aim.lerp(v, damp(6, dt)); const g = R.gun.position, dx = R.aim.x - g.x, dz = R.aim.z - g.z; G.player.yaw = Math.atan2(dx, dz); R.gun.rotation.y = G.player.yaw; const tilt = clamp(Math.atan2(R.aim.y - g.y - 1.05, Math.hypot(dx, dz)) + ARC, -.2, 1.1); R.gun.children[1].rotation.x = -tilt;
    flow(R.jet, this.W.set(g.x + Math.sin(G.player.yaw) * Math.cos(tilt) * 1.45, g.y + 1.05 + Math.sin(tilt) * 1.45, g.z + Math.cos(G.player.yaw) * Math.cos(tilt) * 1.45), R.aim, R.t); G.snd.kitchen('sizzle', 2.2);
    for (const q of [...R.left]) { if (q.m.position.distanceTo(R.aim) > WET) continue; q.k -= dt / SOAK; q.m.scale.setScalar(Math.max(.25, .4 + .6 * q.k)); q.m.position.y -= dt * .25; if (q.k > 0) continue; q.m.removeFromParent(); q.m.geometry.dispose(); (q.m.material as THREE.Material).dispose(); R.left.splice(R.left.indexOf(q), 1); G.snd.fall(.7); }
    const up = FEET - R.left.length, T0 = Math.max(0, Math.ceil(LIMIT - R.t)); this.hud('The street is up', `${up} of ${FEET} ft`, `${Math.floor(T0 / 60)}:${String(T0 % 60).padStart(2, '0')} until the whistle`); if (!R.left.length) void this.end('won'); else if (!T0) void this.end('late');
  }
}

/** A lump of clay and gravel, no two the same. */
function clod(i: number) {
  const g = new THREE.IcosahedronGeometry(1.7, 2), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(); for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); v.multiplyScalar(1 + .16 * Math.sin(v.x * 2.3 + i) * Math.cos(v.z * 2.9 - i) + .08 * Math.sin(v.y * 5 + i * 2)); p.setXYZ(k, v.x, v.y * .8, v.z); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#5e4a36', roughness: 1, flatShading: true, emissive: '#3a2a1a', emissiveIntensity: .25 })); m.castShadow = true; m.rotation.y = i; return m;
}
/** The hose's end: a long iron barrel on a timber stand. */
function monitor() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#6b4a2b', roughness: .9 }), iron = new THREE.MeshStandardMaterial({ color: '#3b3f42', metalness: .6, roughness: .5 }), base = new THREE.Group(), b = new THREE.Group();
  for (const a of [0, 2.1, 4.2]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 1.2, 8), wood); l.position.set(Math.sin(a) * .3, .5, Math.cos(a) * .3); l.rotation.set(-Math.cos(a) * .5, 0, Math.sin(a) * .5); base.add(l); }
  const t = new THREE.Mesh(new THREE.CylinderGeometry(.06, .13, 1.9, 14), iron); t.rotation.x = Math.PI / 2; t.position.z = .5; b.add(t); b.position.y = 1.05; g.add(base, b); g.traverse(o => { o.castShadow = true; }); return g;
}
/** Drops in the jet, and how high it arches: metres at the middle for each four metres of distance. */
const DROPS = 700; export const ARC = .16;
function spray() {
  const k = document.createElement('canvas'); k.width = k.height = 32; const x = k.getContext('2d')!, f = x.createRadialGradient(16, 16, 0, 16, 16, 16); f.addColorStop(0, '#fff'); f.addColorStop(.45, 'rgba(255,255,255,.7)'); f.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = f; x.fillRect(0, 0, 32, 32);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#eef6fa', map: new THREE.CanvasTexture(k), size: .3, transparent: true, opacity: .6, depthWrite: false })); p.frustumCulled = false; return p;
}
/** Water along an arc from the end of the barrel to where it lands, spreading as it goes, with a burst at the end. */
function flow(p: THREE.Points, from: THREE.Vector3, to: THREE.Vector3, t: number) {
  const a = p.geometry.attributes.position as THREE.BufferAttribute, d = Math.hypot(to.x - from.x, to.z - from.z), { x: x0, y: y0, z: z0 } = from, n = DROPS * .8;
  for (let i = 0; i < DROPS; i++) { const r = Math.sin(i * 91.7) * .5, q = Math.sin(i * 47.3 + 1) * .5; if (i < n) { const u = (i / n + t * 1.7) % 1, w = .05 + u * .7; a.setXYZ(i, x0 + (to.x - x0) * u + r * w, y0 + (to.y - y0) * u + d * ARC * u * (1 - u) + q * w, z0 + (to.z - z0) * u + r * q * w * 2); } else { const u = (i * .37 + t * 2.4) % 1; a.setXYZ(i, to.x + r * 5 * u, to.y + 3 * u - 3.4 * u * u + .2, to.z + q * 5 * u); } } a.needsUpdate = true;
}
