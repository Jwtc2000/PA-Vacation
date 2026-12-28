/** Going up into the old hotel at Front and Laurel: through the plain street door, up the stairs to the desk on the second floor, and up once more. The floors are drawn when somebody goes in and taken down when they leave.
 *  Until then the building stands around them as it does for everybody outside, so it is taken out of the street view while they are in, as with houses (indoors/visit.ts). */
import type RAPIER from '@dimforge/rapier3d-compat';
import { G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { CAST } from '../../../game/data';
import type { Prompt } from '../../../game/game';
import { manifest } from '../../../npc/chars';
import { CG, grp } from '../../../world/world';
import { ALSO } from '../indoors/visit';
import { hollow, type Chunk } from '../indoors/shell';
import { paLooks } from '../people';
import { PIECES } from '../trade/rooms';
import type { Thing } from '../town';
import { build, type Hotel } from './build';
import { CEIL, D, DOOR, F2, F3, FLIGHTS, floorY, HOTEL, ITEMS, ORIGIN, size, solids, SPOTS, toHotel, toMap, W, WALLS, X0, X1, yawOf, Z0, Z1, type Item } from './plan';

const PI = Math.PI, SEATS: Record<string, [number, number]> = { loveseat: [.5, .1], queen: [.52, .8], wicker: [.48, .06], rattan: [.45, 0] }, isBed = (k: string) => k === 'bed' || k === 'queen';
const seat = (k: string) => SEATS[k] ?? PIECES[k]?.sit;
/** Who is in: at the desk, and a guest by the photographs on the third floor. */
const PEOPLE = [
  { id: 'hotel-desk', n: 'Odette Farrow', role: 'Front desk. Day shift and night shift.', f: 2 as const, x: 12.2, z: 12.5, r: 0, look: 5, chat: ['Welcome up. Everyone needs a minute after the stairs.', 'There is no elevator. There was a plan for an elevator. There was also a plan for 1913 to be over by now.', 'Twelve rooms share the bathrooms on three. It is how people make friends, or schedules.', 'Room 10 looks at the harbor. Room 15 looks at a roof. We are honest about both.', 'You hear music in the evening? That is the bar, two floors down. It is included.', 'The keys are real keys. If one gets lost we do not talk about it, we just walk along the beach for a while.'] },
  { id: 'hotel-guest', n: 'Wendell Pruitt', role: 'Room 5. Here for one more night, since May.', f: 3 as const, x: 9.3, z: 6.5, r: .5, look: 11, chat: ['I came for the ferry. I have not caught it yet. I like the room.', 'You can tell who is in the hall by how the floor creaks. That was you.', 'The shower across the hall is free at six. Do not tell anybody.'] },
];
const SHUT = ['Nobody answers. A television gets quieter.', '"Occupied," says somebody, very politely.', 'You knock. Somebody inside knocks back. You leave it there.', 'A pair of boots stands behind the door. They do not answer either.'];

class Upstairs implements Thing {
  in: Hotel | null = null; private busy = false; private walls: RAPIER.Collider[] = []; private c?: Chunk; private back = () => { }; private sat?: Item; private been = false; private n = 0;
  init() { ALSO.push(() => !!this.in); }
  private get out() { return toMap(DOOR.x, DOOR.out); }
  prompts(L: Prompt[]) {
    const P = G.player; if (REGION.id !== 'pa' || this.busy || P.mode !== 'foot') return;
    if (!this.in) { const [x, z] = this.out, d = Math.hypot(P.p.x - x, P.p.z - z); if (d < 1.5 && Math.abs(P.p.y - ORIGIN.y) < 1.5) L.push({ label: 'Go up to the hotel', go: () => void this.enter(), d: d * .6 }); return; }
    const [x, z] = toHotel(P.p.x, P.p.z), y = P.p.y - ORIGIN.y; if (y < 1) { if (z < 1.6) L.push({ label: 'Leave', go: () => void this.leave(), d: 0 }); return; } const f = y > F3 - .6 ? 3 : y > F2 - .6 && y < F2 + .6 ? 2 : 0; if (!f) return;
    for (const s of SPOTS) { const d = Math.hypot(s.x - x, s.z - z); if (s.f === f && d < 1.1) L.push({ label: s.label, d, go: () => { G.ui.toast(s.say[this.n++ % s.say.length], 'note'); if (s.label === 'Ring the bell') G.snd.ui('open'); if (s.eat === 'gulp') setTimeout(() => G.snd.water('gulp'), 350); } }); }
    for (const w of WALLS) if (w.f === f) for (const g of w.gaps) if (g.k === 'shut') { const m = (g.a + g.b) / 2, d = w.way === 'z' ? Math.hypot(w.at - x, m - z) : Math.hypot(m - x, w.at - z); if (d < 1.05) { const own = g.n === 'Linen' || g.n === 'Staff'; L.push({ label: own ? 'Try the door' : 'Knock', d: d + .3, go: () => { G.snd.ui('close'); G.ui.toast(g.n === 'Linen' ? 'Locked. It smells of soap in there, even from here.' : g.n === 'Staff' ? 'Locked. Behind it somebody is losing at cards.' : SHUT[this.n++ % SHUT.length], 'note'); } }); } }
    let q: Item | undefined, bd = 1; for (const i of ITEMS) { if (i.f !== f || !seat(i.k)) continue; const [w, d] = size(i), e = Math.hypot(i.x - x, i.z - z) - Math.max(w, d) / 2 + .1; if (e < bd) { bd = e; q = i; } } if (q) { const i = q; L.push({ label: isBed(i.k) ? 'Sit on the bed' : 'Sit down', d: bd + .4, go: () => this.sit(i) }); }
  }
  async enter() {
    if (this.busy || this.in) return; this.busy = true;
    try {
      const P = G.player; P.speed = 0; G.game.scene = true; G.snd.ui('open'); await G.ui.fade(true); this.in = build(); G.scene.add(this.in.group); this.solid(); this.people(true); this.hide();
      const [x, z] = toMap(DOOR.x, .95), yaw = yawOf(PI); P.teleport(x, ORIGIN.y + .02, z, yaw); P.cy = yaw + PI; P.cp = .1; P.want = 2.2;
    } finally { G.game.scene = false; this.busy = false; void G.ui.fade(false); }
  }
  async leave() {
    if (!this.in || this.busy) return; this.busy = true; G.game.scene = true; G.snd.ui('close'); await G.ui.fade(true);
    try { this.shut(); const [x, z] = this.out, yaw = yawOf(0); G.player.teleport(x, ORIGIN.y + .05, z, yaw); G.player.cy = yaw + PI; G.player.want = 4.2; } finally { G.game.scene = false; this.busy = false; void G.ui.fade(false); }
  }
  /** Takes the building away around the player. Its part of the map is made again now and then, so this is asked every frame. */
  private hide() { const c = [...G.world.chunks.values()].find(c => c.data.b?.some(b => b.i === HOTEL)); if (c === this.c) return; this.c = c; this.back = c ? hollow(c, HOTEL) : () => { }; }
  private shut() { if (!this.in) return; const h = this.in; this.in = null; this.back(); this.c = undefined; this.sat = undefined; for (const c of this.walls) G.phys.removeCollider(c, false); this.walls = []; h.dispose(); this.people(false); G.player.want = 4.2; }
  private solid() {
    const add = (d: RAPIER.ColliderDesc, g: number) => this.walls.push(G.phys.createCollider(d.setCollisionGroups(grp(g, 0xffff))));
    for (const s of solids()) { const [x, z] = toMap(s.x, s.z), a = yawOf(s.r ?? 0) / 2; add(G.R.ColliderDesc.cuboid(s.w / 2, s.h / 2, s.d / 2).setTranslation(x, ORIGIN.y + s.y, z).setRotation({ x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }), s.low ? CG.PROP : CG.BUILD); }
    // a slope over the noses of the steps, or feet catch on every one
    for (const s of FLIGHTS) { const t = (s.z1 - s.z0) / s.n, V: number[] = []; for (const x of [s.x0, s.x1]) for (const [z, y] of [[s.z0 - t, s.y0], [s.z1 - t, s.y1], [s.z1 + .02, s.y1], [s.z1 + .02, s.y0 - .1], [s.z0 - t, s.y0 - .1]]) { const [X, Z] = toMap(x, z); V.push(X, ORIGIN.y + y, Z); } const d = G.R.ColliderDesc.convexHull(new Float32Array(V)); if (d) add(d.setFriction(.9), CG.BUILD); }
  }
  private people(on: boolean) { const L = on ? paLooks(16, manifest) : []; for (const q of PEOPLE) { if (!on) { G.crowd.removeActor(q.id); continue; } const look = L[q.look % L.length], [x, z] = toMap(q.x, q.z); CAST[q.id] ??= { n: q.n, role: q.role, look, at: '', chat: q.chat }; G.crowd.setActor({ id: q.id, name: q.n, look, x, z, y: ORIGIN.y + floorY(q.f), yaw: yawOf(q.r), anim: 'Idle_Loop' }); } }
  private sit(q: Item) { const [y, fwd] = seat(q.k)!, bed = isBed(q.k), a = q.r + (bed ? PI / 2 : 0), k = bed ? fwd * .9 : fwd, [X, Z] = toMap(q.x + Math.sin(a) * k, q.z - Math.cos(a) * k); this.sat = q; G.player.sit(X, ORIGIN.y + floorY(q.f) + y - .46, Z, yawOf(a)); }
  update() {
    const P = G.player; if (!this.in) return; const [x, z] = toHotel(P.p.x, P.p.z), y = P.p.y - ORIGIN.y;
    if (this.sat && P.mode === 'foot') { const q = this.sat; this.sat = undefined; const [w, d] = size(q), bed = isBed(q.k), a = q.r + (bed ? PI / 2 : 0), k = (bed ? w : d) / 2 + .4, [X, Z] = toMap(Math.max(X0 + .35, Math.min(X1 - .35, q.x + Math.sin(a) * k)), Math.max(Z0 + .35, Math.min(Z1 - .35, q.z - Math.cos(a) * k))); P.teleport(X, ORIGIN.y + floorY(q.f) + .02, Z); return; }
    if (!this.busy && (x < -1 || x > W + 1 || z < -1 || z > D + 1 || y < -1.5 || y > F3 + CEIL)) { this.shut(); return; } // carried off by a teleport or by the police
    this.hide(); const [X, Z] = this.out; G.s.x = X; G.s.y = ORIGIN.y; G.s.z = Z; // the save wakes up on the doorstep, never inside a wall
    if (y > F2 - .1 && !this.been) { this.been = true; G.ui.banner('Midtown Hotel', 'Second floor. The desk is around the corner.'); }
  }
}
export const upstairs = new Upstairs();
