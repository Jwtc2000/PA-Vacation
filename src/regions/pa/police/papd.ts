/** The PAPD, in place of campus security (src/game/security.ts), with the same doors for the rest of the game: stars, crime(), near() and update().
 *  Officers walk a beat downtown and patrol cars drive in traffic. What one of them sees counts (rules.ts): first a warning, then a star. What only a passer-by sees is phoned in, and somebody comes to look a little later.
 *  On foot officers run, but not for ever; from the second star on, and after anybody on wheels, patrol cars come and try to box the player in.
 *  While they are close a timer fills (in a car only once it has stopped; driving on empties it), and a full one ends in the county jail (jail.ts). Getting away from them empties it again.
 *  Out of sight they look around where the player was last seen. A bush, a crowd, other clothes or another car help. Somebody with one star who stops by themselves gets off with half a fine.
 *  Nobody turns up out of nowhere: only officers who were there already run after the player. Everybody else is sent after a while, drives in from down the street and gets out.
 *  Local to each player: everyone has their own officers and their own stars. */
import * as THREE from 'three';
import { G, angDiff, clamp, on } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { FINE } from '../../../game/econ.data';
import { usd } from '../../../game/econ';
import { CLOTHES } from '../../../game/gear';
import type { Route } from '../../../game/route';
import { Person } from '../../../npc/chars';
import { Walker } from '../../../pals/walker';
import { h } from '../../../ui/dom';
import { SECRET } from '../../../vehicles/models';
import { CG, grp } from '../../../world/world';
import { POLICE } from '../../police';
import { nearest } from '../longroad';
import { officer } from '../people';
import { Cruiser, type Goal } from './cruiser';
import { jail } from './jail';
import { Heat, Search, TIERS, Timer, breathe, due, elastic, notices, type Crime } from './rules';
import { siren } from './siren';

const V3 = THREE.Vector3, NAMES = ['Tidewell', 'Marrow', 'Skagway', 'Applegarth'], LOOK = { tint: '#1d2a44', pant: '#1a1d24' };
interface Cop {
  p: Person; n: string; x: number; y: number; z: number; yaw: number; tx: number; tz: number; retarget: number; sees: boolean; w: Walker; way: [number, number][]; plan: number; /** Somebody has picked them up, or they are in the air. */ away: boolean;
  breath: { left: number; spent: boolean }; /** A flying tackle: seconds since it began, and which way. */ leap: number; lx: number; lz: number; ready: number; /** Seconds left face down after one that missed. */ flat: number; /** Seconds until they may turn up again. */ rest: number;
  /** Real headway, measured once a second: swinging left and right in front of a corner counts as walking for the walker. */ mk: { x: number; z: number; t: number; push: number };
}
/** Somebody phoned it in: where, when a patrol gets there, and for what. */
interface Tip { x: number; z: number; t: number; k: Crime }
/** A call reaches the PAPD, and somebody the place, after this many seconds; a player this far off by then is gone. */ export const CALL = 10, GONE = 60;
/** Seconds until the first patrol car is on its way. */ const DISPATCH = 6;
/** A passer-by this near notices. */ const WITNESS = 18;
const SAW: Partial<Record<Crime, string>> = { steal: 'saw you take that car.', patrol: 'would like their car back.', trespass: 'saw you walk into somebody’s house.', smash: 'felt that. You hit a patrol car.', speed: 'clocked you.', officer: 'takes that personally.', resist: 'does not like being shaken off.' };
const WARN: Partial<Record<Crime, string>> = { bump: 'Watch where you’re going! Next time it’s a ticket.', throw: 'Hey! People are not for throwing. Last warning.', tap: 'Mind the paint! I just washed it.', speed: 'You were flying. Slow down, or I’ll have to do paperwork.' };
const CALLED: Partial<Record<Crime, string>> = { steal: 'Somebody saw you take that car, and is on the phone.', trespass: 'A neighbor saw you go in, and is on the phone.', crash: 'Somebody saw that, and is on the phone.', throw: 'Somebody saw that, and is on the phone.' };
const HALT = ['Hold it right there!', 'Stop! PAPD!', 'You! A word!', 'Don’t make me run!'], PUFF = ['Hold... on... a second...', 'I had chowder for lunch...', 'My knees!', 'Go on... without me...'], LEAP = ['Gotcha!', 'Timber!', 'Low tide!', 'Incoming!'];
const CATCH = ['“Mind your head getting in. Everybody hits their head.”', '“I had a sandwich waiting. It’s been waiting since the bridge.”', '“You drive like the ferry docks.”', '“The good news is, the cell has a view. Of a wall.”', '“Next time, just wave. We’d have waved back.”'];
const pick = <T>(l: T[]) => l[(Math.random() * l.length) | 0], gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const clothes = () => JSON.stringify({ ...G.s.look, wear: (G.s.look.wear ?? 0) & CLOTHES });

export class Papd {
  heat = new Heat(); search = new Search(); cars: Cruiser[] = []; private cops: Cop[] = []; private ready = false; private look = ''; private seen = false; private was = false; private tip: Tip | null = null; private timer = new Timer(); private held = false; private warned = false; private bush = false; private bushT = 0; private next = 0; private radar = 0; private ride: object | undefined; private still = 0; private quiet = false; private told = false; private bar?: HTMLElement; private fill?: HTMLElement; private words?: HTMLElement; private rolled = 0; private lag = 0; /** Nobody has got there yet: until when to wait for the first car before the search begins. */ private due = 0;
  get stars() { return this.heat.stars; }
  async init() {
    const shapes = ['m0', 'f0', 'm1', 'f1']; for (let i = 0; i < 4; i++) { const p = await Person.make({ shape: shapes[i], outfit: 0, hair: i % 4, skin: (i * 2) % 6, ...LOOK, ...officer }); p.root.visible = false; G.scene.add(p.root); this.cops.push({ p, n: NAMES[i], x: 0, y: 0, z: 0, yaw: 0, tx: 0, tz: 0, retarget: 0, sees: false, w: new Walker(.34, 1), way: [], plan: 0, away: false, breath: { left: 9, spent: false }, leap: 0, lx: 0, lz: 0, ready: 0, flat: 0, rest: 0, mk: { x: 0, z: 0, t: 1, push: 0 } }); }
    // the timer: red while they are close, blue while they lose the trail
    this.bar = h('div', 'race sh'); this.bar.style.cssText = 'display:none;padding:8px 14px 10px;border-radius:10px;background:rgba(18,40,50,.6);width:190px'; this.words = h('small'); const line = h('div'); line.style.cssText = 'height:7px;margin-top:6px;border-radius:4px;background:rgba(0,0,0,.4);overflow:hidden'; this.fill = h('div'); this.fill.style.cssText = 'height:100%;width:0'; line.append(this.fill); this.bar.append(this.words, line); document.getElementById('ui')!.append(this.bar);
    on('crime', e => this.crime(e.k, e.x, e.z)); this.look = clothes(); this.ready = true; jail.mend();
  }
  /** An officer within reach, for picking up or bowling over. take() stops them from acting, back() puts them on their feet again. */
  near(r: number, at: { x: number; y: number; z: number } = G.player.p) {
    const c = this.cops.find(c => c.p.root.visible && !c.away && gap(c, at) < r && Math.abs(c.y - at.y) < 2.2); return c ? {
      name: c.n, p: c.p, x: c.x, y: c.y, z: c.z, yaw: c.yaw, take: () => { c.away = true; c.leap = c.flat = 0; this.crime('officer', c.x, c.z); },
      back: (x: number, y: number, z: number) => { c.away = false; this.put(c, x, y, z, c.yaw); c.flat = 1; if (this.stars) G.ui.bark(c.p.root, 'The view was nice up there. You’re still in trouble.'); },
    } : null;
  }

  // ---------------- what they know
  private get fair() { return !G.rag.racing && !(G.s.stats.guide > 0 && G.s.stats.guide < 7 /* on the tour with Dot (guide.ts) */); }
  private clear(x: number, y: number, z: number, far: number) { const P = G.player.p, o = new V3(x, y, z), d = new V3(P.x - x, P.y + 1.2 - y, P.z - z), l = d.length(); if (l > far) return false; if (l < .6) return true; d.divideScalar(l); return !G.phys.castRay(new G.R.Ray(o, d), l - .5, true, undefined, grp(CG.CHAR, CG.BUILD)); }
  /** Can somebody of the PAPD standing (or sitting in a car) there see the player? */
  private eye(q: { x: number; y: number; z: number; yaw: number }, car = false) { const P = G.player.p, hr = G.s.hour; return notices({ d: gap(q, P), off: angDiff(q.yaw, Math.atan2(P.x - q.x, P.z - q.z)), night: hr < 6 || hr > 20, crouched: G.player.crouch.on, hidden: this.bush, alert: this.stars > 0, car }) && this.clear(q.x, q.y + (car ? 1.2 : 1.6), q.z, 60); }
  /** Patrol cars going about their day in traffic. */
  private get patrols() { return G.veh.traffic.filter(c => c.type === 'police'); }
  private watched() { return this.cops.some(c => c.p.root.visible && !c.away && this.eye(c)) || this.cars.some(c => !c.home && this.eye({ x: c.x, y: c.p.y, z: c.z, yaw: c.yaw }, true)) || this.patrols.some(c => this.eye({ x: c.p.x, y: c.p.y, z: c.p.z, yaw: c.yaw }, true)); }
  /** Something the PAPD would object to, at x, z. */
  crime(kind: string, x: number, z: number) {
    if (!this.ready || !this.fair || jail.on) return; const k = (kind === 'ram' ? Math.abs(G.veh.cur?.speed ?? 0) > 12 ? 'crash' : 'bump' : kind) as Crime;
    // an officer it was done to knows without looking
    if (!['patrol', 'smash', 'tap', 'officer', 'resist'].includes(k) && !this.watched()) { this.phone(k, x, z); return; }
    this.count(k);
  }
  private count(k: Crime) {
    const r = this.heat.add(k, G.t); if (!r) return; const P = G.player.p; this.tip = null; if (r === 'warning') { if (WARN[k]) G.ui.toast(WARN[k]!, 'warn', 'PAPD'); return; } this.search.see(P.x, P.z);
    if (r === 'star') { G.snd.ui('click'); G.ui.toast(`${POLICE.who} ${SAW[k] ?? 'saw that.'}`, 'warn', '★'.repeat(this.stars)); if (this.stars === 1) { this.next = G.t + DISPATCH; this.due = G.t + 40; for (const c of this.cops) { c.breath.left = 99; c.breath.spent = false; c.rest = 0; } const c = this.cops.filter(q => q.p.root.visible && !q.away).sort((a, b) => gap(a, P) - gap(b, P))[0]; if (c && gap(c, P) < 40) G.ui.bark(c.p.root, pick(HALT)); if (!this.told) { this.told = true; G.ui.toast('A patrol car is on its way. Stay put to get off with half the fine, or get out of sight until they give up.', 'note'); } } }
  }
  /** Nobody of theirs saw it, but perhaps somebody in the street did. */
  private phone(k: Crime, x: number, z: number) {
    if (!CALLED[k] || this.tip || this.stars) return; const w = G.crowd.list.filter(n => n.on && !G.rag.has(n) && Math.hypot(n.x - x, n.z - z) < WITNESS); if (!w.length) return; this.tip = { x, z, t: G.t + CALL, k }; G.ui.toast(`${CALLED[k]} Don’t hang around.`, 'note'); const n = w[0]; if (!n.actor) G.crowd.bark(n, 'Hello, police?');
  }
  private answer() {
    const t = this.tip, P = G.player.p; if (!t || G.t < t.t) return; this.tip = null; if (gap(t, P) > GONE) { G.ui.toast(`${POLICE.who} came to look. You were long gone.`, 'note'); return; } this.count(t.k);
  }
  /** Patrol cars in traffic also have an eye on speed. */
  private clock(dt: number) {
    const r = G.veh.cur, R = G.veh.rules; if (!R || r?.kind !== 'car' || r.speed < 17 || (this.radar -= dt) > 0) return; this.radar = .5; if (!this.patrols.some(c => !c.loose && gap(c.p, r.pos) < 40)) return;
    const q = nearest(G.veh.car, r.pos.x, r.pos.z); if (q && q.d < 12 && r.speed > R.limit(q.e) + 9) this.crime('speed', r.pos.x, r.pos.z);
  }

  // ---------------- officers on foot
  private put(c: Cop, x: number, y: number, z: number, yaw: number) { c.x = x; c.y = y; c.z = z; c.yaw = yaw; c.tx = x; c.tz = z; c.w.put(new V3(x, y, z), yaw); c.way = []; c.plan = c.retarget = c.leap = 0; c.mk = { x, z, t: 1, push: 0 }; c.p.root.rotation.set(0, yaw, 0); c.p.root.visible = true; }
  /** On screen, with nothing in front? Nobody should appear out of thin air. */
  private shown(x: number, z: number) { const c = G.cam.position, f = G.cam.getWorldDirection(new V3()), d = Math.hypot(x - c.x, z - c.z); return d < 140 && ((x - c.x) * f.x + (z - c.z) * f.z) / (d || 1) > .45 && this.clear(x, G.world.T.at(x, z) + 1.6, z, 150); }
  /** Brings an officer in: on a quiet day r0 to r1 metres off and out of view, during a chase only out of a patrol car that has stopped close by. False when that can't be done just now. */
  private bring(c: Cop, r0: number, r1: number) {
    const P = G.player.p; if (this.stars) { const v = this.cars.find(q => q.crew && !q.home && q.v < 1 && gap(q, P) < 30); if (!v) return false; const a = v.yaw + (v.crew === 2 ? 1 : -1) * Math.PI / 2, x = v.x + Math.sin(a) * 1.7, z = v.z + Math.cos(a) * 1.7; v.crew--; this.put(c, x, G.player.floor(x, v.p.y + 1, z, 3), z, a); return true; }
    for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), [x, z] = G.game.ped.snap(P.x + Math.sin(a) * r, P.z + Math.cos(a) * r), d = gap({ x, z }, P); if (d < r0 * .7 || d > r1 * 1.4 || this.shown(x, z)) continue; this.put(c, x, G.world.T.at(x, z), z, a); return true; } return false;
  }
  private men() { const P = G.player.p; return this.stars ? TIERS[this.stars].men : REGION.id !== 'pa' ? 1 : Math.round(2 * clamp(1.35 - Math.hypot((P.x + 100) * .7, P.z - 200) / 1700, 0, 1)); /* a beat is downtown; nobody patrols the forest on foot */ }
  private walk(c: Cop, i: number, dt: number, wheels: boolean) {
    const P = G.player, pp = P.p, T = TIERS[this.stars]; if (c.away) { c.sees = false; return; } let d0 = gap(c, pp);
    if (!c.p.root.visible || d0 > 170) { c.p.root.visible = false; c.sees = false; if ((c.rest -= dt) > 0 || wheels && this.stars && Math.abs(P.speed) > 6 || i >= this.men()) return; if (!this.bring(c, 50, 95)) { c.rest = .5; return; } d0 = gap(c, pp); }
    if (!this.stars && i >= this.men() && d0 > 60 && !this.shown(c.x, c.z)) { c.p.root.visible = false; return; }
    c.sees = this.stars > 0 && !c.flat && this.eye(c); c.ready -= dt; if (c.flat > 0) { if ((c.flat -= dt) <= 0) { c.flat = 0; c.p.root.rotation.set(0, c.yaw, 0); } else { c.p.play('Idle_Loop', .1); c.p.root.rotation.set(1.45 * clamp(c.flat * 3, 0, 1), c.yaw, 0, 'YXZ'); c.p.root.position.set(c.x, c.y + .16, c.z); c.p.update(dt); return; } }
    if (c.leap) { this.fly(c, dt); return; }
    let sp = T.jog, clip = 'Walk_Loop'; if (this.stars) {
      if (c.sees) { const by = wheels ? Math.min(1, 2.7 / (d0 || 1)) : 0; /* beside the car, not in it */ c.tx = pp.x + (c.x - pp.x) * by; c.tz = pp.z + (c.z - pp.z) * by; c.retarget = 0; } else if ((c.retarget -= dt) < 0) { c.retarget = 4; const a = Math.random() * 6.283, r = Math.random() * this.search.r * .7; [c.tx, c.tz] = this.search.t < 2 ? [this.search.x, this.search.z] : [this.search.x + Math.sin(a) * r, this.search.z + Math.cos(a) * r]; }
      const spent = c.breath.spent, run = breathe(c.breath, T.wind, c.sees && d0 > 1.6, dt); if (!spent && c.breath.spent && d0 < 30) G.ui.bark(c.p.root, pick(PUFF)); sp = run ? T.run : T.jog; clip = run ? 'Sprint_Loop' : 'Jog_Fwd_Loop';
      if (this.stars === 3 && c.sees && P.mode === 'foot' && !G.rag.down && c.ready < 0 && d0 > 2.2 && d0 < 5 && P.speed > 3 && !this.cops.some(q => q.leap)) { // aimed at where the player will be; a step to the side is enough
        const t = d0 / 9, x = pp.x + P.v.x * t - c.x, z = pp.z + P.v.z * t - c.z, l = Math.hypot(x, z) || 1; c.leap = .001; c.lx = x / l; c.lz = z / l; c.ready = 8; c.yaw = Math.atan2(x, z); G.ui.bark(c.p.root, pick(LEAP)); }
    } else if ((c.retarget -= dt) < 0 || Math.hypot(c.tx - c.x, c.tz - c.z) < 1.2) { c.retarget = 14 + Math.random() * 14; const a = Math.random() * 6.283, r = 20 + Math.random() * 35; [c.tx, c.tz] = G.game.ped.snap(c.x + Math.sin(a) * r, c.z + Math.cos(a) * r); }
    if (this.stars && c.sees && wheels && d0 < 2.5) { const k = Math.min(3 * dt, 2.5 - d0) / (d0 || 1); c.w.p.x += (c.x - pp.x) * k; c.w.p.z += (c.z - pp.z) * k; } this.step(c, Math.hypot(c.tx - c.x, c.tz - c.z), sp, dt); c.p.play(c.w.v > .3 ? clip : 'Idle_Loop', .25); c.p.root.position.set(c.x, c.y, c.z); c.p.root.rotation.set(0, c.yaw, 0); c.p.update(dt);
  }
  /** A third of a second to see it coming, then five metres through the air. */
  private fly(c: Cop, dt: number) {
    const pp = G.player.p, was = c.leap; c.leap += dt; const air = c.leap > .35; if (air) { const s = 9 * dt, x = c.x + c.lx * s, z = c.z + c.lz * s; if (!G.phys.castRay(new G.R.Ray({ x: c.x, y: c.y + 1, z: c.z }, { x: c.lx, y: 0, z: c.lz }), s + .4, true, undefined, grp(CG.CHAR, CG.BUILD | CG.PROP | CG.CAR))) { c.x = x; c.z = z; c.y = G.player.floor(x, c.y + .8, z, 3); } if (was <= .35) G.snd.foot('jump', 1); }
    c.p.play(air ? 'Jump_Loop' : 'Idle_Loop', .1); const k = clamp((c.leap - .35) / .55, 0, 1); c.p.root.position.set(c.x, c.y + Math.sin(k * Math.PI) * .45, c.z); c.p.root.rotation.set(air ? .3 + k * 1.1 : -.12, c.yaw, 0, 'YXZ'); c.p.update(dt);
    if (air && gap(c, pp) < .95 && Math.abs(pp.y - c.y) < 1.4 && G.rag.launch(new V3(c.lx * 5, 2.6, c.lz * 5))) { this.timer.k = Math.min(.95, this.timer.k + .25); c.leap = 0; c.flat = .7; c.w.put(new V3(c.x, c.y, c.z), c.yaw); } else if (k >= 1) { c.leap = 0; c.flat = 2.4; c.breath.left *= .5; G.snd.fall(.6); c.w.put(new V3(c.x, c.y, c.z), c.yaw); }
  }
  /** Straight at the target while the way is clear, otherwise along the footpaths. The walker bends around whatever is right in front. */
  private step(c: Cop, d: number, sp: number, dt: number) {
    const w = c.w, to = new V3(c.tx, c.y, c.tz); if ((c.plan -= dt) < 0) { c.plan = .8 + Math.random() * .4; const dir = to.clone().sub(w.p).setY(0), l = dir.length(); dir.normalize(); if (l < 1 || !G.phys.castRay(new G.R.Ray({ x: w.p.x, y: w.p.y + 1, z: w.p.z }, dir), l, true, undefined, grp(CG.CHAR, CG.BUILD))) c.way = []; else if (!c.way.length || w.lost > 1) { const r: Route | null = G.game.ped.find(w.p.x, w.p.z, c.tx, c.tz); c.way = r ? r.p.slice() : []; } }
    while (c.way.length && Math.hypot(c.way[0][0] - w.p.x, c.way[0][1] - w.p.z) < 1.4) c.way.shift(); if (c.way.length) to.set(c.way[0][0], c.y, c.way[0][1]);
    const m = c.mk; if ((m.t -= dt) < 0) { if (d > 2 && w.v > 1 && Math.hypot(w.p.x - m.x, w.p.z - m.z) < .6) m.push = 1.2; m.x = w.p.x; m.z = w.p.z; m.t = 1; }
    if (m.push > 0) { m.push -= dt; const l = Math.hypot(to.x - w.p.x, to.z - w.p.z) || 1, s = Math.min(l, 1.6 * dt); w.p.x += (to.x - w.p.x) / l * s; w.p.z += (to.z - w.p.z) / l * s; w.yaw = Math.atan2(to.x - w.p.x, to.z - w.p.z); w.p.y = G.player.floor(w.p.x, w.p.y + .8, w.p.z, 3); } else if (d > .6) w.go(dt, to, sp, .3, false); else w.v = 0;
    if (w.lost > 4) { w.lost = 0; c.retarget = 0; if (!this.shown(c.x, c.z)) { c.p.root.visible = false; c.rest = 3; } } c.x = w.p.x; c.z = w.p.z; c.y = w.p.y; c.yaw = w.yaw;
  }

  // ---------------- patrol cars
  /** Sends another car: one from traffic that is close, or else one that comes up the street from out of view. */
  private send() {
    const P = G.player.p, near = this.patrols.filter(c => gap(c.p, P) < 130 && (!c.loose || Math.hypot(c.loose.vx, c.loose.vz) < 1)).sort((a, b) => gap(a.p, P) - gap(b.p, P))[0]; if (near) { G.veh.taking?.off(near); this.cars.push(new Cruiser(near.p.x, near.p.z, near.yaw, near.loose ? 0 : near.v, near.p.y)); return true; }
    const v = G.veh.cur, ahead = this.stars === 3 && v && v.speed > 8; for (let i = 0; i < 8; i++) { const a = ahead ? v.yaw + (Math.random() - .5) * 1.6 : Math.random() * 6.283, r = 130 + Math.random() * 60, [x, z] = G.game.car.snap(P.x + Math.sin(a) * r, P.z + Math.cos(a) * r), d = gap({ x, z }, P); if (d < 100 || d > 230 || this.shown(x, z) || G.veh.solids(x, z, 6).length || this.cars.some(c => gap(c, { x, z }) < 12)) continue; const way = G.game.car.find(x, z, P.x, P.z); if (!way || way.l > d * 2 + 40) continue; /* one-way streets the wrong way round */ const w = way.p.find(q => gap({ x: q[0], z: q[1] }, { x, z }) > 6); this.cars.push(new Cruiser(x, z, w ? Math.atan2(w[0] - x, w[1] - z) : a, w ? 8 : 0)); return true; } return false;
  }
  private drive(dt: number, wheels: boolean) {
    const P = G.player, pp = P.p, v = Math.abs(G.veh.cur?.speed ?? P.speed), want = this.stars ? TIERS[this.stars].cars[wheels ? 1 : 0] : 0, on = this.cars.filter(c => !c.home);
    if (on.length < want && G.t > this.next) this.next = G.t + (this.send() ? 8 : 1); let n = 0, loud: Cruiser | undefined;
    for (const c of [...this.cars]) {
      const d = gap(c, pp); if (c.home) { c.home += dt; if ((d > 60 || c.home > 12) && !this.shown(c.x, c.z) || d > 200 || c.home > 45) { c.drop(); this.cars.splice(this.cars.indexOf(c), 1); continue; } } else if (d > 300 || !this.stars) { if (!this.stars) c.home = .01; else { c.drop(); this.cars.splice(this.cars.indexOf(c), 1); continue; } }
      const slot = n++, sees = !c.home && this.eye({ x: c.x, y: c.p.y, z: c.z, yaw: c.yaw }, true); if (sees) this.seen = true; let goal: Goal | null = null;
      if (!c.home && c.crew === 2) { const S = this.search, a = slot * 2.4 + Math.floor(S.t / 7), r = S.r * .8; if (!sees && S.t >= 2) goal = { x: S.x + Math.sin(a) * r, y: pp.y, z: S.z + Math.cos(a) * r, v: 0, gap: 5, clear: false };
        else if (!wheels) goal = { x: pp.x, y: pp.y, z: pp.z, v: 0, gap: 9 + slot * 4, clear: sees };
        else { // one star: one car behind. After that they box in: one gets in front, one stays on the bumper, one comes up beside
          const Y = G.veh.cur!.yaw, [f, q] = this.stars === 1 ? [-7.5, 0] : [[7.5, 0], [-6.5, 0], [0, 3.2]][slot % 3]; goal = { x: pp.x + Math.sin(Y) * f + Math.cos(Y) * q, y: pp.y, z: pp.z + Math.cos(Y) * f - Math.sin(Y) * q, v, gap: 0, yaw: Y, clear: sees }; } }
      const hit = c.step(dt, goal, elastic(TIERS[this.stars].top, d) * (this.search.t > 3 ? .5 : 1), this.cars); if (hit.v > 2 && G.t > this.rolled) { this.rolled = G.t + .4; if (hit.mine) this.crime(hit.v > 5 ? 'smash' : 'tap', c.x, c.z); }
      if (!c.home && (!loud || d < gap(loud, pp))) loud = c; if (c.crew < 2 && (d > 45 || wheels && v > 6)) { for (const q of this.cops) if (c.crew < 2 && q.p.root.visible && !q.away && gap(q, c) < 12) { q.p.root.visible = false; q.rest = 1; c.crew++; } this.lag = this.lag || G.t + 5; if (G.t > this.lag) { c.crew = 2; this.lag = 0; } } // back in, and on with it
    } if (loud) siren.at(loud.x, loud.z); else siren.at();
  }

  // ---------------- every frame
  update(dt: number) {
    if (!this.ready || !G.playing) return; if (jail.on) { jail.update(dt); siren.at(); this.drive(dt, false); this.meter(); G.ui.stars(0, false); return; } const P = G.player, pp = P.p, r = G.veh.cur, wheels = !!r && r.kind !== 'boat' && r.kind !== 'plane', out = !!G.game.scene || P.mode === 'busy' && !G.rag.down;
    if (out) { for (const c of this.cops) if (!c.away) c.p.root.visible = false; siren.at(); return; } if (this.stars && !this.fair) this.lose(`${POLICE.who} waits until this is over. Then forgets.`); this.heat.step(dt); this.answer(); this.clock(dt);
    if ((this.bushT -= dt) < 0) { this.bushT = .25; const was = this.bush; this.bush = this.stars > 0 && P.mode === 'foot' && P.speed < .5 && !!G.world.bush(pp.x, pp.z, .25); if (this.bush && !was) G.ui.toast('Hidden in the bush. Hold still.', 'note'); }
    this.was = this.seen; this.seen = false; this.cops.forEach((c, i) => { this.walk(c, i, dt, wheels); if (c.sees && c.p.root.visible) this.seen = true; }); this.drive(dt, wheels);
    const lk = clothes(); if (lk !== this.look) { this.look = lk; if (this.stars && !this.seen) this.lose('New clothes. They walk right past you.'); } if (r !== this.ride) { if (r && this.stars && !this.seen && r.kind === 'car') { this.search.fooled(); G.ui.toast('They are still looking for you on foot, or in the other car.', 'note'); } this.ride = r; }
    if (this.stars) {
      const S = this.search; if (this.seen || this.cars.some(c => !c.home && gap(c, pp) < 45)) this.due = 0; // until the first car is there, there is nobody to hide from
      if (this.seen) S.see(pp.x, pp.z); else if (G.t > this.due) { if (this.was) this.next = Math.max(this.next, G.t + 4); const crowd = P.mode === 'foot' && G.crowd.list.filter(q => q.on && gap(q, pp) < 3).length >= 3; if (S.step(dt, this.stars, pp.x, pp.z, this.bush || crowd)) this.lose(crowd ? 'You blend into the crowd. Lost them.' : 'Lost them.', true); }
      this.seize(dt, wheels);
    }
    this.meter(); G.ui.stars(this.stars, this.seen);
  }
  /** Close for too long, and it is off to jail. The timer needs somebody of theirs near who can see the player; getting clear empties it again. */
  private seize(dt: number, wheels: boolean) {
    const P = G.player, pp = P.p, sp = G.veh.cur ? Math.hypot(G.veh.cur.speed, G.veh.shove?.side ?? 0) : P.speed, down = G.rag.down, cop = this.cops.find(c => c.p.root.visible && !c.away && !c.flat && !c.leap && Math.abs(c.y - pp.y) < 2.2 && gap(c, pp) < (wheels ? 6 : 4.2)), car = wheels ? this.cars.find(c => !c.home && gap(c, pp) < (sp < 3 ? 13 : 9.5)) : undefined, near = this.seen && !!(cop || car) && G.veh.cur?.type !== SECRET, pinned = down || sp < 1 || !!cop && gap(cop, pp) < 1.5;
    // who stops with the officers still a few steps away came quietly
    if (sp > 1.2 || down) { this.still = 0; this.quiet = false; } else { if (!this.still) this.quiet = !cop && !this.cars.some(c => !c.home && gap(c, pp) < 7); this.still += dt; }
    const was = this.timer.k; if (wheels ? this.timer.drive(dt, this.stars, near, sp) : this.timer.step(dt, this.stars, near, pinned)) { this.caught(cop ?? this.cops[0]); return; }
    if (this.timer.k > .04 && !this.held) { this.held = true; if (!this.quiet && !this.warned) { this.warned = true; G.ui.toast(wheels ? 'Keep moving! If they hold you here, you go to jail.' : 'Get away from them! If they stay this close, you go to jail.', 'warn'); } } else if (was && !this.timer.k) this.held = false;
  }
  private meter() {
    const b = this.bar, f = this.fill, t = this.words; if (!b || !f || !t) return; const near = this.timer.k > .02, k = near ? this.timer.k : this.stars && !this.seen ? this.search.k : 0; b.style.display = k > 0 ? '' : 'none'; if (k <= 0) return; f.style.width = `${Math.round(k * 100)}%`; f.style.background = near ? '#ff5a4a' : '#7fd0f0'; const w = near ? this.quiet && this.stars === 1 ? 'Waiting for the officer' : 'They’ve almost got you' : 'Losing them'; if (t.textContent !== w) t.textContent = w;
  }
  private caught(c: Cop) {
    const P = G.player, n = this.stars, quiet = n === 1 && this.quiet && !G.rag.down, fine = quiet ? due(FINE[n], G.s.money, true) : FINE[n];
    if (quiet || !jail.here) { const pay = due(fine, G.s.money, false); if (G.veh.cur) G.veh.leave(true); if (pay) G.econ.money(-pay, `Fine from Officer ${c.n}`); G.ui.banner(quiet ? 'Ticket' : 'Caught', `Officer ${c.n} writes you a ticket. ${quiet ? 'You stopped by yourself, so half the fine' : 'Fine'}: ${usd(pay)}.`, true); this.lose(''); void G.game.save(); return; }
    const line = `Officer ${c.n} takes you to the county jail. ${pick(CATCH)}`;
    P.shake = .3; G.ui.banner('Busted', line, true); this.lose(''); if (G.veh.cur) G.veh.leave(true); for (const q of this.cops) if (!q.away) q.p.root.visible = false; void jail.enter(n, fine, c.p, () => { this.heat.clear(G.t); for (const q of this.cops) q.rest = 25; });
  }
  /** It is over. won: the player shook them off. */
  private lose(msg: string, won = false) {
    const n = this.stars; this.heat.clear(G.t); this.tip = null; this.timer.clear(); this.still = 0; this.held = this.quiet = this.seen = false; for (const c of this.cops) { c.retarget = 0; c.rest = 20 + Math.random() * 20; c.leap = 0; } for (const c of this.cars) c.home = Math.max(c.home, .01);
    if (won) { G.s.stats.getaways = (G.s.stats.getaways ?? 0) + 1; if (n > 1) { G.econ.xp(n === 2 ? 15 : 30, 'getaway'); msg += n === 2 ? ' +15 XP' : ' A clean getaway from all of them. +30 XP'; } } if (msg) G.ui.toast(msg, 'note');
  }
  /** On the small map: who is after the player, and where they look when they have lost sight. */
  mini(g: CanvasRenderingContext2D, k: number, dot: (x: number, z: number, c: string, r?: number) => void) {
    if (!this.stars) return; const P = G.player.p; if (!this.seen) { g.beginPath(); g.arc((this.search.x - P.x) * k, (this.search.z - P.z) * k, this.search.r * k, 0, 7); g.fillStyle = 'rgba(95,160,255,.2)'; g.strokeStyle = 'rgba(150,195,255,.9)'; g.lineWidth = 3; g.fill(); g.stroke(); }
    const c = Math.floor(G.t * 2) % 2 ? '#ff5a4a' : '#5a8cff'; for (const q of this.cops) if (q.p.root.visible && gap(q, P) < 130) dot(q.x, q.z, c, 6); for (const q of this.cars) if (!q.home) dot(q.x, q.z, c, 9);
  }
}
