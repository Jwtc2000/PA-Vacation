/** The ladder between City Pier and the visitors' float under it, where two of the boats lie. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import type { Prompt } from '../../../game/game';
import { Kit, KM } from '../../../world/kit';
import { pole } from '../fleet/hull';

/** Its foot on the float and its top on the pier, heights over the sea, and the way from one to the other. The pier's edge is 2.7 m from the middle of the float. */
export const FOOT = { x: 194.1, z: -285, y: .5 }, HEAD = { x: 193.4, z: -287.9, y: 3.64 }, EDGE = { x: 193.63, z: -286.99 }, OUT = Math.atan2(HEAD.x - FOOT.x, HEAD.z - FOOT.z);
const NEAR = 1.7;
let mesh: THREE.Mesh | undefined;
function make() {
  const k = new Kit(), c = '#8f989b', o = { c, m: .5, g: .45 }; for (const s of [-.24, .24]) { pole(k, [s, .2, 0], [s, 4.6, 0], .028, o); pole(k, [s, 4.6, 0], [s, 4.6, .55], .028, o); pole(k, [s, 4.6, .55], [s, 3.64, .55], .028, o); } for (let y = .55; y < 3.7; y += .3) pole(k, [-.24, y, 0], [.24, y, 0], .018, o);
  k.box(1, .1, 1.5, { p: [0, .42, -.76], c: '#7f7a71', g: .95 }); const m = new THREE.Mesh(k.geo(), KM); m.position.set(EDGE.x, G.world.meta.lake, EDGE.z); m.rotation.y = OUT; m.castShadow = m.receiveShadow = true; m.name = 'boat ladder'; G.scene.add(m); return m;
}
export const ladder = {
  prompts(L: Prompt[]) {
    const P = G.player, p = P.p, sea = G.world.meta.lake; if (P.mode !== 'foot' || G.veh.cur || Math.hypot(p.x - EDGE.x, p.z - EDGE.z) > 6) return; const at = (q: typeof FOOT) => Math.hypot(p.x - q.x, p.z - q.z) < NEAR && Math.abs(p.y - sea - q.y) < 1.2, go = (q: typeof FOOT, yaw: number) => () => { P.teleport(q.x, sea + q.y, q.z, yaw); G.snd.foot('land', .5); };
    if (at(FOOT)) L.push({ label: 'Climb up to City Pier', go: go(HEAD, OUT), d: 1.5 }); else if (at(HEAD)) L.push({ label: 'Climb down to the boats', go: go(FOOT, OUT + Math.PI), d: 1.5 });
  },
  update() { const c = G.cam.position, near = Math.hypot(c.x - EDGE.x, c.z - EDGE.z) < 250; if (near) mesh ??= make(); if (mesh) mesh.visible = near; },
};
