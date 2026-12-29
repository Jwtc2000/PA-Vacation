// One running copy of campus ("server" in the game's menus) and everyone on it.
import crypto from 'node:crypto';
import { STATE, cut } from './validate.js';
import { Race } from './race.js';
import { Pizza } from './pizza.js';
import { Barbers } from './barber.js';
import { Football } from './football.js';
import { Kitchens } from './kitchen.js';
import { Royale } from './royale.js';
import { Duels } from './duel.js';
import { Pals } from './pals.js';
import { Missions } from './mission.js';
import { Referee } from './move.js';
import { ground } from './ground.js';
import { Voice } from './voice.js';
import { Market } from './market.js';
import { Ferry } from './ferry.js';
import { Crews, where } from './crew.js';
import { Paint } from './paint.js';
import { Bash, LOT } from './bash.js';
import { Duty } from './duty.js';

const id = n => crypto.randomBytes(n).toString('base64url');
export class Member {
  constructor(slot, socket, name, look, region = 'uw') { this.pid = id(6); this.token = id(18); this.slot = slot; this.socket = socket; this.name = name; this.look = look; this.uid = null; /* the account behind the player (server/accounts.js), never sent out */ this.state = null; this.fresh = false; this.leftAt = 0; this.activeAt = Date.now(); this.ref = new Referee(ground(region), region !== 'uw'); this.fixAt = 0; }
  get on() { return !!this.socket; }
  info() { return { pid: this.pid, slot: this.slot, name: this.name, look: this.look, on: this.on }; }
}

export class Campus {
  /** mode is 'hang' for the open campus, 'royale' for UW Royale matches, or another kind of server (server/modes.js). region is the map it plays (server/regions.js). */
  constructor(io, code, cfg, open, mode = 'hang', region = 'uw') { this.region = region; this.io = io; this.code = code; this.cfg = cfg; this.open = open; this.mode = mode; this.cap = mode === 'royale' ? cfg.royaleCap : cfg.hardCap; this.members = new Map(); this.emptyAt = Date.now(); this.race = new Race(); this.pizza = new Pizza(); this.barber = new Barbers(); this.foot = new Football(); this.kit = new Kitchens(); this.duels = new Duels(this); this.voice = new Voice(this.members, cfg); this.pals = new Pals(crypto.randomInt(2 ** 31), Date.now()); this.mis = new Missions(); this.market = new Market(); this.roy = mode === 'royale' ? new Royale({ min: cfg.royaleMin, lobbyMs: cfg.royaleLobbyMs }) : null; this.ferry = region === 'edmonds' && !this.roy ? new Ferry() : null; /* PA-Vacation: the shared crossing */ this.crews = region === 'pa' && !this.roy ? new Crews(ground(region)) : null; /** Paintball at Splat Creek: one match at a time, run here from where players say they are. */ this.paint = region === 'pa' && !this.roy ? new Paint((x, z) => ground(region).at(x, z)) : null; /* PA-Vacation: the van bash (server/bash.js), for whoever is near it */ this.bash = region === 'pa' && !this.roy ? new Bash() : null; /* PA-Vacation: races and jobs done together */ this.duty = region === 'pa' && !this.roy ? new Duty(ground(region), mode !== 'roleplay') : null; /* PA-Vacation: jobs players hold in town; outside Town Roleplay only the taxi, by its radio */ /** Whether either of two members has blocked the other (server/social.js), set with the first seat. */ this.apart = () => false; }
  sendMarket() { for (const m of this.members.values()) { m.room = this.market.in.get(m.pid); /* voices stay inside a home (voice.js) */ m.socket?.emit('market', this.marketFor(m)); } }
  /** The market as m may see it: without the shops and homes of anyone either has blocked. */
  marketFor(m) { return this.market.view(p => { const o = this.members.get(p); return !!o && o !== m && this.apart(m, o); }); }
  /** Everybody hears of the races and jobs open to them: not of those with someone they are apart from. */
  /** Where a paintball player is, for the rules: only somebody on foot can be hit or shoot. */
  painter(p) { const m = this.members.get(p), w = m?.socket && m.state && m.state[16] === 0 ? where(m) : null; return w ? { x: w.x, y: w.y, z: w.z, low: !!m.low } : null; }
  /** Tells everybody. A round puts its players at their ends, and a hit sends one to the bench: those moves are the match's doing, so they do not use up the player's own trips (server/move.js). */
  sendPaint() { const P = this.paint, ev = P.take(), back = p => { const t = this.members.get(p)?.ref?.trips; if (t) t.left = Math.min(t.burst, t.fill() + 1); }; for (const e of ev) if (e.k === 'count') for (const p of P.who.keys()) back(p); else if (e.k === 'out') back(e.id); this.io.to(this.code).emit('paint', { s: P.state(), ev }); }
  /** Those near enough to the van bash to see it. */
  bashers() { return [...this.members.values()].filter(m => { const w = m.socket && m.state ? where(m) : null; return w && Math.hypot(w.x - LOT.x, w.z - LOT.z) < 130; }); }
  sendBash() { const s = this.bash.state(), ev = this.bash.take(); for (const m of this.bashers()) m.socket.emit('bash', { s, ev }); }
  sendCrews() { for (const m of this.members.values()) m.socket?.emit('crew', this.crews.view(m.pid, p => { const o = this.members.get(p); return !!o && o !== m && this.apart(m, o); })); }
  sendDuty() { for (const m of this.members.values()) m.socket?.emit('duty', this.duty.view(m.pid, p => { const o = this.members.get(p); return !!o && o !== m && this.apart(m, o); })); }
  /** Town jobs, from where everybody is: moves them on, and pays for the rides that ended. */
  tickDuty(now) {
    const D = this.duty, M = p => this.members.get(p); let news = false; for (const [p] of D.on) { const m = M(p); if (m?.fresh && m.state && D.move(p, where(m), now)) news = true; } if (D.count('police')) for (const m of this.members.values()) if (m.fresh && m.state && D.watch(m.pid, where(m), now)) news = true;
    if (D.tick(now, p => { const m = M(p); return m ? where(m) : null; }, (a, b) => !!M(a) && !!M(b) && this.apart(M(a), M(b)))) news = true; for (const r of D.due.splice(0)) { news = true; Object.assign(r.res, this.books?.fare(M(r.by), M(r.who), r.res.fare, r.res.tip)); } for (const f of D.fines.splice(0)) { news = true; D.tix.push(Object.assign(f, this.books?.fine(M(f.by), M(f.who)))); } if (news) this.sendDuty();
  }
  sendRace() { this.io.to(this.code).emit('race', this.race.take()); }
  sendPizza() { this.emit('pizza', this.pizza.take()); }
  sendBarber() { this.emit('barber', this.barber.take()); }
  sendFoot() { this.emit('foot', this.foot.take()); }
  /** Each kitchen's state goes to its cooks; who works where goes to everyone. */
  sendKit() { const k = this.kit; for (const r of k.rooms) if (r.dirty) { r.dirty = false; const v = k.view(r); for (const id of r.crew) this.members.get(id)?.socket?.emit('kit', v); } if (k.listed) { k.listed = false; this.emit('kits', k.list()); } }
  /** A cook moved: the others in that kitchen hear it. */
  kitMove(m, d) { const r = this.kit.move(m.pid, d[0], d[1]); if (r) for (const id of r.crew) if (id !== m.pid) this.members.get(id)?.socket?.volatile.emit('kitp', { p: m.pid, m: d }); }
  /** Runs the football match and sends where everyone on the field is, to the players and to whoever is at the stadium. */
  tickFoot(now) {
    const f = this.foot; if (f.tick(now)) this.sendFoot(); if (!f.on || f.g.ph === 'lobby') return; let b = null;
    for (const m of this.members.values()) { if (!m.socket || !(f.has(m.pid) || m.state && Math.hypot(m.state.readFloatLE(0) - 307, m.state.readFloatLE(8) - 849) < 260)) continue; b ??= Buffer.from(f.snap22(now).buffer); m.socket.volatile.emit('fs', b); }
  }
  sendFerry() { this.emit('ferry', this.ferry.state()); }
  sendPals() { this.emit('pals', this.pals.state()); }
  sendMis() { this.emit('mis', this.mis.state()); }
  sendRoy() { if (this.roy) this.io.to(this.code).emit('roy', this.roy.state()); }
  get size() { return this.members.size; }
  emit(ev, data, but) { const r = but ? but.to(this.code) : this.io.to(this.code); r.emit(ev, data); }
  add(socket, name, look) {
    const used = new Set([...this.members.values()].map(m => m.slot)); let slot = 0; while (used.has(slot)) slot++;
    const m = new Member(slot, null, this.uniqueName(name), look, this.region); this.members.set(m.pid, m); this.seat(m, socket); return m;
  }
  /** A name no one else on the campus is already using, so a returning player cannot take someone else's. self is left out of the check. */
  uniqueName(name, self) { const taken = new Set([...this.members.values()].filter(m => m !== self).map(m => m.name)); let n = name; for (let i = 2; taken.has(n); i++) n = `${cut(name, 13)} ${i}`; return n; }
  /** Connects a socket to a member, new or returning. */
  seat(m, socket) { const old = m.socket; if (old && old !== socket) { old.data.member = old.data.campus = null; old.leave(this.code); old.emit('bye', { why: 'elsewhere' }); old.disconnect(true); } m.socket = socket; m.uid = socket.data.uid ?? null; m.from = socket.data.ip; /* its address, for the seat limit: never sent out */ m.leftAt = 0; m.activeAt = Date.now(); socket.data.member = m; socket.data.campus = this; socket.join(this.code); this.emit('in', m.info(), socket); }
  /** The line dropped. The seat stays theirs for a while. */
  drop(m) { this.voice.off(m.pid); m.room = undefined; if (this.market.gone(m.pid)) this.sendMarket(); if (this.ferry?.off(m)) this.sendFerry(); if (this.foot.quit(m.pid)) this.sendFoot(); if (this.kit.leave(m.pid)) this.sendKit(); if (this.barber.leave(m.pid, Date.now())) this.sendBarber(); if (this.mis.drop(m.pid, Date.now())) this.sendMis(); this.duels.leave(m.pid); if (this.pals.drop(m.pid, Date.now())) this.sendPals(); m.socket = null; m.state = null; m.leftAt = Date.now(); this.emit('off', { pid: m.pid }); }
  remove(m) { if (!this.members.delete(m.pid)) return; if (this.crews?.gone(m.pid, Date.now())) this.sendCrews(); if (this.paint?.leave(m.pid)) this.sendPaint(); this.bash?.leave(m.pid); if (this.duty?.gone(m.pid, Date.now())) this.sendDuty(); this.voice.forget(m.pid); if (this.market.gone(m.pid)) this.sendMarket(); if (this.ferry?.off(m)) this.sendFerry(); if (this.foot.quit(m.pid)) this.sendFoot(); if (this.kit.leave(m.pid)) this.sendKit(); if (this.mis.drop(m.pid, Date.now())) this.sendMis(); this.duels.leave(m.pid); if (this.pals.drop(m.pid, Date.now())) this.sendPals(); if (this.race.leave(m.pid)) this.sendRace(); if (this.pizza.quit(m.pid)) this.sendPizza(); if (this.barber.leave(m.pid, Date.now())) this.sendBarber(); if (m.socket) { m.socket.data.member = m.socket.data.campus = null; m.socket.leave(this.code); m.socket = null; } this.emit('out', { pid: m.pid }); if (!this.size) this.emptyAt = Date.now(); }
  /** Sends everyone the latest positions of those who moved, as one packet: time, then slot and state for each. */
  tick(now) {
    this.voice.tick(now); if (this.ferry?.tick(now, this.members)) this.sendFerry();
    // the race is judged from the positions players report; only the course's own kind of vehicle counts (byte 16: 2 is a scooter, 8 a car)
    if (this.roy && this.roy.tick(now, [...this.members.keys()])) this.sendRoy();
    if (this.mis.tick(now)) this.sendMis(); if (this.pizza.tick(now)) this.sendPizza(); if (this.barber.tick(now)) this.sendBarber(); if (this.kit.tick(now)) this.sendKit();
    let changed = this.race.tick(now); const veh = this.race.c.car ? 8 : 2; for (const m of this.members.values()) if (m.fresh && m.state && m.state[16] === veh && this.race.move(m.pid, m.state.readFloatLE(0), m.state.readFloatLE(8), now, m.state.readInt16LE(12) / 10000)) changed = true; if (changed) this.sendRace();
    if (this.crews) { let news = false; for (const m of this.members.values()) if (m.fresh && m.state && this.crews.move(m.pid, where(m), now)) news = true; if (this.crews.tick(now, p => { const m = this.members.get(p); return m ? where(m) : null; }) || news) this.sendCrews(); }
    if (this.paint && this.paint.phase !== 'idle') { const P = this.paint; /* somebody who drove off or hung up is out of the match */ let gone = false; for (const id of [...P.who.keys()]) if (!this.members.get(id)?.socket) gone = P.leave(id) || gone; if (P.phase === 'run') for (const w of P.who.values()) if (!w.out && !this.painter(w.id)) P.out(w); /* nobody plays on from a car */ if (P.tick(now, p => this.painter(p)) || P.ev.length || gone) this.sendPaint(); }
    if (this.bash && this.bashers().length) { this.bash.tick(now); if (this.bash.ev.length) this.sendBash(); }
    if (this.duty) this.tickDuty(now);
    const L = []; for (const m of this.members.values()) if (m.fresh && m.state && m.socket) { L.push(m); m.fresh = false; } if (!L.length || this.size < 2) return;
    const b = Buffer.allocUnsafe(8 + L.length * (STATE + 1)); b.writeDoubleLE(now, 0); let o = 8; for (const m of L) { b.writeUInt8(m.slot, o); m.state.copy(b, o + 1); o += STATE + 1; } this.io.to(this.code).volatile.emit('s', b);
  }
  /** The last known position of everyone, for someone who just arrived. */
  snapshot(now) { const L = [...this.members.values()].filter(m => m.state && m.socket), b = Buffer.alloc(8 + L.length * (STATE + 1)); b.writeDoubleLE(now, 0); L.forEach((m, i) => { b.writeUInt8(m.slot, 8 + i * (STATE + 1)); m.state.copy(b, 9 + i * (STATE + 1)); }); return b; }
}
