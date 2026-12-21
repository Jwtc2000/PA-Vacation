import * as THREE from 'three';
import { deerSkin } from '../src/regions/pa/deer';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** The deer skin is one closed body about the size of a black-tailed deer, standing on its hooves, with every bone it is animated by. */
export function deerIsDeerSized() {
  const s = deerSkin(), g = s.g; g.computeBoundingBox(); const b = g.boundingBox!, z = b.max.z - b.min.z, y = b.max.y - b.min.y, x = b.max.x - b.min.x;
  ok(g.attributes.position.count > 2000, `${g.attributes.position.count} vertices`); ok(b.min.y > -.02 && b.min.y < .04, `hooves at ${b.min.y.toFixed(3)}`);
  ok(y > 1.35 && y < 1.7, `${y.toFixed(2)} m tall to the ears`); ok(z > 1.5 && z < 2.1, `${z.toFixed(2)} m long`); ok(x > .3 && x < .6, `${x.toFixed(2)} m wide`);
  for (const n of ['body', 'neck', 'head', 'tail', 'earL', 'earR', 'upFL', 'loFL', 'upHR', 'loHR']) ok(s.bones.some(d => d.n === n), 'no bone ' + n);
  const w = g.attributes.skinWeight as THREE.BufferAttribute; for (let i = 0; i < w.count; i += 97) ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 1e-3, 'weights do not sum to 1');
  return `${g.attributes.position.count} vertices, ${z.toFixed(2)} × ${y.toFixed(2)} m`;
}
