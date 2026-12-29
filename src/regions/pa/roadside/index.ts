/** Draws what stands beside the waterfront's roads and trails (plan.ts), a 64 m square at a time, near the player only, and makes it solid. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { Kit, KM } from '../../../world/kit';
import { CG, grp } from '../../../world/world';
import { CELL, squares, type Plan, type Square } from './plan';
import { MODELS, type Mesh4 } from './runs';
import { Boards } from './boards';
import { THINGS, plates } from './things';

/** Squares are built within SEE metres and dropped past GONE; their solid parts exist within SOLID. One square is built at a time. */
const SEE = 340, GONE = 430, SOLID = 90;
/** How thick each kind of run is to someone who walks into it, and how high at least: nobody steps over a guard rail by accident. */
const THICK: Record<string, number> = { link: .05, guard: .1, timber: .12, lattice: .14, pipe: .5, blocks: .48, sheet: .17, curb: .08, rope: .06, wall: .16, slats: .06, cable: .06, glass: .08, bars: .05, spear: .06, bull: .2, arcade: .24, planter: .14, navy: .06, windwall: .05, split: .1, rockery: .4, stacked: .3, longbrick: .28, parapet: .17 }, HIGH: Record<string, number> = { parapet: 1.45, guard: .8, rope: .9, pipe: .75, curb: .15, sheet: .85, cable: 1.05 };
/** Clear glass, as in a wall against the wind. */
const clearMat = () => new THREE.MeshStandardMaterial({ color: '#b9ced4', transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, roughness: .06, metalness: .15 });

/** Chain link: a picture of crossed wires that lets the light through between them. */
function wireMat() {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!; x.strokeStyle = '#fff'; x.lineWidth = 9; for (const o of [-n, 0, n]) { x.beginPath(); x.moveTo(o, 0); x.lineTo(o + n, n); x.moveTo(o + n, 0); x.lineTo(o, n); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / .13, 1 / .13); return new THREE.MeshStandardMaterial({ color: '#7b8483', alphaMap: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .6, metalness: .3 });
}
function wires(q: Mesh4) {
  const g = new THREE.BufferGeometry(), n = q.length / 5, p = new Float32Array(n * 3), u = new Float32Array(n * 2), ix: number[] = []; for (let i = 0; i < n; i++) { p.set(q.slice(i * 5, i * 5 + 3), i * 3); u.set(q.slice(i * 5 + 3, i * 5 + 5), i * 2); } for (let i = 0; i < n; i += 4) ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
interface Built { q: Square; g: THREE.Group; own: THREE.BufferGeometry[]; far: boolean }
class Roadside {
  private map: Map<string, Square> | null = null; private asked = false; private built = new Map<string, Built>(); private solid = new Map<string, RAPIER.Collider[]>(); private tick = 0; private wire?: THREE.MeshStandardMaterial; private clear?: THREE.MeshStandardMaterial; private boards!: Boards; private high = new Set<string>();
  private async load() {
    const r = await fetch(REGION.data + 'roadside.json'); if (!r.ok) throw new Error('roadside.json ' + r.status); const p = await r.json() as Plan, T = G.world.T; this.boards = new Boards(p.things.flatMap(plates)); this.map = squares(p, (x, z) => T.at(x, z)); this.wire = wireMat(); this.clear = clearMat();
    for (const [k, s] of this.map) if (s.things.some(t => THINGS[t.k]?.far)) this.high.add(k);
  }
  private build(s: Square) {
    const k = new Kit(), wire: Mesh4 = [], clear: Mesh4 = [], g = new THREE.Group(), own: THREE.BufferGeometry[] = [], T = G.world.T, put = (geo: THREE.BufferGeometry, m: THREE.Material, shade = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = shade; o.receiveShadow = true; g.add(o); own.push(geo); };
    for (const q of s.pieces) MODELS[q.r.k](k, q, wire, clear);
    for (const t of s.things) { const M = THINGS[t.k]; if (!M) continue; const from = k.parts.length; M.make(k, t.n ?? [], t); const m = new THREE.Matrix4().makeRotationY(t.yaw).setPosition(t.x, t.y ?? T.at(t.x, t.z), t.z); for (const q of k.parts.slice(from)) q.applyMatrix4(m); }
    if (k.parts.length) { put(k.geo(), KM); for (const q of k.parts) q.dispose(); } if (wire.length) put(wires(wire), this.wire!, false); if (clear.length) put(wires(clear), this.clear!, false);
    const b = this.boards.geo(s.things, t => t.y ?? T.at(t.x, t.z)); if (b) put(b, this.boards.mat); return { q: s, g, own, far: false };
  }
  /** What a player bumps into in a square. */
  private bodies(s: Square) {
    const R = G.R, T = G.world.T, o: RAPIER.Collider[] = [], add = (x: number, y: number, z: number, hx: number, hy: number, hz: number, yaw: number, pitch = 0) => { o.push(G.phys.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'))).setCollisionGroups(grp(CG.BUILD, 0xffff)).setFriction(.8))); };
    for (const { r, a, b, l } of s.pieces) { if (r.k === 'strip') { const h = Math.max(.2, r.h ?? .4); add((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h / 2, (a[2] + b[2]) / 2, (r.s ?? 1) / 2, h / 2, l / 2 + .02, Math.atan2(b[0] - a[0], b[2] - a[2]), -Math.atan2(b[1] - a[1], l)); continue; } if (!THICK[r.k]) continue; const h = Math.max(r.k === 'pipe' ? 0 : r.h ?? .8, HIGH[r.k] ?? 0); add((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h / 2 - .1, (a[2] + b[2]) / 2, THICK[r.k], h / 2 + .1, l / 2, Math.atan2(b[0] - a[0], b[2] - a[2]), -Math.atan2(b[1] - a[1], l)); }
    for (const t of s.things) { const y = t.y ?? T.at(t.x, t.z), c = Math.cos(t.yaw), n = Math.sin(t.yaw); for (const [x, h, z, hx, hy, hz] of THINGS[t.k]?.solid?.(t.n ?? []) ?? []) add(t.x + c * x + n * z, y + h, t.z - n * x + c * z, hx, hy, hz, t.yaw); } return o;
  }
  update() {
    if (REGION.id !== 'pa') return; if (!this.asked) { this.asked = true; void this.load().catch(e => console.warn('roadside', e)); } if (!this.map || this.tick++ % 6) return;
    const c = G.cam.position; let best: Square | null = null, name = '', bd = 1e9; for (const [k, s] of this.map) { const d = Math.hypot(s.x - c.x, s.z - c.z), see = this.high.has(k) ? 1200 : SEE, b = this.built.get(k); if (b) { if (d > see + GONE - SEE) { G.scene.remove(b.g); for (const g of b.own) g.dispose(); this.built.delete(k); } } else if (d < see && d < bd) { bd = d; best = s; name = k; } }
    if (best) { const b = this.build(best); G.scene.add(b.g); this.built.set(name, b); }
    const p = G.player?.p; if (!p) return; for (const [k, l] of this.solid) { const s = this.map.get(k)!; if (Math.hypot(s.x - p.x, s.z - p.z) > SOLID + CELL) { for (const q of l) G.phys.removeCollider(q, false); this.solid.delete(k); } }
    for (const [k, s] of this.map) if (!this.solid.has(k) && Math.hypot(s.x - p.x, s.z - p.z) < SOLID) this.solid.set(k, this.bodies(s));
  }
  /** For tests in the page. */
  stats() { return { ready: !!this.map, squares: this.map?.size ?? 0, built: this.built.size, solid: this.solid.size }; }
}
export const roadside = new Roadside();
