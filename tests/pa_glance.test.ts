import { G } from '../src/core/ctx';
import { STEEP, deflect, glance } from '../src/regions/pa/glance';
const ok = (v: unknown, m: string) => { if (!v) throw new Error(m); };

/** A car that meets a wall at a shallow angle ends up level with it and keeps most of its speed, whichever side the wall is on and whichever way its normal faces. A steep hit is left to the brakes. */
export function shallowHitsGlanceOff() {
  let n = 0; for (let w = 0; w < 6.28; w += .4) for (const side of [1, -1]) for (const face of [1, -1]) for (const a of [.05, .2, .4, .6, .9, 1.5]) {
    const nx = Math.cos(w) * face, nz = -Math.sin(w) * face, yaw = w + a * side, d = deflect(Math.sin(yaw), Math.cos(yaw), nx, nz); // the wall runs along heading w
    if (Math.sin(a) > STEEP) { ok(!d, `${a} rad glanced off`); continue; } ok(d, `${a} rad did not`); const left = yaw + d!.turn - w; ok(Math.abs(Math.sin(left)) < 1e-6 && Math.cos(left) > 0, `left ${left} rad off the wall's line`); ok(d!.keep > .7 && d!.keep < 1, `keeps ${d!.keep}`); n++;
  } return `${n} hits`;
}
/** A corner that starts inside a post gets a normal with no direction. The car must keep a real speed and heading. */
export function aPostInsideTheCornerDoesNoHarm() {
  const was = { phys: G.phys, R: G.R, player: G.player }; Object.assign(G, { R: { Ray: class { } }, player: {}, phys: { castRayAndGetNormal: () => ({ timeOfImpact: 0, normal: { x: 0, y: 0, z: 0 } }) } });
  try { const r = { yaw: .4, speed: 13 }; glance(r, { x: 0, y: 0, z: 0, yaw: .4, l: 2.6, w: 1 }, { x: Math.sin(.4), y: 0, z: Math.cos(.4) } as never, 1 / 60); ok(r.speed === 13 && r.yaw === .4, `left with speed ${r.speed}, heading ${r.yaw}`); } finally { Object.assign(G, was); }
}
