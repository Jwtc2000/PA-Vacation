/** Town Roleplay servers (server/modes.js): jobs players hold in town. The taxi, the tow truck and the PAPD officer, who catches players the server saw speeding. For the first two: a driver goes on duty in the Gigs app, a passenger calls from the car service app (from a car, for a tow), and the server (server/duty.js)
 *  keeps the calls, the way driven and the fare. This file shows it: the list, the marks, whoever waits at the curb, the passenger's place in the car, and the car on the truck. On other servers, and alone, none of it is there. */
import * as THREE from 'three';
import type { Socket } from 'socket.io-client';
import { FITS, JOBS, PATROL, price, SHORT, STREETS, TRUCK, type DutyView, type Fare, type JobId } from '../../../server/fares.js';
import { G } from '../../core/ctx';
import { CG, grp } from '../../world/world';
import { STOPS, type Prompt } from '../../game/game';
import { usd } from '../../game/econ';
import { h, miles } from '../../ui/dom';
import { CARS, PAINT, PARKED } from '../../vehicles/models';
import { someone, work } from './work';
import { together } from './together';
import type { Mark, Thing } from './town';

/** Height of the truck's bed, and where on it the front of a car goes (metres ahead of the truck's middle). */
const BED = .98, FRONT = 1.1, MINE = 'duty:tow', NAME: Record<JobId, string> = { taxi: 'Taxi', tow: 'Tow', police: 'PAPD' }, /** What each job drives, where it is lent one. */ LENT: Partial<Record<JobId, string>> = { tow: TRUCK, police: PATROL };
const JOB: Record<JobId, { n: string; t: string; go: string }> = { taxi: { n: 'Taxi driver', t: 'Drive players and people from town', go: 'Get in any car.' }, tow: { n: 'Tow driver', t: 'Move cars for players and people from town', go: 'Your truck is on the street beside you.' }, police: { n: 'PAPD officer', t: 'Catch players who speed, and answer calls from town', go: 'Your patrol car is on the street beside you.' } };
type Answer = { ok: boolean; err?: string; id?: number; view?: DutyView };
type Li = (icon: null, t: string, sub: string, act?: [string, () => void]) => HTMLElement;
const WHY: Record<string, string> = { none: 'Nobody is on duty for that right now.', full: 'Every spot is taken. Try again later.', busy: 'Finish what you are doing first.', gone: 'Too late, that one has gone.', slow: 'Wait a few seconds and try again.', near: 'That is close enough to walk.', where: 'No driver can get there. Pick another place.', foot: 'Call on foot for a taxi, or from a car for a tow.', car: 'Get in a car first.', truck: 'Get in your tow truck first.', patrol: 'Get in your patrol car first.', far: 'Wait beside them until they have stopped.', moving: 'Wait until they slow down.', off: 'The server did not answer.' };
/** The number a passenger sends as their vehicle: inside a car, so not drawn. Buses have 0 to 250 (rider.ts), a car's roof 255 (src/game/pizza.ts). */
export const INSIDE = 254;
const EMPTY: DutyView = { job: '', n: { taxi: 0, tow: 0, police: 0 }, rides: [], up: [], wanted: [], chase: 0, tix: [] }, V3 = THREE.Vector3, gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

class Cab implements Thing {
  s = EMPTY; /** In somebody's car: whose, and since when it cannot be found. */ inside: { by: string; lost: number } | null = null; private sock?: Socket; private seat = ''; private box?: HTMLElement; private seen = ''; private speed = 0; private pin: Fare['to'] | null = null; private told = new Set<number>(); private folk = 0; private left: { x: number; z: number } | null = null; private want = 4.2; private fined = new Set<string>(); /** The player's own car is on a truck: whose. */ up: { by: string; lost: number } | null = null; /** The broken-down car of somebody from town. */ private wreck: { g: THREE.Object3D; free: () => void; type: string; on: boolean } | null = null;
  /** On a server that has this. */
  get on() { return !!G.net?.on && !G.net.lost && G.net.mode === 'roleplay'; }
  /** The ride the player is in, waits for or drives, and the last one for a moment after it. */
  get mine(): Fare | undefined { const L = this.s.rides.filter(r => r.who === G.net.pid || r.by === G.net.pid); return L.find(r => r.phase !== 'over') ?? L.at(-1); }
  get driving() { const r = this.mine; return r && r.by === G.net.pid && r.phase !== 'over' ? r : undefined; }
  private name(r: Fare, pid = r.who) { return pid ? G.net.members.get(pid)?.name ?? 'Someone' : 'Someone from town'; }
  private ask(d: Record<string, unknown>): Promise<Answer> { return new Promise(ok => { if (!this.on || !G.net.sock) return ok({ ok: false, err: 'off' }); G.net.sock.timeout(6000).emit('duty', d, (e: unknown, r: Answer) => ok(e ? { ok: false, err: 'off' } : r)); }); }
  async tell(d: Record<string, unknown>) { const r = await this.ask(d); if (!r.ok) G.ui.toast(WHY[r.err ?? ''] ?? 'That did not work. Try again.', 'warn'); return r.ok; }

  init() { this.box = h('div', 'race sh cab'); this.box.style.cssText = 'display:none;padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55)'; document.getElementById('ui')!.append(this.box); }
  async start(job: JobId) { if (work.run || together.busy) { G.ui.toast(WHY.busy, 'warn'); return; } if (!await this.tell({ op: 'start', job })) return; const lent = LENT[job]; if (lent) this.truck(lent); G.ui.banner(JOB[job].n, `You are on duty. ${(lent ? G.veh.cur?.type === lent : G.veh.cur?.kind === 'car') ? '' : JOB[job].go + ' '}${job === 'police' ? 'Keep close to a speeder for a few seconds to write the ticket.' : 'Calls show up here and in the Gigs app.'}`, true); }
  /** Parks the job's tow truck or patrol car on the nearest street. It is lent for the job, so taking it is no crime, and it goes when the job does. */
  private truck(type: string) { if (G.veh.cur?.type === type) return; this.sweep(); const p = G.player.p, g = G.game.gps, [x, z] = g.snap(p.x, p.z), [a, b] = g.snap(x + 14, z + 14), yaw = Math.atan2(a - x, b - z) || 0, y = G.world.T.at(x, z), side = G.phys.castRay(new G.R.Ray({ x, y: y + 1, z }, { x: -Math.cos(yaw), y: 0, z: Math.sin(yaw) }), 5, true, undefined, grp(CG.CHAR, CG.BUILD | CG.PROP)) ? 0 : 3, px = x - Math.cos(yaw) * side, pz = z + Math.sin(yaw) * side; /* at the right-hand side, out of the lane, unless a wall is there */ G.veh.park(type, 0, px, G.world.T.at(px, pz), pz, yaw, MINE); if (gap(p, { x, z }) > 25) G.game.mark(x, z, type === TRUCK ? 'your truck' : 'your patrol car'); }
  private sweep() { if (G.veh.cur && G.veh.owned === MINE) G.veh.leave(true); G.veh.unpark(MINE); }
  async call(to: { x: number; z: number; n: string }) {
    const p = G.player.p, d = gap(p, to); if (d < SHORT) { G.ui.toast(WHY.near, 'note'); return; } const tow = G.veh.cur?.kind === 'car', c = G.veh.cur && CARS[G.veh.cur.type]; if (tow && (c!.len > FITS || G.veh.cur!.type === TRUCK)) { G.ui.toast(`A ${c!.name} does not fit on a tow truck.`, 'warn'); return; }
    if (await G.ui.choose(`${tow ? 'Tow' : 'Taxi'} to ${to.n}, about ${usd(price(d * STREETS, tow ? 'tow' : 'taxi'))}`, [tow ? 'Call a tow truck' : 'Call a taxi', 'Not now']) !== 0) return; if (await this.tell({ op: 'call', x: to.x, z: to.z })) G.ui.toast(tow ? 'Your call is out. Stay in your car.' : 'Your call is out. Stay near the street.', 'note', tow ? 'Tow' : 'Taxi');
  }

  private hear(v: DutyView) {
    const was = this.mine, me = G.net.pid; for (const q of v.rides) for (const e of [q.from, q.to]) e.n = STOPS.find(p => gap(p, e) < 25)?.n ?? e.n; const old = this.s; this.s = v; const r = this.mine; this.law(old, v);
    for (const q of v.rides) if (q.phase === 'wait' && q.who !== me && !this.told.has(q.id)) { this.told.add(q.id); G.snd.ui('found'); G.ui.soc.say(null, `${this.name(q)} ${q.job === 'tow' ? 'needs a tow' : 'wants a taxi'} to ${q.to.n}.`, { t: 'Take it', go: () => void this.tell({ op: 'take', id: q.id }), on: () => this.s.rides.some(o => o.id === q.id && o.phase === 'wait') }); }
    if (r?.id === was?.id && r?.phase === was?.phase && r?.by === was?.by) { if (r && r.phase === 'come' && r.by === me && gap(r.from, this.pin ?? r.from) > 20) this.mark(r.from); return; }
    if (!r || r.phase === 'over') this.unmark(); this.speed = 0; const T = NAME[(r ?? was)?.job ?? 'taxi']; if (!r) { this.stand(null); this.junk(); if (was?.who === me && was.phase === 'wait') G.ui.toast('Nobody took your call.', 'note', T); if (was?.by === me && was.phase === 'come') G.ui.toast('That one was called off.', 'note', T); return; }
    if (r.phase === 'over') { this.end(r); return; }
    if (r.by === me) { if (r.phase === 'come') { this.mark(r.from); if (r.wait) { this.stand(r); if (r.job === 'tow') this.broken(r); } G.ui.toast(r.job === 'tow' ? `Stop beside ${r.who ? `${this.name(r)}'s car` : 'the broken-down car'}: ${r.from.n}.` : r.job === 'police' ? `A call from town: ${r.from.n}. Go and see.` : `Pick up ${r.who ? this.name(r) : 'your passenger'}: ${r.from.n}.`, 'note', T); } else { this.mark(r.to); this.stand(null); if (this.wreck) this.wreck.on = true; if (r.job === 'tow') G.snd.hero('creak'); G.ui.banner(T, r.job === 'tow' ? `The car is on. Take it to ${r.to.n}.` : `${this.name(r)} is going to ${r.to.n}.`); } }
    else if (r.phase === 'come') { G.snd.ui('found'); G.ui.toast(`${this.name(r, r.by)} is on the way.`, 'note', T); } else if (r.phase === 'wait' && was?.id === r.id) G.ui.toast('Your driver had to stop. Looking for another.', 'note', T); else if (r.phase === 'ride') { if (r.job === 'tow') this.load(r); else this.enter(r); }
  }
  private end(r: Fare) {
    const w = r.res!, mine = r.by === G.net.pid, T = NAME[r.job]; if (!mine) { this.leave(); this.unload(); G.ui.toast(w.fare ? `${w.done ? `You are at ${r.to.n}.` : 'The ride ended early.'} You paid ${usd(w.paid)}${w.paid < w.fare ? ', and the town paid the rest' : ''}.` : 'The ride is over. No charge.', 'note', T); return; }
    if (r.off && w.done) { this.stand(r); this.left = r.to; } else this.stand(null); this.setDown(); G.ui.banner(w.done ? r.job === 'tow' ? 'Delivered' : r.job === 'police' ? 'Call answered' : 'Dropped off' : 'Ride ended early', w.got ? `${usd(w.got)}${w.tip && w.got >= w.fare + w.tip ? `, with a ${usd(w.tip)} tip` : ''}` : w.fare ? 'No pay for that one.' : 'Too short to charge for.', true);
  }
  /** Speeding and tickets: what changed between two states from the server. */
  private law(old: DutyView, v: DutyView) {
    const me = G.net.pid, who = (p: string) => G.net.members.get(p)?.name ?? 'Someone';
    for (const f of v.tix) { const k = f.who + f.at; if (this.fined.has(k)) continue; this.fined.add(k); if (f.who === me) { G.snd.ui(f.paid ? 'fail' : 'click'); G.ui.banner(f.paid ? 'Speeding ticket' : 'A warning', f.paid ? `${who(f.by)} of the PAPD caught you. You paid ${usd(f.paid)}.` : `${who(f.by)} of the PAPD caught you. Slow down in town.`, true); } else G.ui.banner('Ticket written', `${who(f.who)}${f.paid ? ` paid ${usd(f.paid)}` : ' got a warning'}.${f.got ? ` You earned ${usd(f.got)}.` : ''}`, true); }
    if (v.chase && !old.chase) { G.snd.ui('fail'); G.ui.toast('The PAPD saw you speeding. Keep away from them for a minute, or let them catch up and take the ticket.', 'warn', 'PAPD'); } else if (old.chase && !v.chase && !v.tix.some(f => f.who === me) && this.on) G.ui.toast('They have given up on you.', 'note', 'PAPD');
    for (const p of v.wanted) if (!old.wanted.includes(p)) { G.snd.ui('found'); G.ui.toast(`${who(p)} is speeding. Keep close to them for a few seconds.`, 'warn', 'PAPD'); }
  }
  private mark(s: Fare['to']) { this.unmark(); this.pin = s; G.game.mark(s.x, s.z, s.n); }
  private unmark() { const s = this.pin; this.pin = null; if (s && G.s.waypoint && gap(G.s.waypoint, s) < 1) { G.s.waypoint = null; G.game.reroute(); } }
  /** Somebody from town at the curb: before the ride, or where they got out. null: nobody. */
  private stand(r: Fare | null) { if (this.folk) G.crowd.removeActor('cabfare' + this.folk); this.left = null; this.folk = 0; if (!r) return; const s = r.phase === 'over' ? r.to : r.from, [x, z] = (r.phase === 'over' ? r.off : r.wait)!; this.folk = r.id; G.crowd.setActor({ id: 'cabfare' + r.id, name: 'Passenger', look: someone(), x, z, yaw: Math.atan2(s.x - x, s.z - z), anim: 'Idle_Loop' }); }

  // ---------------- a car on the truck
  /** The truck of a driver, as drawn here: the player's own, or somebody else's. */
  private bed(by: string) { const g = by === G.net.pid ? G.veh.cur?.type === TRUCK ? G.veh.cur.group : null : G.others.map.get(by)?.car; return !g ? null : 'g' in g ? g.type === TRUCK ? g.g : null : g; }
  /** Puts g, a car of this type, on the bed. */
  private lay(g: THREE.Object3D, type: string, t: THREE.Object3D) { g.rotation.copy(t.rotation); g.position.set(0, BED, FRONT - (CARS[type]?.len ?? 4.6) / 2).applyEuler(t.rotation).add(t.position); }
  /** The place on the street behind a truck for a car this long. */
  private behind(t: THREE.Object3D, type: string) { const y = t.rotation.y, d = (CARS[TRUCK].len + CARS[type].len) / 2 + .8, x = t.position.x - Math.sin(y) * d, z = t.position.z - Math.cos(y) * d; return { x, y: G.player.floor(x, t.position.y + 2, z, 6), z, yaw: y }; }
  private load(r: Fare) { if (this.up || G.veh.cur?.kind !== 'car') return; this.up = { by: r.by, lost: 0 }; G.veh.cur.speed = 0; G.player.speed = 0; G.player.col.setEnabled(false); G.snd.hero('creak'); G.ui.toast(`Your car is on the truck. To ${r.to.n}.`, 'note', 'Tow'); }
  private unload() { const u = this.up, r = G.veh.cur; if (!u) return; this.up = null; G.player.col.setEnabled(true); if (r?.kind !== 'car') return; const t = this.bed(u.by), P = G.player, s = t ? this.behind(t, r.type) : { x: P.p.x, y: P.floor(P.p.x, P.p.y + 1, P.p.z, 8), z: P.p.z, yaw: r.yaw }; P.teleport(s.x, s.y, s.z, s.yaw); r.yaw = s.yaw; r.speed = 0; r.pos.copy(P.p); G.veh.dr.start(r); }
  /** The ride key while on the truck: takes the car off instead of getting out of it. */
  held() { if (!this.up) return false; void this.tell({ op: 'quit' }); return true; }
  private broken(r: Fare) { this.junk(); const L = PARKED.filter(t => CARS[t] && CARS[t].len < FITS), type = L[Math.floor(Math.random() * L.length)], [x, z] = r.wait!, d = gap(r.from, { x, z }) || 1, k = Math.min(1, 2.4 / d), a = r.from.x + (x - r.from.x) * k, b = r.from.z + (z - r.from.z) * k, w = G.veh.spare(type, CARS[type].paint ? PAINT[Math.floor(Math.random() * PAINT.length)] : '#ffffff'); w.g.position.set(a, G.world.T.at(a, b), b); w.g.rotation.y = Math.atan2(x - r.from.x, z - r.from.z) + Math.PI / 2; G.scene.add(w.g); this.wreck = { ...w, type, on: false }; }
  private setDown() { const w = this.wreck, t = w?.on && this.bed(G.net.pid); if (!w) return; if (!t) { this.junk(); return; } w.on = false; const s = this.behind(t, w.type); w.g.position.set(s.x, s.y, s.z); w.g.rotation.set(0, s.yaw, 0); this.left ??= { x: s.x, z: s.z }; }
  private junk() { this.wreck?.free(); this.wreck = null; }
  /** Every car on a truck, once all of them have been placed for this frame. Others' cars are drawn on the truck as it is here: by their own packets they would trail behind it. */
  private trucks(dt: number) {
    for (const [who, by] of this.s.up) { const t = who !== G.net.pid && this.bed(by), c = t && G.others.map.get(who)?.car; if (t && c) this.lay(c.g, c.type, t); }
    if (this.wreck?.on) { const t = this.bed(G.net.pid); if (t) this.lay(this.wreck.g, this.wreck.type, t); }
    const u = this.up, r = G.veh.cur, P = G.player; if (!u) return; if (r?.kind !== 'car') { this.unload(); void this.ask({ op: 'quit' }); return; } const t = this.bed(u.by); if (!t) { if ((u.lost += dt) > 6) { this.unload(); void this.ask({ op: 'quit' }); } return; }
    u.lost = 0; this.lay(r.group, r.type, t); const p = r.group.position; r.pos.copy(p); r.yaw = t.rotation.y; r.speed = 0; P.carry(p.x, p.y, p.z); P.yaw = r.yaw; P.ground = true;
  }

  // ---------------- the passenger
  /** The car they ride in, as drawn here. */
  private car() { const o = this.inside && G.others.map.get(this.inside.by), c = o?.car; return c && CARS[c.type] ? { g: c.g, w: CARS[c.type].w } : null; }
  private enter(r: Fare) { const P = G.player; if (this.inside) return; if (P.mode === 'sit') P.stand(); if (G.carry.busy) G.carry.drop(false); this.inside = { by: r.by, lost: 0 }; P.mode = 'busy'; P.v.set(0, 0, 0); P.speed = 0; P.ground = true; P.col.setEnabled(false); this.want = P.want; P.want = 6.4; P.first = false; P.person.root.visible = false; G.snd.ui('click'); G.ui.toast(`To ${r.to.n}. Sit back.`, 'note', 'Taxi'); }
  private leave() {
    if (!this.inside) return; const P = G.player, c = this.car(); this.inside = null; P.person.root.visible = true; P.want = this.want; if (P.mode !== 'busy') return; P.mode = 'foot'; P.col.setEnabled(true);
    let x = P.p.x, z = P.p.z, y = P.p.y, yaw = P.yaw; if (c) { yaw = c.g.rotation.y; const at = new V3(-c.w / 2 - .9, 0, 0).applyEuler(c.g.rotation).add(c.g.position); x = at.x; y = at.y; z = at.z; } P.teleport(x, P.floor(x, y + 1.5, z, 6), z, yaw); P.person.play('Idle_Loop', .2);
  }
  /** Keeps the passenger in the car, once every car has been placed for this frame (main.ts). */
  late(dt: number) {
    this.trucks(dt);
    const o = this.inside; if (!o) return; const P = G.player; P.person.root.visible = false; if (P.mode !== 'busy') { this.leave(); void this.ask({ op: 'quit' }); return; } const c = this.car(); if (!c) { if ((o.lost += dt) > 6) { this.leave(); void this.ask({ op: 'quit' }); } return; } o.lost = 0; const p = c.g.position; P.carry(p.x, p.y, p.z); P.yaw = c.g.rotation.y; P.ground = true;
  }
  /** For this player's packet (src/net/others.ts). */
  wire() { return this.inside ? { car: INSIDE, paint: INSIDE } : null; }
  /** In a car there is only one thing to do. True then: nothing else is offered (src/game/game.ts). */
  aboard(L: Prompt[]) { if (!this.inside) return false; L.push({ label: 'Get out here', go: () => void this.tell({ op: 'quit' }), d: 0 }); return true; }
  prompts(L: Prompt[]) {
    const r = this.on ? this.mine : undefined; if (r?.phase !== 'come' || r.who !== G.net.pid) return; const tow = r.job === 'tow', c = G.veh.cur; if (tow ? c?.kind !== 'car' || Math.abs(c.speed) > 1 : G.player.mode !== 'foot' || c) return; const o = G.others.map.get(r.by); if (o?.car && (!tow || o.car.type === TRUCK) && gap(o, G.player.p) < JOBS[r.job].hop - 1.5 && o.sp < 1) L.push({ label: tow ? 'Load my car' : `Get in with ${this.name(r, r.by)}`, go: () => void this.tell({ op: 'hop' }), d: -4 });
  }
  marks(): Mark[] { return this.on ? [...this.s.rides.filter(r => r.phase === 'wait' && r.who !== G.net.pid).map(r => ({ x: r.from.x, z: r.from.z, n: `${NAME[r.job]} call: ${this.name(r)}`, c: '#ffd34d' })), ...this.s.wanted.flatMap(p => { const o = G.others.map.get(p); return o ? [{ x: o.x, z: o.z, n: `Speeding: ${G.net.members.get(p)?.name ?? 'Someone'}`, c: '#e5484d' }] : []; })] : []; }

  update() {
    const s = G.net?.sock; if (s && s !== this.sock) { this.sock = s; s.on('duty', (v: DutyView) => { if (this.on) this.hear(v); }); }
    const seat = this.on ? G.net.code + G.net.pid + (s?.id ?? '') : G.net?.on ? this.seat : ''; if (seat !== this.seat) { this.seat = seat; if (!seat) { this.leave(); this.unload(); this.unmark(); this.stand(null); this.junk(); if (LENT[this.s.job as JobId]) this.sweep(); this.told.clear(); this.fined.clear(); this.s = EMPTY; } else void this.ask({ op: 'state' }).then(r => { if (r.ok && r.view) { if (!LENT[r.view.job as JobId]) G.veh.unpark(MINE); /* from an earlier visit */ this.hear(r.view); } }); }
    if (this.left && gap(this.left, G.player.p) > 70) { this.stand(null); if (!this.wreck?.on && this.mine?.phase !== 'come') this.junk(); } const r = this.driving, c = G.veh.cur, v = c ? Math.abs(c.speed) : 0; if (r?.phase === 'ride') { if (this.speed - v > 3) { void this.ask({ op: 'bump' }); G.ui.toast('That was a hard bump. There goes some of the tip.', 'warn', NAME[r.job]); } } this.speed = v; this.hud();
  }
  private hud() {
    const r = this.on ? this.mine : undefined, me = G.net?.pid, L = !this.on ? null : r && r.phase !== 'over' ? r.by === me ? [r.phase !== 'come' ? 'Drop off' : r.job === 'police' ? 'Call from town' : 'Pick up', r.phase === 'come' ? r.from.n : r.to.n, `${miles(gap(r.phase === 'come' ? r.from : r.to, G.player.p))} · about ${usd(r.est)}`] : r.phase === 'ride' ? [NAME[r.job], r.to.n, `${miles(gap(r.to, G.player.p))} to go`] : [NAME[r.job], r.phase === 'come' ? `${this.name(r, r.by)} is coming` : 'Waiting for a driver', `To ${r.to.n}, about ${usd(r.est)}`] : this.s.chase ? ['PAPD', 'They are after you', `${Math.max(0, Math.ceil((this.s.chase - G.net.now()) / 1000))} s to get away`] : this.s.job === 'police' ? ['On duty', JOB.police.n, this.s.wanted.length ? `${this.s.wanted.length} speeding now. See the map` : 'Nobody is speeding. The Gigs app has calls from town'] : this.s.job ? ['On duty', JOB[this.s.job].n, this.s.rides.some(q => q.phase === 'wait') ? 'Someone is calling. See the Gigs app' : 'No calls. The Gigs app has fares from town'] : null, k = L?.join('|') ?? '';
    if (k === this.seen) return; this.seen = k; this.box!.style.display = L ? '' : 'none'; this.box!.classList.toggle('ride', !!r && r.phase !== 'over' || !!this.s.chase); /* a ride goes before other goals in this corner, waiting for one does not (theme.css) */ if (L) this.box!.replaceChildren(h('small', '', L[0]), h('b', '', L[1]), h('small', '', L[2]));
  }

  // ---------------- the phone
  /** At the top of the Gigs app. */
  rows(li: Li, close: () => void): HTMLElement[] {
    if (!this.on) return []; const s = this.s, r = this.mine, go = (d: Record<string, unknown>) => () => { close(); void this.tell(d); }; if (!s.job) return r && r.phase !== 'over' ? [] : (Object.keys(JOBS) as JobId[]).map(j => li(null, `Town job: ${JOB[j].n}`, `${JOB[j].t}. ${s.n[j]} of ${JOBS[j].most} on duty`, ['Start', () => { close(); void this.start(j); }]));
    const job = s.job, tow = job === 'tow', law = job === 'police', lent = LENT[job];
    const D = this.driving, L: HTMLElement[] = D ? [li(null, law ? `Now: a call at ${D.from.n}` : `Now: ${this.name(D)} to ${D.to.n}`, law ? 'Drive there and stop' : D.phase === 'come' ? `Waiting at ${D.from.n}` : `About ${usd(D.est)}`, [D.phase === 'come' ? 'Drop' : 'End ride', go({ op: 'quit' })])] : [...s.wanted.map(p => { const o = G.others.map.get(p); return li(null, `Speeding: ${G.net.members.get(p)?.name ?? 'Someone'}`, o ? `${miles(gap(o, G.player.p))} away. Keep close for a few seconds` : 'Out of sight'); }), ...s.rides.filter(q => q.phase === 'wait').map(q => li(null, `${this.name(q)} to ${q.to.n}`, `${miles(gap(q.from, G.player.p))} away. About ${usd(q.est)}`, ['Take', go({ op: 'take', id: q.id })])), li(null, law ? 'A call from town' : tow ? 'A broken-down car' : 'Someone from town', law ? 'Somebody nearby asked for an officer' : tow ? 'Somebody nearby is stuck, when no player is calling' : 'A fare nearby, when no player is calling', ['Find', go({ op: 'town' })])];
    return [...L, ...lent && !D && G.veh.cur?.type !== lent ? [li(null, tow ? 'Your tow truck' : 'Your patrol car', 'Bring it to the street beside you', ['Bring', () => { close(); this.truck(lent); }])] : [], li(null, `You are on duty: ${JOB[job].n}`, `${s.n[job]} of ${JOBS[job].most} on duty`, ['Off duty', () => { close(); void this.tell({ op: 'stop' }).then(ok => { if (!ok) return; if (lent) this.sweep(); this.junk(); this.stand(null); G.ui.toast('You are off duty.', 'note'); }); }])];
  }
  /** The car service app while taxis are on duty. False: nobody is, and the app is as it always was. */
  app(b: HTMLElement, list: (rows: HTMLElement[]) => void, li: Li, close: () => void) {
    if (!this.on) return false; const r = this.mine; if (r && r.phase !== 'over' && r.who === G.net.pid) { list([li(null, r.phase === 'ride' ? `On the way to ${r.to.n}` : r.phase === 'come' ? `${this.name(r, r.by)} is coming` : 'Waiting for a driver', `To ${r.to.n}, about ${usd(r.est)}`, [r.phase === 'ride' ? 'Get out' : 'Cancel', () => { close(); void this.tell({ op: 'quit' }); }])]); return true; }
    const j: JobId = G.veh.cur?.kind === 'car' ? 'tow' : 'taxi', n = this.s.n[j]; if (!n || this.s.job) return false; const p = G.player.p, w = G.s.waypoint; b.append(h('p', 'pt', j === 'tow' ? `${n} tow ${n > 1 ? 'trucks' : 'truck'} on duty, driven by players. Pick where your car should go.` : `${n} ${n > 1 ? 'taxis' : 'taxi'} on duty, driven by players. Pick where to go.`)); list([...w ? [w.n === 'your pin' ? { ...w, n: 'Your pin' } : w] : [], ...STOPS].filter(q => gap(q, p) > SHORT).map(q => li(null, q.n, `${miles(gap(q, p))}, about ${usd(price(gap(q, p) * STREETS, j))}`, ['Call', () => { close(); void this.call(q); }]))); return true;
  }
}
export const cab = new Cab();
