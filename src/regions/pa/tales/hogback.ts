/** The Hill in the Street: how downtown was raised in 1914. Three places where it still shows, then a walk down Front Street as it was (town1914.ts, set1914.ts), a turn on the hose that
 *  washed the hill down into the streets, and a look at the street afterwards. */
import * as THREE from 'three';
import { G, clamp, damp } from '../../../core/ctx';
import type { Prompt } from '../../../game/game';
import { Person } from '../../../npc/chars';
import { wear } from '../outfit';
import { past } from '../past';
import { Set1914 } from './set1914';
import { away, Tale, type Spot, type Step } from './tale';
import { ARRIVE, C, CLODS, CREW, FRONT, NOZZLE, RAISED, SIGHTS, STAND, TODAY, at, back, land, up, yaw } from './town1914';

export const OPAL = { x: -6, z: -233, yaw: -2.4 }, FOOT = { x: 266, z: 25, yaw: 1.2 };
export const SIGNS: (Spot & { n: string; t: string[] })[] = [
  { x: -18, z: -239, n: 'Railroad Avenue', t: ['*|A flat street beside the water. You are standing where the tide used to come in.', '*|Before 1914, high water and heavy rain flooded downtown, and the sewage came up with it.'] },
  { x: -120, z: -201, n: 'Laurel Street', t: ['*|A stairwell goes down from the sidewalk, to a room with a street-side window that looks at a concrete wall.', 'me|That was the ground floor.', '*|The walls along the streets were poured first, up to 15 feet high. The dirt went in between them.'] },
  { x: -155, z: -175, n: 'Front Street', t: ['*|An old building with a front door in what was built as its second floor.', 'me|They didn’t move the building. They moved the street.'] },
];
/** Seconds of water a lump takes, how near the water must land, and the time there is for all of them. */
export const SOAK = 1.6, WET = 2.6, LIMIT = 90;
const FEET = CLODS.length;

/** How far the walk to the hose may take you from the corner before the past lets go: a taxi, a bus or the map took you somewhere else. */
const NEAR = 260, HOUR = 8.7, SPRING = 14;
const FT_ = .3048;
interface Hose { t: number; aim: THREE.Vector3; gun: THREE.Group; jet: THREE.Points; left: { m: THREE.Mesh; k: number; X: number; Y: number }[] }
/** A visit to 1914. hose is set while the water is on; up once the street is. */
interface Run { set: Set1914; crew: { p: Person; from: Spot; to: Spot; s: number }[]; hose: Hose | null; up: boolean; busy: boolean; read: number }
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
    if (this.run) { this.then(L, this.run); return; } if (G.player.mode !== 'foot') return; const by = away(this.where()) < 3;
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
    const n = await this.say(['them|There was a hill here called the Hogback, right at the edge of downtown.', 'them|The town had streets that were too low and a hill that was in the way. So they aimed big hoses at the hill and ran the mud downtown through pipes.', 'them|Close your eyes. It’s 1914, and you’re on Front Street. Walk east to the crew and see if they’ll let you hold the hose.'], ['Go and look', 'Give me a minute']); if (n === 0) await this.begin();
  }
  private async bye() {
    await this.say(['them|Not bad! You’d have been hired. The whole job took them about six months.', 'them|Then the mud took six years to dry out enough to pave. They walked on planks until 1920.', 'them|At last count, seven of the buildings from back then are still standing. Some were lifted, and some just cut a new front door upstairs.', 'me|And the rest of downtown is on top of a hill that isn’t there anymore.', 'them|Now you can give the tour.']); this.finish('The hill is in the street');
  }
  /** What there is to do in 1914. */
  private then(L: Prompt[], R: Run) {
    if (R.busy) return; if (R.hose) { L.push({ label: 'Put the hose down', go: () => void this.stop(false), d: -9 }); return; } if (G.player.mode !== 'foot') return; const near = (X: number, Y: number, d: number) => away(at(X, Y)) < d;
    if (!R.up) { if (near(CREW.X, CREW.Y, 3)) this.ask_(L, 'Talk to the crew', () => this.hired()); SIGHTS.forEach((s, i) => { if (near(s.X, s.Y, 3.2)) this.ask_(L, `Look at ${s.n}`, async () => { await this.say(s.t); R.read |= 1 << i; }); }); }
    L.push({ label: 'Go back to today', go: () => void this.scene(async () => { if (await G.ui.dialogue([R.up ? 'me|That’s the street I know.' : 'me|Leave 1914? The crew still needs a hand.'], 'You', ['Go back to today', 'Stay a while']) === 0) await this.end(); }), d: 40 });
  }
  private ask_(L: Prompt[], label: string, f: () => Promise<unknown>) { L.push({ label, go: () => void this.scene(f), d: -5 }); }
  private put(X: number, Y: number, h: number, to: number) { const q = at(X, Y), P = G.player; P.teleport(q.x, up(h) + .05, q.z, yaw(to)); P.cy = yaw(to) + Math.PI; P.cp = .05; }
  /** Front and Laurel, early in 1914, on foot. */
  private async begin() {
    await G.ui.fade(true); let set: Set1914; const looks = [{ shape: 'm1', hair: 0, skin: 0, x: ['bucket', 'moustache'], hat: '#4b4038', tint: '#5d6672' }, { shape: 'm0', hair: 1, skin: 3, x: ['bucket'], hat: '#6b5a44', tint: '#a58a6c' }, { shape: 'm2', hair: 0, skin: 1, x: ['cap', 'beard'], hat: '#3d4348', tint: '#8b7f6a' }, { shape: 'm1', hair: 2, skin: 4, x: ['bucket', 'beard'], hat: '#2f2b28', tint: '#7a6248' }, { shape: 'm0', hair: 0, skin: 2, x: ['cap'], hat: '#574636', tint: '#8f6a5a' }];
    let folk: Person[]; try { [set, folk] = await Promise.all([Set1914.make(), Promise.all(looks.map((l, i) => Person.make(wear(l, ['Deckhand Bibs', 'Flannel Shirt', 'Cable Sweater', 'Deckhand Bibs', 'Flannel Shirt'][i]))))]); } catch (e) { console.warn('1914', e); await G.ui.fade(false); G.ui.toast('That did not load. Try again.', 'note', this.n); return; }
    if (G.veh.cur) G.veh.leave(true); // a board stepped on in the dark, while that loaded
    // two of the crew by the hose, and three people on the walks
    const spots: [number, number, number, number][] = [[CREW.X, CREW.Y, CREW.X, CREW.Y], [CREW.X - 7, CREW.Y + 5, CREW.X - 7, CREW.Y + 5], [-200, 34, 140, 34], [170, -34, -240, -34], [96, 33, 96, 33]];
    const crew = folk.map((p, i) => { const [a, b, c, d] = spots[i], from = at(a, b), to = at(c, d); set.scene.add(p.root); p.root.position.set(from.x, up(FRONT + (Math.abs(b) > 27 && Math.abs(b) < 41 ? .6 : 0)), from.z); p.root.rotation.y = i < 2 ? yaw(200 + i * 60) : i === 4 ? yaw(180) : 0; p.play(a === c ? 'Idle_Loop' : 'Walk_Loop', 0); return { p, from, to, s: a === c ? -1 : 0 }; });
    crew.slice(0, 2).forEach((c, i) => c.p.root.position.y = up(land(spots[i][0], spots[i][1])));
    this.run = { set, crew, hose: null, up: false, busy: false, read: 0 }; past.enter(set.scene, TODAY.x - C.x, TODAY.z - C.z, HOUR, SPRING); set.show('early'); this.put(ARRIVE.X, ARRIVE.Y, FRONT, 90); G.r.domElement.style.filter = 'sepia(.38) contrast(1.04)'; await G.ui.fade(false); G.ui.banner('Front and Laurel, 1914', 'Walk east along Front Street. The crew is past the post office, on the right.', true);
  }
  /** The crew hands over the hose: a few weeks on, with the walls up along the street. */
  private async hired() {
    const n = await G.ui.dialogue(['them|You the new hand? Good. The tide was in the bakery again this morning.', 'them|The walls go up along Front first. Then we wash that ridge down the flume and fill the street in behind them.', 'them|Fourteen lumps between you and supper. Whistle blows in a minute and a half.'], 'The crew', ['Take the hose', 'Not yet']); const R = this.run; if (n !== 0 || !R) return;
    R.busy = true; await G.ui.fade(true); R.set.show('spring'); this.put(STAND.X, STAND.Y, land(STAND.X, STAND.Y), 0); const P = G.player, gun = monitor(), jet = spray(), g = at(NOZZLE.X, NOZZLE.Y); gun.position.set(g.x, up(land(NOZZLE.X, NOZZLE.Y)), g.z); R.set.scene.add(gun, jet);
    const left = CLODS.map(([X, Y], i) => { const m = clod(i), q = at(X, Y); m.position.set(q.x, up(land(X, Y)) + .5, q.z); R.set.scene.add(m); return { m, k: 1, X, Y }; }), a = left[2].m.position; P.mode = 'busy'; P.person.play('Idle_Loop', .1); P.cp = -.12;
    R.hose = { t: 0, aim: a.clone(), gun, jet, left }; await G.ui.fade(false); R.busy = false; G.ui.banner('Spring, 1914', 'Look at the lumps of the ridge to wash them down.', true);
  }
  /** Turns the water off. won: the ridge is down, and the street is up. */
  private async stop(won: boolean, late = false) {
    const R = this.run, H = R?.hose; if (!R || !H || R.busy) return; R.busy = true; this.hud(); G.snd.kitchen('sizzle', 0); await G.ui.fade(true); R.hose = null; for (const o of [H.gun, H.jet, ...H.left.map(q => q.m)]) { o.removeFromParent(); o.traverse(q => { const m = q as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
    if (G.player.mode === 'busy') G.player.mode = 'foot'; if (this.run !== R) return; R.up = won; R.set.show(won ? 'after' : 'early');
    if (won) { R.crew.forEach((c, i) => { const [a, b] = [[96, 15], [-60, -15], [-250, 15], [330, -15], [176, 13]][i], q = at(a, b); c.from = q; c.to = at(i === 2 || i === 3 ? 40 : a, b); c.s = i === 2 || i === 3 ? 0 : -1; c.p.root.position.set(q.x, up(RAISED + .42), q.z); }); this.go(3); this.put(150, 4, RAISED + .1, -90); G.snd.ui('good'); } else this.put(CREW.X - 5, CREW.Y - 6, land(CREW.X - 5, CREW.Y - 6), 20);
    await G.ui.fade(false); R.busy = false; if (won) G.ui.banner('Six months later', 'Fourteen feet of new street. The shop signs are at your feet, and the front doors are down there with them.', true); else if (late) G.ui.banner('The whistle blew', 'The shift is over and there is still ridge left. Talk to the crew to try again.', true);
  }
  /** Back to today, beside Opal. moved: something else already took the player away, so only the set goes. */
  private async end(moved = false) {
    const R = this.run; if (!R || R.busy) return; R.busy = true; const P = G.player; this.hud(); G.snd.kitchen('sizzle', 0); if (!moved) await G.ui.fade(true); this.run = null; G.r.domElement.style.filter = ''; past.leave(); if (P.mode === 'busy') P.mode = 'foot'; for (const c of R.crew) c.p.dispose(); if (R.hose) { R.hose.gun.removeFromParent(); R.hose.jet.removeFromParent(); }
    if (!moved) { const b = { x: FOOT.x - 1.6, z: FOOT.z + 1.2 }; P.teleport(b.x, G.world.T.at(b.x, b.z) + .3, b.z, 1.2 + Math.PI); await G.ui.wait(() => G.world.ready(b.x, b.z), 8000); P.teleport(b.x, G.world.T.at(b.x, b.z) + .3, b.z, Math.atan2(FOOT.x - b.x, FOOT.z - b.z)); } R.set.dispose(); if (!moved) { await G.ui.fade(false); if (R.up) G.ui.banner(this.n, 'Talk to Opal.', true); }
  }
  swapped() { super.swapped(); if (this.run) void this.end(); }
  private V = new THREE.Vector3(); private D = new THREE.Vector3(); private W = new THREE.Vector3();
  update(dt: number) {
    const V = this.run; if (!V) return; if (away(C) > NEAR) { if (!V.busy) void this.end(true); return; } V.set.update(dt); for (const c of V.crew) this.stroll(c, dt);
    const R = V.hose; if (!R || V.busy) { if (!V.hose && !V.busy && !G.game.scene) this.guide(V); return; } if (G.game.scene) return; if (G.player.mode !== 'busy') { void this.stop(false); return; } R.t += dt;
    // the water lands where the player looks, a little late, like something heavy
    const c = G.cam, d = c.getWorldDirection(this.D), v = this.V, T = { at: (x: number, z: number) => up(land(...back(x, z))) }; let s = 5; for (; s < 75; s += 1) { v.copy(c.position).addScaledVector(d, s); if (v.y < T.at(v.x, v.z)) break; }
    // a lump under the middle of the view takes the water, even where the hill in front of it hides its foot: looking up brings the camera down low
    let hit = 60; for (const q of R.left) { const k = this.W.copy(q.m.position).sub(c.position).dot(d); if (k > 5 && k < hit && this.W.copy(c.position).addScaledVector(d, k).distanceTo(q.m.position) < 1.9) { hit = k; v.copy(q.m.position); } }
    R.aim.lerp(v, damp(6, dt)); const g = R.gun.position, dx = R.aim.x - g.x, dz = R.aim.z - g.z; G.player.yaw = Math.atan2(dx, dz); R.gun.rotation.y = G.player.yaw; const tilt = clamp(Math.atan2(R.aim.y - g.y - 1.05, Math.hypot(dx, dz)) + ARC, -.2, 1.1); R.gun.children[1].rotation.x = -tilt;
    flow(R.jet, this.W.set(g.x + Math.sin(G.player.yaw) * Math.cos(tilt) * 1.45, g.y + 1.05 + Math.sin(tilt) * 1.45, g.z + Math.cos(G.player.yaw) * Math.cos(tilt) * 1.45), R.aim, R.t); G.snd.kitchen('sizzle', 2.2);
    for (const q of [...R.left]) { if (q.m.position.distanceTo(R.aim) > WET) continue; q.k -= dt / SOAK; q.m.scale.setScalar(Math.max(.25, .4 + .6 * q.k)); q.m.position.y -= dt * .25; if (q.k > 0) continue; q.m.removeFromParent(); q.m.geometry.dispose(); (q.m.material as THREE.Material).dispose(); R.left.splice(R.left.indexOf(q), 1); V.set.bite(q.X, q.Y); G.snd.fall(.7); }
    const got = FEET - R.left.length, T0 = Math.max(0, Math.ceil(LIMIT - R.t)); this.hud('The street is up', `${got} of ${FEET} ft`, `${Math.floor(T0 / 60)}:${String(T0 % 60).padStart(2, '0')} until the whistle`); if (!R.left.length) void this.stop(true); else if (!T0) void this.stop(false, true);
  }
  /** The box at the top left while walking: how far the crew is, or what is left to see. */
  private guide(V: Run) { if (V.up) { this.hud('Front Street, 1914', 'Look around', 'Go back to today when you are ready'); return; } const d = away(at(CREW.X, CREW.Y)); this.hud('Front Street, 1914', d < 4 ? 'The crew' : `The crew, ${Math.round(d / FT_)} ft`, 'East along Front, on the right'); }
  /** People walk their stretch of the planks and turn around. */
  private stroll(c: Run['crew'][number], dt: number) {
    c.p.setLod(away(c.p.root.position) > 28 ? 1 : 0); c.p.update(dt); if (c.s < 0) return; const p = c.p.root.position, dx = c.to.x - p.x, dz = c.to.z - p.z, l = Math.hypot(dx, dz); if (l < .5) { [c.from, c.to] = [c.to, c.from]; return; } if (away(p) < 1.3) { c.p.play('Idle_Loop'); return; } c.p.play('Walk_Loop'); p.x += dx / l * 1.25 * dt; p.z += dz / l * 1.25 * dt; c.p.root.rotation.y = Math.atan2(dx, dz);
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
