/** Standing on what is really there. The map's height grid knows the ground but not the docks, piers and floors built over it, and whoever was put down at the ground's height
 *  under one of those ended up waist deep in it. */
import { G } from '../core/ctx';

/** The height to put someone down at. y: where they stood when it was saved, if known; otherwise a floor up to two metres above the ground counts. */
export function landing(x: number, z: number, y = NaN) {
  const low = Math.max(G.world.T.at(x, z), G.world.meta.lake), from = y > low - .5 && y < low + 40 ? y + .7 : low + 2.2;
  return Math.max(low, G.player.floor(x, from, z, from - low + .5)) + .1;
}
let t = 0;
/** Lifts a player whose legs are inside a floor back on top of it. Nothing but a floor they sank into can be between their chest and their ankles. */
export function unstick(dt: number) {
  if ((t -= dt) > 0) return; t = .25; const P = G.player, { x, y, z } = P.p, top = P.floor(x, y + 1.35, z, 1); // no floor there: floor() answers with the ground
  if (top > y + .3 && top < y + 1.3) P.teleport(x, top + .02, z);
}
