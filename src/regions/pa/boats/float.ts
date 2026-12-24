/** How the boats a player can steer move, and where they wait. Numbers only, so tests can check them. Heights and depths are metres; yaw 0 points along +z. */
import { DOCK_YAW, SHED, SHEDS, layout } from '../fleet/berths';
import { KINDS } from '../fleet/boats';

export type BoatId = 'skiff' | 'kayak';
export interface Boat {
  n: string; /** Length, beam, and the water it needs under it. */ L: number; B: number; deep: number;
  /** Metres a second: usual, hurrying (the sprint key), and astern. */ top: number; fast: number; back: number;
  /** How quickly it picks up and loses speed, how quickly a sideways slide dies away, all per second. */ pull: number; drag: number; keel: number;
  /** Radians a second, how much of that is left when it lies still, and how quickly it answers. */ turn: number; still: number; answer: number;
}
export const BOATS: Record<BoatId, Boat> = {
  skiff: { n: 'skiff', L: 4.7, B: 1.86, deep: .38, top: 8.5, fast: 13, back: 2.4, pull: .55, drag: .4, keel: 1.5, turn: 1.05, still: .1, answer: 3.2 },
  kayak: { n: 'kayak', L: 4.6, B: .68, deep: .22, top: 2.6, fast: 3.8, back: 1.4, pull: .8, drag: .3, keel: 2.2, turn: 1.15, still: .75, answer: 2.6 },
};
export const isBoat = (t: string): t is BoatId => t in BOATS;

export interface Way { yaw: number; vx: number; vz: number; spin: number }
/** Speed along the nose. */
export const ahead = (s: Way) => s.vx * Math.sin(s.yaw) + s.vz * Math.cos(s.yaw);
/** One moment of steering. gas and wheel are -1 to 1, wheel to the right. The nose turns first and the boat's way follows it, so it slides wide in a fast turn. */
export function sail(s: Way, b: Boat, gas: number, wheel: number, fast: boolean, dt: number) {
  let u = ahead(s), w = s.vx * Math.cos(s.yaw) - s.vz * Math.sin(s.yaw);
  const want = gas > 0 ? gas * (fast ? b.fast : b.top) : gas * b.back, k = Math.abs(gas) > .05 ? Math.sign(want) !== Math.sign(u) || Math.abs(want) > Math.abs(u) ? b.pull : b.drag : b.drag;
  u += (want - u) * (1 - Math.exp(-k * dt)); w *= Math.exp(-b.keel * dt);
  // the rudder needs water going past it, or a push from the motor or the paddle
  const grip = Math.min(1, b.still + (1 - b.still) * Math.min(1, Math.abs(u) / 3) + Math.abs(gas) * .3), way = u < -.2 && b.still < .5 ? -1 : 1;
  s.spin += (-wheel * b.turn * grip * way - s.spin) * (1 - Math.exp(-b.answer * dt));
  s.vx = Math.sin(s.yaw) * u + Math.cos(s.yaw) * w; s.vz = Math.cos(s.yaw) * u - Math.sin(s.yaw) * w; s.yaw += s.spin * dt;
}
/** Points under the hull that need water: stem, stern and both sides. */
export function feet(b: Boat, x: number, z: number, yaw: number): [number, number][] {
  const s = Math.sin(yaw), c = Math.cos(yaw), l = b.L * .46, w = b.B * .42; return [[l, 0], [l * .5, w], [l * .5, -w], [0, w], [0, -w], [-l, w], [-l, -w]].map(([u, v]) => [x + s * u + c * v, z + c * u - s * v]);
}
/** Whether it floats there. ground: the height of the sea bed. */
export const floats = (b: Boat, x: number, z: number, yaw: number, ground: (x: number, z: number) => number, sea: number) => feet(b, x, z, yaw).every(([a, c]) => sea - ground(a, c) > b.deep);

/** Where the boats lie. slip: an empty place at a dock, bow out. beach: at the water's edge, walking from x, z along yaw until it is deep enough. */
export interface Berth { id: string; type: BoatId; n: string; slip?: Lying; beach?: Lying }
/** A turned box on the water: half its width and half its length. */
export interface Box { x: number; z: number; w: number; l: number; yaw: number }
/** Metres from a point to the nearest box, negative inside one. */
export const gap = (x: number, z: number, L: Box[]) => { let d = 1e9; for (const b of L) { const dx = x - b.x, dz = z - b.z, s = Math.sin(b.yaw), c = Math.cos(b.yaw); d = Math.min(d, Math.max(Math.abs(dx * s + dz * c) - b.l, Math.abs(dx * c - dz * s) - b.w)); } return d; };
/** Everything small in the marina: floats, boats tied up, boathouses. */
export function clutter(): Box[] {
  const L = layout(); return [...L.floats.map(f => ({ x: (f.a[0] + f.b[0]) / 2, z: (f.a[1] + f.b[1]) / 2, w: f.w / 2, l: Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) / 2, yaw: Math.atan2(f.b[0] - f.a[0], f.b[1] - f.a[1]) })), ...L.boats.map(b => ({ x: b.x, z: b.z, w: KINDS[b.kind].B * .42, l: KINDS[b.kind].L * .44, yaw: b.yaw })), ...SHEDS.map(([x, z]) => ({ x, z, w: SHED.w / 2, l: SHED.l / 2, yaw: DOCK_YAW }))];
}
const near = (x: number, z: number) => layout().floats.filter(f => f.w > 1.5).reduce((m, f) => { const d = (q: typeof f) => Math.min(Math.hypot(q.a[0] - x, q.a[1] - z), Math.hypot(q.b[0] - x, q.b[1] - z)) - Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1]) * 1e-3; return d(f) < d(m) ? f : m; });
/** Empty places along the right side of a float, from its start, with nothing in the way for 18 m out. */
function slips(f: ReturnType<typeof near>, want: BoatId[]): Lying[] {
  const L = clutter(), l = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), ux = (f.b[0] - f.a[0]) / l, uz = (f.b[1] - f.a[1]) / l, px = -uz, pz = ux, yaw = Math.atan2(px, pz), out: Lying[] = []; let u = 3;
  for (const t of want) { const b = BOATS[t], o = f.w / 2 + b.L / 2 + .35; for (; u < l - 2; u += .5) { let ok = true; for (let d = o - b.L / 2; d < o + 18 && ok; d += .5) for (const s of [-1, 0, 1]) if (gap(f.a[0] + ux * (u + s * b.B * .7) + px * d, f.a[1] + uz * (u + s * b.B * .7) + pz * d, L) < .3) ok = false; if (!ok) continue; out.push({ x: f.a[0] + ux * u + px * o, z: f.a[1] + uz * u + pz * o, yaw }); u += 3; break; } } return out;
}
/** The deep side of the marina's first dock, by the gangway, and the open side of City Pier's visitors' float. */
export function berths(): Berth[] {
  const at = (id: string, n: string, L: Lying[], M: BoatId[]) => L.map((slip, i): Berth => ({ id: `${id}${i + 1}`, type: M[i], n, slip })), M: BoatId[] = ['skiff', 'kayak', 'skiff'], P: BoatId[] = ['skiff', 'kayak'];
  return [
    ...at('marina', 'the marina', slips(near(-1478, -630.7), M), M), ...at('pier', 'City Pier', slips(near(189.4, -283.2), P), P),
    { id: 'holly', type: 'kayak', n: 'Hollywood Beach', beach: { x: 173, z: -182, yaw: 2 } }, { id: 'sail', type: 'kayak', n: 'Sail and Paddle Park', beach: { x: -997.1, z: -2490.7, yaw: .4 } }, { id: 'strait', type: 'kayak', n: 'the strait side of Ediz Hook', beach: { x: 153, z: -2650, yaw: Math.PI } },
  ];
}
export interface Lying { x: number; z: number; yaw: number }
export function lie(q: Berth, ground: (x: number, z: number) => number, sea: number): Lying {
  if (q.slip) return { ...q.slip }; const b = BOATS[q.type];
  const { x, z, yaw } = q.beach!, sx = Math.sin(yaw), sz = Math.cos(yaw); let d = 0; while (d < 90 && !floats(b, x + sx * d, z + sz * d, yaw, ground, sea - .06)) d += .5;
  // the bow points where there is the most open water
  const X = x + sx * d, Z = z + sz * d, run = (a: number) => { let m = 0; while (m < 80 && floats(b, X + Math.sin(a) * m, Z + Math.cos(a) * m, a, ground, sea - .06)) m += 2; return m; }; let best = yaw, far = run(yaw); for (const t of [.4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6]) { const m = run(yaw + t); if (m > far + 8) { far = m; best = yaw + t; } } return { x: X, z: Z, yaw: best };
}

/** Out in the strait a boat may go this far past the edge of the map, to where the orcas swim. */
export const inStrait = (x: number, z: number) => z < -2500 && z > -3400 && x > -3300 && x < 3200;

/** A pot dropped from a boat is kept in the save by its place, next to the ones at fishing spots, which are kept by the spot's name. */
export const potAt = (x: number, z: number) => `sea:${Math.round(x)},${Math.round(z)}`;
export function potPlace(at: string): [number, number] | null { const m = /^sea:(-?\d{1,5}),(-?\d{1,5})$/.exec(at); return m ? [+m[1], +m[2]] : null; }
/** Crabs a pot holds: more in deep water than off a beach. */
export const holds = (depth: number) => 6 + Math.round(Math.max(0, Math.min(1, (depth - 2) / 2.8)) * 4);

/** Boats within this many metres of a pod have to go slowly, 7 knots at most, or it dives. */
export const WHALES = { near: 300, slow: 3.6, close: 170, /** Seconds of keeping them company that count. */ stay: 45, /** Seconds they stay down after a scare. */ shy: 25 };
