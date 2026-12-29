import { toned } from '../src/regions/pa/fartone';
import { arrive, cellOf } from '../src/regions/pa/treeline';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
/** A square's far trees stay until its own trees are loaded, then the two change over in a few seconds and not in one frame. */
export function farTreesStayUntilTheNearOnesAreThere() {
  const far = cellOf(4, -3); let t = 10;
  let h = arrive(['0_0'], 50, 50, t); ok(h[cellOf(0, 0)] === 255, 'what is there at the start is there whole'); ok(h[far] === 0, 'not loaded: the far trees stand');
  h = arrive(['0_0', '4_-3'], 50, 50, t += 1); const a = h[far]; ok(a > 0 && a < 20, `begins small, is ${a}`);
  h = arrive(['0_0', '4_-3'], 50, 50, t += 1.5); const b = h[far]; ok(b > 100 && b < 155, `half way, is ${b}`);
  h = arrive(['0_0', '4_-3'], 50, 50, t += 2); ok(h[far] === 255, 'done'); h = arrive(['0_0'], 50, 50, t += .1); ok(h[far] === 0, 'the square is gone and its far trees are back');
}
/** Right beside the player, or after a jump across the map, nothing grows out of the ground. */
export function nothingGrowsBesideThePlayer() {
  let h = arrive(['0_0'], 50, 50, 100); h = arrive(['0_0', '1_0'], 50, 50, 101); ok(h[cellOf(1, 0)] === 255, 'near'); h = arrive(['30_30', '34_30'], 3900, 3900, 102); ok(h[cellOf(34, 30)] === 255 && h[cellOf(0, 0)] === 0, 'jump');
}
/** Squares west and north of zero have places of their own in the table. */
export function squaresDoNotShareAPlace() { const s = new Set<number>(); for (let x = -20; x < 20; x++) for (let z = -20; z < 20; z++) s.add(cellOf(x, z)); ok(s.size === 1600); }
/** On Low the far view turns its own light into screen colors, and only once. */
export function farShadersFinishTheirColors() { const a = toned('void main(){if(x){y;}gl_FragColor=c;} '); ok(a.startsWith('void main(){if(x){y;}gl_FragColor=c;\n') && a.includes('colorspace_fragment') && a.endsWith('}')); ok(toned(a) === a); }
