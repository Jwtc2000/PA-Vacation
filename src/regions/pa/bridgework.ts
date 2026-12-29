/** The finish of a wide road bridge in Port Angeles: Lauridsen Boulevard over Peabody Creek, and West 8th Street over Valley and Tumwater Creeks. Built by src/world/gen.worker.ts. */
import type { Geo, V3 } from '../../world/geo';
import { layer, PLAIN } from '../../world/spec';
import { BIKE, DOUBLE, EDGE, PAIRS, WHITE_PAIRS } from './lanes';

/** How high the raised sidewalk is at each end of piece i of n points: it comes down to the street where the bridge does. */
export const kerbs = (i: number, n: number): [number, number] => [i === 0 ? .03 : .16, i === n - 2 ? .03 : .16];

/** The lines of the street carried over the bridge, as paintLines() in lanes.ts lays them on the ground. */
export function bridgeLines(lm: number[], strip: (s: number, w: number, c: V3, on?: number, gap?: number) => void, yellow: V3, white: V3) {
  for (let i = 0; i < lm.length; i += 2) { const k = lm[i], o = lm[i + 1]; if (k === DOUBLE) { strip(o - .19, .05, yellow); strip(o + .19, .05, yellow); } else if (k === BIKE) strip(o, .12, white); else if (k === EDGE) strip(o, .085, white); else if (k === PAIRS || k === WHITE_PAIRS) for (const e of [-.21, .21]) strip(o + e, .055, k === PAIRS ? yellow : white, .11, 1.89); else strip(o, .08, white, 3, 6); }
}

/** A steel rail on short posts on top of the parapet, from a to b. */
export function handrail(g: Geo, a: V3, b: V3, L: number, first: boolean) {
  g.set(PLAIN + layer('metal'), [70, 74, 78]); g.beam([a[0], a[1] + 1.18, a[2]], [b[0], b[1] + 1.18, b[2]], .07); const m = Math.max(1, Math.round(L / 2));
  for (let k = first ? 0 : 1; k <= m; k++) { const t = k / m; g.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + .84, a[2] + (b[2] - a[2]) * t, .06, .34, .06); }
}
