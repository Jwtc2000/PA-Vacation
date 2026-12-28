/** Our own chess table for a park: cast concrete on a round pad, two stools with cedar seats, and a low lamp on a post that lights the board after dark. The board and the pieces are drawn by src/chess/lawn.ts. */
import { G } from '../../../core/ctx';
import { Kit } from '../../../world/kit';
/** Radius of the round pad each table stands on. */
export const PAD = 1.42;
/** Height of a table: the highest ground under its pad, so that no lawn comes through the concrete. */
export const padAt = (s: { x: number; z: number }) => { let y = G.world.T.at(s.x, s.z); for (let i = 0; i < 24; i++) for (const r of [.7, PAD]) y = Math.max(y, G.world.T.at(s.x + Math.cos(i / 24 * Math.PI * 2) * r, s.z + Math.sin(i / 24 * Math.PI * 2) * r)); return y; };
const STONE = { c: '#b7b3a8', g: .88 }, PALE = { c: '#cbc8be', g: .82 }, SEA = { c: '#11596b', m: .35, g: .45 }, CEDAR = ['#a56b43', '#96603b', '#ad744a'];
/** top: height of the table. seat: where the stools' middles are, on both sides. The visitor's side is +z, and the lamp stands on their left, where the game puts its light. */
export function parkTable(top: number, seat: number) {
  const k = new Kit(); k.cyl(PAD, PAD + .04, .6, { p: [0, -.27, 0], ...STONE }, 40); k.cyl(1.3, 1.3, .006, { p: [0, .032, 0], ...PALE }, 40);
  // a square top with a bevelled underside, on an eight-sided foot
  k.rbox(.86, .07, .86, .018, { p: [0, top - .035, 0], ...PALE }); k.cyl(.52, .3, .07, { p: [0, top - .1, 0], r: [0, Math.PI / 4, 0], ...STONE }, 4); k.cyl(.15, .2, top - .2, { p: [0, (top - .2) / 2 + .03, 0], r: [0, Math.PI / 8, 0], ...STONE }, 8); k.cyl(.27, .31, .09, { p: [0, .07, 0], r: [0, Math.PI / 8, 0], ...STONE }, 8);
  for (const s of [1, -1]) { const z = seat * s; k.cyl(.1, .15, .36, { p: [0, .2, z], r: [0, Math.PI / 8, 0], ...STONE }, 8); k.cyl(.2, .17, .035, { p: [0, .395, z], ...SEA }, 24); for (let i = -2; i <= 2; i++) k.rbox(.074, .04, 2 * Math.sqrt(.215 ** 2 - (i * .078) ** 2), .01, { p: [i * .078, .435, z], c: CEDAR[(i + 2) % 3], g: .72 }); }
  const [x, z] = [-.62, .5]; k.cyl(.06, .075, .05, { p: [x, .055, z], ...SEA }, 16); k.cyl(.022, .026, 1.4, { p: [x, .73, z], ...SEA }, 12); k.cyl(.016, .016, .15, { p: [x + .06, 1.43, z - .04], r: [0, Math.atan2(.04, .12), Math.PI / 2], ...SEA }, 8); k.cyl(.03, .12, .06, { p: [x + .12, 1.45, z - .08], ...SEA }, 20); k.cyl(.085, .07, .02, { p: [x + .12, 1.412, z - .08], c: '#ffd9a0', g: .5, e: 1.6 }, 20);
  return k.geo();
}
