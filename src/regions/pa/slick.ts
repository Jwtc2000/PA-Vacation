/** Rain, snow and loose gravel under a car's tyres. On a wet road the tail steps out a little in a fast bend, and braking takes longer; on snow both are a lot worse, and the road up to Hurricane Ridge
 *  is in snow all winter above the snow line, whatever falls in town. Dry, or with the setting `slick` off, a car drives exactly as it always did.
 *  Little River Road is gravel: there the tail goes out before the front does, and a car that brakes slides on the stones, wet or dry.
 *  The car keeps one sideways speed, `side` in shove.ts, positive to its left (yaw grows that way). It comes from blows and, here, from asking more of the tyres than they can give. */
import { G, clamp, damp } from '../../core/ctx';
import { REGION } from '../../core/region';
import { skids } from '../../vehicles/skid';
import { U } from '../../world/materials';
import { inBore } from './shelter';
import { onGravel } from './backroads/roads';

/** How wet and how snowy the road is, 0 to 1. Snow takes the place of wet. g: loose gravel, 1 or nothing. */
export interface Road { w: number; s: number; g?: number }
const DRY: Road = { w: 0, s: 0 };
/** What tyres hold, in m/s²: around a bend, on the brakes and pulling away. Cars here corner and brake far harder than real ones, so these are high too. The first is a soaked road, the second one deep in snow, the third dry gravel. */
export const HOLD = { bend: [18, 5.5, 11.5], brake: [10, 4.5, 8], pull: [10, 4.2, 8.5] } as const;
/** How far past what the tyres hold the wheel can still turn the car. More, and it swaps ends too easily. */ const OVER = 1.35;
/** How quickly the nose comes round to where the car is really going, a second. */ const ALIGN = .9;
/** What the handbrake leaves of the hold in a bend. */ const LOCKED = .5;

/** From how wet it is and how much of the ground is covered. */
export function road(wet: number, cover: number): Road { const k = clamp((cover - .2) / .7, 0, 1), s = k * k * (3 - 2 * k); return { w: clamp(wet, 0, 1) * (1 - s), s }; }
/** The hold on a road: without limit when dry, and less and less from there, with no step anywhere. */
export function hold([wet, snow, grit]: readonly [number, number, number], r: Road) { const q = r.w / wet * (r.g ? .4 : 1) /* water runs off between the stones */ + r.s / snow + (r.g ?? 0) * (1 - r.s) / grit; return q ? 1 / q : Infinity; }
/** What a speed can become in dt when the tyres have a say. */
export function limit(from: number, to: number, r: Road, dt: number) { const most = hold(Math.abs(to) < Math.abs(from) ? HOLD.brake : HOLD.pull, r) * dt; return most < Infinity ? clamp(to, from - most, from + most) : to; }
/** The share of the tyres' hold that this change of speed takes, 0 to 1. */
export const spent = (from: number, to: number, r: Road, dt: number) => dt ? Math.min(1, Math.abs(to - from) / dt / hold(Math.abs(to) < Math.abs(from) ? HOLD.brake : HOLD.pull, r)) : 0;
/** Some cars cope better: four driven wheels in snow, and long heavy ones worse. */
export const suits = (type: string, len: number, r: Road) => type === 'dirtbike' ? r.g ? 1.4 : 1 : len > 6.5 ? 1 - .15 * r.s : ['car4', 'car5', 'car8', 'pickup'].includes(type) ? 1 + .2 * r.s + .12 * (r.g ?? 0) : 1;

/** One moment of a bend: turn is how fast the wheel asks the car to turn, grip what the tyres and the car are worth (1 is usual), used the share of the hold spent on speeding up or braking.
 *  Returns the speed along the nose, the speed sideways, and how fast the car really turns. */
export function bend(speed: number, side: number, turn: number, r: Road, grip: number, used: number, hand: boolean, dt: number) {
  if (!dt) return { speed, side, turn }; const most = hold(HOLD.bend, r); if (most === Infinity) return { speed, side: side * (1 - damp(5, dt)), turn }; const k = grip * Math.sqrt(1 - Math.min(.8, used) ** 2) * (hand ? LOCKED : 1), can = most * k, v = Math.abs(speed); if (!hand && v > .1) { const top = OVER * can / v; turn = clamp(turn, -top, top); }
  if (speed > 2 && !hand) turn += Math.atan2(side, speed) * ALIGN * Math.max(r.w, r.s, .7 * (r.g ?? 0));
  const s = Math.sin(turn * dt), c = Math.cos(turn * dt), ask = -speed * s, got = clamp(ask, -can * dt, can * dt), lost = ask ? 1 - got / ask : 0, on = speed * (1 - (1 - c) * lost) + side * s, left = can * dt - Math.abs(got), had = Math.hypot(speed, side); let out = side * c + ask - got;
  out -= clamp(out * damp(5, dt), -left, left); const now = Math.hypot(on, out), fit = now > had ? had / now : 1; /* a slide never makes speed */ return { speed: on * fit, side: out * fit, turn };
}

// ---------------- in the game
let told = 0;
/** The road where a car is. */
export function under(x: number, z: number): Road {
  if (REGION.uw || !G.set.slick) return DRY; const bore = REGION.id === 'pa' && inBore(x, z); const q = road(G.world.sky.cur.wet * (bore ? .4 : 1), bore ? 0 : U.uSnow.value); if (onGravel(x, z)) q.g = 1; return q;
}
/** How fast other drivers go for the weather, as a share of the usual. */
export const ease = (r: Road) => 1 - .1 * r.w - .38 * r.s - .12 * (r.g ?? 0) * (1 - r.s);
/** What is left of the hold of a car that was knocked loose (crash.ts). */
export const loose = (r: Road) => 1 / (1 + .35 * r.w + 1.5 * r.s + .4 * (r.g ?? 0));
/** The marks and the sound of a car sliding: tracks down to the road in snow, a short squeal in the wet. Says once a session why the car behaves like this. */
export function show(r: Road, c: { x: number; y: number; z: number; yaw: number; len: number }, speed: number, side: number, ground: boolean) {
  const loose = !!r.g && r.s < .3; if (loose && !(told & 4) && Math.abs(speed) > 5) { told |= 4; G.ui.toast('It is loose. Slow down before the bends and brake early: some of them have a long way down beside them.', 'note', 'Gravel road'); } if (loose) { skids.lift('tyre1'); skids.lift('tyre-1'); G.snd.skid(0); return; } /* stones neither squeal nor take a mark: src/regions/pa/backroads/dust.ts shows the slide */
  const slip = Math.abs(side), thrown = !!G.veh.shove?.thrown, on = ground && slip > (r.s > .3 ? .8 : 1.6) && (thrown /* by a blow, on a dry road too */ || r.w + r.s > .1), fx = Math.sin(c.yaw) * c.len * .31, fz = Math.cos(c.yaw) * c.len * .31;
  for (const e of [1, -1]) if (on && (thrown || r.s > .3)) skids.wheels('tyre' + e, c.x + fx * e, c.y, c.z + fz * e, c.yaw + Math.PI / 2); else skids.lift('tyre' + e);
  G.snd.skid(on ? clamp((slip - 1) / 7, 0, .5) * (1 - .8 * r.s) : 0);
  const kind = r.s > .5 ? 2 : r.w > .6 ? 1 : 0; if (kind && !(told & kind) && Math.abs(speed) > 5) { told |= kind; G.ui.toast(kind === 2 ? 'Brake early and turn gently. You can turn this off in Settings, under Game.' : 'Fast bends slide a little and braking takes longer. You can turn this off in Settings, under Game.', 'note', kind === 2 ? 'Snow on the road' : 'Wet road'); }
}
