/** Brings in the rails of the town around the player, one file for each map square (tools/skate/make_rails.py), and lets go of them behind. */
import type { SkateSet } from '../contracts';
import type { Things } from './things';

/** index.json: what ground each file covers, as min x, min z, max x, max z. A rail reaches a little out of its square. */
export interface SkateIndex { v: 1; sets: Record<string, [number, number, number, number]> }
/** Metres from the player: files come in within NEAR and go past FAR. */
export const NEAR = 60, FAR = 110;
export class SkateMap {
  private index: SkateIndex | null = null; private busy = new Set<string>(); private x = 1e9; private z = 1e9;
  /** url: the region's skate folder, ending in a slash. A town without one has no rails, which is not an error. */
  constructor(private to: Things, private url: string, private get: (url: string) => Promise<unknown> = async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); }) { }
  async init() { try { this.index = await this.get(this.url + 'index.json') as SkateIndex; } catch { this.index = null; } return !!this.index; }
  /** Once a frame. Does nothing until the player has moved a few metres. Resolves when what was asked for has come. */
  async update(x: number, z: number) {
    if (!this.index || Math.hypot(x - this.x, z - this.z) < 8) return; this.x = x; this.z = z; const load: Promise<void>[] = [];
    for (const [k, [x0, z0, x1, z1]] of Object.entries(this.index.sets)) { const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), name = 'map/' + k, here = this.to.has(name); if (d > FAR) { if (here) this.to.drop(name); } else if (d < NEAR && !here && !this.busy.has(k)) load.push(this.fetch(k, name)); } await Promise.all(load);
  }
  private async fetch(k: string, name: string) { this.busy.add(k); try { const s = await this.get(`${this.url}${k}.json`) as SkateSet; if (this.apart(k) < FAR) this.to.put(name, s); } catch { /* asked for again after a few metres */ } finally { this.busy.delete(k); } }
  private apart(k: string) { const [x0, z0, x1, z1] = this.index!.sets[k]; return Math.hypot(Math.max(x0 - this.x, 0, this.x - x1), Math.max(z0 - this.z, 0, this.z - z1)); }
}
