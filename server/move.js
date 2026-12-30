// The movement referee. Every position a browser reports is checked against how fast that kind of movement can go,
// whether it is a teleport the browser announced first, and whether the player is standing on air.
// A rejected update is not passed on; the browser gets 'fix' with the last good position and moves back there.
import { Bucket } from './validate.js';

/** Modes, in the order of MODES in src/net/proto.ts. h: top horizontal speed in m/s, up: top climbing speed, air: may stay up without limit. */
export const CAPS = [
  { n: 'foot', h: 20, up: 30 }, { n: 'board', h: 24, up: 30 }, { n: 'scooter', h: 26, up: 30 }, { n: 'bike', h: 26, up: 30 },
  /* also standing or sitting on a train of the Loop, 25 m/s */ { n: 'sit', h: 30, up: 30 }, { n: 'fly', h: 450, up: 450, air: true }, { n: 'glide', h: 90, up: 450, air: true }, { n: 'bus', h: 160, up: 450, air: true },
  { n: 'car', h: 40, up: 30 }, { n: 'transit', h: 40, up: 30 },
  /* PA-Vacation: small planes, 95 m/s in a dive (FASTEST in src/regions/pa/planes/flight.ts) */ { n: 'plane', h: 105, up: 60, air: true },
];
/** ODM gear (bit 1 of byte 25) swings far faster than running. */
export const GEAR = { h: 90, up: 90, air: true };
export const RULES = {
  /** Seconds of movement that can arrive at once after a lag spike. */ burst: 2,
  /** Metres always allowed on top, for rounding and small corrections. */ slack: 6,
  /** An announced teleport is good for this long and lands within this many metres of where it said. */ tpMs: 20000, tpNear: 40,
  /** Higher than any roof above the ground: nobody can stand or hover up here outside flying modes. */ roof: 120,
  /** Deeper than any floor below the ground: nobody can stand this far under the map outside flying modes. */ floor: 8,
  /** Off the ground this long without coming down is flying. */ hoverMs: 30000,
  /** Bad updates in a minute before the player is sent away. */ strikes: 25,
};

/** The secret car: its number in WIRE (src/vehicles/models.ts, byte 14) and its limits. It climbs walls at full speed. */
export const SECRET = 35;
export const FAST = { h: 90, up: 85 };

/** PA-Vacation: the limits on our own maps. Nobody there has ODM gear, the Royale bus or the secret car, so claiming one gives nothing. S.S. does fly people there, at up to 130 m/s
 *  (src/hero/ss.ts). 'glide' is a parachute (src/regions/pa/planes/jumping.ts), which only comes down. The quickest car does 67 m/s (150 mph) (src/regions/pa/power.ts). 'bus' is what a player hidden by a chess or mog battle sends. */
export const TOWN = {
  caps: CAPS.map(c => c.n === 'fly' ? { ...c, h: 145, up: 75 } : c.n === 'car' ? { ...c, h: 69 } : c.n === 'glide' ? { ...c, h: 30, up: 5 } : c.n === 'bus' ? { n: c.n, h: 20, up: 30, still: true } : c),
  /** On foot, m/s that can be kept up, and the metres that may be ahead of it: a sled run or a tumble is quicker than any runner, but short. */ pace: 11, ahead: 300,
  /** Fast travel (the car service, "Unstick", coming back from the edge of the map) further than this many metres is a trip. */ trip: 120,
  /** Trips that may follow each other at once, and seconds until one more. */ trips: 4, every: 15,
  /** Highest anyone stands above the ground: roofs, bridge decks over a ravine. */ roof: 60,
};
/** Fast travel left to one player. The server keeps it between seats, so leaving and joining again does not fill it up. */
export const trips = () => new Bucket(1 / TOWN.every, TOWN.trips);

const capOf = b => (b[25] & 2) ? GEAR : b[16] === 8 && b[14] === SECRET ? FAST : CAPS[b[16]] ?? CAPS[0];

export class Referee {
  /** ground: something with at(x, z) returning a height or null. town: on one of our own maps, where the limits in TOWN hold too. */
  constructor(ground, town = false) { this.town = town; this.trips = trips(); /** When the player last took a trip or arrived, and last flew. */ this.tripAt = this.flewAt = 0; /** Why the last update was refused, when the player should hear it. */ this.why = ''; this.run = TOWN.ahead; this.g = ground; this.last = null; this.at = 0; this.budget = 0; this.up = 0; this.tp = null; this.airAt = 0; this.airY = 0; this.bad = []; }
  /** The browser says it is about to move the player somewhere far: fast travel, a seat, a mission start. */
  teleport(x, y, z, now) { if (![x, y, z].every(Number.isFinite)) return false; this.tp = { x, y, z, until: now + RULES.tpMs }; return true; }
  /** Has the player covered the ground since then without fast travel or flying? For anything the server pays by the distance or the clock. */
  straight(since) { return this.tripAt <= since && this.flewAt <= since; }
  cap(b) { return this.town ? TOWN.caps[b[16]] ?? TOWN.caps[0] : capOf(b); }
  /** Uses up one trip to x, z. On our maps it must end on known ground, and there must be one left. Running out is no offence: it only waits. */
  trip(x, z, now) { if (!this.town) return true; if (this.g?.m && this.g.at(x, z) == null) { this.strike(now); return false; } if (!this.trips.take()) { this.why = 'trips'; return false; } this.tripAt = now; return true; }
  /** True when the update can be used. b is a cleaned 28 byte state. */
  check(b, now) {
    const x = b.readFloatLE(0), y = b.readFloatLE(4), z = b.readFloatLE(8), c = this.cap(b), ground = !!(b[17] & 1);
    this.why = ''; if (!this.last) return !this.grounded(x, y, z, c, ground, now) ? this.strike(now) : this.trip(x, z, now) && this.take(b, x, y, z, now, c);
    const L = this.last, px = L.readFloatLE(0), py = L.readFloatLE(4), pz = L.readFloatLE(8), was = this.cap(L);
    const h = Math.max(c.h, was.h), u = Math.max(c.up, was.up), dt = Math.max(0, now - this.at) / 1000;
    // After a long quiet spell (lag, a dropped line, a background tab) the whole gap counts, so the average speed is what is held to the limit.
    const span = Math.max(RULES.burst, dt);
    // What is allowed counts from the last good update and is only written down with the next one: a refused update must not be paid for the same wait again.
    const far = Math.min(h * span + RULES.slack, this.budget + h * dt), high = Math.min(u * span + RULES.slack, this.up + u * dt), run = Math.min(Math.max(TOWN.ahead, TOWN.pace * dt), this.run + TOWN.pace * dt);
    const d = Math.hypot(x - px, z - pz), rise = Math.max(0, y - py);
    let ok = d <= far && rise <= high;
    if (!ok && this.tp && now < this.tp.until && Math.hypot(x - this.tp.x, z - this.tp.z) < RULES.tpNear) { this.airAt = 0; if (!this.grounded(x, y, z, c, ground, now)) return this.strike(now); if (d > TOWN.trip && !this.trip(x, z, now)) return false; this.tp = null; this.budget = this.up = 0; return this.take(b, x, y, z, now, c, true); }
    if (ok) ok = this.grounded(x, y, z, c, ground, now);
    const step = this.town && c.n === 'foot' && was.n === 'foot' ? d : 0; if (step > run) ok = false;
    if (!ok) return this.strike(now);
    this.budget = far - d; this.up = high - rise; this.run = run - step; return this.take(b, x, y, z, now, c, true);
  }
  /** Standing or hovering where nothing could hold the player up. */
  grounded(x, y, z, c, ground, now) {
    if (c.air) { this.airAt = 0; return true; }
    const top = this.g?.at(x, z); if (this.town && ground && top != null && y > top + TOWN.roof) return false; if (c.still) { this.airAt = 0; return top == null || y > top - RULES.floor && y < top + TOWN.roof; }
    // Somebody who was flying a moment ago and is now on foot in the air is falling. That is allowed for as long as they do come down (below).
    const fell = this.town && !ground && now - this.flewAt < 60000; if (top != null && y > top + RULES.roof && !fell) return false;
    if (ground) { if (top != null && y < top - RULES.floor) return false; this.airAt = 0; return true; }
    if (!this.airAt) { this.airAt = now; this.airY = y; return true; }
    if (y < this.airY - 5) { this.airAt = now; this.airY = y; return true; }
    return now - this.airAt < RULES.hoverMs;
  }
  take(b, x, y, z, now, c, kept) { if (!kept) { this.budget = c.h * RULES.burst + RULES.slack; this.up = c.up * RULES.burst + RULES.slack; } this.last = b; this.at = now; if (c.n === 'fly' || c.n === 'plane' || c.n === 'glide') this.flewAt = now; return true; }
  strike(now) { this.bad.push(now); while (this.bad.length && now - this.bad[0] > 60000) this.bad.shift(); return false; }
  /** Too many bad updates in the last minute. */
  get out() { return this.bad.length >= RULES.strikes; }
  /** Where to send the player back to. */
  get home() { const L = this.last; return L ? { x: L.readFloatLE(0), y: L.readFloatLE(4), z: L.readFloatLE(8) } : null; }
}
