/** Lamp light inside the ferry and the terminal at night: every surface in a lit room glows a little, which costs nothing to draw. */
import * as THREE from 'three';

/** Rooms are boxes [x0, x1, y0, y1, z0, z1, how bright], or a function that says how bright a point is. Parts that glow already keep their own light. */
export type Room = [number, number, number, number, number, number, number];
export function lit(g: THREE.BufferGeometry, rooms: Room[] | ((x: number, y: number, z: number) => number)) {
  const p = g.attributes.position, n = g.attributes.normal, k = g.attributes.aK, f = typeof rooms === 'function' ? rooms : (x: number, y: number, z: number) => { for (const r of rooms) if (x > r[0] && x < r[1] && y > r[2] && y < r[3] && z > r[4] && z < r[5]) return r[6]; return 0; };
  // a triangle is in a room when its middle is, so that a floor reaching past the walls does not shine outside
  for (let i = 0; i < p.count; i += 3) { if (k.getZ(i)) continue; const e = f((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3); if (e) for (let j = 0; j < 3; j++) k.setZ(i + j, e * (n.getY(i + j) > 0 ? .62 + .38 * n.getY(i + j) : .62 + .1 * n.getY(i + j)) * (1 - .22 * Math.abs(n.getZ(i + j)))); } // brightest on what faces the ceiling lamps
  return g;
}
