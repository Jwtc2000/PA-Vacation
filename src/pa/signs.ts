/** Paints the branded shop signs (brands.ts) into the sheet of sign lettering that src/world/materials.ts makes. White on black: the shader colours the board behind it. */
import { REGION } from '../core/region';
import type { Poi } from '../world/types';
import { EMBLEMS, FACES, SHOPS, type Shop } from './brands';

/** The map's shop signs with their brands on, once the lettering has loaded. Called where the world reads pois.json. */
export async function branded(pois: Poi[]): Promise<Poi[]> {
  if (REGION.uw) return pois;
  await Promise.race([Promise.all(Object.values(FACES).map(f => document.fonts.load(f))), new Promise(ok => setTimeout(ok, 4000))]).catch(() => { }); // plain lettering beats no town
  return pois.map(p => { const s = SHOPS[p.n]; return s ? { ...p, n: s.n, look: s } : p; });
}
/** One sign, centred on 0, 0 in a cell w by h: the picture, then the name. */
export function paintSign(x: CanvasRenderingContext2D, s: Shop, w: number, h: number) {
  const pic = h * .72, gap = h * .2; x.save(); x.font = FACES[s.f]; const room = w - 26 - pic - gap, k = Math.min(1, room / x.measureText(s.n).width), tw = x.measureText(s.n).width * k, left = -(pic + gap + tw) / 2;
  x.textAlign = 'left'; x.textBaseline = 'middle'; x.save(); x.translate(left + pic + gap, 0); x.scale(k, Math.min(1, k * 1.25)); x.fillText(s.n, 0, 3); x.restore();
  x.translate(left, -pic / 2); x.scale(pic / 24, pic / 24); x.fill(new Path2D(EMBLEMS[s.e]), 'evenodd'); x.restore();
}
/** The signs to try on a square of the map. A sign is filed under the square it stands in, but its building can be filed under the next one, and such signs were never drawn:
 *  92 of the 588 in Port Angeles. Off the campus the squares around it are asked too; the worker hangs each sign only on its own building, so none is drawn twice. */
export function signsNear<T>(all: Map<string, T[]>, cx: number, cz: number, k: string, wide = !REGION.uw): T[] {
  if (!wide) return all.get(k) ?? []; const out: T[] = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...all.get(`${cx + i}_${cz + j}`) ?? []); return out;
}
