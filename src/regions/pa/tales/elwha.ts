/** The River Let Go: the Elwha dams and their removal. The river itself is west of the map, so June has you do for a town creek what was done for the river: carry seedlings, plant the banks
 *  of Ennis Creek, and count the salmon coming up it. What you plant stays, and grows. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import type { Prompt } from '../../../game/game';
import type { Stream } from '../../../world/streams';
import { wear } from '../outfit';
import { away, Tale, type Spot, type Step } from './tale';

export const WOODS = { x: 948, z: 1511, yaw: .4 }, CREEK = { x: 1878, z: 299, yaw: -1.9 };
/** Where the seedlings go, all on June's side of the water. */
export const HOLES: Spot[] = [{ x: 1893, z: 225 }, { x: 1892, z: 237 }, { x: 1891, z: 249 }, { x: 1889, z: 260 }, { x: 1887, z: 270 }, { x: 1883, z: 281 }, { x: 1879, z: 290 }, { x: 1871, z: 307 }];
/** The stretch of creek the fish come up, by z, from the mouth's side to upstream; how fast they swim, and the seconds in which they set off. */
export const REACH: [number, number] = [276, 328], SWIM = 2.1, SPREAD = 34;
/** Three answers in order of size, one of them right. */
export function answers(n: number, r = Math.random) { const k = Math.floor(r() * 3), step = 1 + Math.floor(r() * 2); return [0, 1, 2].map(i => n + (i - k) * step); }
/** The middle of the creek over that stretch, going upstream: x, water height, z. */
export function reach(list: Stream[]): THREE.Vector3[] {
  const L: THREE.Vector3[] = []; for (const s of list) if (s.n === 'Ennis Creek') for (let i = 0; i < s.p.length; i += 3) if (s.p[i] < 1900 && s.p[i + 2] >= REACH[0] && s.p[i + 2] <= REACH[1]) L.push(new THREE.Vector3(s.p[i], s.p[i + 1], s.p[i + 2])); return L.sort((a, b) => a.z - b.z);
}

interface Fish { m: THREE.Group; at: number; side: number }
export class Elwha extends Tale {
  id = 'elwha'; n = 'The River Let Go'; done = 4;
  teller = { id: 'june', n: 'June Arden', look: () => wear({ shape: 'f2', hair: -1, x: ['cap', 'under'], hat: '#2f4a3a', skin: 0, hairTint: '#a9a9ac', h: 1 }, 'Flannel Shirt') };
  fact = 'Two dams blocked the Elwha River for about a century. They came down between 2011 and 2014, and salmon were soon nesting above where the first one stood.';
  private plants: THREE.Group[] = []; private flags: THREE.Group[] = []; private way: THREE.Vector3[] = []; count: { t: number; n: number; fish: Fish[] } | null = null;
  where() { return this.at === 0 ? WOODS : CREEK; }
  get left() { return HOLES.filter((_, i) => !(this.stat('dug') >> i & 1)); }
  next(): Step | null {
    const c = { ...CREEK, n: 'June, Ennis Creek' };
    switch (this.at) {
      case 0: return { ...WOODS, n: 'June, Webster’s Woods', t: 'June is loading seedlings at Webster’s Woods and is one pair of hands short.' };
      case 1: return { ...c, t: 'Take the seedlings to June at the mouth of Ennis Creek.' };
      case 2: { const h = [...this.left].sort((a, b) => away(a) - away(b))[0]; return h ? { ...h, n: 'Ennis Creek', t: `Plant the seedlings along the creek. ${HOLES.length - this.left.length} of ${HOLES.length} planted.` } : null; }
      case 3: return { ...c, t: 'Count the salmon coming up the creek with June.' };
      default: return null;
    }
  }
  marks() { return this.at === 2 ? this.left.map(q => ({ x: q.x, z: q.z, n: 'Seedling', c: '#ff8f6b' })) : super.marks(); }
  init() {
    HOLES.forEach((q, i) => { const p = sapling(i), f = flag(); for (const g of [p, f]) { g.position.set(q.x, G.world.T.at(q.x, q.z), q.z); G.scene.add(g); } this.plants.push(p); this.flags.push(f); }); super.init();
  }
  stage() { super.stage(); this.plants.forEach((g, i) => { const dug = this.at >= 2 && !!(this.stat('dug') >> i & 1); g.visible = dug; g.scale.setScalar(this.over ? 2.1 : 1); this.flags[i].visible = this.at === 2 && !dug; }); }
  offers(L: Prompt[]) {
    if (G.player.mode !== 'foot' || this.count) return; const by = away(this.where()) < 3;
    if (this.at === 2) HOLES.forEach((q, i) => { if (!(this.stat('dug') >> i & 1) && away(q) < 2) L.push({ label: 'Plant a seedling', go: () => void this.plant(i), d: -7 }); });
    if (by) { if (this.at === 0) this.ask(L, () => this.hello()); else if (this.at === 1) this.ask(L, () => this.here()); else if (this.at === 3) this.ask(L, () => this.ready()); }
  }
  private async hello() {
    const n = await this.say(['them|Careful, those are alive. Red cedar, Douglas fir, a few willows.', 'them|You know the Elwha, west of town? Two dams went up on it, the first one finished in 1913. It ran the mill, and it had no way through for the fish, though the rules said it had to.', 'them|So for about a hundred years, salmon came back from the ocean and swam into a wall five miles up. There were seventy more miles of river behind it.', 'them|I have eight seedlings that need to be at Ennis Creek today, and a back that has quit. Could you bring them down?'], ['Load me up', 'Not today']);
    if (n !== 0) return; this.keep('dug', 0); this.go(1); G.ui.banner(this.n, 'Take the seedlings to June at the mouth of Ennis Creek. It’s a fair way, so bring wheels.', true);
  }
  private async here() {
    await this.say(['them|You made it, and so did they!', 'them|The Lower Elwha Klallam Tribe asked for those dams to come out back in the 1970s, when most people thought it was a wild idea. They kept asking. In 2011 the work began.', 'them|When the lakes drained they left bare mud. Crews from the Tribe and the national park, and a lot of volunteers, planted more than 320,000 plants in it, by hand.', 'them|We only have eight. The flags show you where.']);
    this.go(2); G.ui.banner('Eight seedlings', 'Plant one at each flag along the creek.', true);
  }
  private plant(i: number) {
    this.keep('dug', this.stat('dug') | 1 << i); G.snd.foot('dirt', 1); G.snd.ui('found'); const n = this.left.length; this.go(n ? 2 : 3); if (n) G.ui.toast(`${HOLES.length - n} of ${HOLES.length} planted.`, 'note', this.n); else G.ui.banner('All planted', 'Go back to June. She has seen something in the water.', true);
  }
  private async ready() {
    const n = await this.say(['them|Shh. Coho. They come up small creeks like this one too.', 'them|After the first dam was gone, people went out and counted the nests, and there were hundreds above where it used to be. That’s how you know a river works. You count.', 'them|Stand by the water and count every fish that goes by. I’ll do the same, and we’ll compare.'], ['Ready', 'One minute']); if (n === 0) await this.run();
  }
  private async run() {
    if (!this.way.length) { try { this.way = reach((await (await fetch(REGION.data + 'streams.json')).json() as { s: Stream[] }).s); } catch { /* offline: no creek, so nothing to count yet */ } if (this.way.length < 2) { G.ui.toast('The water is too murky just now. Try again in a moment.', 'warn'); return; } }
    const n = 7 + Math.floor(Math.random() * 6), fish = Array.from({ length: n }, (_, i): Fish => { const m = salmon(i); m.visible = false; G.scene.add(m); return { m, at: 3 + (i + Math.random() * .8) / n * SPREAD, side: (Math.random() - .5) * 2.4 }; }); this.count = { t: 0, n, fish }; G.ui.banner('Count the salmon', 'Watch the creek. They swim upstream, away from the harbor.', true);
  }
  swapped() { if (this.count) this.stop(); super.swapped(); }
  private stop() { for (const f of this.count?.fish ?? []) { f.m.removeFromParent(); } this.count = null; this.hud(); }
  update(dt: number) {
    if (this.at === 2) for (const f of this.flags) if (f.visible) f.children[1].rotation.y = Math.sin(G.t * 2 + f.position.z) * .4; const C = this.count; if (!C || G.game.scene) return;
    if (away(CREEK) > 60) { this.stop(); G.ui.toast('You left the creek. Talk to June to count again.', 'note', this.n); return; }
    C.t += dt; let out = 0; for (const f of C.fish) { const s = (C.t - f.at) * SWIM; if (s < 0) { f.m.visible = false; continue; } if (!this.put(f, s)) { f.m.visible = false; out++; } else f.m.visible = true; }
    this.hud('Count the salmon', C.t < 3 ? 'Get ready' : 'Keep watching', 'They swim upstream'); if (out === C.fish.length && !G.ui.blocking) void this.scene(() => this.tell());
  }
  /** Puts a fish s metres up the stretch, back out of the water now and then. False once it is past the end. */
  private put(f: Fish, s: number) {
    for (const o of [f.m.children[0], f.m.children[3]]) ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = .25 + 2 * G.world.sky.night; // light enough to count after dark
    const W = this.way; for (let i = 1; i < W.length; i++) { const a = W[i - 1], b = W[i], l = Math.hypot(b.x - a.x, b.z - a.z); if (s > l) { s -= l; continue; } const k = s / l, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, t = G.t * 5 + f.at * 9; f.m.position.set(a.x + (b.x - a.x) * k - dz * f.side * .7, a.y + (b.y - a.y) * k + .02 + .07 * Math.sin(t * .35), a.z + (b.z - a.z) * k + dx * f.side * .7); f.m.rotation.y = Math.atan2(dx, dz) + Math.sin(t) * .16; f.m.children[1].rotation.y = Math.sin(t + 1) * .6; return true; } return false;
  }
  private async tell() {
    const n = this.count!.n, L = answers(n); this.stop(); const k = await this.say(['them|That’s the last of them. How many did you get?'], L.map(String)); if (k < 0) return;
    if (L[k] !== n) { await this.say([`them|${L[k]}? I didn’t get that. Let’s give them a minute and count again. Nobody gets it right the first day.`]); return; }
    await this.say([`them|${n}. Me too!`, 'them|There’s a wide new beach at the mouth of the Elwha now, made of everything the dams were holding back. And there are fish up in the park that have never seen a wall.', 'them|Come back and see your trees. They’re quick, once you let them start.']); this.finish('The river is still coming back');
  }
}

/** A young conifer, or now and then a willow whip. */
function sapling(i: number) {
  const g = new THREE.Group(), bark = new THREE.MeshStandardMaterial({ color: '#6a4a34', roughness: 1 }), leaf = new THREE.MeshStandardMaterial({ color: ['#1f3d28', '#274a2e', '#56703a'][i % 3], roughness: .9, flatShading: true }), s = new THREE.Mesh(new THREE.CylinderGeometry(.015, .025, .9, 6), bark); s.position.y = .45; g.add(s);
  for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(i % 3 === 2 ? new THREE.IcosahedronGeometry(.16 - k * .015, 0) : new THREE.ConeGeometry(.3 - k * .05, .3, 7), leaf); c.position.y = .3 + k * .17; c.rotation.y = k * 1.3; if (i % 3 === 2) c.position.x = Math.sin(k * 2.2) * .1; g.add(c); } g.traverse(o => { o.castShadow = true; }); g.rotation.y = i * 1.9; g.name = 'tale:sapling'; return g;
}
/** A wire stake with a bright flag. */
function flag() {
  const g = new THREE.Group(), s = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, 1, 5), new THREE.MeshStandardMaterial({ color: '#c9c9c9' })), o = new THREE.Group(), f = new THREE.Mesh(new THREE.PlaneGeometry(.34, .24), new THREE.MeshStandardMaterial({ color: '#ff5a2a', emissive: '#ff5a2a', emissiveIntensity: .7, side: THREE.DoubleSide })); s.position.y = .5; f.position.x = .17; o.position.y = .87; o.add(f); g.add(s, o); g.name = 'tale:flag'; return g;
}
/** A coho in its red spawning colors, large enough to see from the bank. */
function salmon(i: number) {
  const g = new THREE.Group(), M = new THREE.MeshStandardMaterial({ color: i % 3 ? '#b23a32' : '#8f4a3c', roughness: .35, emissive: '#6a1810', emissiveIntensity: .25 }), D = new THREE.MeshStandardMaterial({ color: '#3f4a3a', roughness: .5, emissive: '#26301f', emissiveIntensity: .5 }), b = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 10), M), tail = new THREE.Group(), t = new THREE.Mesh(new THREE.ConeGeometry(.17, .28, 4), D), fin = new THREE.Mesh(new THREE.ConeGeometry(.09, .2, 4), D);
  b.scale.set(.24, .3, 1); t.rotation.x = Math.PI / 2; t.scale.x = .25; t.position.z = -.12; tail.position.z = -.48; tail.add(t); fin.scale.x = .25; fin.position.set(0, .18, 0); const head = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), D); head.scale.set(.85, .95, 1.4); head.position.z = .4; g.add(b, tail, fin, head); g.name = 'tale:salmon'; return g;
}
