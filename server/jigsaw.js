// The jigsaw on the ferry's lounge table. Everyone on a server works on the same one, crossing after crossing. The game runs the same class by itself when played alone.
// Which pieces are in and who put them there is all the server keeps; the picture and the cut are the browser's (src/regions/edmonds/jigsaw.ts).

/** Pieces across and down, how many pictures there are, and how long a finished one stays on the table. */
export const COLS = 6, ROWS = 4, PIECES = COLS * ROWS, PICTURES = 3, REST = 25000;
export class Jigsaw {
  /** n counts the puzzles, and picks the picture. on: pieces in place. by: who placed how many. full: when it was finished, or 0. */
  constructor(n = 0) { this.n = n; this.on = new Set(); this.by = new Map(); this.full = 0; }
  /** True when the piece was still loose. */
  put(id, name, i, now) {
    if (this.full || !Number.isInteger(i) || i < 0 || i >= PIECES || this.on.has(i)) return false;
    this.on.add(i); const w = this.by.get(id) ?? { name, c: 0 }; w.c++; this.by.set(id, w); if (this.on.size === PIECES) this.full = now; return true;
  }
  /** Lays out the next puzzle a while after one is finished. True when it did. */
  tick(now) { if (!this.full || now - this.full < REST) return false; this.n++; this.on.clear(); this.by.clear(); this.full = 0; return true; }
  state() { return { n: this.n, on: [...this.on], by: Object.fromEntries([...this.by].map(([k, w]) => [k, [w.name, w.c]])), full: this.full }; }
}
