/** "Find the best quality": draws the place the player is in at each level and keeps the best one that leaves time to spare. */
import { G } from '../core/ctx';
import { VIEW, type Quality } from './detail';

/** From best to plainest. */
export const ORDER: Quality[] = ['ultra', 'high', 'medium', 'low'];
/** Milliseconds a picture may take. At 60 pictures a second there are 16.7 for everything; the game itself and busier streets need the rest. */
export const BUDGET = 10;
const NAME: Record<Quality, string> = { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' };
/** The first level whose time fits. ms gives null for a level that could not be drawn. */
export async function choose(ms: (q: Quality) => Promise<number | null>): Promise<{ q: Quality; ms: number | null }> { let last: { q: Quality; ms: number | null } = { q: 'low', ms: null }; for (const q of ORDER) { const t = await ms(q); last = { q, ms: t }; if (t !== null && t <= BUDGET) return last; } return last; }

/** What draws one picture and waits until the graphics card has finished it. Set by main.ts. */
export const bench: { draw?: () => void } = {};
let busy = false;
/** Leaves G.set at the level found, and says so in a sentence. The caller puts it into effect. */
export async function findBest(): Promise<string> {
  const draw = bench.draw, s = G.set; if (busy || !draw) return 'The test could not start.'; busy = true; const was = { quality: s.quality, view: s.view, auto: s.auto };
  const pause = (ms: number) => new Promise<void>(ok => setTimeout(ok, ms));
  try {
    const r = await choose(async q => {
      s.quality = q; s.view = VIEW[q]; s.auto = false; dispatchEvent(new Event('uw-settings')); await pause(500); // the wider view loads its first streets, and new shaders are built
      for (let i = 0; i < 6; i++) { draw(); await pause(0); } const T: number[] = []; for (let i = 0; i < 24; i++) { const t = performance.now(); draw(); T.push(performance.now() - t); if (i % 6 === 5) await pause(0); if (T[0] > 250) break; }
      return T.sort((a, b) => a - b)[T.length >> 1];
    });
    return r.ms !== null && r.ms <= BUDGET ? `${NAME[r.q]} fits this device best.` : `${NAME[r.q]} is the lightest there is. A lower resolution or view distance may help too.`;
  } catch (e) { console.error(e); s.quality = was.quality; s.view = was.view; return 'The test did not work. Nothing was changed.'; } finally { s.auto = was.auto; busy = false; }
}
