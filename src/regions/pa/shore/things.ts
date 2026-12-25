/** Driftwood and rocks along the Port Angeles waterfront and Ediz Hook. Where they lie is in shore.bin (tools/pa/place_shore.py) and riprap.bin (the rocks along
 *  roads and trails that street photos show, tools/pa/make_roadside.py), the same for every
 *  player; the models are made by tools/pa/make_shore.mjs. Close to the camera they are drawn in full, further off as plain shapes, and the ones a
 *  player could reach are solid. Nothing is loaded until someone comes near the water. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { gltf } from '../../../core/assets';
import { hidden } from '../../../core/lod';
import { U } from '../../../world/materials';
import { CG, grp } from '../../../world/world';
import { hash } from '../../../world/types';
import { dust } from '../snow';

/** Logs are kinds 0 to LOGS - 1, rocks the rest. */
export const LOGS = 3, KINDS = 9;
/** One thing on the shore: metres, heading, and a log's length or a rock's longest side. */
export interface Thing { k: number; x: number; z: number; yaw: number; size: number }
export function readShore(b: ArrayBuffer): Thing[] {
  const v = new DataView(b), L: Thing[] = []; for (let i = 0; i + 8 <= b.byteLength; i += 8) { const w = v.getInt16(i + 4, true); L.push({ x: v.getInt16(i, true) / 8, z: v.getInt16(i + 2, true) / 8, k: w >> 8, yaw: (w & 255) / 256 * Math.PI * 2, size: v.getInt16(i + 6, true) / 50 }); } return L;
}
/** A model's shape in metres, out of its compressed file. */
export function bake(o: THREE.Mesh): THREE.BufferGeometry {
  o.updateWorldMatrix(true, false); const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(o.geometry.attributes)) { const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c); g.setAttribute(n, new THREE.BufferAttribute(f, a.itemSize)); }
  g.setIndex(o.geometry.index); return g.applyMatrix4(o.matrixWorld);
}
export async function parts(file: string): Promise<Map<string, { g: THREE.BufferGeometry; m: THREE.MeshStandardMaterial }>> { const s = (await gltf.loadAsync(`assets/models/pa/${file}.glb`)).scene, out = new Map<string, { g: THREE.BufferGeometry; m: THREE.MeshStandardMaterial }>(); s.traverse(o => { const q = o as THREE.Mesh; if (q.isMesh) out.set(q.name, { g: bake(q), m: q.material as THREE.MeshStandardMaterial }); }); return out; }

/** Side of a square of shore, how far things are drawn in full, as plain shapes, and as plain shapes if they are small; how near they are solid; instances of a kind at once. */
const CELL = 64, FULL = 46, FAR = 420, SMALL = 170, SOLID = 24, MAX = [260, 1400];
/** A square's things, ready to draw: 16 numbers of a matrix and 1 of brightness each. */
interface Cell { x: number; z: number; list: Thing[]; m?: Float32Array }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(), F = new THREE.Vector3(), V = new THREE.Vector3(), STRIDE = 17;
class Shore {
  private cells = new Map<string, Cell>(); private shapes: { near: THREE.InstancedMesh; far: THREE.InstancedMesh; /** Its plain shape. */ g: THREE.BufferGeometry; span: number; r: number }[] = []; private asked = false; private ready = false; private tick = 0; private solid = new Map<Thing, RAPIER.Collider>(); private mats: THREE.MeshStandardMaterial[] = [];
  private async load() {
    const get = (f: string) => fetch(REGION.data + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }), [b, wall, L] = await Promise.all([get('shore.bin'), get('riprap.bin'), parts('shore')]);
    for (const t of [...readShore(b), ...readShore(wall)]) { const i = Math.floor(t.x / CELL), j = Math.floor(t.z / CELL), k = i + ',' + j; let c = this.cells.get(k); if (!c) this.cells.set(k, c = { x: (i + .5) * CELL, z: (j + .5) * CELL, list: [] }); c.list.push(t); }
    for (let k = 0; k < KINDS; k++) {
      const n = k < LOGS ? 'log' + k : 'rock' + (k - LOGS), a = L.get(n)!, f = L.get(n + '_far')!, make = (q: typeof a, max: number, near: boolean) => { const i = new THREE.InstancedMesh(q.g, q.m, max); i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); i.count = 0; i.visible = false; i.frustumCulled = false; i.castShadow = near; i.receiveShadow = true; G.scene.add(i); if (!this.mats.includes(q.m)) { this.mats.push(q.m); q.m.onBeforeCompile = s => dust(s, U.uSnow, .95, .3, .75); } return i; };
      a.g.computeBoundingBox(); const s = a.g.boundingBox!.getSize(new THREE.Vector3()); f.g.computeBoundingBox(); this.shapes.push({ near: make(a, MAX[0], true), far: make(f, MAX[1], false), g: f.g, span: k < LOGS ? s.z : 1, r: k < LOGS ? .13 * (k === 1 ? 2 : 1) : s.y / 2 });
    }
    this.ready = true;
  }
  /** Lays a thing on the ground: a log along the slope with its underside in the sand, a rock turned any way and set a little into the bank. */
  private pose(t: Thing) {
    const T = G.world.T, H = this.shapes[t.k], h = hash(Math.round(t.x * 8), Math.round(t.z * 8)), s = t.size / H.span;
    if (t.k < LOGS) { const l = t.size * .4, fx = Math.sin(t.yaw) * l, fz = Math.cos(t.yaw) * l, a = T.at(t.x + fx, t.z + fz), b = T.at(t.x - fx, t.z - fz), r = H.r * s; P.set(t.x, Math.max((a + b) / 2, T.at(t.x, t.z) - r * .4) + r * .55, t.z); E.set(-Math.atan2(a - b, l * 2), t.yaw, h * 6.28); }
    else { P.set(t.x, T.at(t.x, t.z) + H.r * s * .35, t.z); E.set((h - .5) * 1.1, t.yaw, (hash(Math.round(t.z * 8), Math.round(t.x * 8)) - .5) * 1.1); }
    return M.compose(P, Q.setFromEuler(E), S.setScalar(s));
  }
  private fill(c: Cell) { const lake = G.world.meta.lake, a = c.m = new Float32Array(c.list.length * STRIDE); c.list.forEach((t, i) => { this.pose(t).toArray(a, i * STRIDE); const y = a[i * STRIDE + 13] - lake, wet = t.k < LOGS ? 1 : .5 + .5 * THREE.MathUtils.smoothstep(y, .1, .8); /* the sea keeps the lowest rocks dark */ a[i * STRIDE + 16] = (t.k < LOGS ? .72 + .4 * hash(Math.round(t.z * 8), t.k) : .6 + .34 * hash(Math.round(t.z * 8), t.k)) * (t.k >= LOGS && t.z < -1800 ? .72 : 1) /* the wall along Ediz Hook is a darker, browner rock */ * wet; }); }
  /** Driftwood tops within r metres: somewhere for a gull to stand. */
  logs(x: number, z: number, r: number) { const o: [number, number, number][] = []; if (this.ready) for (const c of this.around(x, z, r)) for (const t of c.list) if (t.k < LOGS && t.size > 2.4 && Math.hypot(t.x - x, t.z - z) < r) o.push(this.tops.get(t) ?? this.top(t)); return o; }
  private tops = new Map<Thing, [number, number, number]>();
  /** The highest point of the middle of a log. */
  private top(t: Thing) { const m = this.pose(t), a = this.shapes[t.k].near.geometry.attributes.position, z = this.shapes[t.k].span * .2; let q: [number, number, number] = [t.x, -1e9, t.z]; for (let i = 0; i < a.count; i++) if (Math.abs(a.getZ(i)) < z) { V.fromBufferAttribute(a, i).applyMatrix4(m); if (V.y > q[1]) q = [V.x, V.y - .01, V.z]; } this.tops.set(t, q); return q; }
  private *around(x: number, z: number, r: number) { for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const c = this.cells.get(i + ',' + j); if (c) yield c; } }
  update() {
    if (REGION.id !== 'pa') return; const p = G.player.p; if (!this.asked) { if (p.z > 1500) return; this.asked = true; void this.load().catch(e => console.warn('shore', e)); } if (!this.ready) return;
    const t = this.tick++; if (t % 3 === 0) this.draw(); if (t % 10 === 5) this.touch(p); if (t % 30 === 0) { const w = 1 - .38 * U.uWet.value; for (const m of this.mats) { m.userData.c ??= m.color.clone(); m.userData.r ??= m.roughness; m.color.copy(m.userData.c).multiplyScalar(w); m.roughness = m.userData.r * (1 - .45 * U.uWet.value); } }
  }
  private draw() {
    const c = G.cam.position; G.cam.getWorldDirection(F); const l = Math.hypot(F.x, F.z) || 1, fx = F.x / l, fz = F.z / l; let filled = 0; for (const s of this.shapes) s.near.count = s.far.count = 0;
    for (const q of this.around(c.x, c.z, FAR)) {
      const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz); if (d > FAR + CELL * .7 || d > CELL && hidden(dx, dz, d, fx, fz, CELL)) continue; if (!q.m) { if (filled++ > 5) continue; /* a few squares at a time */ this.fill(q); }
      const m = q.m!; for (let i = 0; i < q.list.length; i++) { const t = q.list[i], e = Math.hypot(t.x - c.x, t.z - c.z); if (e > (t.size > 1.35 ? FAR : t.size > .8 ? SMALL : 80)) continue; const H = this.shapes[t.k], g = e < FULL && H.near.count < MAX[0] ? H.near : H.far, n = g.count, o = i * STRIDE; if (n >= g.instanceMatrix.count) continue; const a = g.instanceMatrix.array as Float32Array, b = g.instanceColor!.array as Float32Array; for (let k = 0; k < 16; k++) a[n * 16 + k] = m[o + k]; b[n * 3] = b[n * 3 + 1] = b[n * 3 + 2] = m[o + 16]; if (t.z < -1800 && t.k >= LOGS) { b[n * 3 + 1] *= .93; b[n * 3 + 2] *= .84; } g.count = n + 1; }
    }
    for (const s of this.shapes) for (const g of [s.near, s.far]) { g.visible = g.count > 0; if (!g.count) continue; for (const [a, n] of [[g.instanceMatrix, 16], [g.instanceColor!, 3]] as const) { a.clearUpdateRanges(); a.addUpdateRange(0, g.count * n); a.needsUpdate = true; } }
  }
  /** Logs and larger rocks near the player get a hull to walk on and drive into. */
  private touch(p: THREE.Vector3) {
    for (const [t, c] of this.solid) if (Math.hypot(t.x - p.x, t.z - p.z) > SOLID + 10) { G.phys.removeCollider(c, false); this.solid.delete(t); }
    let n = 0; for (const c of this.around(p.x, p.z, SOLID)) for (const t of c.list) { if (this.solid.has(t) || t.size < .7 || Math.hypot(t.x - p.x, t.z - p.z) > SOLID || n > 40) continue; this.pose(t); const s = S.x, v = new Float32Array(this.shapes[t.k].g.attributes.position.array); for (let i = 0; i < v.length; i++) v[i] *= s; const d = G.R.ColliderDesc.convexHull(v); if (!d) continue; n++; this.solid.set(t, G.phys.createCollider(d.setTranslation(P.x, P.y, P.z).setRotation(Q).setCollisionGroups(grp(CG.BUILD, 0xffff)).setFriction(.9))); }
  }
  /** For tests in the page. */
  stats() { return { ready: this.ready, near: this.shapes.reduce((a, s) => a + s.near.count, 0), far: this.shapes.reduce((a, s) => a + s.far.count, 0), solid: this.solid.size, full: this.shapes.map(s => s.far.count) }; }
}
export const shore = new Shore();
