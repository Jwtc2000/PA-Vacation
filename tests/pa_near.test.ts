import { CLOSE, OPEN, corner, nearFor } from '../src/core/near';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
/** The picture never starts behind a solid thing, not in its corners either, and starts well out in the open. */
export function theStartStaysInFrontOfWalls() {
  for (const fov of [50, 62, 80]) for (const aspect of [.5, 1.6, 2.4]) { const k = corner(fov, aspect); for (let d = CLOSE * k * 1.2; d < 5; d += .02) ok(nearFor(d, fov, aspect) * k < d, `fov ${fov}, ${d} m clear`); ok(nearFor(0, fov, aspect) === CLOSE, 'touching'); ok(nearFor(3, fov, aspect) === OPEN, 'open'); }
}
/** Smallest gap, in metres, that a 24-bit depth buffer shows at a distance, with the share of it the town gets. */
export function farWallsCanBeToldApart() { const step = (d: number, n: number) => d * d / n / (.9 * 2 ** 24); ok(step(400, CLOSE) > .1 && step(400, OPEN) < .04, `${step(400, CLOSE)} ${step(400, OPEN)}`); return `at 400 m: ${(step(400, CLOSE) * 100).toFixed(0)} cm before, ${(step(400, OPEN) * 100).toFixed(1)} cm now`; }
