/** The fair's visitors: they stroll round, fill the seats, stand at the counters and ride the rides. Drawn with the town's crowd (npc/mass.ts), moved here. */
import { G, angDiff } from '../../../core/ctx';
import type { Agent } from '../../../npc/mass';
import { LOTS } from '../landmarks/lots';
import { AISLES, seat, STAND } from '../landmarks/fairground';
import { PEN, type P2 } from './ground';
import { RIDES, STALLS, WALKS, BELL, BOTTLES, DUCKS } from './plan';
import type { Turn } from './rides';
import { out } from './stalls';

const PI = Math.PI, pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
/** How far below the top of a seat the feet of the sitting pose are. */ export const SIT = .42; /** How far in front of the hips they are. */ export const KNEE = .33;
/** A lot's own x and z on the map; its front looks along z. */
export const onLot = (l: { x: number; z: number; dx: number; dz: number }, x: number, z: number): P2 => [l.x + l.dx * x - l.dz * z, l.z + l.dz * x + l.dx * z];
/** The way to look to see the arena from the grandstand, and the benches from the stage. */ export const front = (l: { dx: number; dz: number }) => Math.atan2(-l.dz, l.dx);
/** A seat of the grandstand: row and place along it. */
export function standSeat(row: number, x: number) { const l = LOTS.grandstand, [y, z] = seat(row), p = onLot(l, x, z); return { x: p[0], y: l.y + y, z: p[1], yaw: front(l) }; }
/** Where the feet of the sitting pose go for hips at a seat, which may lean over. */
export const feet = (s: { x: number; y: number; z: number; yaw: number; tip?: number }): [number, number, number] => { const t = s.tip ?? 0, a = Math.sin(s.yaw), b = Math.cos(s.yaw); return [s.x + SIT * Math.sin(t) * b + KNEE * a, s.y - SIT * Math.cos(t), s.z - SIT * Math.sin(t) * a + KNEE * b]; };
/** Whether a place along a row is a seat: not a stair, not the end. */
export const seatFree = (x: number) => Math.abs(x) < STAND.half - 1 && AISLES.every(a => Math.abs(a - x) > .85);
/** The benches before the stage, as landmarks/fairground.ts has them: x, z, rows. */
const BENCH: [number, number, number][] = [[-3512.3, 64.8, 5], [-3508.3, 63.7, 8], [-3503.7, 65.1, 8], [-3500.2, 67.6, 8], [-3496.2, 72.4, 6]];
interface Stroll { a: Agent; L: P2[]; s: number; len: number; off: number; v: number; dir: 1 | -1 }
const long = (L: P2[]) => L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
/** A point s metres along a loop, and the way it runs there. */
export function along(L: P2[], s: number): [number, number, number, number] { let r = ((s % long(L)) + long(L)) % long(L); for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (r <= d) return [p[0] + (q[0] - p[0]) * r / d, p[1] + (q[1] - p[1]) * r / d, (q[0] - p[0]) / d, (q[1] - p[1]) / d]; r -= d; } return [L[0][0], L[0][1], 1, 0]; }

export class Guests {
  private walk: Stroll[] = []; private on: { a: Agent; t: Turn; i: number }[] = []; private still: Agent[] = []; private fans: Agent[] = []; rider?: Agent; private cheer = 0; private up = false;
  /** The seat the player has taken: nobody else sits there. */ taken: { t: Turn; i: number } | null = null; seatRow: { row: number; x: number } | null = null;
  private make(clip: string) { const M = G.crowd.mass, a = M.guest(Math.floor(Math.random() * 99), clip); M.guests.push(a); return a; }
  set(want: boolean, rides: Turn[]) {
    const M = G.crowd.mass; if (want && !M?.vars.length) want = false; if (want === this.up) return; this.up = want; M.guests = []; this.walk = []; this.on = []; this.still = []; this.fans = []; this.rider = undefined; if (!want) return;
    const T = G.world.T, n = G.set.quality === 'low' ? .5 : 1, put = (clip: string, x: number, z: number, yaw: number, y = T.at(x, z)) => { const a = this.make(clip); Object.assign(a, { x, y, z, yaw }); this.still.push(a); return a; };
    WALKS.forEach((L, k) => { const len = long(L), c = Math.round(len / 11 * n); for (let i = 0; i < c; i++) { const two = i % 3 === 0 ? 2 : 1, s = i / c * len + Math.random() * 5, dir = Math.random() < .5 ? 1 : -1 as const, v = .8 + Math.random() * .5; for (let j = 0; j < two; j++) this.walk.push({ a: this.make(pick(['Walk_Loop', 'Walk_Loop', 'Walk_Carry_Loop'])), L, s, len, off: (Math.random() - .5) * (k > 1 ? 1.4 : 2.2) + j * .75, v, dir: dir as 1 | -1 }); } });
    for (const t of rides) for (let i = 0; i < t.n; i++) if (t.id === 'slide' || Math.random() < .62 * n + .1) this.on.push({ a: this.make(Math.random() < .5 ? 'Sitting_Idle_Loop' : 'Sitting_Talking_Loop'), t, i });
    const used = new Set<string>(); for (let i = 0; i < 74 * n; i++) { const row = Math.floor(Math.random() ** 1.4 * STAND.rows), x = Math.round((Math.random() * 2 - 1) * (STAND.half - 1) / .62) * .62, k = row + '_' + x.toFixed(1); if (used.has(k) || !seatFree(x)) continue; used.add(k); const s = standSeat(row, x), [X, Y, Z] = feet(s), a = put(Math.random() < .5 ? 'Sitting_Idle_Loop' : 'Sitting_Talking_Loop', X, Z, s.yaw + (Math.random() - .5) * .2, Y); a.s = row; a.off = x; this.fans.push(a); }
    const me = LOTS.fairstage; for (const [X, Z, rows] of BENCH) { const dx = me.x - X, dz = me.z - Z, r = Math.hypot(dx, dz), ux = dx / r, uz = dz / r; for (let i = 0; i < rows; i++) { if (Math.random() > .42 * n) continue; const R = (i - (rows - 1) / 2) * .88, b = Math.random() * 1.6 - .8, x = X - ux * R - uz * b, z = Z - uz * R + ux * b; put('Sitting_Idle_Loop', x + ux * KNEE, z + uz * KNEE, Math.atan2(ux, uz), T.at(x, z) + .47 - SIT); } }
    for (const b of STALLS) { const [x, z] = out(b, .1, b.k === 'van' ? -.35 : .15); put(Math.random() < .5 ? 'Idle_Loop' : 'Idle_Talking_Loop', x, z, b.yaw, T.at(x, z) + (b.k === 'van' ? .5 : 0)); for (let i = 0, q = Math.random() * 3 * n | 0; i < q; i++) { const [X, Z] = out(b, -.9 + (i ? .6 : 0) * 1.4, 2.35 + i * .7); put(pick(['Idle_Loop', 'Idle_Talking_Loop', 'Idle_FoldArms_Loop']), X, Z, b.yaw + PI + (Math.random() - .5) * .5); } }
    for (const o of [BOTTLES, DUCKS]) { const [x, z] = out(o, 1.7, -.1); put('Idle_Talking_Loop', x, z, o.yaw); } { const [x, z] = out(BELL, 1.3, .2); put('Idle_FoldArms_Loop', x, z, BELL.yaw); }
    for (const r of RIDES) { if (r.id === 'slide') continue; for (let i = 0; i < 3; i++) { const dx = r.at[0] - r.x, dz = r.at[1] - r.z, d = Math.hypot(dx, dz), k = 1.7 + i * .85, x = r.at[0] + dx / d * k + dz / d * 1.3, z = r.at[1] + dz / d * k - dx / d * 1.3; put(pick(['Idle_Loop', 'Idle_Talking_Loop', 'Idle_TalkingPhone_Loop']), x, z, Math.atan2(r.x - x, r.z - z)); } }
    this.rider = this.make('Sitting_Idle_Loop');
  }
  /** The stands get up for a big one. */ roar() { this.cheer = 2.6; }
  update(dt: number) {
    if (!this.up) return; const M = G.crowd.mass, P = G.player.p, T = G.world.T, tick = (a: Agent, k = 1) => { a.far = Math.hypot(a.x - P.x, a.z - P.z); a.ph = (a.ph + dt / M.clips[a.clip].d * k) % 1; };
    for (const w of this.walk) { const a = w.a, [x, z, dx, dz] = along(w.L, w.s), hx = dx * w.dir, hz = dz * w.dir, to = Math.hypot(a.x - P.x, a.z - P.z), stop = to < 1.5 && (P.x - a.x) * hx + (P.z - a.z) * hz > 0 && G.player.mode === 'foot'; if (!stop) w.s = (w.s + w.v * w.dir * dt + w.len) % w.len; const s = to < 40 ? M.shove(a, a.x, a.z, hx, hz, .9) : { x: 0, z: 0 }, X = x - dz * w.off + s.x, Z = z + dx * w.off + s.z, k = Math.hypot(X - a.x, Z - a.z) > 5 ? 1 : 1 - Math.exp(-3 * dt); a.x += (X - a.x) * k; a.z += (Z - a.z) * k; a.y = T.at(a.x, a.z); a.yaw += angDiff(a.yaw, Math.atan2(hx, hz)) * (1 - Math.exp(-5 * dt)); tick(a, stop ? .08 : w.v / 1.3); }
    for (const a of this.still) tick(a); if (this.cheer > 0) { this.cheer -= dt; } for (const a of this.fans) { const q = this.seatRow; a.on = !(q && q.row === a.s && Math.abs(q.x - a.off) < .6); const s = standSeat(a.s, a.off).y - SIT; a.y = s + (this.cheer > 0 ? Math.abs(Math.sin(this.cheer * 9 + a.off * 3)) * .09 * Math.min(1, this.cheer) : 0); }
    for (const o of this.on) { const s = o.t.seat(o.i), a = o.a, tip = s.tip ?? 0; a.on = !(this.taken && this.taken.t === o.t && this.taken.i === o.i) && !(o.t.id === 'slide' && (o.t as Turn & { S: { s: number }[] }).S[o.i].s < 0); [a.x, a.y, a.z] = feet(s); a.yaw = s.yaw; a.tip = tip; tick(a); }
    const r = this.rider; if (r) tick(r);
  }
}
/** The horse in the round pen: where it is t seconds in. */
export const trot = (t: number) => { const a = t * 2.1 / 7.6, x = PEN.x + Math.sin(a) * 7.6, z = PEN.z + Math.cos(a) * 7.6; return { x, z, yaw: a + PI / 2 }; };
