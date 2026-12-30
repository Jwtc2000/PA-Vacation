/** Sounds as words, for players who don't hear them: "Ship's horn, to your left". src/audio/sound.ts reports what it plays, and src/regions/pa/sounds.ts first says where it comes from.
 *  Only sounds that tell something about the world: not the player's own steps, menus or music. The rules in the first half have no screen, for tests/pa_captions.test.ts. */
import { G } from '../core/ctx';
import { h } from '../ui/dom';

/** What each recording is called. One that is missing here is never written. */
export const WORDS: Record<string, string> = {
  horn: 'Car horn', ferryhorn: 'Ferry horn', foghorn: 'Foghorn', buoy: 'Bell buoy', rigging: 'Ropes tapping on masts', airbrake: 'Air brakes', busdoor: 'Bus doors', crash: 'Crash', smash: 'Something breaks', thud: 'Thud', skid: 'Tires squeal', bikebell: 'Bike bell', starter: 'An engine starts',
  gull: 'Gulls', crow: 'Crow', songbird: 'Birdsong', eagle: 'Eagle', owl: 'Owl', fardog: 'Dog barks far away', dog_bark: 'Dog barks', dog_howl: 'Dog howls', dog_whine: 'Dog whines', roy_honk: 'Honk', body_fall: 'Someone falls', crowd_cheer: 'Cheering', crowd_ooh: 'The crowd gasps',
  ref_whistle: 'Whistle', roy_firework: 'Fireworks', roy_fanfare: 'Fanfare', plunge: 'A big splash', spray: 'Spray', geyser: 'Water shoots up', quake: 'Rumbling', erupt: 'A loud blast', rock_break: 'Rock breaks', impact_heavy: 'A heavy thump', crack: 'A crack', bash_metal: 'A bat hits the van', bash_glass: 'Glass breaks', bash_crack: 'Glass cracks', bash_clank: 'A car part hits the ground', paint_shot: 'Paintball shots', paint_horn: 'Air horn', radio: 'The taxi radio crackles',
};
/** Too quiet to be noticed; seconds before the same thing is written again; seconds a line stays; lines at once. */
export const FAINT = .03, AGAIN = 6, STAY = 3.2, LINES = 3;
/** Which way something is, seen from a player whose camera looks along `yaw` (0 is towards +z, as atan2(x, z)). Close by, it is simply there. */
export function way(dx: number, dz: number, yaw: number): string {
  if (Math.hypot(dx, dz) < 4) return ''; const a = Math.atan2(dx, dz) - yaw, s = Math.sin(a), c = Math.cos(a); return Math.abs(s) > .7 ? s > 0 ? 'to your left' : 'to your right' : c > 0 ? 'ahead' : 'behind you';
}
/** Decides what is written and for how long. t: seconds on any steady clock. */
export class Lines {
  private last = new Map<string, number>(); all: { t: string; from: number; till: number }[] = [];
  add(what: string, where: string, t: number, stay = STAY) { if (t - (this.last.get(what) ?? -1e9) < AGAIN) return false; this.last.set(what, t); this.all.push({ t: where ? `${what}, ${where}` : what, from: t, till: t + stay }); while (this.all.length > LINES) this.all.shift(); return true; }
  now(t: number) { this.all = this.all.filter(l => l.till > t); return this.all.filter(l => l.from <= t).map(l => l.t); }
}
/** A car that will be here within a few seconds and is not in front of the camera, or null. */
export function coming<T extends { x: number; z: number; vx: number; vz: number }>(L: Iterable<T>, x: number, z: number, yaw: number): T | null {
  for (const c of L) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), v = Math.hypot(c.vx, c.vz); if (d > 40 || d < 2 || v < 3) continue; const near = (dx * c.vx + dz * c.vz) / v; if (near < 0 || near / v > 3 || Math.abs(dx * c.vz - dz * c.vx) / v > 4.5) continue; if (way(-dx, -dz, yaw) !== 'ahead') return c; } return null;
}

const lines = new Lines(); let at: [number, number] | null = null, el: HTMLElement | undefined, seen = '', look = 0; const was = new Map<object, [number, number]>();
const clock = () => performance.now() / 1000, facing = () => { const e = G.cam.matrixWorld.elements; return Math.atan2(-e[8], -e[10]); };
/** Runs f, whose sounds come from a place in the world. */
export function from<T>(x: number, z: number, f: () => T): T { at = [x, z]; try { return f(); } finally { at = null; } }
/** A recording starts, v loud. */
export function heard(n: string, v: number) { if (!G.set.soundText || !Object.hasOwn(WORDS, n) || v < FAINT || !G.playing) return; const p = G.player.p; lines.add(WORDS[n], at ? way(at[0] - p.x, at[1] - p.z, facing()) : '', clock(), STAY * G.set.linger); }
/** Every frame, from the HUD. */
export function captions(dt: number, hidden: boolean) {
  if (!G.set.soundText) { if (el) { el.remove(); el = undefined; seen = ''; } return; } const t = clock(), p = G.player.p;
  if ((look -= dt) < 0) {
    const d = .25 - look; look = .25; const L = []; for (const c of G.veh.traffic) { const o = was.get(c); was.set(c, [c.p.x, c.p.z]); if (o) L.push({ x: c.p.x, z: c.p.z, vx: (c.p.x - o[0]) / d, vz: (c.p.z - o[1]) / d }); } if (was.size > 200) was.clear();
    if (!G.veh.cur && !hidden && G.playing) { const c = coming(L, p.x, p.z, facing()); if (c) lines.add('Car coming', way(c.x - p.x, c.z - p.z, facing()), t, STAY * G.set.linger); }
  }
  const k = hidden ? '' : lines.now(t).join('\n'); if (k === seen) return; seen = k; if (!el) { el = h('div', 'heard'); el.setAttribute('role', 'log'); G.ui.dock(el); } el.replaceChildren(...k ? k.split('\n').map(q => h('p', '', q)) : []);
}
