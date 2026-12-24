/** Teleport from the full map to the pin, when playing alone. Online it is not offered: nobody should pop up next to anyone else. */
import { G } from '../core/ctx';
import { road } from '../game/edge';
import { blockedAt } from '../npc/mass';
import { btn } from '../ui/dom';
import type { UI } from '../ui/ui';
import { CG, grp } from '../world/world';

const SOLID = grp(CG.CHAR, CG.BUILD | CG.PROP | CG.CAR), wet = (x: number, z: number) => G.world.T.at(x, z) < G.world.meta.lake + .2;
/** Playing alone, and not in the middle of something that places the player itself: a ride, a race, a match, a mission. */
export const canTeleport = () => !G.net.on && idle();
/** Not in the middle of something that places the player itself. */
export const idle = () => !G.game.scene && G.player.mode !== 'busy' && G.race.s.phase === 'idle' && !G.trials.run && !G.foot?.on && !G.titan?.on && !G.royale?.on && !G.mission?.mine;
/** Room to stand: dry, inside the map, not on a cliff, not in a building, tree, post or car. */
function clear(x: number, z: number) {
  const y = G.world.T.at(x, z); if (wet(x, z) || G.world.outside(x, z) || blockedAt(x, z)) return false;
  if (Math.hypot(G.world.T.at(x + 1, z) - G.world.T.at(x - 1, z), G.world.T.at(x, z + 1) - G.world.T.at(x, z - 1)) > 2) return false;
  return !G.phys.intersectionWithShape({ x, y: y + 1.2, z }, { x: 0, y: 0, z: 0, w: 1 }, new G.R.Capsule(.5, .32), undefined, SOLID, G.player.col);
}
/** The nearest spot to a point that `ok` accepts, looking in widening rings out to `max` meters. */
export function nearest(x: number, z: number, ok: (x: number, z: number) => boolean, max = 90): [number, number] | null {
  if (ok(x, z)) return [x, z];
  for (let r = 1.5; r <= max; r += 1.5) { const n = Math.ceil(r * 3); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (ok(X, Z)) return [X, Z]; } } return null;
}
/** Goes to the nearest place to stand by x, z, behind a dark screen. */
export const take = (x: number, z: number) => G.game.travel(x, z, () => G.world.ready(x, z) ? nearest(x, z, clear) ?? road(x, z) : [x, z]);
/** Goes to the map pin and takes it off the map. Buildings are only known once their streets have loaded, so the exact spot is picked then. */
export async function teleport() {
  const w = G.s.waypoint; if (!w || !canTeleport()) return; G.s.waypoint = null; G.game.reroute();
  await take(w.x, w.z); G.ui.toast(`Teleported to ${w.n}.`);
}
/** The button on the full map. Call sync whenever the pin changes; it returns a hint for when there is no pin yet. */
export function teleportButton(ui: UI) {
  const el = btn('', () => { ui.close(); void teleport(); });
  return { el, sync() { const w = G.s.waypoint, can = canTeleport(), sea = !!w && wet(w.x, w.z); el.style.display = can && w ? '' : 'none'; el.disabled = sea; el.textContent = sea ? 'Can’t teleport into water' : `Teleport to ${w?.n}`; return can && !w ? `${G.input.mode === 'pad' ? 'Press X' : G.input.mode === 'touch' ? 'Tap the map' : 'Click the map'} or search to set a pin, then teleport to it.` : ''; } };
}
