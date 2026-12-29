/** Banks under last year's leaves (surface f in src/world/gen.worker.ts) on the ground's mask. Its mark is a mix of two channels, and halfway to bare soil that mix reads as red stonecrop: a thin red line along every edge.
 *  So a strip of lawn is painted around all the pieces of a bank first, where from leaves to grass both channels fade together, and each piece then laps a little over the next. */
type Area = { k: string; p: number[] };
export function leafBank(q: Area, all: Area[], both: (k: string, draw: (c: OffscreenCanvasRenderingContext2D) => void) => void, path: (c: OffscreenCanvasRenderingContext2D, p: number[], close: boolean) => void) {
  const line = (k: string, r: Area, w: number) => both(k, c => { c.lineWidth = w; c.beginPath(); path(c, r.p, true); c.stroke(); });
  const banks = all.filter(r => r.k === 'f'); if (q === banks[0]) for (const r of banks) line('L', r, 1.1); line('f', q, .3);
}
