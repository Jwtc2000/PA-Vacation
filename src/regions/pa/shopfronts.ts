/** Half a shopfront (its sign is 4.4 m wide) with room for half a pier, and how high the top of the sign is. */
export const HALF = 2.2 + .35, TOP = 3.65;
export interface Front { x: number; z: number; nx: number; nz: number }
/** Where a pier on a wall may begin: its usual foot, or above the shop sign that it would otherwise stand in front of.
 *  x, z: the pier. nx, nz: out of the wall. ground: how high the ground is at a place. */
export function pierFoot(signs: Front[], x: number, z: number, nx: number, nz: number, foot: number, ground: (x: number, z: number) => number): number {
  for (const s of signs) { if (s.nx * nx + s.nz * nz < .9) continue; const dx = x - s.x, dz = z - s.z; if (Math.abs(dx * nx + dz * nz) < 1.5 && Math.abs(dx * nz - dz * nx) < HALF) foot = Math.max(foot, ground(s.x + s.nx, s.z + s.nz) + .05 + TOP); }
  return foot;
}
