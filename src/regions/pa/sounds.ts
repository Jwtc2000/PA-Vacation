/** What Port Angeles sounds like: the sea, the town, the weather, the birds, the traffic and the ferry, each only where and when it belongs.
 *  src/audio/sound.ts hands over its player and asks here first; on the campus none of this exists. The recordings are public domain (tools/pa/make_sounds.py).
 *  To keep it from wearing on anyone: every sound has several takes dealt in turn (Bag), nothing regular runs to a beat (Now), calls keep their distance
 *  from each other (Gate), and steady sounds breathe, sink under an engine and leave when their reason does. */
import { G, clamp, lerp } from '../../core/ctx';
import { REGION } from '../../core/region';
import { dull, fall, Gate, Now, side } from '../../audio/variety';
import { CARS } from '../../vehicles/models';
import { U } from '../../world/materials';
import { from } from '../../settings/captions';
import type { Stream } from '../../world/streams';
import { localClock } from './transit';
import { eagle } from './eagle';
import { air } from './planes/jump';
import { onGravel } from './backroads/roads';
import { dirtRiders } from './backroads/riders';
import { calls, shipAt, type Ship } from './fleet/sailing';
import { Auto, Motor, stretches, type Kind, type Marks, type Stretch } from './motor';

/** What sound.ts lends: its context, a bus by name, its one-shot player and its loops. */
export interface Deck { ctx: AudioContext; bus(n: string): AudioNode; smp(n: string, v: number, out?: AudioNode, rate?: number, vary?: number, at?: number): AudioBufferSourceNode | null; level(n: string, v: number, rate?: number, ease?: number): void; loop(n: string): { b: AudioBuffer; at: number; end: number; v: number } | null; /** Every take of a sound. */ takes(n: string): AudioBuffer[] }

/** The spine of Ediz Hook from west to east. North of it is the open Strait, south of it the harbour it shelters. */
const HOOK: [number, number][] = [[-2700, -1800], [-1900, -2230], [-700, -2560], [700, -2560], [1900, -2450], [2450, -2380]], TIP = HOOK[HOOK.length - 1], MARINA = [-1650, -830], BUOY = [1500, -1500];
/** 1 where the water at x, z is open to the Strait's waves, 0 behind the hook. */
export function openWater(x: number, z: number) { if (x > TIP[0] || x < HOOK[0][0]) return 1; let i = 1; while (HOOK[i][0] < x) i++; const [a, b] = [HOOK[i - 1], HOOK[i]]; return z < lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])) ? 1 : 0; }
/** 1 downtown, falling to 0 where the houses end. */
export const townAt = (x: number, z: number) => clamp(1 - (Math.hypot((x + 100) * .7, z - 200) - 700) / 1700, 0, 1);
/** What the ship does that is worth a blast of the horn: it casts off, or it comes to a stop off the berth to turn round. A clock that jumps gives none. */
export function blast(was: Ship | null, now: Ship | null): 'out' | 'in' | null { if (!was || !now || Math.hypot(was.x - now.x, was.z - now.z) > 60) return null; return was.docked && !now.docked ? 'out' : !was.docked && was.v > 0 && now.v === 0 && !now.docked ? 'in' : null; }
/** Which sound a knock makes: a light one is a thud, a hard one breaks things, and in between it is both. */
export const knock = (v: number) => ({ thud: v < .75 ? .35 + v * .8 : .9, smash: v < .4 ? 0 : (v - .3) / .7 });
/** How loud the engine is after t seconds at a steady speed: it settles into the background, and comes back when the driver does something. */
export const cruise = (t: number) => 1 - .45 * clamp((t - 2) / 5, 0, 1);

/** Snow swallows sound: 1 with none about, .45 when it lies deep or falls thickly. */
export const hush = (lying: number, falling: number) => 1 - .55 * clamp(Math.max(lying, falling), 0, 1);

/** Which engine a car has: V8s in the pickups, off-roaders and big old cars, a rattly small one in the old cars, a sporty one, trucks' diesels, and an ordinary one in the rest. */
const KIND: Record<string, Kind> = { pickup: 'v8', car5: 'v8', lifted: 'v8', car4: 'v8', bokaroo: 'v8', doutrive: 'v8', sedan2: 'v8', van: 'v8', police: 'v8', uwfm: 'v8', sedan: 'old', wagon: 'old', hatch: 'old', compact: 'old', car6: 'old', car1: 'sport', car7: 'sport', dirtbike: 'sport' };
export const kindOf = (type: string, len: number): Kind => len > 6 || /truck|bus$|ambulance|fireengine|flatbed|delivery/.test(type) ? 'truck' : KIND[type] ?? 'car';
/** How fast each engine turns where an ordinary one turns at rpm. */
export const turns: Record<Kind, (rpm: number) => number> = { car: r => r, old: r => 1090 + (r - 800) * .78, sport: r => 1000 + (r - 800) * 1.2, v8: r => 760 + (r - 800) * .55, truck: r => 720 + (r - 800) * .42 };
/** The recordings are not equally rich, so some are turned down to match. */
const EVEN: Record<Kind, number> = { car: 1, old: .8, sport: .9, v8: 1, truck: .8 };

/** Something with an engine near the player. */
export interface Mover { key: unknown; type: string; x: number; z: number; heavy: boolean }
interface Voice { key: unknown; x: number; z: number; v: number; seen: number; s?: AudioBufferSourceNode; f: BiquadFilterNode; g: GainNode; p: StereoPannerNode; rate: number; heavy: boolean; m?: Motor; box: Auto; pull: number }
/** Cars are heard within FAR metres; at most this many at once, the nearest ones. */
const FAR = 75, VOICES = 4;
/** The mix: the steady layers under everything, and the calls that stand out of them. */
const LAYER = 1.15, CALL = 1.15;

export class PaSounds {
  private gate = new Gate(); private voices: Voice[] = []; private foot0 = 1; private in: { type: string } | null = null; private inAt = -9; private steady = 0; private rpm = 0; private skidT = 0; private dt = 1 / 60;
  private shore = { d: 999, open: 0, x: 0, z: 0, t: 0 }; private ship: Ship | null = null; private leaves = 0; private shipT = 0; private winter = 1; private gust = .5; private doors = new Map<unknown, boolean>();
  private gull = new Now(14, 48); private crow = new Now(35, 110); private song = new Now(16, 55); private cry = new Now(50, 140); private owl = new Now(50, 150); private dog = new Now(55, 170); private rig = new Now(11, 34); private bell = new Now(9, 32); private fog = new Now(38, 70);
  constructor(private d: Deck, private marks?: Record<Kind, Marks>) { void fetch(REGION.data + 'streams.json').then(r => r.json()).then((j: { s: Stream[] }) => { this.beds = j.s.flatMap(q => { const o: number[] = []; for (let i = 0; i < q.p.length; i += 12) o.push(q.p[i], q.p[i + 2]); return o; }); }).catch(() => { /* no creek, no sound of it */ }); }
  private get t() { return this.d.ctx.currentTime; }
  private get sky() { return G.world.sky; }
  /** Plays one take somewhere in the world: quieter, duller and to one side as it should be from here. ref is how far it carries at full loudness. */
  at(n: string, x: number, z: number, v = 1, ref = 12, far = 160, rate = 1, vary = .06, bus = 'sfx') {
    const p = G.player.p, D = Math.hypot(x - p.x, z - p.z), k = v * fall(D, ref, far) * (bus === 'amb' ? CALL : 1); if (k < .004) return false; const c = this.d.ctx, f = c.createBiquadFilter(), o = c.createStereoPanner(); f.type = 'lowpass'; f.frequency.value = dull(D); o.pan.value = side(x - p.x, z - p.z, this.facing());
    f.connect(o); o.connect(this.d.bus(bus)); const s = from(x, z, () => this.d.smp(n, k * (.85 + Math.random() * .3), f, rate, vary)); if (!s) { o.disconnect(); return false; } s.addEventListener('ended', () => { f.disconnect(); o.disconnect(); }); return true;
  }
  private facing() { const e = G.cam.matrixWorld.elements; return Math.atan2(-e[8], -e[10]); }
  /** Somewhere d0 to d1 metres off, any direction. */
  private round(n: string, d0: number, d1: number, v: number, vary = .08) { const a = Math.random() * 6.283, d = d0 + Math.random() * (d1 - d0), p = G.player.p; return this.at(n, p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, v, 40, 600, 1, vary, 'amb'); }

  /** A footfall: the ground decides the takes, left and right differ a little, and walking is much quieter than running. */
  foot(s: string, v: number) {
    if (s === 'land' || s === 'jump') return false; const p = G.player.p, over = G.world.T.at(p.x, p.z) < G.world.meta.lake && p.y > G.world.meta.lake + .2, n = over ? 'dock' : onGravel(p.x, p.z) ? 'gravel' : s === 'hard' ? 'concrete' : s === 'grass' || s === 'dirt' ? s : 'concrete';
    const snow = U.uSnow.value > .3 && n !== 'dock' && (s === 'grass' || s === 'dirt' || s === 'hard') /* what sound.ts does in snow, snow.ts */;
    this.foot0 = -this.foot0; const k = v * (.5 + Math.random() * .28), lr = 1 + this.foot0 * .025; if (snow) this.d.smp('step_snow', k * (n === 'concrete' ? .6 : 1), undefined, lr, .07); if (!snow || n === 'concrete') this.d.smp('step_' + n, k * (snow ? .5 : 1), undefined, lr, .07); if (this.sky.cur.wet > .4 && !snow) this.d.smp('step_wet', k * .7 * this.sky.cur.wet, undefined, 1, .1); return true;
  }
  crash(v: number) { if (!this.gate.ok('crash', this.t, .09)) return; const k = knock(v); this.d.smp('thud', k.thud * Math.min(1, .3 + v), undefined, 1.05 - v * .2, .12); if (k.smash > 0 && this.gate.ok('smash', this.t, .7)) this.d.smp('smash', k.smash, undefined, 1, .08); }
  /** Each kind of car has its own horn; the big ones are lower. */
  private toot(type: string) { let h = 0; for (const c of type) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (CARS[type]?.len ?? 4.5) > 6 ? .68 + h % 5 * .02 : .9 + h % 9 * .025; }
  horn() { if (this.gate.ok('horn', this.t, .28)) this.d.smp('horn', .9, undefined, this.toot(this.in?.type ?? ''), .01); }
  /** Someone else's horn. A whole queue of cars stuck behind something does not honk in chorus. */
  hornAt(x: number, z: number) { if (!this.gate.ok('hornAt', this.t, 7)) return; const c = G.veh.traffic.find(q => Math.abs(q.p.x - x) < 1 && Math.abs(q.p.z - z) < 1); this.at('horn', x, z, .7, 10, 140, this.toot(c?.type ?? ''), .015); }
  ui(n: string) { return this.gate.ok('ui_' + n, this.t, n === 'type' ? .03 : .07); }
  private runs: Partial<Record<Kind, Stretch[]>> = {}; private mine?: Motor; private mineOf = ''; private mineT = 0; private box = new Auto();
  /** An engine out of the recorded drive, once it is here. */
  private motor(k: Kind, out: AudioNode, tone: number) { const b = this.d.takes('drive_' + k)[0], m = this.marks?.[k]; if (!b || !m) return undefined; return new Motor(this.d.ctx, b, this.runs[k] ??= stretches(m), out, tone); }
  /** Each model runs a little higher or lower than the next. */
  private pitch(type: string) { if (type === 'dirtbike') return 1.7; /* one small cylinder, high and busy */ let h = 0; for (const c of type) h = (h * 33 + c.charCodeAt(0)) >>> 0; return .93 + h % 7 * .025; }
  /** The player's engine: silent until the door has shut and the starter has turned, then quieter the longer it runs at one speed. */
  engine(load: number, loud: number) {
    const type = this.in?.type ?? '', k = kindOf(type, CARS[type]?.len ?? 4.5); if (this.mine && this.mineOf !== type) { this.mine.stop(); this.mine = undefined; } if (!this.mine) { this.mine = this.motor(k, this.d.bus('sfx'), this.pitch(type)); this.mineOf = type; this.box = new Auto(); }
    const cur = G.veh.cur, B = cur?.kind === 'plane' ? { rpm: 1500 + load * 2400 + cur.speed * 9, load } /* no gears */ : this.box.step(cur?.speed ?? 0, load, this.dt), v = loud * this.eased(B.rpm, B.load); this.mineT = this.t; this.mine?.set(turns[k](B.rpm), v * EVEN[k] * (.42 + B.load * .5 + B.rpm / 6000 * .3), 1800 + B.load * 6000 + B.rpm * .5);
  }
  private eased(rpm: number, load: number) { const dt = this.dt; this.steady = Math.abs(rpm - this.rpm) > 160 || load > .92 && this.steady < 2 ? Math.max(0, this.steady - dt * 6) : this.steady + dt; this.rpm += (rpm - this.rpm) * Math.min(1, dt * 1.2); return .75 * cruise(this.steady) * clamp((this.t - this.inAt - .7) / .5, 0, 1); }
  /** The tire squeal is one short loop, so its pitch wanders. */
  skid() { this.skidT += this.dt; return 1 + Math.sin(this.skidT * 5.3) * .06 + Math.sin(this.skidT * 13.1) * .04; }

  update(dt: number) {
    this.dt = dt; if (this.mine && this.t - this.mineT > .15) { this.mine.stop(); this.mine = undefined; }
    const p = G.player.p, cur = this.sky.cur, night = this.sky.night, hr = G.s.hour, ride = G.veh.cur, car = ride?.kind === 'car', cab = car ? .45 : 1, L = (n: string, v: number, rate = 0, ease = .8) => this.d.level(n, v * LAYER, rate, ease), town = townAt(p.x, p.z), wild = 1 - town, soft = hush(U.uSnow.value, cur.snow), dry = cur.rain < .25 && cur.snow < .4 /* birds, owls and crickets sit out snow as they do rain */, day = night < .5, high = clamp((p.y - 200) / 900, 0, 1);
    this.look(dt); const S = this.shore, sea = clamp(1 - S.d / 110, 0, 1) ** 1.4 * clamp(1 - (p.y - 8) / 30, .15, 1), open = S.open; this.gust = clamp(this.gust + (Math.random() - .5) * dt * 1.1 + (.5 - this.gust) * dt * .12, 0, 1); const wind = (.1 + cur.cloud * .22 + sea * .15 + high * .35) * (.45 + this.gust * .9);
    // steady layers
    { const r = Math.min(1, Math.abs(ride?.speed ?? 0) / 16), on = car && r > .03 && G.player.ground && onGravel(p.x, p.z); this.d.level('gravel', on ? (.18 + r * .82) * (1 - U.uSnow.value * .7) : 0, on ? .72 + r * .5 : 0, .08); }
    L('wind', Math.max(wind * cab, air.rush * 1.3), air.rush ? 1 + air.rush * .35 : 0, air.rush ? .25 : .8); const hard = clamp((cur.rain - .4) / .6, 0, 1); L('rain', hard * .55 * (car ? .8 : 1)); L('drizzle', Math.min(1, cur.rain / .35) * .6 * (1 - hard * .4) * cab); L('puddles', hard * .45 * town * cab);
    L('surf', sea * (open ? .7 : .13) * cab, .94 + this.gust * .1); L('harbour', sea * (open ? .08 : .36) * cab); const busy = hr > 6 && hr < 20 ? 1 : hr > 5 && hr < 23 ? .5 : .15; L('town', town * busy * (.36 - sea * .2) * soft * cab); L('birds', day && dry ? (this.winter ? .1 : .4) * (1 - town * .5) * (1 - high * .5) * cab : 0); L('night', !day && dry && !this.winter ? .25 * cab : 0);
    const n = G.crowd.list.reduce((a, q) => a + (q.on && q.dist < 16 ? 1 : 0), 0); L('crowd', Math.min(.45, Math.max(0, n - 2) * .05) * cab); for (const q of ['city', 'lake', 'fountain']) L(q, 0); L('creek', this.creek() * cab);
    // now and then: at most one call every few seconds, however many are due
    const say = (k: Now, w: number, go: () => void) => { if (k.step(dt, w * (car ? .5 : 1), this.gate.free('call', this.t, 3.5))) { this.gate.ok('call', this.t, 0); go(); } };
    say(this.gull, day && cur.rain < .7 && cur.snow < .7 ? sea + town * clamp(1 - (p.z + 100) / 900, 0, 1) * .35 : 0, () => { this.round('gull', 25, 130, .9); if (Math.random() < .3 && sea > .4) setTimeout(() => this.round('gull', 50, 180, .7), 900 + Math.random() * 1600); });
    say(this.crow, day && dry ? .4 + wild * .6 : 0, () => this.round('crow', 30, 130, .55)); say(this.song, day && dry && hr > 6 && hr < 18 ? (this.winter ? .3 : 1) * (.3 + wild * .7) * (1 - sea * .8) : 0, () => this.round('songbird', 12, 60, .6)); say(this.owl, night > .8 && dry ? wild : 0, () => this.round('owl', 50, 140, .7, .04)); say(this.dog, town > 0 && town < .97 && hr > 7 && hr < 23 ? .6 : 0, () => this.round('fardog', 90, 220, .8));
    { const a = eagle.at; say(this.cry, a ? .8 : 0, () => { if (a) this.at('eagle', a.x, a.z, .8, 45, 400, 1, .05, 'amb'); }); }
    { const D = Math.hypot(p.x - MARINA[0], p.z - MARINA[1]); say(this.rig, D < 420 ? .3 + wind * 2 : 0, () => this.at('rigging', MARINA[0] + (Math.random() - .5) * 240, MARINA[1] + (Math.random() - .5) * 120, .7, 70, 450, 1, .06, 'amb')); }
    say(this.bell, sea * (.3 + wind) > .1 ? sea : 0, () => this.at('buoy', BUOY[0], BUOY[1], .5 + this.gust * .4, 900, 4500, .62, .02, 'amb')); say(this.fog, this.sky.weather === 'fog' ? 1 : 0, () => this.at('foghorn', TIP[0], TIP[1], .55, 1700, 9000, .92, .02, 'amb'));
    this.ferry(dt); this.door(ride && ride.kind === 'car' ? ride : null); this.traffic(dt, car ? ride!.speed : 0, cab * soft);
  }
  /** Four times a second: how far the nearest water is, and whether it is the harbour or the open Strait. */
  private look(dt: number) {
    const S = this.shore; if ((S.t -= dt) > 0) return; S.t = .25; const p = G.player.p, T = G.world.T, y = G.world.meta.lake; let d = 999; for (const r of [0, 8, 18, 32, 50, 75, 110]) { for (let a = 0; a < 12 && d > 900; a++) { const x = p.x + Math.sin(a * .5236) * r, z = p.z + Math.cos(a * .5236) * r; if (T.at(x, z) < y - .05) { d = r; S.x = x; S.z = z; } } if (d < 900) break; } if (Math.abs(p.x) > 3700 || p.z > 2600) d = 999; /* no sea up the road to the ridge */
    S.d = S.d > 900 && d < 900 ? d : d > 900 ? 999 : lerp(S.d, d, .35); if (d < 900) S.open = openWater(S.x, S.z);
  }
  private beds: number[] = [];
  /** Ennis Creek, from the middle line that src/world/streams.ts draws. */
  private creek() { const p = G.player.p; let d = 1e9; for (let i = 0; i < this.beds.length; i += 2) d = Math.min(d, Math.hypot(this.beds[i] - p.x, this.beds[i + 1] - p.z)); return fall(d, 9, 55) * .9; }
  private ferry(dt: number) {
    if ((this.shipT -= dt) < 0) { this.shipT = .4; const c = localClock(G.transit.clock * 1000, REGION.live?.tz ?? 'America/Los_Angeles'), md = +c.ymd.slice(4), s = shipAt(c.sec, md), b = blast(this.ship, s); this.winter = md < 315 || md > 1015 ? 1 : 0; this.leaves = Math.min(...calls(md).map(q => q[1] - c.sec).filter(q => q > 0), 1e6); this.ship = s; if (b && s) this.at('ferryhorn', s.x, s.z, b === 'out' ? 1 : .8, 260, 4200, b === 'out' ? .8 : .84, .01); }
    const s = this.ship, p = G.player.p, D = s ? Math.hypot(s.x - p.x, s.z - p.z) : 1e9; this.d.level('ferry', s ? fall(D, 70, 520) * (s.docked ? this.leaves < 2700 ? .3 : .1 : .7 + Math.min(.3, Math.abs(s.v) * .1)) : 0, s && !s.docked ? .9 + Math.abs(s.v) * .03 : .85, .8);
  }
  /** Getting in and out: the latch, the door, then the starter. A car taken out of moving traffic is already running. */
  private door(r: { type: string; speed: number; pos: { x: number; z: number } } | null) {
    if (r === this.in) return; const was = this.in, big = (CARS[(r ?? was!).type]?.len ?? 0) > 8, bus = (r ?? was!).type === 'bus'; this.in = r; if (r && was && r.type === was.type) return; if ((r ?? was!).type === 'dirtbike') { if (r) { this.inAt = Math.abs(r.speed) > 1 ? -9 : this.t - .3; this.d.smp('starter', .4, undefined, 1.7, .05); } return; } const o = big ? .85 : 1; if (bus) { this.d.smp('busdoor', .8); if (r) this.inAt = this.t; return; }
    if (r) { const on = Math.abs(r.speed) > 1; this.inAt = on ? -9 : this.t; this.d.smp('cardoor', .8, undefined, o, .05, .05); if (!on) this.d.smp('starter', .7, undefined, big ? .75 : 1, .05, .35); } else { this.d.smp('caropen', .7, undefined, o, .05); this.d.smp('cardoor', .75, undefined, o, .05, .5); }
  }
  /** The nearest cars, trucks and buses, each with its own tires and engine note; and the road under the player's own car. */
  private traffic(dt: number, own: number, cab: number) {
    if (dt <= 0) return; const p = G.player.p, L: Mover[] = []; for (const c of G.veh.traffic) L.push({ key: c, type: c.type, x: c.p.x, z: c.p.z, heavy: c.type === 'bus' || (CARS[c.type]?.len ?? 0) > 6 }); const B = G.transit.near; for (const b of B) L.push({ key: b.key, type: 'bus', x: b.x, z: b.z, heavy: true }); for (const r of dirtRiders.list) L.push({ key: r, type: 'dirtbike', x: r.x, z: r.z, heavy: false });
    for (const b of B) { const w = this.doors.get(b.key); if (w !== undefined && w !== b.open && this.gate.ok('doors', this.t, 1.5)) { this.at('busdoor', b.x, b.z, .6, 9, 60); if (!b.open) this.at('airbrake', b.x, b.z, .35, 9, 60); } this.doors.set(b.key, b.open); } if (this.doors.size > 60) this.doors.clear();
    const D = (m: Mover) => Math.hypot(m.x - p.x, m.z - p.z), near = L.filter(m => D(m) < FAR).sort((a, b) => D(a) - D(b)).slice(0, VOICES), yaw = this.facing(), t = this.t;
    if (!this.voices.length) this.voices = Array.from({ length: VOICES }, () => { const c = this.d.ctx, f = c.createBiquadFilter(), g = c.createGain(), o = c.createStereoPanner(); f.type = 'lowpass'; g.gain.value = 0; f.connect(g); g.connect(o); o.connect(this.d.bus('sfx')); return { key: null, x: 0, z: 0, v: 0, seen: 0, f, g, p: o, rate: 1, heavy: false, box: new Auto(), pull: 0 }; });
    for (const v of this.voices) if (v.key && !near.some(m => m.key === v.key)) { v.key = null; v.g.gain.setTargetAtTime(0, t, .15); v.seen = t; v.s?.stop(t + .9); v.s = undefined; v.m?.stop(); v.m = undefined; }
    for (const m of near) {
      let v = this.voices.find(q => q.key === m.key); if (!v) { v = this.voices.find(q => !q.key && t - q.seen > 1); const l = this.d.loop('road'); if (!v || !l) continue; const s = this.d.ctx.createBufferSource(); s.buffer = l.b; s.loop = true; s.loopStart = l.at; s.loopEnd = l.end; s.connect(v.f); s.start(0, l.at + Math.random() * (l.end - l.at)); Object.assign(v, { key: m.key, x: m.x, z: m.z, v: 0, s, heavy: m.heavy, rate: .88 + Math.random() * .24, box: new Auto(), pull: 0 }); v.m = this.motor(kindOf(m.type, m.heavy ? 9 : 4.5), v.p, this.pitch(m.type) * (.96 + Math.random() * .08)); }
      const go = Math.hypot(m.x - v.x, m.z - v.z) / dt; if (go < 45) { const was = v.v; v.v += (go - v.v) * Math.min(1, dt * 5); v.pull += (clamp((v.v - was) / dt * .45 + v.v * .012, 0, 1) - v.pull) * Math.min(1, dt * 4); } const d = D(m), was = Math.hypot(v.x - p.x, v.z - p.z), dop = go < 45 ? clamp((was - d) / dt / 340, -.08, .08) : 0; v.x = m.x; v.z = m.z; const k = Math.min(1, v.v / 14), wet = this.sky.cur.wet;
      v.g.gain.setTargetAtTime(k ** 1.4 * (.5 + wet * .2) * (m.heavy ? 1.3 : 1) * fall(d, 9, FAR) * cab, t, .12); v.f.frequency.setTargetAtTime(Math.min(dull(d), 700 + k * 2600 + wet * 4500), t, .15); v.p.pan.setTargetAtTime(side(m.x - p.x, m.z - p.z, yaw), t, .08); v.s!.playbackRate.setTargetAtTime(v.rate * (1 + dop) * (m.heavy ? .62 + k * .35 : .75 + k * .4), t, .2);
      if (v.m) { v.box.step(v.v, v.pull, dt); v.m.set(turns[kindOf(m.type, m.heavy ? 9 : 4.5)](v.box.rpm) * (1 + dop), (m.heavy ? 1.5 : 1) * (.14 + v.pull * .3 + v.box.rpm / 6000 * .12) * fall(d, 7, FAR) * cab, Math.min(dull(d), 1500 + v.pull * 3000)); }
    }
    const u = Math.min(1, Math.abs(own) / 36); this.d.level('road', u ** 1.3 * (.28 + this.gust * .1) * (1 + this.sky.cur.wet * .25), .7 + u * .5, .2);
  }
}
