/** The named locals in the street. day.ts says where everybody is; this puts bodies on the few who are near, walks them there, and lets the player talk to them (talk.ts).
 *  They use the crowd's own pool of people, a handful at a time, so a busy street costs hardly more with them than without. */
import { G, angDiff, clamp, damp } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import type { Prompt } from '../../../game/game';
import type { Actor, Spot } from '../../../npc/crowd';
import { floorAt } from '../../../pals/walker';
import { livePlace } from '../../live';
import { wear } from '../outfit';
import type { Thing } from '../town';
import { CAST, type Local, type Pose, type Stop } from './cast';
import { faceOf, legOf, speed, spotOf, state, type State } from './day';
import { level, met } from './know';
import { along, type Way } from './path';
import { greet, talk } from './talk';

/** How many are drawn at once, and from how far, by graphics quality. A phone on Low gets three. */
export const MOST: Record<string, [number, number]> = { low: [3, 45], medium: [5, 65], high: [7, 72], ultra: [9, 80] };
const CLIP: Record<Pose, string> = { stand: 'Idle_Loop', fold: 'Idle_FoldArms_Loop', talk: 'Idle_Talking_Loop', phone: 'Idle_TalkingPhone_Loop', sit: 'Sitting_Idle_Loop', in: 'Idle_Loop' };
interface Body { p: Local; a: Actor; way?: Way; /** Metres walked, and how fast just now. */ s: number; v: number; stop: Stop; seat?: Spot; key?: string; tried?: boolean; called: number }

class Locals implements Thing {
  private out = new Map<string, Body>(); private ways = new Map<string, Way | null>(); private t = 0; private room = 1; private lent = new Set<string>(); /** Who the player is talking to. */ busy: string | null = null;
  /** Hours that go by in an hour: 1 on the real clock, 60 when the town's day flies. */
  private rate() { return livePlace(REGION, G.set.live) ? 1 : G.net.on ? 60 : 60 * G.set.timeScale; }
  /** The walk for this leg. New ones are worked out one at a time, so that the top of an hour, when many set off, is not a hitch. */
  private leg(p: Local, from: Stop, to: Stop): Way | null | undefined { const k = `${p.id}|${from[0]}|${to[0]}|${from[1]}|${to[1]}`; if (this.ways.has(k)) return this.ways.get(k); if (this.room <= 0) return undefined; this.room--; if (this.ways.size > 60) this.ways.clear(); const w = legOf(G.crowd.graph, p, from, to); this.ways.set(k, w); return w; }
  /** What somebody is up to at this moment. */
  at(p: Local): State { return state(p, G.s.day, G.s.hour, (a, b) => this.leg(p, a, b), this.rate()); }
  /** Where that is on the map. */
  where(p: Local, st = this.at(p)): { x: number; z: number } { if (st.way) return along(st.way, st.at); const [x, z] = spotOf(p, st.s); return { x, z }; }
  /** A mission takes one of them over, and places them itself with setActor under an id of its own; and gives them back. */
  borrow(id: string) { this.lent.add(id); this.drop(id); }
  giveBack(id: string) { this.lent.delete(id); }

  private drop(id: string) { const b = this.out.get(id); if (!b) return; this.rise(b); G.crowd.removeActor('folk-' + id); this.out.delete(id); }
  private rise(b: Body) { if (b.key) G.crowd.mass.seatsUsed.delete(b.key); b.key = undefined; b.seat = undefined; b.tried = false; if (b.a.n?.spot) b.a.n.spot = undefined; }
  private show(p: Local, st: State) {
    const w = this.where(p, st), a: Actor = { id: 'folk-' + p.id, name: p.n, look: wear(p.look, p.outfit), x: w.x, z: w.z, y: G.world.T.at(w.x, w.z), yaw: st.way ? along(st.way, st.at).yaw : faceOf(p, st.s), anim: st.way ? 'Walk_Loop' : CLIP[st.pose] };
    this.out.set(p.id, { p, a, way: st.way, s: st.at, v: speed(st.s), stop: st.s, called: -1e9 }); G.crowd.setActor(a);
  }
  /** Chooses who is drawn: the nearest ones in sight. Somebody already there stays a little longer, so nobody flickers. */
  private choose() {
    const P = G.player.p, [most, far] = MOST[G.set.quality] ?? MOST.medium, L: { p: Local; st: State; d: number }[] = [];
    for (const p of CAST) { const b = this.out.get(p.id); if (this.lent.has(p.id)) continue; const st = this.at(p); if (st.gone && !(b && this.walking(b, st))) continue; const w = b?.a ?? this.where(p, st), d = Math.hypot(w.x - P.x, w.z - P.z) - (b ? 12 : 0); if (d < far && G.world.ready(w.x, w.z)) L.push({ p, st, d }); }
    L.sort((a, b) => a.d - b.d); const keep = new Set(L.slice(0, most).map(q => q.p.id)); if (this.busy) keep.add(this.busy); for (const id of [...this.out.keys()]) if (!keep.has(id)) this.drop(id); for (const q of L) if (keep.has(q.p.id) && !this.out.has(q.p.id)) this.show(q.p, q.st);
  }
  /** Still has steps to go, whatever the clock says: held up by the player, or a door away from being inside. */
  private walking(b: Body, st: State) { return !!st.way || !!b.way && b.stop === st.s && b.s < b.way.l - .1; }
  private move(b: Body, dt: number) {
    const p = b.p, P = G.player.p, st = this.at(p), a = b.a, n = a.n; if (n && G.rag.has(n)) return;
    if (n && n.act !== 'spot') { if (n.act === 'flee' && G.t < n.until) { a.x = n.x; a.z = n.z; return; } n.act = 'spot'; n.until = Infinity; } if (this.busy === p.id) return;
    if (st.s !== b.stop) { this.rise(b); b.stop = st.s; b.way = st.way; b.s = 0; } else if (st.way && b.way !== st.way) { b.way = st.way; b.s = st.at; }
    let x: number, z: number, yaw: number, anim: string, rate = 1; const y0 = n?.y ?? a.y ?? 0;
    if (this.walking(b, st) && b.way) {
      const w = b.way, late = (st.way ? st.at : w.l) - b.s, ahead = along(w, b.s), pace = speed(b.stop), fx = Math.sin(ahead.yaw), fz = Math.cos(ahead.yaw), dx = P.x - a.x, dz = P.z - a.z, d = Math.hypot(dx, dz), blocked = G.player.mode === 'foot' && d < 1.25 && dx * fx + dz * fz > .2 * d;
      b.v += ((blocked ? 0 : pace * clamp(1 + late * .06, .8, 1.45)) - b.v) * damp(5, dt); b.s = Math.min(w.l, b.s + b.v * dt); const q = along(w, b.s), side = .45 * clamp(Math.min(b.s, w.l - b.s) / 3, 0, 1); // they keep to the right, except at a door
      x = q.x - Math.cos(q.yaw) * side; z = q.z + Math.sin(q.yaw) * side; yaw = q.yaw; anim = b.v < .15 ? 'Idle_Loop' : b.stop[5] ? 'Jog_Fwd_Loop' : 'Walk_Loop'; rate = anim === 'Idle_Loop' ? 1 : b.v / (b.stop[5] ? 3.3 : 1.35);
      if (n) n.spot = { x, y: y0, z, yaw, kind: 'walk', path: [[n.x, n.z]] }; // a path that ends underfoot: the crowd leaves their feet, and their heading, to us
    } else {
      b.way = undefined; b.v = 0; [x, z] = spotOf(p, b.stop); yaw = faceOf(p, b.stop); anim = CLIP[b.stop[3]]; if (n?.spot?.kind === 'walk') n.spot = undefined;
      if (b.stop[3] === 'sit') { if (n && !b.tried) this.settle(b, x, z); if (b.seat) { x = b.seat.x; z = b.seat.z; yaw = b.seat.yaw; if (n) n.spot = b.seat; } else { x += Math.sin(yaw) * .9; z += Math.cos(yaw) * .9; anim = 'Idle_Loop'; } }
    }
    const near = Math.hypot(x - P.x, z - P.z) < 45, y = b.seat ? b.seat.y : (near ? floorAt(x, y0, z) : null) ?? G.world.T.at(x, z); a.anim = anim; a.sit = !!b.seat;
    if (!n) { a.x = x; a.z = z; a.y = y; a.yaw = yaw; return; }
    const dx = x - n.x, dz = z - n.z, gap = Math.hypot(dx, dz), most = b.seat && gap < 2 ? gap : 3.4 * dt, k = gap > 14 || gap <= most ? 1 : most / gap; n.x += dx * k; n.z += dz * k; n.y = Math.abs(y - n.y) > 1.6 || b.seat ? y : n.y + (y - n.y) * damp(13, dt); a.x = n.x; a.z = n.z; a.y = n.y;
    const alone = b.way || b.seat || Math.hypot(P.x - n.x, P.z - n.z) > 3.4; if (alone) n.yaw += angDiff(n.yaw, yaw) * damp(b.way ? 7 : 4, dt); a.yaw = n.yaw; n.p.play(anim, .28, rate);
    this.hail(b);
  }
  /** Takes the bench, if nobody sits on it. */
  private settle(b: Body, x: number, z: number) {
    b.tried = true; const s = G.crowd.seatNear(x, z, 1.3); if (!s) return; const k = s.x.toFixed(1) + s.z.toFixed(1), P = G.player; if (G.crowd.mass.seatsUsed.has(k) || !G.others.free(s.x, s.z) || P.mode === 'sit' && Math.hypot(P.p.x - s.x, P.p.z - s.z) < .6) return;
    G.crowd.mass.seatsUsed.add(k); b.key = k; b.seat = s;
  }
  /** Somebody who knows the player says hello as they pass, now and then. */
  private hail(b: Body) { const n = b.a.n!; if (level(b.p) < 2 || G.t - b.called < 240 || n.dist > 9 || G.game.scene || G.veh.cur || Math.hypot(G.player.p.x - n.x, G.player.p.z - n.z) > 5) return; b.called = G.t; G.crowd.bark(n, greet(b.p)); if (!b.seat && !b.way) n.p.once('Emote_Wave', undefined, 1); }

  update(dt: number) {
    if (REGION.id !== 'pa' || !G.playing || !G.crowd.ready) return; if ((this.t -= dt) < 0) { this.t = .3; this.room = 1; this.choose(); } for (const b of this.out.values()) this.move(b, dt);
  }
  prompts(L: Prompt[]) {
    if (G.player.mode !== 'foot' || G.veh.cur || this.busy) return; const P = G.player.p; let best: Body | undefined, bd = 2.5;
    for (const b of this.out.values()) { const n = b.a.n; if (!n || G.rag.has(n) || n.act !== 'spot') continue; const d = Math.hypot(n.x - P.x, n.z - P.z); if (d < bd && Math.abs(n.y - P.y) < 1.6) { bd = d; best = b; } }
    if (best) { const b = best; L.push({ label: met(b.p) ? `Talk to ${b.p.n.split(' ')[0]}` : 'Say hello', go: () => void this.chat(b), d: -4 }); }
  }
  private async chat(b: Body) {
    const n = b.a.n; if (!n || this.busy || G.game.scene) return; this.busy = b.p.id; G.game.scene = true; const P = G.player, sat = !!b.seat, pose = n.p.cur; P.face(n.x, n.z); if (!sat) n.yaw = Math.atan2(P.p.x - n.x, P.p.z - n.z); n.p.play(sat ? 'Sitting_Talking_Loop' : 'Idle_Talking_Loop', .25); b.called = G.t;
    try { await talk(b.p); } finally { G.game.scene = false; this.busy = null; n.p.play(pose || 'Idle_Loop', .25); void G.game.save(); }
  }
}
export const locals = new Locals();
