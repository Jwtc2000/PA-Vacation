/** The film itself, second by second: who does what, and where the camera floats. film.mjs plays it.
 *  One take, from the forest west of town to the harbor. Everything the camera passes is the game as players find it; only the people and cars in front of the lens are placed. */
import * as THREE from 'three';
import { G } from '../../src/core/ctx';
import { randomLook, type Look } from '../../src/npc/chars';
import { paintball } from '../../src/regions/pa/paint/game';
import { Bot } from '../../src/regions/pa/paint/bots';
import { vanBash } from '../../src/regions/pa/bash/game';
import { events } from '../../src/regions/pa/events';
import { fireworks } from '../../src/regions/pa/events/fireworks';
import { visit } from '../../src/regions/pa/events/visit';
import { fair } from '../../src/regions/pa/fair/fair';
import { Lights } from '../../src/regions/pa/police/siren';
import { ERICKSON } from '../../src/regions/pa/skate';
import { COVER, toWorld } from '../../server/paint.js';
import { toMap } from '../../server/bash.js';
import { back, loadBack } from '../../src/regions/pa/backroads/roads';
import { dirtRiders } from '../../src/regions/pa/backroads/riders';
import { leans } from '../../src/regions/pa/backroads/dirtbike';
import { toMap as padMap } from '../../src/regions/pa/backroads/range';
import { Marksman } from './marksmen';
import { ground, carId, planeId, stage } from './stage';
import { Line, PI, Path, clamp, mix, over, soft, stand, v3, type Key, type P2 } from './kit';
void events;

/** The page's clock when the film starts: fair week, the ferry about to leave and an orca about to leap just as the camera gets to the harbor. */
export const WHEN = '2026-08-22T21:30:31-07:00';
const lake = () => G.world.meta.lake;

// ---- Little River Road: three dirt bikes to the second pull-off, where people practice with a rifle and a bow
let gravel: Line; const S0 = 2790, RIDE = 17, SPOT = 1; const along = (t: number) => t * RIDE + 72; // the pull-off is 270 m along this line
const wheelie = (t: number) => { const k = clamp((t - 4.4) / .7) * (1 - soft((t - 6.3) / .6)); return k * k * (3 - 2 * k); };
function bike(t: number, behind: number, side: number, hop = false) { const s = clamp(along(t) - behind, 0, gravel.L - 1), p = gravel.at(s, side), a = gravel.at(s - 2).yaw, b = gravel.at(s + 4).yaw, turn = Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 6 * RIDE, g = stand(p.x, p.z, p.yaw, .7), w = hop ? wheelie(t) * .42 : 0; return { ...p, y: g.y + Math.sin(w) * .66, pitch: g.pitch - w, lean: leans(RIDE, turn) }; }
const rides = (paint: number, behind: number, side: (t: number) => number, hop = false) => (t: number) => { if (t > 21) return null; const b = bike(t, behind, side(t), hop); return { x: b.x, y: b.y, z: b.z, yaw: b.yaw, pitch: b.pitch, lean: b.lean, mode: 'car' as const, car: carId('dirtbike'), paint }; };
const aims: Marksman[] = [];
/** Cans and plates for the rifles, the straw face for the bow. */
const SHOOTERS = { rifle: { arm: 'rifle' as const, u: -3.1, v: 8.3, at: [[11, 0], [12.1, 8], [13.05, 9], [13.95, 10], [14.9, 11], [15.9, 12], [17, 0]] as [number, number][] }, bow: { arm: 'bow' as const, u: 1.9, v: 8.4, at: [[11.6, 3], [13.5, 4], [15.35, 3], [17.4, 4]] as [number, number][] }, plates: { arm: 'rifle' as const, u: 5.4, v: 8.2, at: [[11.5, 5], [12.6, 6], [13.6, 7], [14.6, 5], [15.6, 6], [16.6, 7]] as [number, number][] } };

// ---- the chase: First Street from the west, then up Lincoln
let street: Line; const CH = 52, V0 = 27; const run = (t: number) => (t - CH) * V0 + 60;
function car(t: number, back: number, side: number) { const p = street.at(clamp(run(t) - back, 0, street.L - 1), side), q = street.at(clamp(run(t) - back + 9, 0, street.L - 1)), slip = Math.atan2(Math.sin(q.yaw - p.yaw), Math.cos(q.yaw - p.yaw)); return { ...p, slip, ...stand(p.x, p.z, p.yaw) }; }
const wheels = (type: string, paint: number, back: number, side: (t: number) => number, drift: number) => (t: number) => { if (t < CH - 1 || t > 69) return null; const c = car(t, back, side(t)); return { x: c.x, z: c.z, y: c.y, yaw: c.yaw + c.slip * drift, pitch: c.pitch, lean: -c.slip * .09, mode: 'car' as const, car: carId(type), paint }; };
const lights: { id: string; l: Lights }[] = [];

// ---- the skaters
const E = ERICKSON, es = Math.sin(E.yaw), ec = Math.cos(E.yaw); const park = (w: number, l: number, h = 0) => v3(E.x + w * ec + l * es, E.y + h, E.z - w * es + l * ec);
const SK = 78;
/** From the south end over the box and out of the north ramp, turning in the air. Every 6 seconds from SK on. */
function rider(t: number) {
  const u = t - SK; if (u < -3 || u > 14) return null; const w = 7, up = E.yaw + PI, back = E.yaw; let l = 0, h = 0, yaw = up, pitch = 0, air = false, trick = 0, tk = 0, push = 0; const v = 8.2;
  const box = (l: number) => l > 4.9 || l < -4.9 ? 0 : l > 1.5 ? (4.9 - l) / 3.4 * .8 : l < -1.5 ? (4.9 + l) / 3.4 * .8 : .8, tilt = Math.atan(.8 / 3.4);
  const T1 = (14.5 - 1.7) / v, FLY = .82, T2 = T1 + FLY, l2 = 1.7 - FLY * v, T3 = T2 + (l2 + 14.9) / v, R = 2, lip = Math.acos(1 - 1.6 / R), T4 = T3 + R * lip / 6.5, UP = 1.05, T5 = T4 + UP, T6 = T5 + R * lip / 6.5;
  if (u < T1) { l = 14.5 - v * u; h = box(l); pitch = l < 4.9 ? -tilt : 0; push = u < .2 ? (u + 3) % 1 * (u < -.4 ? 1 : 0) : 0; }
  else if (u < T2) { const k = (u - T1) / FLY; l = 1.7 - v * (u - T1); h = mix(.8, 0, k) + 4 * k * (1 - k) * .95; air = true; tk = 1; trick = clamp((k - .12) / .66) * PI * 2; pitch = mix(-.35, .05, k); }
  else if (u < T3) { l = l2 - v * (u - T2); }
  else if (u < T4) { const a = (u - T3) / (T4 - T3) * lip; l = -14.9 - R * Math.sin(a); h = R * (1 - Math.cos(a)); pitch = -a; }
  else if (u < T5) { const k = (u - T4) / UP; l = -14.9 - R * Math.sin(lip) - .15 * Math.sin(k * PI); h = 1.6 + 4 * k * (1 - k) * 1.35; air = true; yaw = up + PI * soft(k); pitch = mix(-lip, lip, soft(k)); }
  else if (u < T6) { const a = (1 - (u - T5) / (T6 - T5)) * lip; l = -14.9 - R * Math.sin(a); h = R * (1 - Math.cos(a)); yaw = back; pitch = a; }
  else { l = -14.9 + 6.5 * (u - T6); h = box(l); yaw = back; pitch = l > -4.9 && l < -1.5 ? -tilt : l > 1.5 && l < 4.9 ? tilt : 0; if (l > 13) return null; }
  const p = park(w - (u > T6 ? clamp((u - T6) / 2) * 5 : 0), l, h); return { x: p.x, y: p.y, z: p.z, yaw, pitch, mode: 'board' as const, ground: !air, trick, tk, push };
}
/** Round and round the bowl. */
const bowler = (t: number) => { if (t < SK - 4 || t > 90) return null; const a = -t * 1.75, r = 3.05, p = park(-5.4 + Math.cos(a) * r, 6.4 + Math.sin(a) * r * .94, .22); return { x: p.x, y: p.y, z: p.z, yaw: E.yaw + Math.atan2(Math.sin(a), -Math.cos(a)), lean: .42, mode: 'board' as const }; };
const at = (w: number, l: number, h: number, yaw: number, clip: string) => (t: number) => { if (t < SK - 5 || t > 91) return null; const p = park(w, l, h); return { x: p.x, y: p.y, z: p.z, yaw: E.yaw + yaw, clip }; };

// ---- out on the water
const paddle = (x: number, z: number, yaw: number, v: number, type: string, seed: number) => (t: number) => { if (t < 86) return null; const s = (t - 93) * v; return { x: x + Math.sin(yaw) * s, z: z + Math.cos(yaw) * s, y: lake() + Math.sin(t * 1.5 + seed) * .05, yaw, pitch: Math.sin(t * 1.3 + seed) * .02, lean: Math.sin(t * 1.1 + seed) * .03, mode: 'car' as const, car: carId(type), paint: 0 }; };
/** The helicopter: with the camera from the forest to the fair, and again over the harbor. */
function copter(t: number) { if (t > 47) return null; const k = (t - 26) / 8, x = mix(-4050, -3690, k), z = mix(1130, 330, k); return { x, z, y: Math.max(ground(x, z), 0) + 52 + Math.sin(t * .8) * 2, yaw: Math.atan2(360, -800), pitch: .14, lean: Math.sin(t * .6) * .05, mode: 'plane' as const, car: planeId('redcopter'), push: .9, ground: false }; }

const LOOKS = (n: number, o: Partial<Look> = {}): Look => ({ ...randomLook(n), ...o });
export async function cast() {
  const r = G.game.gps.find(-560, -330, -386, 520, true)!; street = new Line(r.p.map(q => [q[0], q[1]] as P2), 6);
  const J = stage; await loadBack(); { const w: P2[] = [], q = back.gravel!; for (let s = S0; s < S0 + 640; s += 4) { const p = q.at(s); w.push([p.x, p.z]); } gravel = new Line(w, 9); } dirtRiders.update = () => { };
  await J.join('bike1', LOOKS(71, { shape: 'm0', tint: '#c9502c' }), rides(5, 0, () => 1, true)); await J.join('bike2', LOOKS(72, { shape: 'f0', tint: '#2a6f9a' }), rides(4, 8, t => -.9 + Math.sin(t * .7) * .25)); await J.join('bike3', LOOKS(73, { shape: 'm1', tint: '#38663f' }), rides(9, 17, t => .9 + Math.sin(t * .8 + 1) * .25));
  { const s = back.info!.spots[SPOT]; for (const [id, c] of Object.entries(SHOOTERS)) { const m = new Marksman(id, s, c); await m.init(); await J.join(id, LOOKS(81 + aims.length, { h: 1 }), t => t > 24 ? null : m.place()); aims.push(m); } }
  { const up = G.others.update.bind(G.others); G.others.update = (dt: number) => { up(dt); if (now < 22 && dt > 0) aims.forEach(m => m.step(now, dt, SPOT)); }; }
  await J.join('getaway', LOOKS(11), wheels('car7', 5, 0, t => Math.sin(t * .9) * .9, 1.5)); await J.join('cop1', LOOKS(12), wheels('police', 0, 11, t => -2.6 + Math.sin(t * .7) * .7, .9)); await J.join('cop2', LOOKS(13), wheels('police', 0, 17, t => 2.4 + Math.sin(t * .8 + 2) * .6, .7));
  for (const id of ['cop1', 'cop2']) lights.push({ id, l: new Lights(1.46) });
  await J.join('skater', LOOKS(21, { shape: 'm', tint: '#ff8a66' }), rider); await J.join('bowler', LOOKS(34, { tint: '#2f8f97' }), bowler);
  await J.join('fan1', LOOKS(41), at(1.2, -3, 0, 1.3, 'Emote_Hype')); await J.join('fan2', LOOKS(42), at(1.4, -4.3, 0, 1.5, 'Idle_FoldArms_Loop')); await J.join('fan3', LOOKS(43), at(.6, -6, 0, 1.9, 'Emote_Wave'));
  await J.join('kayak1', LOOKS(51), paddle(771, -592, 1.25, 1.5, 'kayak', 0)); await J.join('kayak2', LOOKS(52), paddle(762, -604, 1.4, 1.4, 'kayak', 2)); await J.join('skiff', LOOKS(53), paddle(799, -612, 2.6, 3, 'skiff', 4));
  await J.join('pilot', LOOKS(61), copter);
}

// ---- things that have to be set going by hand
const pb = paintball as unknown as { rules: typeof paintball.rules; bots: Bot[]; hear(e: unknown): void; now: number }; let match = 0;
/** Three against three, all of them computer players: the camera is nobody's opponent. */
function paint(dt: number, t: number) {
  const R = pb.rules, now = G.t * 1000; if (!match) { match = 1; R.reset(); for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) { const id = 'bot' + (k * 3 + i); R.join(id, now, id, k); const w = R.who.get(id)!, b = new Bot(id, k, w.slot, .5 + i * .1, 320 + k * 90 + i * 13); pb.bots.push(b); b.place(); } R.go('bot0', now); roundT = 60; R.out = () => { }; /* nobody leaves the field while the camera is on it */ }
  if (R.phase === 'count' && t > 43.4) { R.startAt = now; pb.bots.forEach((b, i) => { const c = [9, 10, 11, 22, 23, 24][i], k = COVER[c], q = b as unknown as { u: number; v: number; go(i: number): void }; q.u = k.u - (i < 3 ? 1 : -1) * (k.back + 1.5); q.v = k.v; q.go(c); }); } for (const b of pb.bots) { const q = b as unknown as { mode: string; t: number; peeks: number; pushed: number }; q.peeks = q.pushed = 0; if (q.mode === 'hide') q.t = Math.min(q.t, .25); /* up and shooting */ const foes = [...R.who.values()].filter(w => w.team !== b.team && !w.out).map(w => pb.bots.find(q => q.id === w.id)!.where()), mates = new Set(pb.bots.filter(q => q !== b && q.team === b.team && q.mode !== 'out').map(q => (q as unknown as { cover: number }).cover)); b.step(dt, R, now, R.phase === 'run' ? foes : [], mates, roundT += dt / 6); }
  R.tick(now, id => pb.bots.find(b => b.id === id)?.where() ?? null); for (const e of R.take()) pb.hear(e);
}
let roundT = 0; const once = new Set<string>(); const cue = (t: number, at: number, id: string, f: () => void) => { if (t >= at && !once.has(id)) { once.add(id); f(); } };
/** Before each step of the game. */
let now = 0;
export function direct(t: number, dt: number) {
  now = t;   G.world.sky.fair = .24; G.set.traffic = t > 40 && t < 72 ? 0 : 1;
  if (fair.derby) cue(t, 32, 'derby', () => { fair.derby!.reset(); fair.derby!.t = -.5; });
  if (t > 41 && t < 56) paint(dt, t); cue(t, 58, 'paint over', () => { for (const b of pb.bots) b.free(); pb.bots = []; pb.rules.reset(); });
  cue(t, 66, 'bash', () => { const R = vanBash.rules; R.tick(G.t * 1000); R.go('me', G.t * 1000, 'Everybody'); });
  if (once.has('bash')) { const R = vanBash.rules as unknown as { phase: string; at: number }; if (R.phase === 'count') R.at = Math.min(R.at, G.t * 1000 + 600); }
  cue(t, 98, 'show', () => { visit('fourth'); (fireworks as unknown as { ran: number }).ran = 240 - 58; });
}
/** After the stand-ins have moved. */
export function dress() { for (const { id, l } of lights) { const c = stage.cast.get(id)?.o.car; if (!c) continue; if (l.g.parent !== c.g) c.g.add(l.g); l.set(true); } }

const field = (u: number, v: number, h: number) => { const [x, z] = toWorld(u, v); return over(x, z, h); };
/** Beside the car that is being chased: metres ahead of it, to its right, and up. */
const by = (f: number, r: number, h: number, lag = 0) => (t: number) => { const c = car(t - lag, 0, 0), s = Math.sin(c.yaw), q = Math.cos(c.yaw); return v3(c.x + s * f - q * r, c.y + h, c.z + q * f + s * r); };
/** Beside the skater, along the park's own two ways. */
const ride = (w: number, l: number, h: number) => (t: number) => { const r = rider(clamp(t, SK - .5, SK + 9)); const o = park(w, l); return r ? v3(r.x + o.x - E.x, r.y + h, r.z + o.z - E.z) : park(7 + w, l, h); };
/** Beside the helicopter: ahead, to its right, up. */
const air = (f: number, r: number, h: number) => (t: number) => { const c = copter(Math.min(t - .17, 46))!, s = Math.sin(c.yaw), q = Math.cos(c.yaw); return v3(c.x + s * f - q * r, c.y + h, c.z + q * f + s * r); };
/** Beside the van in its own frame: x to its side, z along it. */
const van = (x: number, z: number, h: number) => { const [a, b] = toMap(x, z); return over(a, b, h); };

/** Beside the leading bike: ahead, to its right, up. The stand-ins are drawn a sixth of a second late. */
const moto = (f: number, r: number, h: number) => (t: number) => { const b = bike(t - .17, 0, 0), s = Math.sin(b.yaw), q = Math.cos(b.yaw); return v3(b.x + s * f - q * r, ground(b.x, b.z) + h, b.z + q * f + s * r); };
/** On the pull-off: to the shooters' right, away from the road, up. */
const pad = (u: number, v: number, h: number) => { const [x, z] = padMap(back.info!.spots[SPOT], u, v); return over(x, z, h); };

const keys = (): Key[] => [
  // Little River Road: with the dirt bikes, off to the targets, and up over the ridge
  { t: 0, p: moto(8.5, -.9, .7), look: moto(0, .5, 1.05), hour: 12.3, light: 1.9, fov: 50 },
  { t: 3.2, p: moto(5.4, -1.5, 1.1), look: moto(-3, .3, 1), hour: 12.3, light: 1.9 },
  { t: 5.4, p: moto(1.5, -3, 1.7), look: moto(-1, .6, 1), hour: 12.3, light: 1.9 },
  { t: 7.4, p: moto(-6, -1.6, 2.3), look: moto(5, .4, 1), hour: 12.3, light: 1.9 },
  { t: 9, p: moto(-9, 0, 3.2), look: moto(10, 0, 1), hour: 12.3, light: 1.9 },
  { t: 10.9, p: pad(-20, .2, 2.8), look: pad(-5, 6, 1.3), hour: 12.3, light: 1.9 },
  { t: 12.3, p: pad(-8, 3.2, 2.2), look: pad(-1, 13, 1.2), hour: 12.3, light: 2.1 },
  { t: 13.8, p: pad(-4.4, 5.9, 1.95), look: pad(-4.2, 20, .9), hour: 12.3, light: 2.1, fov: 50 },
  { t: 15.5, p: pad(.5, 6, 1.85), look: pad(1.9, 22, 1), hour: 12.3, light: 2.1, fov: 46 },
  { t: 17, p: pad(3.6, 2.6, 3.6), look: pad(4, 24, 1.5), hour: 12.3, light: 2.1 },
  { t: 18.6, p: pad(0, 11, 60), look: over(-7150, 5400, 60), hour: 12.3 },
  { t: 21.2, p: over(-6900, 5100, 190), look: over(-5000, 2300, 60), hour: 12.3 },
  { t: 23.6, p: over(-5650, 3300, 150), look: over(-4100, 1000, 40), hour: 12.3 },
  // over the woods with the helicopter
  { t: 26, p: air(-13, 6, 3), look: air(6, 0, -2), hour: 12.3 },
  { t: 28.5, p: air(-8, -8, 2), look: air(14, 0, -5), hour: 12.35 },
  // the fair: into the derby, over the stand, along the midway and round the wheel
  { t: 31, p: over(-3640, 335, 42), look: over(-3535, 228, 0), hour: 12.4 },
  { t: 33.4, p: over(-3553, 247, 3.4), look: over(-3524, 220, .8), hour: 12.6 },
  { t: 34.9, p: over(-3520, 226, 5.5), look: over(-3508, 192, 5), hour: 12.85 },
  { t: 36, p: over(-3526, 205, 19), look: over(-3560, 135, 4), hour: 13 },
  { t: 37, p: over(-3536, 163, 13), look: over(-3575, 118, 3), hour: 13.2 },
  { t: 39, p: over(-3590, 121, 6.5), look: over(-3620, 107, 9.5), hour: 13.5 },
  { t: 40.1, p: over(-3582, 124, 27), look: over(-3560, 85, 12), hour: 13.65 },
  { t: 41.2, p: over(-3530, 100, 48), look: over(-3300, 40, 20), hour: 13.8 },
  // east over the port
  { t: 43, p: over(-3000, -160, 80), look: over(-625, -484, 10), hour: 14.4 },
  { t: 45.4, p: field(52, 6, 20), look: field(-6, 2, 1), hour: 15 },
  { t: 47.1, p: field(13, 4.6, 3), look: field(0, 3.4, 1.2), hour: 15.2 },
  { t: 48.6, p: field(4, 3, 3.5), look: field(-6, 5.6, 1.1), hour: 15.45 },
  { t: 49.9, p: field(-3.6, -1.2, 3.5), look: field(-11, -.5, 1.2), hour: 15.7 },
  { t: 51.2, p: field(-20, -4, 11), look: over(-440, -225, 2), hour: 16 },
  // the chase
  { t: 53.4, p: by(-38, 2, 15), look: by(6, 0, 1), hour: 16.4 },
  { t: 55.6, p: by(-5, -4.5, 2.2), look: by(1.5, 0, .8), hour: 16.6 },
  { t: 56.5, p: by(3.5, -4, 1.9), look: by(-1, 0, .8), hour: 16.7 },
  { t: 57.7, p: by(9.5, .6, 1.5), look: by(-12, 0, 1), hour: 16.8 },
  { t: 59.4, p: by(12, 3, 7), look: by(-8, 0, 1), hour: 16.95 },
  { t: 60.8, p: by(9, 20, 31), look: by(-16, 6, 0), hour: 17.1 },
  { t: 62.1, p: over(-326, -68, 44), look: over(-440, 40, 4), hour: 17.18 },
  { t: 63.4, p: over(-318, 20, 52), look: over(-375, 300, 6), hour: 17.25 },
  // the van
  { t: 65.6, p: over(-325, 450, 30), look: van(0, 0, 2), hour: 17.4 },
  { t: 67.8, p: van(10, -5, 3.4), look: van(0, 0, 1.1), hour: 17.6 },
  { t: 69.6, p: van(6.3, 0, 2.5), look: van(0, 0, 1), hour: 17.8 },
  { t: 71.2, p: van(6, 4, 3), look: van(0, 0, 1), hour: 17.9 },
  { t: 72.7, p: van(14, 7, 20), look: van(-8, 0, 1), hour: 18 },
  { t: 73.9, p: over(-190, 610, 62), look: over(400, 710, 5), hour: 18.1 },
  // the skate park
  { t: 75.2, p: over(260, 690, 60), look: over(700, 750, 5), hour: 18.2 },
  { t: 76.7, p: over(648, 700, 20), look: ride(0, 0, 1), hour: 18.3 },
  { t: 78, p: park(-1, 13, 3), look: ride(0, -1, .9), hour: 18.4 },
  { t: 79.9, p: ride(-4.2, 1, 1.1), look: ride(0, -.6, .9), hour: 18.5 },
  { t: 81.6, p: park(1.5, -11.4, 1.5), look: ride(0, 0, .7), hour: 18.6 },
  { t: 83.2, p: park(0, -8, 2.4), look: ride(0, 0, .8), hour: 18.65 },
  { t: 85, p: park(-1.5, -1, 5), look: park(-5.4, 6.4, .6), hour: 18.75 },
  { t: 85.9, p: over(742, 745, 13), look: over(718, 745, 2), hour: 18.82 },
  { t: 86.6, p: over(740, 736, 24), look: over(690, 700, 3), hour: 18.88 },
  { t: 87.4, p: over(745, 680, 40), look: over(690, 560, 4), hour: 18.94 },
  { t: 88.3, p: over(775, 460, 56), look: over(745, 60, 4), hour: 19 },
  // the harbor at the end of the day
  { t: 89.6, p: over(830, 60, 60), look: over(800, -500, 2), hour: 19.1 },
  { t: 91.2, p: over(811, -308, 6), look: over(790, -480, 1.5), hour: 19.2 },
  { t: 93, p: over(788, -560, 5), look: over(772, -615, 1), hour: 19.3 },
  { t: 95.4, p: over(781, -637, 2.8), look: over(795, -662, 2.6), hour: 19.5, fov: 60 },
  { t: 98, p: over(752, -712, 6), look: over(770, -668, 2), hour: 19.8 },
  { t: 101.5, p: over(520, -860, 22), look: over(330, -400, 55), hour: 20.05, fov: 64 },
  { t: 106.5, p: over(330, -850, 34), look: over(300, -380, 95), hour: 20.2, fov: 70 },
  { t: 112, p: over(170, -930, 60), look: over(270, -380, 110), hour: 20.36, fov: 72 },
];
export const path = () => { const K = keys(); for (const k of K) for (const q of [k.p, k.look]) if (q instanceof THREE.Vector3 && q.y === 0) q.y = Math.max(ground(q.x, q.z), 0) + 62; return new Path(K); };
