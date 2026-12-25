/** Town Roleplay servers (server/modes.js): jobs players hold in town. The taxi: a driver goes on duty in the Gigs app, a passenger calls from the car service app, and the server (server/duty.js) keeps the calls, the
 *  way driven and the fare. This file shows it: the list, the marks, whoever waits at the curb, and the passenger's place in the car. On other servers, and alone, none of it is there. */
import * as THREE from 'three';
import type { Socket } from 'socket.io-client';
import { HOP, JOBS, price, SHORT, STREETS, type DutyView, type Fare } from '../../../server/fares.js';
import { G } from '../../core/ctx';
import { STOPS, type Prompt } from '../../game/game';
import { usd } from '../../game/econ';
import { h, miles } from '../../ui/dom';
import { CARS } from '../../vehicles/models';
import { someone, work } from './work';
import { together } from './together';
import type { Mark, Thing } from './town';

type Answer = { ok: boolean; err?: string; id?: number; view?: DutyView };
type Li = (icon: null, t: string, sub: string, act?: [string, () => void]) => HTMLElement;
const WHY: Record<string, string> = { none: 'No taxi is on duty right now.', full: 'Every taxi spot is taken. Try again later.', busy: 'Finish what you are doing first.', gone: 'Too late, that one has gone.', slow: 'Wait a few seconds and try again.', near: 'That is close enough to walk.', where: 'A taxi cannot get there. Pick another place.', foot: 'Get off your wheels first.', car: 'Get in a car first.', far: 'Stand beside the car once it has stopped.', moving: 'Wait until the car slows down.', off: 'The server did not answer.' };
/** The number a passenger sends as their vehicle: inside a car, so not drawn. Buses have 0 to 250 (rider.ts), a car's roof 255 (src/game/pizza.ts). */
export const INSIDE = 254;
const EMPTY: DutyView = { job: '', n: { taxi: 0 }, rides: [] }, V3 = THREE.Vector3, gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

class Cab implements Thing {
  s = EMPTY; /** In somebody's car: whose, and since when it cannot be found. */ inside: { by: string; lost: number } | null = null; private sock?: Socket; private seat = ''; private box?: HTMLElement; private seen = ''; private speed = 0; private pin: Fare['to'] | null = null; private told = new Set<number>(); private folk = 0; private left: { x: number; z: number } | null = null; private want = 4.2;
  /** On a server that has this. */
  get on() { return !!G.net?.on && !G.net.lost && G.net.mode === 'roleplay'; }
  /** The ride the player is in, waits for or drives, and the last one for a moment after it. */
  get mine(): Fare | undefined { const L = this.s.rides.filter(r => r.who === G.net.pid || r.by === G.net.pid); return L.find(r => r.phase !== 'over') ?? L.at(-1); }
  get driving() { const r = this.mine; return r && r.by === G.net.pid && r.phase !== 'over' ? r : undefined; }
  private name(r: Fare, pid = r.who) { return pid ? G.net.members.get(pid)?.name ?? 'Someone' : 'Someone from town'; }
  private ask(d: Record<string, unknown>): Promise<Answer> { return new Promise(ok => { if (!this.on || !G.net.sock) return ok({ ok: false, err: 'off' }); G.net.sock.timeout(6000).emit('duty', d, (e: unknown, r: Answer) => ok(e ? { ok: false, err: 'off' } : r)); }); }
  async tell(d: Record<string, unknown>) { const r = await this.ask(d); if (!r.ok) G.ui.toast(WHY[r.err ?? ''] ?? 'That did not work. Try again.', 'warn'); return r.ok; }

  init() { this.box = h('div', 'race sh cab'); this.box.style.cssText = 'display:none;padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55)'; document.getElementById('ui')!.append(this.box); }
  async start() { if (work.run || together.busy) { G.ui.toast(WHY.busy, 'warn'); return; } if (await this.tell({ op: 'start', job: 'taxi' })) G.ui.banner('Taxi driver', G.veh.cur?.kind === 'car' ? 'You are on duty. Calls show up here and in the Gigs app.' : 'You are on duty. Get in any car. Calls show up here and in the Gigs app.', true); }
  async call(to: { x: number; z: number; n: string }) {
    const p = G.player.p, d = gap(p, to); if (d < SHORT) { G.ui.toast(WHY.near, 'note'); return; } if (await G.ui.choose(`Taxi to ${to.n}, about ${usd(price(d * STREETS))}`, ['Call a taxi', 'Not now']) !== 0) return; if (await this.tell({ op: 'call', x: to.x, z: to.z })) G.ui.toast('Your call is out. Stay near the street.', 'note', 'Taxi');
  }

  private hear(v: DutyView) {
    const was = this.mine, me = G.net.pid; for (const q of v.rides) for (const e of [q.from, q.to]) e.n = STOPS.find(p => gap(p, e) < 25)?.n ?? e.n; this.s = v; const r = this.mine;
    for (const q of v.rides) if (q.phase === 'wait' && q.who !== me && !this.told.has(q.id)) { this.told.add(q.id); G.snd.ui('found'); G.ui.soc.say(null, `${this.name(q)} wants a taxi to ${q.to.n}.`, { t: 'Take it', go: () => void this.tell({ op: 'take', id: q.id }), on: () => this.s.rides.some(o => o.id === q.id && o.phase === 'wait') }); }
    if (r?.id === was?.id && r?.phase === was?.phase && r?.by === was?.by) { if (r && r.phase === 'come' && r.by === me && gap(r.from, this.pin ?? r.from) > 20) this.mark(r.from); return; }
    if (!r || r.phase === 'over') this.unmark(); this.speed = 0; if (!r) { this.stand(null); if (was?.who === me && was.phase === 'wait') G.ui.toast('Nobody took your call.', 'note', 'Taxi'); if (was?.by === me && was.phase === 'come') G.ui.toast('That ride was called off.', 'note', 'Taxi'); return; }
    if (r.phase === 'over') { this.end(r); return; }
    if (r.by === me) { if (r.phase === 'come') { this.mark(r.from); if (r.wait) this.stand(r); G.ui.toast(`Pick up ${r.who ? this.name(r) : 'your passenger'}: ${r.from.n}.`, 'note', 'Taxi'); } else { this.mark(r.to); this.stand(null); G.ui.banner('Taxi', `${this.name(r)} is going to ${r.to.n}.`); } }
    else if (r.phase === 'come') { G.snd.ui('found'); G.ui.toast(`${this.name(r, r.by)} is on the way.`, 'note', 'Taxi'); } else if (r.phase === 'wait' && was?.id === r.id) G.ui.toast('Your driver had to stop. Looking for another.', 'note', 'Taxi'); else if (r.phase === 'ride') this.enter(r);
  }
  private end(r: Fare) {
    const w = r.res!, mine = r.by === G.net.pid; if (!mine) { this.leave(); G.ui.toast(w.fare ? `${w.done ? `You are at ${r.to.n}.` : 'The ride ended early.'} You paid ${usd(w.paid)}${w.paid < w.fare ? ', and the town paid the rest' : ''}.` : 'The ride is over. No charge.', 'note', 'Taxi'); return; }
    if (r.off && w.done) { this.stand(r); this.left = r.to; } else this.stand(null); G.ui.banner(w.done ? 'Dropped off' : 'Ride ended early', w.got ? `${usd(w.got)}${w.tip && w.got >= w.fare + w.tip ? `, with a ${usd(w.tip)} tip` : ''}` : w.fare ? 'No pay for that one.' : 'Too short to charge for.', true);
  }
  private mark(s: Fare['to']) { this.unmark(); this.pin = s; G.game.mark(s.x, s.z, s.n); }
  private unmark() { const s = this.pin; this.pin = null; if (s && G.s.waypoint && gap(G.s.waypoint, s) < 1) { G.s.waypoint = null; G.game.reroute(); } }
  /** Somebody from town at the curb: before the ride, or where they got out. null: nobody. */
  private stand(r: Fare | null) { if (this.folk) G.crowd.removeActor('cabfare' + this.folk); this.left = null; this.folk = 0; if (!r) return; const s = r.phase === 'over' ? r.to : r.from, [x, z] = (r.phase === 'over' ? r.off : r.wait)!; this.folk = r.id; G.crowd.setActor({ id: 'cabfare' + r.id, name: 'Passenger', look: someone(), x, z, yaw: Math.atan2(s.x - x, s.z - z), anim: 'Idle_Loop' }); }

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
    const o = this.inside; if (!o) return; const P = G.player; P.person.root.visible = false; if (P.mode !== 'busy') { this.leave(); void this.ask({ op: 'quit' }); return; } const c = this.car(); if (!c) { if ((o.lost += dt) > 6) { this.leave(); void this.ask({ op: 'quit' }); } return; } o.lost = 0; const p = c.g.position; P.carry(p.x, p.y, p.z); P.yaw = c.g.rotation.y; P.ground = true;
  }
  /** For this player's packet (src/net/others.ts). */
  wire() { return this.inside ? { car: INSIDE, paint: INSIDE } : null; }
  /** In a car there is only one thing to do. True then: nothing else is offered (src/game/game.ts). */
  aboard(L: Prompt[]) { if (!this.inside) return false; L.push({ label: 'Get out here', go: () => void this.tell({ op: 'quit' }), d: 0 }); return true; }
  prompts(L: Prompt[]) {
    const r = this.on ? this.mine : undefined; if (r?.phase !== 'come' || r.who !== G.net.pid || G.player.mode !== 'foot' || G.veh.cur) return; const o = G.others.map.get(r.by); if (o?.car && gap(o, G.player.p) < HOP - 1.5 && o.sp < 1) L.push({ label: `Get in with ${this.name(r, r.by)}`, go: () => void this.tell({ op: 'hop' }), d: -4 });
  }
  marks(): Mark[] { return this.on ? this.s.rides.filter(r => r.phase === 'wait' && r.who !== G.net.pid).map(r => ({ x: r.from.x, z: r.from.z, n: `Taxi call: ${this.name(r)}`, c: '#ffd34d' })) : []; }

  update() {
    const s = G.net?.sock; if (s && s !== this.sock) { this.sock = s; s.on('duty', (v: DutyView) => { if (this.on) this.hear(v); }); }
    const seat = this.on ? G.net.code + G.net.pid + (s?.id ?? '') : G.net?.on ? this.seat : ''; if (seat !== this.seat) { this.seat = seat; if (!seat) { this.leave(); this.unmark(); this.stand(null); this.told.clear(); this.s = EMPTY; } else void this.ask({ op: 'state' }).then(r => { if (r.ok && r.view) this.hear(r.view); }); }
    if (this.left && gap(this.left, G.player.p) > 70) this.stand(null); const r = this.driving, c = G.veh.cur, v = c ? Math.abs(c.speed) : 0; if (r?.phase === 'ride') { if (this.speed - v > 3) { void this.ask({ op: 'bump' }); G.ui.toast('That was a hard bump. There goes some of the tip.', 'warn', 'Taxi'); } } this.speed = v; this.hud();
  }
  private hud() {
    const r = this.on ? this.mine : undefined, me = G.net?.pid, L = !this.on ? null : r && r.phase !== 'over' ? r.by === me ? [r.phase === 'come' ? 'Pick up' : 'Drop off', r.phase === 'come' ? r.from.n : r.to.n, `${miles(gap(r.phase === 'come' ? r.from : r.to, G.player.p))} · about ${usd(r.est)}`] : r.phase === 'ride' ? ['Taxi', r.to.n, `${miles(gap(r.to, G.player.p))} to go`] : ['Taxi', r.phase === 'come' ? `${this.name(r, r.by)} is coming` : 'Waiting for a driver', `To ${r.to.n}, about ${usd(r.est)}`] : this.s.job ? ['On duty', 'Taxi', this.s.rides.some(q => q.phase === 'wait') ? 'Someone is calling. See the Gigs app' : 'No calls. The Gigs app has fares from town'] : null, k = L?.join('|') ?? '';
    if (k === this.seen) return; this.seen = k; this.box!.style.display = L ? '' : 'none'; this.box!.classList.toggle('ride', !!r && r.phase !== 'over'); /* a ride goes before other goals in this corner, waiting for one does not (theme.css) */ if (L) this.box!.replaceChildren(h('small', '', L[0]), h('b', '', L[1]), h('small', '', L[2]));
  }

  // ---------------- the phone
  /** At the top of the Gigs app. */
  rows(li: Li, close: () => void): HTMLElement[] {
    if (!this.on) return []; const s = this.s, r = this.mine, go = (d: Record<string, unknown>) => () => { close(); void this.tell(d); }; if (!s.job) return r && r.phase !== 'over' ? [] : [li(null, 'Town job: Taxi driver', `Drive players and people from town. ${s.n.taxi} of ${JOBS.taxi.most} on duty`, ['Start', () => { close(); void this.start(); }])];
    const D = this.driving, L: HTMLElement[] = D ? [li(null, `Now: ${this.name(D)} to ${D.to.n}`, D.phase === 'come' ? `Waiting at ${D.from.n}` : `About ${usd(D.est)}`, [D.phase === 'come' ? 'Drop' : 'End ride', go({ op: 'quit' })])] : [...s.rides.filter(q => q.phase === 'wait').map(q => li(null, `${this.name(q)} to ${q.to.n}`, `${miles(gap(q.from, G.player.p))} away. About ${usd(q.est)}`, ['Take', go({ op: 'take', id: q.id })])), li(null, 'Someone from town', 'A fare nearby, when no player is calling', ['Find', go({ op: 'town' })])];
    return [...L, li(null, 'You are on duty: Taxi', `${s.n.taxi} of ${JOBS.taxi.most} on duty`, ['Off duty', () => { close(); void this.tell({ op: 'stop' }).then(ok => { if (ok) G.ui.toast('You are off duty.', 'note'); }); }])];
  }
  /** The car service app while taxis are on duty. False: nobody is, and the app is as it always was. */
  app(b: HTMLElement, list: (rows: HTMLElement[]) => void, li: Li, close: () => void) {
    if (!this.on) return false; const r = this.mine; if (r && r.phase !== 'over' && r.who === G.net.pid) { list([li(null, r.phase === 'ride' ? `On the way to ${r.to.n}` : r.phase === 'come' ? `${this.name(r, r.by)} is coming` : 'Waiting for a driver', `To ${r.to.n}, about ${usd(r.est)}`, [r.phase === 'ride' ? 'Get out' : 'Cancel', () => { close(); void this.tell({ op: 'quit' }); }])]); return true; }
    if (!this.s.n.taxi || this.s.job) return false; const p = G.player.p, w = G.s.waypoint; b.append(h('p', 'pt', `${this.s.n.taxi} ${this.s.n.taxi > 1 ? 'taxis' : 'taxi'} on duty, driven by players. Pick where to go.`)); list([...w ? [w.n === 'your pin' ? { ...w, n: 'Your pin' } : w] : [], ...STOPS].filter(q => gap(q, p) > SHORT).map(q => li(null, q.n, `${miles(gap(q, p))}, about ${usd(price(gap(q, p) * STREETS))}`, ['Call', () => { close(); void this.call(q); }]))); return true;
  }
}
export const cab = new Cab();
