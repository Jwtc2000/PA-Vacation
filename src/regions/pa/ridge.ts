/** The road up to Hurricane Ridge: 2 m ground in 128 m tiles along it, made by tools/make_ridge.py (ridge.bin, world.json "ridge").
 *  Where there is a tile it stands in for the coarse 8 m ground; it already fades into that ground at its edges. */
export interface PatchInfo { /** Samples a side, edges shared with the next tile. */ n: number; cell: number; /** Each tile's lowest height and step, so flat road keeps millimetres. */ b: [number, number][]; /** Chunk of each tile, in file order. */ k: [number, number][] }
const CH = 128, id = (cx: number, cz: number) => (cx + 32768) * 65536 + cz + 32768;
export class Patch {
  private ix = new Map<number, number>();
  constructor(public j: PatchInfo, public d: Uint16Array) { j.k.forEach(([cx, cz], i) => this.ix.set(id(cx, cz), i)); }
  /** Ground height, or undefined where there is no tile. */
  at(x: number, z: number): number | undefined {
    const cx = Math.floor(x / CH), cz = Math.floor(z / CH), t = this.ix.get(id(cx, cz)); if (t === undefined) return undefined;
    const { n, cell } = this.j, [hmin, hs] = this.j.b[t], d = this.d, u = (x - cx * CH) / cell, v = (z - cz * CH) / cell, i = Math.min(n - 2, u | 0), k = Math.min(n - 2, v | 0), a = u - i, b = v - k, o = (t * n + k) * n + i;
    return hmin + hs * ((d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + n] * (1 - a) + d[o + n + 1] * a) * b);
  }
}
