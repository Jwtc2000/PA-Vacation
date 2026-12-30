/** What a pet crow does here: it flies off to pick up something shiny from the ground and brings it back. Every third find is worth a dollar. It takes nothing from people. */
import * as THREE from 'three';
import { G } from '../core/ctx';
import type { Companion } from '../npc/companion';

export const FINDS = ['a bottle cap', 'a brass washer', 'half an earring', 'a very smooth piece of sea glass', 'a fishing swivel', 'a paper clip', 'a button from a raincoat'];
/** Takes the place of Pets.raid (src/regions/campus.ts). */
export function shiny(this: { c?: Companion }) {
  const C = this.c!, p = G.player.p, a = Math.random() * 6.283, r = 5 + Math.random() * 7, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, at = new THREE.Vector3(x, Math.max(G.world.T.at(x, z), p.y - 1.5) + .06, z);
  C.errand = { to: () => at, done: () => { C.crow!.call(); const n = G.s.stats.fries = (G.s.stats.fries ?? 0) + 1; // upstream's name for the count, kept so that old saves go on
    if (n % 3 === 0) { G.econ.money(1, 'A dollar your crow found'); G.ui.toast(`${G.s.pet?.name ?? 'Your crow'} found a dollar.`, 'note'); } else G.ui.bark(C.root, `(${FINDS[Math.random() * FINDS.length | 0]})`); } };
  return true;
}
