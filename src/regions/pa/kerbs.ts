/** Which curbs are painted in Port Angeles: red where nobody may stop, yellow where trucks load, green where people may stop for a few minutes. Read from street photos (tools/pa/read_kerbs.py). */
import type { Geo, V3 } from '../../world/geo';
import { layer, PLAIN } from '../../world/spec';
import { type ChunkData, hash } from '../../world/types';

export const KERB: Record<'r' | 'y' | 'g', [number, number, number]> = { r: [158, 46, 42], y: [212, 164, 40], g: [38, 112, 72] };
/** The game's curb can lie this far from the city's line, where a street is not quite as wide as the real one. */
export const NEAR = 2.2;
/** The paint on a piece of curb with its middle at x, z that runs along ux, uz. */
export function painted(at: NonNullable<ChunkData['kp']>, x: number, z: number, ux: number, uz: number): 'r' | 'y' | 'g' | 'n' | 'f' | undefined {
  let best = NEAR, c: 'r' | 'y' | 'g' | 'n' | 'f' | undefined; for (const [k, ax, az, bx, bz] of at) {
    if (k === 'c') continue;     const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, t = ((x - ax) * dx + (z - az) * dz) / L; if (t < -.4 || t > L + .4 || Math.abs(dx * ux + dz * uz) / L < .8) continue;
    const o = Math.abs((x - ax) * dz - (z - az) * dx) / L; if (o < best) { best = o; c = k; }
  } return c;
}
/** The colour of one piece: tyres and weather have worn some of them back towards the concrete. */
export function worn(c: 'r' | 'y' | 'g', x: number, z: number): [number, number, number] { const k = hash(Math.round(x), Math.round(z)) ** 2 * .4; return KERB[c].map((v, i) => Math.round(v + ([188, 186, 179][i] - v) * k)) as [number, number, number]; }
/** Bare curbs are old here: grey-brown with dirt and moss, about as dark as the street, and no two lengths alike. Measured in street photos; fresh concrete would shine beside the asphalt. */
export function oldKerb(x: number, z: number): [number, number, number] { const k = .86 + .28 * hash(Math.round(x * 3), Math.round(z * 3)), moss = hash(Math.round(x / 9), Math.round(z / 9)); return [(104 - 14 * moss) * k, (102 - 9 * moss) * k, (95 - 20 * moss) * k]; }
/** The raised yellow curb that divides Lincoln Street: cast lengths with sloping sides and dark joints. Only the chunk that holds its middle builds a length. */
export function divide(d: ChunkData, g: Geo, at: (x: number, z: number) => number, mine: (x: number, z: number) => boolean) {
  for (const [k, ax, az, bx, bz] of d.kp ?? []) {
    if (k !== 'c' || !mine((ax + bx) / 2, (az + bz) / 2)) continue; const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, ya = at(ax, az), yb = at(bx, bz);
    const p = (a: number, o: number, h: number): V3 => [ax + ux * a * L - uz * o, ya + (yb - ya) * a + h, az + uz * a * L + ux * o], uv = [0, 0, L, 0, L, .2, 0, .2] as [number, number, number, number, number, number, number, number]; g.set(PLAIN + layer('plaster'), worn('y', ax, az)); const a = .012 / L, b = 1 - a;
    g.quad(p(a, -.1, .17), p(b, -.1, .17), p(b, .1, .17), p(a, .1, .17), [0, 1, 0], uv); for (const s of [-1, 1]) { g.quad(p(a, s * .2, -.03), p(b, s * .2, -.03), p(b, s * .17, .1), p(a, s * .17, .1), [-uz * s * .97, .22, ux * s * .97], uv); g.quad(p(a, s * .17, .1), p(b, s * .17, .1), p(b, s * .1, .17), p(a, s * .1, .17), [-uz * s * .7, .71, ux * s * .7], uv); }
    for (const [e, s] of [[a, -1], [b, 1]]) g.quad(p(e, -.19, -.03), p(e, .19, -.03), p(e, .1, .17), p(e, -.1, .17), [ux * s, 0, uz * s], uv);
  }
}
/** Where a street has no curb its asphalt crumbles into dark soil and grass, as street photos show: bare patches along that edge, as x, z and radius. */
export function crumbs(at: NonNullable<ChunkData['kp']>): number[] {
  const out: number[] = []; for (const [k, ax, az, bx, bz] of at) { if (k !== 'n') continue; const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / .45)); for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; out.push(x, z, .15 + .5 * hash(Math.round(x / 3.1), Math.round(z / 3.1)) * (.6 + .4 * hash(Math.round(x * 5), Math.round(z * 5)))); } } return out;
}
