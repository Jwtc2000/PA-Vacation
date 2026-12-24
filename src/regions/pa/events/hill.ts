/** The sledding hill at Hurricane Ridge: the open bowl that falls away south of the east end of the top lot. Only numbers, so the ground worker can keep trees off it too. */
export const TOP: [number, number] = [-4872, 16492], END: [number, number] = [-4906, 16664];
export const LONG = Math.hypot(END[0] - TOP[0], END[1] - TOP[1]);
const dx = (END[0] - TOP[0]) / LONG, dz = (END[1] - TOP[1]) / LONG;
/** The heading straight down. */ export const DOWN = Math.atan2(dx, dz);
/** Half the width kept clear. */ export const WIDE = 17;
/** Metres down the hill, and metres to the left of its middle. */
export const onRun = (x: number, z: number) => { const a = x - TOP[0], b = z - TOP[1]; return { s: a * dx + b * dz, l: a * dz - b * dx }; };
export const spot = (s: number, l = 0): [number, number] => [TOP[0] + dx * s + dz * l, TOP[1] + dz * s - dx * l];
export const onHill = (x: number, z: number) => { const q = onRun(x, z); return q.s > -14 && q.s < LONG + 34 && Math.abs(q.l) < WIDE + 3; };
/** The hill and the ground around the rack and the snowmen, where nobody parks. */ export const atHill = (x: number, z: number) => { const q = onRun(x, z); return q.s > -18 && q.s < LONG + 34 && Math.abs(q.l) < WIDE + 3; };
/** Gates, by how far down and how far to the side their middle is; half their width. */
export const GATES: [number, number][] = [[24, 4], [44, -4], [64, 3], [102, -2], [123, 1], [156, 3]], GATE = 2.8;
/** Snow ramps to jump from: down, side, length, half width, height. */
export const RAMPS: [number, number, number, number, number][] = [[76, .5, 6, 4, .95], [130, 1, 6, 4, .95]];
/** How much higher than the ground the packed snow is. It rises along a ramp and ends in a lip. */
export function lift(s: number, l: number) { for (const [a, b, n, w, h] of RAMPS) { const t = (s - a) / n; if (t > 0 && t < 1 && Math.abs(l - b) < w) return h * t * t; } return 0; }
