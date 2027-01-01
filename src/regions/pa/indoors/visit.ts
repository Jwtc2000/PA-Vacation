/** Walking into any house in Port Angeles and Edmonds, in every way of playing. The rooms are made up from the house's number (plan.ts), so everybody online finds the same ones, and they stand where the house stands.
 *  Somebody else's house is trespassing: the police hear of it as they do of a taken car, and only if they see it. Whoever may come in, such as an owner, is in rights.ts. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { emit, G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import type { Prompt } from '../../../game/game';
import type { BData } from '../../../world/types';
import { CG, grp } from '../../../world/world';
import { drop } from '../trade/models';
import { PIECES } from '../trade/rooms';
import type { Thing } from '../town';
import { build } from './build';
import { houseOf, runs, size, stepOf, toMap, toRoom, type House, type Item } from './plan';
import { rightTo, type Right } from './rights';
import { hollow, stands, type Chunk } from './shell';

interface Door { b: BData; x: number; y: number; z: number; yaw: number; h?: House | null }
interface Stay { d: Door; h: House; g: THREE.Mesh; walls: RAPIER.Collider[]; c?: Chunk; back: () => void; right?: Right; sat?: Item }
const NEAR = 1.5, LAMP = new THREE.Color('#ffdcae');
/** Other places that count as indoors in the same way, such as the hotel's floors. */
export const ALSO: (() => boolean)[] = [];

class Visit implements Thing {
  /** The house the player is in: `visit.in?.h.id`. */
  in: Stay | null = null; private busy = false; private known = new WeakMap<object, Door[]>(); private shops?: Set<number>;
  init() {
    // indoors nobody gets a skateboard out, and there is no rain past the camera and lamplight after dark
    const inside = () => !!this.in || ALSO.some(q => q()), V = G.veh, near = V.nearest.bind(V), ride = V.enter.bind(V); V.nearest = () => inside() ? null : near(); V.enter = (...a) => { if (!inside()) ride(...a); };
    const sky = G.world.sky, was = sky.update.bind(sky); sky.update = (...a) => { was(...a); if (!inside()) return; sky.shelter(); const n = sky.night; sky.hemi.intensity = Math.max(sky.hemi.intensity, .75 + n * .35); if (n > .3) sky.hemi.color.lerp(LAMP, n * .7); };
  }
  /** The front doors of a part of the map. A business with a sign is no home, and nor is a motel. */
  private doors(c: Chunk): Door[] {
    let L = this.known.get(c.data); if (L) return L; this.shops ??= new Set(G.world.pois.map(p => p.b)); L = [];
    for (const b of c.data.b ?? []) { if (b.s !== 'house' || b.bg || b.mo || this.shops.has(b.i) || !stands(c, b.i)) continue; const s = stepOf(b, G.world.T); if (s) L.push({ b, ...s }); } this.known.set(c.data, L); return L;
  }
  /** The door the player is at. */
  private door(): Door | null {
    const p = G.player.p; let best: Door | null = null, bd = NEAR; const seen = new Set<Chunk>();
    for (const [x, z] of [[0, 0], [24, 0], [-24, 0], [0, 24], [0, -24]]) { const c = G.world.chunkOf(p.x + x, p.z + z); if (!c?.near || seen.has(c)) continue; seen.add(c); for (const d of this.doors(c)) { const e = Math.hypot(d.x - p.x, d.z - p.z); if (e < bd && Math.abs(d.y - p.y) < 1.6) { bd = e; best = d; } } }
    if (best && best.h === undefined) best.h = houseOf(best.b, G.world.T); return best?.h ? best : null;
  }
  prompts(L: Prompt[]) {
    const P = G.player, s = this.in; if (this.busy || P.mode !== 'foot') return;
    if (!s) { const d = this.door(); if (d) { const r = rightTo(d.b.i, REGION.id); L.push({ label: r === 'own' ? 'Go home' : r ? 'Go in' : 'Go in · not your house', go: () => void this.enter(d), d: .9 }); } return; }
    const [x, z] = toRoom(s.h.f, P.p.x, P.p.z); if (Math.hypot(x, z - .3) < 1.2) L.push({ label: 'Leave', go: () => void this.leave(), d: -1 });
    let q: Item | undefined, bd = 1.1; for (const i of s.h.items) { if (!PIECES[i.k]?.sit) continue; const [w, d] = size(i), e = Math.hypot(i.x - x, i.z - z) - Math.max(w, d) / 2 + .1; if (e < bd) { bd = e; q = i; } } if (q) { const i = q; L.push({ label: i.k === 'bed' ? 'Sit on the bed' : 'Sit down', go: () => this.sit(i), d: .3 }); }
  }
  async enter(d: Door) {
    if (this.busy || this.in || !d.h) return; const h = d.h, right = rightTo(d.b.i, REGION.id); this.busy = true;
    if (!right) emit('crime', { k: 'trespass', x: d.x - Math.sin(d.yaw) * 1.5, z: d.z - Math.cos(d.yaw) * 1.5 }); // while the player still stands in the street, where an officer can see them
    try {
      G.player.speed = 0; G.game.scene = true; G.snd.ui('open'); await G.ui.fade(true); const g = build(h); g.updateMatrixWorld(); G.scene.add(g); this.in = { d, h, g, walls: this.walls(h), back: () => { }, right }; this.empty();
      const [x, z] = toMap(h.f, 0, .75), P = G.player; P.teleport(x, h.f.y + .02, z, h.f.yaw); P.cy = h.f.yaw + Math.PI; P.cp = .2; P.want = 2.2;
    } finally { G.game.scene = false; this.busy = false; void G.ui.fade(false); }
  }
  async leave() {
    const s = this.in; if (!s || this.busy) return; this.busy = true; G.game.scene = true; G.snd.ui('close'); await G.ui.fade(true);
    try { this.shut(); G.player.teleport(s.d.x, s.d.y + .05, s.d.z, s.d.yaw + Math.PI); G.player.cy = s.d.yaw; G.player.want = 4.2; } finally { G.game.scene = false; this.busy = false; void G.ui.fade(false); }
  }
  /** Takes the house itself away around the player. Its part of the map is made again now and then, so this is asked every frame. */
  private empty() { const s = this.in!, c = [...G.world.chunks.values()].find(c => c.data.b?.some(b => b.i === s.h.id)); if (c === s.c) return; s.c = c; s.back = c ? hollow(c, s.h.id) : () => { }; }
  private shut() { const s = this.in; if (!s) return; this.in = null; s.back(); for (const c of s.walls) G.phys.removeCollider(c, false); drop(s.g); G.player.want = 4.2; }
  /** Everything to bump into. What reaches above the eyes goes up to the ceiling, or the camera slips into it. */
  private walls(h: House) {
    const L: RAPIER.Collider[] = [], W = h.b - h.a, X = (h.a + h.b) / 2, t = .5, add = (x: number, y: number, z: number, w: number, hh: number, d: number, r = 0, g: number = CG.BUILD) => { if (w < .02 || d < .02) return; const [A, B] = toMap(h.f, x, z), a = (h.f.yaw + r) / 2; L.push(G.phys.createCollider(G.R.ColliderDesc.cuboid(w / 2, hh / 2, d / 2).setTranslation(A, h.f.y + y, B).setRotation({ x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }).setCollisionGroups(grp(g, 0xffff)))); };
    add(X, -t / 2, h.d / 2, W + 1, t, h.d + 1); add(X, h.h + t / 2, h.d / 2, W + 1, t, h.d + 1); add(h.a - t / 2, h.h / 2, h.d / 2, t, h.h, h.d + 1); add(h.b + t / 2, h.h / 2, h.d / 2, t, h.h, h.d + 1); add(X, h.h / 2, -t / 2, W + 1, h.h, t); add(X, h.h / 2, h.d + t / 2, W + 1, h.h, t);
    for (const p of h.parts) { for (const [a, b] of runs(p)) if (p.way === 'x') add((a + b) / 2, h.h / 2, p.at, b - a, h.h, .1); else add(p.at, h.h / 2, (a + b) / 2, .1, h.h, b - a); for (const [a, b] of p.gaps) { const y = (2.06 + h.h) / 2, H = h.h - 2.06; if (p.way === 'x') add((a + b) / 2, y, p.at, b - a, H, .1); else add(p.at, y, (a + b) / 2, .1, H, b - a); } }
    for (const q of h.items) { const e = PIECES[q.k]; if (e?.flat || e?.wall || e?.small) continue; const [w, d, hh] = size(q), up = hh > 1.5; add(q.x, (up ? h.h : hh) / 2, q.z, Math.max(.1, w - .06), up ? h.h : hh, Math.max(.1, d - .06), q.r, up ? CG.BUILD : CG.PROP); } return L;
  }
  private sit(q: Item) { const s = this.in!, [y, fwd] = PIECES[q.k].sit!, bed = q.k === 'bed', a = q.r + (bed ? Math.PI / 2 : 0), k = bed ? fwd * .9 : fwd, [X, Z] = toMap(s.h.f, q.x + Math.sin(a) * k, q.z + Math.cos(a) * k); s.sat = q; G.player.sit(X, s.h.f.y + y - .46, Z, s.h.f.yaw + a); }
  update() {
    const s = this.in, P = G.player; if (!s) return; const h = s.h, [x, z] = toRoom(h.f, P.p.x, P.p.z);
    if (s.sat && P.mode === 'foot') { const q = s.sat; s.sat = undefined; const [w, d] = size(q), a = q.r + (q.k === 'bed' ? Math.PI / 2 : 0), k = (q.k === 'bed' ? w : d) / 2 + .4, at = (v: number, lo: number, hi: number) => Math.max(lo + .35, Math.min(hi - .35, v)), [X, Z] = toMap(h.f, at(q.x + Math.sin(a) * k, h.a, h.b), at(q.z + Math.cos(a) * k, 0, h.d)); P.teleport(X, h.f.y + .02, Z); return; }
    if (!this.busy && (x < h.a - 1 || x > h.b + 1 || z < -1 || z > h.d + 1 || P.p.y < h.f.y - 1.5 || P.p.y > h.f.y + h.h)) { this.shut(); return; } // carried off by a teleport or by the police
    this.empty(); G.s.x = s.d.x; G.s.y = s.d.y; G.s.z = s.d.z; // the save wakes up on the doorstep, never inside a wall
  }
}
export const visit = new Visit();
