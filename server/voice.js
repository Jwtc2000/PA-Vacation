// Proximity voice. Every sound goes through this server, so players never connect to each other and never learn each other's address.
// The server also decides who hears whom, from the positions it has checked itself. It passes sound on and keeps none of it.
import { Bucket, isObj } from './validate.js';

/** One packet: 60 ms of 16 kHz sound as ADPCM (src/net/adpcm.ts). Anything of another size is dropped. */
export const FRAME = 483;
/** Meters. src/net/voice.ts fades a voice to nothing at the same distance. */
export const RANGE = 30;
/** Most people one voice goes to, and most voices one person gets at once. The nearest come first. */
const LISTENERS = 12, VOICES = 6;
/** Longest a listener's line may be backed up, in waiting messages, before voices skip them. */
const BACKLOG = 24;
const dist = (a, b) => Math.hypot(a.readFloatLE(0) - b.readFloatLE(0), (a.readFloatLE(4) - b.readFloatLE(4)) * 1.5, a.readFloatLE(8) - b.readFloatLE(8));
const pids = v => new Set((Array.isArray(v) ? v : []).filter(p => typeof p === 'string' && p.length <= 16).slice(0, 100));

export class Voice {
  /** members: the campus's own list. */
  constructor(members, cfg) { this.members = members; this.cfg = cfg; /** Who turned voice on: pid to { mute, told }. */ this.in = new Map(); /** When each listener last got each voice. */ this.got = new Map(); this.blocks = new Set(); this.quiet = new Map(); this.checkAt = 0; this.out = cfg.voiceOut ??= new Bucket(cfg.voiceMbps * 125000, cfg.voiceMbps * 250000); }
  /** A player turns voice on or off, or changes whom they mute. */
  set(m, d) {
    if (!isObj(d) || !d.on) { this.off(m.pid); return { ok: true }; }
    if (!this.cfg.voiceEnabled) return { ok: false, err: 'voice-off' }; if (m.adult !== true) return { ok: false, err: 'age' };
    const v = this.in.get(m.pid) ?? { told: '' }; v.mute = pids(d.mute); this.in.set(m.pid, v); return { ok: true };
  }
  off(pid) { this.in.delete(pid); }
  /** The player left the campus for good. */
  forget(pid) { this.off(pid); this.got.delete(pid); for (const g of this.got.values()) g.delete(pid); this.quiet.delete(pid); for (const k of this.blocks) if (k.split(' ').includes(pid)) this.blocks.delete(k); }
  /** a blocked b, or took that back. While either blocks the other, neither hears the other. */
  block(a, b, on = true) { if (on) this.blocks.add(`${a} ${b}`); else this.blocks.delete(`${a} ${b}`); }
  /** Stops passing on someone's voice for a while. Turning voice off and on does not get around it. */
  silence(pid, ms, now = Date.now()) { this.quiet.set(pid, now + ms); }
  /** How long ago, in ms, this speaker's voice last went to this listener. Null when it never did. */
  heard(speaker, listener, now = Date.now()) { const t = this.got.get(listener)?.get(speaker); return t === undefined ? null : now - t; }
  /** Both turned voice on, stand close enough, and neither blocked the other. */
  near(a, b) { return this.in.has(a.pid) && this.in.has(b.pid) && a !== b && !!a.socket && !!b.socket && !!a.state && !!b.state && (a.sail || 0) === (b.sail || 0) /* the same ferry, or neither: server/ferry.js */ && dist(a.state, b.state) < RANGE && a.room === b.room /* walls of a home (market.js) */ && !this.blocks.has(`${a.pid} ${b.pid}`) && !this.blocks.has(`${b.pid} ${a.pid}`); }
  /** Passes one packet on. The packet names no listeners: that is never up to the sender. Returns how many got it. */
  pass(m, b, now = Date.now()) {
    if (!this.cfg.voiceEnabled || !this.in.has(m.pid) || !m.state || !Buffer.isBuffer(b) || b.length !== FRAME || (this.quiet.get(m.pid) ?? 0) > now) return 0;
    const L = []; for (const pid of this.in.keys()) { const q = this.members.get(pid); if (q && this.near(m, q) && !this.in.get(pid).mute.has(m.pid)) L.push(q); }
    L.sort((a, c) => dist(m.state, a.state) - dist(m.state, c.state)); let n = 0, p = null;
    for (const q of L.slice(0, LISTENERS)) {
      let got = this.got.get(q.pid); if (!got) this.got.set(q.pid, got = new Map()); if (now - (got.get(m.pid) ?? 0) > 400) { let k = 0; for (const t of got.values()) if (now - t < 400) k++; if (k >= VOICES) continue; }
      if (q.socket.conn.writeBuffer.length >= BACKLOG || !this.out.take(FRAME + 1)) continue;
      p ??= Buffer.concat([Buffer.from([m.slot]), b]); q.socket.emit('vc', p); got.set(m.pid, now); n++;
    } return n;
  }
  /** Twice a second, tells each player who can hear them now, so nobody listens in unseen. */
  tick(now) {
    if (now < this.checkAt || !this.in.size) return; this.checkAt = now + 500; for (const [p, t] of this.quiet) if (t <= now) this.quiet.delete(p);
    for (const [pid, v] of this.in) { const m = this.members.get(pid); if (!m?.socket) { this.in.delete(pid); continue; } const can = [...this.in.keys()].filter(p => { const q = this.members.get(p); return q && this.near(m, q); }), k = can.join(); if (k !== v.told) { v.told = k; m.socket.emit('vn', { can }); } }
  }
}
