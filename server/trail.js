// What a player has done of the jobs they do alone, seen by the server itself: past the board where the job starts, then stopped at the stops, on the right wheels, or flown the way in order.
// The browser only says "I finished"; book.js pays when this agrees. Positions have been past the movement referee (move.js). Jobs done with others are counted in crew.js.
import { AIR, AIR_TALL, AIR_WIDE } from './rules.gen.js';
import { TOWN } from './crew.js';
import { JOBS, RING, SPOT } from './gigs.js';

const spots = (...k) => k.map(q => [SPOT[q].x, SPOT[q].z]), PIZZA = TOWN.houses.map(([x, z]) => [x, z]), CAR = 8, PLANE = 10;
/** The solo jobs: where each can send you, how many stops it takes, and what it pays them as. `first` is the delivery in Dot's tour. */
export const SOLO = {
  pizza: { job: JOBS.pizza, at: PIZZA, n: 3 }, first: { job: JOBS.pizza, at: spots('otter'), n: 1 }, flowers: { job: JOBS.flowers, at: spots('veterans', 'court', 'salmon'), n: 3 },
  parts: { job: JOBS.parts, at: spots('sail', 'hook'), n: 2 }, ride: { job: JOBS.ride, at: spots('court', 'college', 'park', 'salmon'), n: 1 }, beach: { job: JOBS.beach, at: null, n: 10 },
};
/** Metres from the board that count as setting off, from a stop that count as there (a ring's edge and some lag), and m/s that count as stopped. */
const START = 35, HERE = RING + 3, SLOW = 5;
/** The sand where the litter lies, and the metres on foot that ten bits of it take at the very least. */
const SAND = [110, -184, 167, -134], SAND_M = 30;
/** How near a leg of a flight counts, with room for lag: anywhere on the runway, through the ring, over the spot for a crate. The sea's height. */
const LEG = { land: 800, ring: AIR_WIDE + 60, drop: 400 }, HIGH = AIR_TALL + 40, SEA = .96;

/** Races run alone, against the clock or the town's own racers: metres from a checkpoint that count, and the share of them that must be passed, since corners may be cut. */
const PASS = 60, MOST_OF = .7, RACES = Object.entries(TOWN.courses);

/** Metres from (x, z) to the line from a to b, so that a gap in the updates misses nothing. */
function off(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return Math.hypot(ax + dx * t - x, az + dz * t - z); }
/** Kept with the player's record, so that a dropped connection does not lose a job. */
const trail = m => (m.book ?? m).trail ??= { jobs: {}, air: {}, race: {} };
const suits = (need, mode) => need === 'car' ? mode === CAR : need === 'foot' ? mode === 0 : need === 'wheels' ? mode !== 0 && mode !== PLANE : mode !== PLANE;

/** Every accepted movement of a member, before m.state becomes q. */
export function follow(m, q, now = Date.now()) {
  const p = m.state; if (!p) return; const ax = p.readFloatLE(0), az = p.readFloatLE(8), x = q.readFloatLE(0), z = q.readFloatLE(8), d = Math.hypot(x - ax, z - az), v = d / Math.max(.05, (now - (m.trailAt ?? now)) / 1000), mode = q[16], T = trail(m); m.trailAt = now; if (d > 400) return; // a teleport
  if (mode === PLANE) { fly(T, q, ax, az, x, z, v); return; }
  if (mode !== 0 && v > 2) for (const [k, C] of RACES) for (let i = 0; i < C.length; i++) if (Math.abs(C[i][0] - x) < 500 && off(C[i][0], C[i][1], ax, az, x, z) < PASS) (T.race[k] ??= new Set()).add(i);
  for (const [k, S] of Object.entries(SOLO)) {
    const [bx, bz] = S.job.at; let j = T.jobs[k]; if (!j?.hit.size && !(j?.sand > 0) && Math.hypot(x - bx, z - bz) < START) j = T.jobs[k] = { m: 0, sand: 0, hit: new Set() };
    if (!j) continue; if (d < 60) j.m += d; if (!suits(S.job.need, mode)) continue;
    if (!S.at) { if (d < 60 && x > SAND[0] && z > SAND[1] && x < SAND[2] && z < SAND[3]) j.sand += d; } else if (v < SLOW) for (let i = 0; i < S.at.length; i++) if (Math.abs(S.at[i][0] - x) < HERE && Math.hypot(S.at[i][0] - x, S.at[i][1] - z) < HERE) j.hit.add(i);
  }
}
function fly(T, q, ax, az, x, z, v) {
  const up = !(q[17] & 1), y = q.readFloatLE(4);
  for (const g of AIR) { const i = T.air[g.id] ?? 0, l = g.legs[i]; if (l && off(l.x, l.z, ax, az, x, z) < LEG[l.k] && (l.k === 'land' ? !up && v < SLOW : up) && (l.k !== 'ring' || Math.abs(y - SEA - l.h) < HIGH)) T.air[g.id] = i + 1; }
}
/** Looks once more at where the player stands: somebody who stopped dead a moment ago has not sent anything since. */
const settle = m => { if (m.state) { m.trailAt = 0; follow(m, m.state); } };
/** Whether this job was really done alone since it last paid: the metres it took, or 0. paid: it is being paid for, and has to be done again to count again. */
export function done(m, k, paid = false) {
  settle(m); const S = Object.hasOwn(SOLO, k) && SOLO[k], T = trail(m), j = S && T.jobs[k]; if (!j || (S.at ? j.hit.size < S.n : j.sand < SAND_M)) return 0; if (paid) for (const o in SOLO) if (SOLO[o].job === S.job) delete T.jobs[o]; return Math.max(1, j.m);
}
/** Whether every leg of a flight was flown, in order, since it last paid. paid: as for done(). */
export function flown(m, id, paid = false) { settle(m); const g = AIR.find(q => q.id === id), T = trail(m); if (!g || (T.air[id] ?? 0) < g.legs.length) return false; if (paid) delete T.air[id]; return true; }
/** Whether most of a race's course was driven since it last paid. */
export function raced(m, id, paid = false) { const T = trail(m), n = T.race[id]?.size ?? 0; if (!Object.hasOwn(TOWN.courses, id) || n < TOWN.courses[id].length * MOST_OF) return false; if (paid) delete T.race[id]; return true; }
