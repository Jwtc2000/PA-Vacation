/** The Collector's Strongbox: the flood of December 16, 1863, which took the customs house and its money. Search Valley Creek Estuary Park with a metal detector that ticks faster the nearer you are. */
import * as THREE from 'three';
import { G, clamp, lerp } from '../../../core/ctx';
import type { Prompt } from '../../../game/game';
import { wear } from '../outfit';
import { away, Tale, type Spot, type Step } from './tale';

export const GUS = { x: -560, z: -444, yaw: 2.4 };
/** Three hunts, one of them picked when you begin. Each is three spots, dug in order. */
export const HUNTS: Spot[][] = [
  [{ x: -585, z: -462 }, { x: -553, z: -478 }, { x: -592, z: -494 }],
  [{ x: -556, z: -492 }, { x: -594, z: -470 }, { x: -566, z: -468 }],
  [{ x: -578, z: -488 }, { x: -552, z: -464 }, { x: -588, z: -450 }],
];
/** Metres at which the detector first hears something, and how near is near enough to dig. */
export const HEAR = 42, DIG = 1.7;
/** Seconds between ticks at a distance. */
export const ticks = (d: number) => lerp(.12, 1.5, clamp((d - DIG) / (HEAR - DIG), 0, 1) ** .7);
export const strength = (d: number) => d > HEAR ? 'Nothing' : d > 26 ? 'Faint' : d > 13 ? 'Stronger' : d > 5 ? 'Strong' : d > DIG ? 'Very strong' : 'Right here';
const FINDS: string[][] = [
  ['*|A square iron nail as long as your finger, fat with rust.', 'them|Hand-made! That’s the right age. Houses and shops stood all around this creek in 1863. Keep going.'],
  ['*|A brass hinge, bent nearly flat.', 'them|Huh. It takes a lot to do that to a hinge.', 'them|It was the night of December 16. They think the creek had jammed up with trees in the hills, and a lake grew behind it. Then the jam let go.', 'them|Two of the customs men died in it. I always stop for a second when I find something like this.', '*|You both do.'],
  ['*|The detector howls. Your fingers find a corner, then a lid, then a handle. A steel box!', 'me|Gus. GUS.', '*|Scratched into the lid: PROPERTY OF GUS T., AGE 9. KEEP OUT. Inside are eleven chocolate coins and a slingshot.', 'them|...I looked for that all summer in 1971.'],
];

export class Strongbox extends Tale {
  id = 'strongbox'; n = 'The Collector’s Strongbox'; done = 3;
  teller = { id: 'gus', n: 'Gus Tolland', look: () => wear({ shape: 'm2', hair: -1, x: ['beanie', 'under', 'beard'], hat: '#5a2a26', skin: 1, hairTint: '#d3d1cc', h: .97 }, 'Work Clothes') };
  fact = 'On December 16, 1863, a flood down Valley Creek carried off the customs house and killed two of its men. The gold said to be in its strongbox was never found.';
  private wand?: THREE.Group; private beep = 0;
  where() { return GUS; }
  /** A save made while the third find was being read has all three dug up and the box not yet in hand. */
  stage() { if (this.at === 1 && this.stat('dug') >= 3) G.s.stats['tale:' + this.id] = 2; super.stage(); }
  /** The spot the detector is after, while there is one. */
  get goal(): Spot | null { return this.at === 1 ? HUNTS[this.stat('hunt') % HUNTS.length][this.stat('dug')] ?? null : null; }
  next(): Step | null {
    return this.at === 0 ? { ...GUS, n: 'Gus, Valley Creek Estuary Park', t: 'Gus has a metal detector, a bad knee and a theory about lost gold.' } : this.at === 1 ? { ...GUS, n: 'Valley Creek Estuary Park', t: `Search the park with the detector. ${this.stat('dug')} of 3 dug up.` } : this.over ? null : { ...GUS, n: 'Gus, Valley Creek Estuary Park', t: 'Take the steel box to Gus.' };
  }
  offers(L: Prompt[]) {
    if (G.player.mode !== 'foot') return; const g = this.goal; if (g && away(g) < DIG) { L.push({ label: 'Dig here', go: () => void this.scene(() => this.dig()), d: -7 }); return; }
    if (away(GUS) > 3) return; if (this.at === 0) this.ask(L, () => this.hello()); else if (this.at === 1) this.ask(L, () => this.say(['them|Walk around slowly. It ticks faster as you get close, and when it sounds like popcorn, dig.'])); else this.ask(L, () => this.bye());
  }
  private async hello() {
    const n = await this.say(['them|You ever hear the one about the customs collector’s strongbox?', 'them|1863. The customs house stood right around here, by the mouth of Valley Creek. One night in December the creek came down in a wall of mud and water, and took the whole building out into the harbor.', 'them|They said there was a strongbox in it. Fifteen hundred in bank notes and seventy-five hundred in gold. Everyone has a story about where the gold went, and nobody has the gold.', 'them|My knee’s no good on this gravel. You take the detector, and I’ll take half.'], ['Deal', 'Maybe later']);
    if (n !== 0) return; this.keep('hunt', Math.floor(Math.random() * HUNTS.length)); this.keep('dug', 0); this.go(1); G.ui.banner(this.n, 'Walk around the park. The detector ticks faster as you get close.', true);
  }
  private async dig() {
    const i = this.stat('dug'); this.keep('dug', i + 1); this.hold(false); this.hud(); G.snd.kitchen('chop'); await this.say(FINDS[i]); G.snd.ui('found');
    if (i < 2) { this.go(1); G.ui.toast(`${i + 1} of 3 dug up. There’s something else out there.`, 'note', this.n); } else { this.go(2); G.ui.banner('Not that strongbox', 'Take the box to Gus.', true); }
  }
  private async bye() {
    const n = await this.say(['them|Fifty years I’ve been walking over my own treasure.', 'them|So what do we do with it?'], ['It’s yours. Take it home.', 'Bury it again for the next kid.']); if (n < 0) return;
    await this.say(n === 0 ? ['them|I’m going to eat one of these coins.', '*|He eats one of the coins.', 'them|That was a mistake.'] : ['them|Now that’s a good idea. New chocolate, though. I’m not a monster.'].concat('them|And the real one’s still out there. Under the harbor, or under a street, or spent a very long time ago.'));
    this.keep('end', n + 1); this.finish('The gold is still lost');
  }
  /** The detector, carried just ahead of the player. */
  private hold(on: boolean) { if (on && !this.wand) { this.wand = detector(); G.scene.add(this.wand); } if (this.wand) this.wand.visible = on; }
  update(dt: number) {
    const g = this.goal, P = G.player, on = !!g && P.mode === 'foot' && away(GUS) < 130 && !G.game.scene; if (!on) { if (this.wand?.visible) { this.hold(false); this.hud(); } return; }
    this.hold(true); const p = P.vis, y = P.yaw, w = this.wand!, sway = Math.sin(G.t * 1.7) * .35; w.position.set(p.x - Math.cos(y) * .42, p.y, p.z + Math.sin(y) * .42); w.rotation.y = y + sway * .6;
    const d = away(g), near = d < HEAR; if (near && !G.ui.blocking && (this.beep -= dt) <= 0) { this.beep = ticks(d); G.snd.ui('click'); } const lamp = w.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; lamp.material.color.set(near && this.beep > ticks(d) * .5 ? '#7dff9a' : '#1d3a26');
    this.hud('Metal detector', strength(d), `${this.stat('dug')} of 3 dug up`);
  }
}

function detector() {
  const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: '#2a2e30', roughness: .6 }), add = (q: THREE.BufferGeometry, m: THREE.Material, y: number, z: number, rx = 0) => { const e = new THREE.Mesh(q, m); e.position.set(0, y, z); e.rotation.x = rx; e.castShadow = true; g.add(e); };
  add(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshBasicMaterial({ color: '#1d3a26' }), 1.03, .2); add(new THREE.CylinderGeometry(.018, .018, 1.35, 8), dark, .55, .65, -.72); add(new THREE.BoxGeometry(.1, .09, .2), new THREE.MeshStandardMaterial({ color: '#d8a12c' }), .97, .22); add(new THREE.TorusGeometry(.16, .025, 8, 28), dark, .06, 1.12, Math.PI / 2); g.name = 'tale:detector'; return g;
}
