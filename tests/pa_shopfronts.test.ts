import { TOP, pierFoot } from '../src/regions/pa/shopfronts';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** A pier that would stand in front of a shop's sign starts above it; its neighbours still reach the ground. */
export function piersLeaveSignsClear() {
  const S = [{ x: 0, z: 0, nx: 0, nz: 1 }], at = (x: number, z: number, nx = 0, nz = 1) => pierFoot(S, x, z, nx, nz, -1.6, () => 10);
  ok(at(1, 0) > 10 + 3.52, 'over the sign'); ok(at(-2.4, 0) > 10 + TOP - 1, 'at its edge'); ok(at(3, 0) === -1.6, 'beside it'); ok(at(1, 9) === -1.6, 'on another wall'); ok(at(0, 0, 1, 0) === -1.6, 'round the corner');
}
