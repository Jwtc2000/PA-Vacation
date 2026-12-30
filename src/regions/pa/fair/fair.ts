/** The county fair, four days in August on the real fairgrounds west of town: a carnival with rides one can ride, food, midway games, animals to meet, a band, and a demolition derby in the arena.
 *  Dates, hours and grounds follow the real fair (plan.ts and ground.ts say what is a guess). The stalls, people, acts and the carnival company are made up. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, clamp } from '../../../core/ctx';
import type { Prompt } from '../../../game/game';
import { Kit, KM, kitMat } from '../../../world/kit';
import { CG, grp } from '../../../world/world';
import { hourAt } from '../events/calendar';
import { daily, dayNow, eventMs, far, Folk, Hud, pay, put, st, trying } from '../events/common';
import type { Part } from '../events/index';
import { visiting } from '../events/visit';
import { LOTS } from '../landmarks/lots';
import { beast, Standing, type Beast } from './animals';
import { PEN } from './ground';
import { feet, front, Guests, onLot, seatFree, SIT, standSeat, trot } from './guests';
import { pools, put as mount, Signs, Strings } from './make';
import { ARENA, BAND, BELL, BOTTLES, CARD, CAROUSEL, DUCKS, ENTRY, FARE, GATES, HALLS, GAME, GATE, inTent, knock, meter, MID, OPEN, PINS, PIT, PLAY, puck, RIDES, RING, SLIDE, slip, STALLS, SWINGS, TENT, TICKETS, WHEEL, type Ride } from './plan';
import { carousel, slide, swings, wheel, type Turn } from './rides';
import { Derby, NAMES } from './show';
import { beastAt, out, PENS, PEN_D, stalls } from './stalls';

const PI = Math.PI, NEAR = 460;
/** Two tunes made for this: the band's reel, and the merry-go-round's waltz. One letter a step, a dot for a rest. */
const REEL = 'c.egc.egd.fad.fae.gce.gcd.b.g...c.egc.ega.gfe.dcg.b.d.f.e.c.c...', WALTZ = 'e..g..c..g..a..g..e.....d..f..b..f..a..g..d.....e..g..c..e..d..c..a.....g..a..b..d..c.....c.....', NOTE: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** Middle of the four corners of the grounds that are used, for the seats of the stands. */ const STANDGATE = [[-27.8, 0], [27.8, 0], [0, 2]] as const;

interface Going { r: Ride; t: Turn; i: number; at: THREE.Vector3; yaw: number; want: number; s: number; v: number; off: boolean; quiet: boolean }
type Play = { k: 'bell'; t: number; tries: number; hit: number; p: number; best: number } | { k: 'pins'; t: number; balls: number; up: boolean[]; u: number; h: number; fly: number; from: THREE.Vector3; to: THREE.Vector3; end: number } | { k: 'duck'; t: number; u: number; end: number };

class Fair implements Part {
  private g?: THREE.Group; private signs?: Signs; private glow?: ReturnType<typeof pools>; private rides: Turn[] = []; private beasts: { b: Standing; pen: number; yaw: number }[] = []; private guests = new Guests(); private cols: RAPIER.Collider[] = []; private boxes: ReturnType<typeof stalls> = []; private hud = new Hud(); private shown = false; private seen = false;
  derby?: Derby; private horse?: { g: THREE.Group; legs: THREE.Mesh[]; head: THREE.Mesh }; private puck?: THREE.Mesh; private pins?: THREE.InstancedMesh; private ball?: THREE.Mesh; private aim?: THREE.Mesh; private ducks?: THREE.InstancedMesh; private maul?: THREE.Mesh; private fell: { x: number; y: number; z: number; r: number; vx: number; vy: number; vz: number }[] = [];
  going: Going | null = null; game: Play | null = null; private busy = false; private seat: { row: number; x: number } | null = null; /** At the wheel in the derby. */ driving = false; private quit = 0; private folk?: Folk; private met = new Set<number>(); private step = 0; private o = new THREE.Object3D();

  /** Someone who asked for the fair finds it open at any hour. */ private get open() { if (visiting() === 'fair') return true; const h = hourAt(eventMs()); return h >= OPEN[0] && h < OPEN[1]; }
  /** Whether something of the fair has the player just now. */ private get held() { return !!(this.going || this.game || this.driving || this.busy); }

  constructor() { if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug')) (window as unknown as { fair: Fair }).fair = this; /* for tests that play it */ }

  // ---- the card with five stamps
  private has(k: string) { return st('fair:' + k) === dayNow(); }
  /** One of the five things to do, done today. */
  private stamp(k: string) { if (this.has(k)) return; put('fair:' + k, dayNow()); const n = CARD.filter(([q]) => this.has(q)).length; if (n < CARD.length) { G.ui.toast(`${n} of ${CARD.length} stamps. Next: ${CARD.find(([q]) => !this.has(q))![1].toLowerCase()}.`, '', 'Fair card'); return; } /* after the last stamp's own news, and online two prizes at once would be one too many */ setTimeout(() => { G.snd.ui('found'); G.snd.event('crowd_cheer', .5); G.ui.banner('Fair card full', `You did the whole fair${daily('faircard') ? pay('fair', 100, 80, 'Fair card') : ''}.`, true); }, 6000); }
  private buy(n: number, why: string) { return trying() || G.econ.spend(n, why); }

  prompts(L: Prompt[]) {
    const P = G.player, only = (label: string, go: () => void) => { L.length = 0; L.push({ label, go, d: 0 }); }; if (this.busy) { L.length = 0; return; }
    if (this.going) { if (!this.going.off) only('Get off', () => void this.getOff(true)); else L.length = 0; return; } if (this.driving) { only('Leave the derby', () => void this.leave()); return; }
    const q = this.game; if (q) { if (q.k === 'bell') q.hit ? L.length = 0 : only('Swing!', () => { q.hit = .001; q.p = meter(q.t); G.player.person.play('OverhandThrow', .05); }); else if (q.k === 'pins') q.fly || q.end ? L.length = 0 : only('Throw', () => this.toss()); else q.end ? L.length = 0 : only('Pick a duck', () => this.pickDuck()); return; }
    if (this.seat) { only('Get up', () => this.rise()); return; }
    if (!this.g || !this.shown || !this.open || G.veh.cur || P.mode !== 'foot' || G.game.scene) return;
    const band = this.has('band'); for (const r of RIDES) if (far(...r.at) < 2.7) L.push({ label: band ? `Ride the ${r.n}` : `Ride the ${r.n} · $${FARE}`, go: () => void this.board(r), d: .2 });
    { const [x, z] = out(TICKETS, 0, 1.9); if (far(x, z) < 1.8) L.push(band ? { label: 'Look at the fair card', go: () => this.showCard(), d: .3 } : { label: `Wristband: every ride today · $${BAND}`, go: () => { if (!this.buy(BAND, 'Carnival wristband')) return; put('fair:band', dayNow()); G.snd.ui('found'); G.ui.toast('Every ride is yours until midnight.', '', 'Wristband'); }, d: .3 }); }
    for (const b of STALLS) if (b.buy) { const [x, z] = out(b, 0, 2.3); if (far(x, z) < 1.7) L.push({ label: `Buy a ${b.buy[0]} · $${b.buy[1]}`.replace('a elephant', 'an elephant').replace('a lemonade', 'lemonade').replace('a cotton', 'cotton').replace('a shaved', 'shaved'), go: () => { if (!this.buy(b.buy![1], b.buy![0][0].toUpperCase() + b.buy![0].slice(1))) return; G.snd.ui('eat'); G.ui.toast(b.buy![2], '', b.buy![0][0].toUpperCase() + b.buy![0].slice(1)); this.stamp('food'); }, d: .25 }); }
    for (const [o, n, k] of [[BELL, 'Ring the bell', 'bell'], [BOTTLES, 'Milk bottles', 'pins'], [DUCKS, 'Lucky ducks', 'duck']] as const) { const [x, z] = out(o, 0, k === 'bell' ? 1.5 : GAME.d / 2 + .9); if (far(x, z) < 1.7) L.push({ label: `${n} · $${PLAY}`, go: () => this.play(k), d: .2 }); }
    PENS.forEach((p, i) => { const s = Math.sign(p.t), [x, z] = inTent(p.s, p.t - s * (PEN_D / 2 + .7)); if (Math.abs((P.p.x - x) * TENT.dx + (P.p.z - z) * TENT.dz) < 2.2 && far(x, z) < 2.6 && (P.p.x - TENT.x) * TENT.dz * s - (P.p.z - TENT.z) * TENT.dx * s > -.35) L.push({ label: `Pet ${p.n.replace(' & calf', '')}`, go: () => this.pet(i), d: .2 + far(x, z) * .05 }); });
    if (far(PIT.x + 1.7, PIT.z) < 2.2) L.push({ label: 'Drive in the demolition derby', go: () => void this.enter(), d: .2 });
    { const l = LOTS.grandstand, u = (P.p.x - l.x) * l.dx + (P.p.z - l.z) * l.dz, v = -(P.p.x - l.x) * l.dz + (P.p.z - l.z) * l.dx; if (Math.abs(u) < 25 && v < .4 && v > -14 && P.p.y > l.y + .9 || STANDGATE.some(([a, b]) => Math.hypot(u - a, v - b) < 2.4)) L.push({ label: 'Take a seat', go: () => this.sit(u, v), d: .5 }); }
  }
  private showCard() { G.ui.toast(CARD.map(([k, n]) => `${this.has(k) ? '✓' : '○'} ${n}`).join(' · '), '', 'Fair card'); }
  private pet(i: number) { G.snd.ui('good'); this.met.add(i); const p = PENS[i], n = this.met.size; G.ui.toast(p.says, '', p.n); if (n >= 4) this.stamp('barn'); }

  // ---- the grandstand
  private sit(u: number, v: number) { /* from the steps at either end one is shown to a good seat */ const far = v > -1.3, row = far ? 7 : clamp(Math.round((-1.4 - v) / .85 - .5), 0, 13); let x = clamp(u, far ? -6.9 : -23, far ? 6.9 : 23); for (let k = 0; k < 40 && !seatFree(x); k++) x += u > 0 ? -.25 : .25; this.seat = { row, x }; this.guests.seatRow = this.seat; const s = standSeat(row, x); G.player.sit(...feet(s), s.yaw); const P = G.player; P.cy = s.yaw + PI; P.cp = .16; this.eyes = P.first; P.first = true; /* the rows behind are in the way of any other view */ }
  private eyes = false; private rise() { if (!this.seat) return; this.guests.seatRow = this.seat = null; const P = G.player; P.first = this.eyes; if (P.mode === 'sit') P.stand(); }

  // ---- rides
  /** Lets go of the player at a place on the ground. */
  private land(x: number, z: number, yaw?: number, y = G.world.T.at(x, z)) { const P = G.player; P.person.inner.rotation.z = 0; P.col.setEnabled(true); if (P.mode === 'busy') P.mode = 'foot'; P.teleport(x, y + .1, z); P.speed = 0; if (yaw !== undefined) { P.yaw = yaw; P.cy = yaw + PI; } P.person.play('Idle_Loop', .2); }
  private hold(clip: string) { const P = G.player; P.mode = 'busy'; P.col.setEnabled(false); P.speed = 0; P.person.play(clip, .15); }
  async board(r: Ride) {
    const P = G.player; if (P.mode !== 'foot' || this.held) return; if (!this.has('band') && !this.buy(FARE, r.n)) return; const t = this.rides.find(q => q.id === r.id)!; this.busy = true; await G.ui.fade(true); if (P.mode !== 'foot' || !this.g) { this.busy = false; await G.ui.fade(false); return; }
    t.t = -2.2; t.update(0); const i = t.free(), s = t.seat(i); this.guests.taken = { t, i }; this.going = { r, t, i, at: new THREE.Vector3(s.x, s.y, s.z), yaw: s.yaw, want: P.want, s: 0, v: 1, off: false, quiet: false }; this.hold('Sitting_Idle_Loop'); P.first = false; P.cy = s.yaw + PI + (r.id === 'wheel' ? .35 : r.id === 'slide' ? .25 : .5); P.cp = r.id === 'wheel' ? .12 : .2; P.want = r.id === 'slide' ? 5 : 4.6; this.follow(0); this.busy = false; await G.ui.fade(false); G.ui.toast(r.t, 'note', r.n); G.snd.bell();
  }
  /** Keeps the player in the seat. */
  private follow(dt: number) {
    const g = this.going!, P = G.player, s = g.t.seat(g.i); if (g.r.id === 'slide') { if (g.t.t > 0 || g.s > 0) [g.s, g.v] = slip(g.s, g.v, dt); const S = g.t as Turn & { S: { s: number; v: number }[] }; S.S[g.i].s = Math.min(SLIDE.len - .01, g.s + .001); Object.assign(s, g.t.seat(g.i)); P.speed = g.v; }
    const tip = s.tip ?? 0; P.person.inner.rotation.z = tip; P.p.set(...feet(s)); P.cy += Math.atan2(Math.sin(s.yaw - g.yaw), Math.cos(s.yaw - g.yaw)); g.yaw = s.yaw; P.yaw = s.yaw; g.at.set(s.x, s.y, s.z);
  }
  private async getOff(early = false) {
    const g = this.going; if (!g || g.off) return; g.off = true; const slid = g.r.id === 'slide', end = () => { this.guests.taken = null; this.going = null; G.player.want = g.want; const [x, z] = slid ? [g.at.x, SLIDE.z + SLIDE.len + 1.8] : g.r.at; this.land(x, z, slid ? 0 : Math.atan2(g.r.at[0] - g.r.x, g.r.at[1] - g.r.z)); };
    if (slid && !early) end(); else { this.busy = true; await G.ui.fade(true); if (this.going === g) end(); this.busy = false; await G.ui.fade(false); } if (!early || g.t.t > 12) { if (daily('ride:' + g.r.id)) pay('fair', 0, 15, ''); this.stamp('ride'); }
  }
  /** Something else took the player: a trip, or a game that began. */
  private drop() { const P = G.player; P.person.inner.rotation.z = 0; if (this.going) { P.want = this.going.want; this.going = null; this.guests.taken = null; } if (this.game) this.endGame(); this.driving = false; this.hud.hide(); P.col.setEnabled(true); if (P.mode === 'busy') P.mode = 'foot'; }

  // ---- midway games
  private play(k: Play['k']) {
    const P = G.player; if (P.mode !== 'foot' || this.held || !this.buy(PLAY, 'Midway game')) return; const o = k === 'bell' ? BELL : k === 'pins' ? BOTTLES : DUCKS, [x, z] = out(o, k === 'bell' ? .1 : 0, k === 'bell' ? .95 : GAME.d / 2 + .55), y = G.world.T.at(x, z), yaw = o.yaw + PI; P.p.set(x, y, z); P.yaw = yaw; P.cy = yaw + PI + (k === 'bell' ? .5 : 0); this.hold('Idle_Loop'); P.col.setEnabled(true); this.o.position.set(x, y, z); G.snd.ui('found');
    if (k === 'bell') { this.game = { k, t: 0, tries: 3, hit: 0, p: 0, best: 0 }; P.first = false; P.cp = -.12; P.want = 5; this.maul!.visible = true; P.person.bones.hand_r?.add(this.maul!); G.ui.toast('The bar goes up and down. Swing when it is full.', 'note', 'Ring the bell'); }
    else if (k === 'pins') { this.game = { k, t: 0, balls: 3, up: PINS.map(() => true), u: 0, h: 1.2, fly: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), end: 0 }; this.setPins(true); P.first = true; P.cp = .1; G.ui.toast('Aim with the move keys, then throw. Three balls, six bottles.', 'note', 'Milk bottles'); }
    else { this.game = { k, t: 0, u: 0, end: 0 }; P.first = true; P.cp = .32; G.ui.toast('Every duck has a number underneath. Every number wins.', 'note', 'Lucky ducks'); }
  }
  private endGame() { const q = this.game; this.game = null; this.hud.hide(); const P = G.player; P.first = false; P.cp = .18; P.want = 4.2; this.maul!.visible = false; this.g!.add(this.maul!); this.aim!.visible = this.ball!.visible = false; if (q?.k === 'pins') this.setPins(true); if (P.mode === 'busy') { P.mode = 'foot'; P.teleport(P.p.x, P.p.y + .05, P.p.z); P.person.play('Idle_Loop', .2); } }
  private finish(title: string, text: string, won: boolean, id: string, cash: number, xp: number) { this.endGame(); G.snd.ui(won ? 'found' : 'good'); if (won) G.snd.event('crowd_cheer', .45); G.ui.banner(title, `${text}${won && daily('mid:' + id) ? pay('fair', cash, xp, title) : ''}`, true); this.stamp('game'); }
  /** The place of a bottle: across, up, on the table at the back of the tent. */
  private pin(u: number, h: number): THREE.Vector3 { const [x, z] = out(BOTTLES, -u * .15, -.85); return new THREE.Vector3(x, this.gy(BOTTLES) + .9 + h * .27, z); }
  private gy(o: { x: number; z: number; yaw: number }) { return Math.max(...[[0, 0], [-2.5, -1.5], [2.5, -1.5], [2.5, 1.5], [-2.5, 1.5]].map(([a, b]) => G.world.T.at(...out(o, a, b)))); }
  private setPins(fresh: boolean) { if (fresh) this.fell = PINS.map(([u, h]) => { const p = this.pin(u, h); return { x: p.x, y: p.y, z: p.z, r: 0, vx: 0, vy: 0, vz: 0 }; }); this.fell.forEach((f, i) => { this.o.position.set(f.x, f.y, f.z); this.o.rotation.set(f.r, BOTTLES.yaw, f.r * .6); this.o.scale.setScalar(1); this.o.updateMatrix(); this.pins!.setMatrixAt(i, this.o.matrix); }); this.pins!.instanceMatrix.needsUpdate = true; }
  private toss() { const q = this.game; if (q?.k !== 'pins') return; const P = G.player; q.fly = .001; q.balls--; q.from.set(P.p.x, P.p.y + 1.45, P.p.z); q.to.copy(this.sway(q)); P.person.play('OverhandThrow', .05); G.snd.foot('jump', .6); }
  /** Where the ball would go now: the hand is never quite still. */
  private sway(q: { t: number; u: number; h: number }) { return this.pin(q.u + Math.sin(q.t * 2.1) * .42 + Math.sin(q.t * 3.7) * .18, q.h + Math.cos(q.t * 1.7) * .3); }
  private pickDuck() { const q = this.game; if (q?.k !== 'duck') return; q.end = .001; G.snd.event('ui_splash', .6, 1.3); }
  private games(dt: number) {
    const T = G.t, q = this.game, P = G.player, I = G.input, a = G.ui.blocking ? { x: 0, y: 0 } : I.axis(); if (q && (P.mode !== 'busy' || G.game.scene)) { this.drop(); return; } if (q) q.t += dt;
    const by = this.gy(BELL), [bx, bz] = out(BELL, 0, -.3); let h = 0;
    if (q?.k === 'bell') { if (!q.hit) { const m = meter(q.t), n = Math.round(m * 16); this.hud.show('Ring the bell', '█'.repeat(n) + '░'.repeat(16 - n), `${q.tries} swing${q.tries === 1 ? '' : 's'} left`); } else { const was = q.hit; q.hit += dt; const s = q.hit - .42; if (was < .42 && s >= 0) { G.snd.event('bash_clank', .6 + q.p * .4, .8); P.shake = .1 + q.p * .15; } const top = puck(q.p); if (s > 0) { const up = .5; h = s < up ? top * (1 - (1 - s / up) ** 2) : Math.max(0, top * (1 - ((s - up) / .55) ** 2)); if (q.hit - dt - .42 < up && s >= up) { q.best = Math.max(q.best, q.p); if (q.p >= RING) { for (let i = 0; i < 3; i++) setTimeout(() => G.snd.bell(), i * 160); } else G.snd.ui('good'); } } if (s > 1.5) { q.tries--; if (q.p >= RING) this.finish('Ding!', 'You rang it. The prize is respect.', true, 'bell', 30, 30); else if (!q.tries) this.finish(['Wet sock', 'Gull', 'Ferry line', 'Strong', 'Oak'][Math.min(4, Math.floor(q.best / RING * 5))], 'So close to the bell. Everybody says that.', false, 'bell', 0, 0); else { q.hit = 0; q.t = 0; } } } }
    this.puck!.position.set(bx, by + .55 + h * 5.45, bz);
    if (q?.k === 'pins') {
      const u = q.up.filter(Boolean).length; this.hud.show('Milk bottles', `${6 - u} of 6`, `${q.balls} ball${q.balls === 1 ? '' : 's'} left`); if (!q.fly && !q.end) { q.u = clamp(q.u + a.x * 2.2 * dt, -2.6, 2.6); q.h = clamp(q.h + a.y * 2.2 * dt, 0, 3.6); const p = this.sway(q); this.aim!.visible = true; const [fx, fz] = [Math.sin(BOTTLES.yaw), Math.cos(BOTTLES.yaw)]; this.aim!.position.set(p.x + fx * .2, p.y, p.z + fz * .2); this.aim!.rotation.y = BOTTLES.yaw; } else this.aim!.visible = false;
      if (q.fly) { const w = q.fly; q.fly += dt; const k = (q.fly - .22) / .34; this.ball!.visible = k > 0; if (k > 0) { this.ball!.position.lerpVectors(q.from, q.to, Math.min(1, k)); this.ball!.position.y += Math.sin(Math.min(1, k) * PI) * .14 - Math.max(0, k - 1) * .8; if ((w - .22) / .34 < 1 && k >= 1) { const o = this.pin(0, 0), dx = q.to.x - o.x, dz = q.to.z - o.z, U = -(dx * Math.cos(BOTTLES.yaw) - dz * Math.sin(BOTTLES.yaw)) / .15, H = (q.to.y - o.y) / .27, left = knock(q.up, U, H); let n = 0; left.forEach((s, i) => { if (q.up[i] && !s) { n++; Object.assign(this.fell[i], { vx: -Math.sin(BOTTLES.yaw) * (1.2 + Math.random()) + (Math.random() - .5) * 1.4, vy: .8 + Math.random(), vz: -Math.cos(BOTTLES.yaw) * (.6 + Math.random()) }); } }); q.up = left; G.snd.event(n ? 'bash_clank' : 'body_fall', n ? .5 + n * .1 : .25, 1.4); if (n) G.snd.ui('hoop'); } } if (q.fly > 1.15) { q.fly = 0; this.ball!.visible = false; if (!q.balls || !q.up.some(Boolean)) q.end = .001; } }
      const floor = this.gy(BOTTLES) + .05; this.fell.forEach((f, i) => { if (q.up[i]) return; f.vy -= 9.8 * dt; f.x += f.vx * dt; f.y = Math.max(floor, f.y + f.vy * dt); f.z += f.vz * dt; f.r += dt * (f.y > floor ? 7 : 0); if (f.y <= floor) f.vx = f.vz = 0; }); this.setPins(false);
      if (q.end && (q.end += dt) > .8) { const n = 6 - q.up.filter(Boolean).length; this.finish(n === 6 ? 'Every bottle' : n > 3 ? 'Nice arm' : 'They looked lighter', n === 6 ? 'All six. You win a stuffed orca the size of a real one. It will be mailed.' : `${n} of 6. The last one is always heavy.`, n === 6, 'pins', 30, 30); }
    }
    { const o = this.o, y = this.gy(DUCKS) + .69, [cx, cz] = out(DUCKS, 0, -.05); for (let i = 0; i < 14; i++) { const w = T * .32 + i / 14 * PI * 2, r = i % 2 ? .82 : .52; let X = cx + Math.sin(w) * r, Z = cz + Math.cos(w) * r, Y = y + Math.sin(T * 3 + i) * .012, turn = w + PI / 2; if (q?.k === 'duck' && q.end && i === this.near(cx, cz)) { const k = clamp(q.end / .8, 0, 1), [hx, hz] = out(DUCKS, 0, GAME.d / 2 + .1); X += (hx - X) * k; Z += (hz - Z) * k; Y += k * .75; turn = DUCKS.yaw + PI / 2 - k; } o.position.set(X, Y, Z); o.rotation.set(Math.sin(T * 2 + i) * .06, turn, 0); o.scale.setScalar(1); o.updateMatrix(); this.ducks!.setMatrixAt(i, o.matrix); } this.ducks!.instanceMatrix.needsUpdate = true; }
    if (q?.k === 'duck') { this.hud.show('Lucky ducks', q.end ? '…' : 'Pick one', 'Always a winner'); if (q.end && (q.end += dt) > 1.7) { this.duck = -1; const n = Math.random(), w = n < .1 ? ['Number 7', 'The big one: a stuffed geoduck with sunglasses.', 20] : n < .4 ? ['Number 3', 'A tiny orca that squeaks.', 8] : ['Number 12', ['A bouncy ball. Gone already.', 'A comb shaped like a salmon.', 'One temporary tattoo of a ferry.'][Math.floor(Math.random() * 3)], 3]; this.finish(w[0] as string, w[1] as string, true, 'duck', w[2] as number, 10); } }
  }
  private duck = -1; private near(cx: number, cz: number) { if (this.duck < 0) { const f = Math.atan2(G.player.p.x - cx, G.player.p.z - cz); let b = 0, d = 9; for (let i = 1; i < 14; i += 2) { const w = G.t * .32 + i / 14 * PI * 2, e = Math.abs(Math.atan2(Math.sin(w - f), Math.cos(w - f))); if (e < d) { d = e; b = i; } } this.duck = b; } return this.duck; }

  // ---- the derby
  async enter() { const P = G.player; if (P.mode !== 'foot' || this.held || !this.derby) return; this.busy = true; await G.ui.fade(true); if (P.mode !== 'foot') { this.busy = false; await G.ui.fade(false); return; } this.derby.reset(true); this.derby.update(0, null); this.driving = true; this.quit = 0; this.hold('Sitting_Idle_Loop'); P.first = false; P.want = 8; P.cp = .32; const s = this.derby.seat(); P.p.set(s.x, s.y, s.z); P.yaw = s.yaw; P.cy = s.yaw + PI; this.busy = false; await G.ui.fade(false); G.ui.banner('Demolition derby', 'Last car running wins. Hit them with your trunk: it saves your radiator.', true); }
  private async leave() { if (!this.driving || this.busy) return; this.busy = true; await G.ui.fade(true); if (this.driving) { this.driving = false; this.hud.hide(); G.player.want = 4.2; this.land(PIT.x + 2, PIT.z, PI / 2); this.derby!.reset(); } this.busy = false; await G.ui.fade(false); }
  private arena(dt: number, d: number) {
    const D = this.derby!, P = G.player, I = G.input; if (this.driving && !this.busy) { if (P.mode !== 'busy' || G.game.scene) { this.drop(); D.reset(); return; } }
    D.group.visible = d < 260; if (d > 260 && !this.driving) return; if (!this.open && !this.driving) { if (D.t > -4) D.reset(); D.t = -5; D.update(0, null); return; }
    D.update(dt, this.driving ? G.ui.blocking ? { x: 0, y: 0 } : { x: I.axis().x, y: clamp(I.axis().y + I.pad.rt - I.pad.lt, -1, 1) } : null);
    if (this.driving) { const s = D.seat(), c = D.L[0]; P.p.set(s.x, s.y, s.z); P.yaw = s.yaw; P.speed = Math.abs(s.v); if (D.t > 0 && c.hp > 0) P.cy += Math.atan2(Math.sin(s.yaw + PI - P.cy), Math.cos(s.yaw + PI - P.cy)) * (1 - Math.exp(-2.2 * dt)); const left = D.L.filter(q => q.hp > 0).length, n = Math.round(c.hp * 10); this.hud.show('Demolition derby', D.t < 0 ? String(Math.ceil(-D.t)) : '█'.repeat(n) + '░'.repeat(10 - n), D.t < 0 ? 'Wait for the horn' : `${left} car${left === 1 ? '' : 's'} still running`);
      if (D.place && !this.quit) { this.quit = .001; const w = D.place, f = daily('derby', 2), m = w === 1 ? [90, 70] : w <= 3 ? [40, 45] : [15, 25]; G.snd.ui(w === 1 ? 'found' : 'good'); G.ui.banner(w === 1 ? 'You won the derby' : `${['', '', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Last'][w]} place`, `${w === 1 ? 'It is the only thing out there that still starts.' : 'The car gave everything it had. Twice.'}${f ? pay('fair', m[0], m[1], 'Demolition derby') : ''}`, true); if (w === 1) put('derbywins', st('derbywins') + 1); }
      if (this.quit && (this.quit += dt) > 4.5 && !this.busy) { this.stamp('derby'); void this.leave(); } }
    else if (D.over > 14) D.reset();
  }

  // ---- all of it
  update(dt: number, on: boolean) {
    const d = far(MID.x, MID.z), near = on && d < NEAR; if (near && !this.g && [[MID.x, MID.z], [WHEEL.x, WHEEL.z], [TENT.x, TENT.z], [ARENA.x, ARENA.z], [PEN.x, PEN.z]].every(p => G.world.chunkOf(p[0], p[1]))) this.build();
    if (this.g && this.shown !== near) { this.shown = near; this.g.visible = near; this.solid(near); if (!near) { this.derby!.hide(); if (this.held) this.drop(); this.rise(); } }
    const live = near && !!this.g && this.open; this.guests.set(live && d < 330, this.rides); this.folk?.set(live && far(LOTS.fairstage.x, LOTS.fairstage.z) < 95); if (!near || !this.g) return;
    if (this.seat && G.player.mode !== 'sit') this.rise();
    this.signs!.update(); this.glow!.update(); if (live) { for (const t of this.rides) t.update(dt); this.guests.update(dt); this.tune(dt); }
    if (this.going) { const g = this.going, P = G.player; if (!g.off && (P.mode !== 'busy' || P.p.distanceTo(g.at) > 6 || G.game.scene)) this.drop(); else if (!g.off || this.busy) { this.follow(dt); if (!g.off && (g.r.id === 'slide' ? g.s >= SLIDE.len - .1 : g.t.t < 0 && g.quiet)) void this.getOff(); if (g.t.t > 1) g.quiet = true; } }
    if (d < 150) this.games(dt); this.arena(dt, far(ARENA.x, ARENA.z)); this.barn(dt);
    if (this.open && !this.seen && far(GATE.x, GATE.z) < 40 && !G.game.scene) { this.seen = true; if (daily('fair')) G.ui.toast(`Rides west, food east, animals and the derby south.${pay('fair', 40, 30, 'County Fair')}`, '', 'Welcome to the County Fair'); }
  }
  private barn(dt: number) {
    if (far(TENT.x, TENT.z) < 70) { const P = G.player.p; for (const { b, pen, yaw } of this.beasts) { const p = PENS[pen], s = Math.sign(p.t), [x, z] = inTent(p.s, p.t - s * 2); b.update(dt, far(x, z) < 2.6 ? Math.atan2(Math.sin(Math.atan2(P.x - b.g.position.x, P.z - b.g.position.z) - yaw), Math.cos(Math.atan2(P.x - b.g.position.x, P.z - b.g.position.z) - yaw)) : null); } }
    const h = this.horse!, t = G.t, p = trot(t), y = G.world.T.at(p.x, p.z), ph = t * 5.2, r = this.guests.rider; h.g.position.set(p.x, y + Math.abs(Math.sin(ph)) * .05, p.z); h.g.rotation.set(0, p.yaw, .05); h.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i === 1 || i === 2 ? PI : 0)) * .5; }); h.head.rotation.x = Math.sin(ph * 2) * .06; if (r) { r.x = p.x + Math.sin(p.yaw) * .25; r.z = p.z + Math.cos(p.yaw) * .25; r.y = h.g.position.y + 1.6 - SIT; r.yaw = p.yaw; }
  }
  /** The merry-go-round by the midway, the band by the stage. */
  private tune(dt: number) { const band = far(LOTS.fairstage.x, LOTS.fairstage.z), wz = far(CAROUSEL.x, CAROUSEL.z), b = band < wz, d = b ? band : wz; if (d > 62) return; const S = b ? REEL : WALTZ, len = b ? .15 : .155, was = Math.floor(this.step / len); this.step += dt; const i = Math.floor(this.step / len); if (i === was) return; const n = i % (S.length * (b ? 2 : 1)), c = S[n]; if (c && c !== '.') G.snd.pluck((b ? 392 : 523) * 2 ** (NOTE[c] / 12), 5 + d * 1.2); if (S[n] && (b ? i % 8 === 0 : i % 9 === 0)) G.snd.pluck(b ? 196 : 262, 7 + d * 1.2); }

  private build() {
    const g = this.g = new THREE.Group(), T = G.world.T, k = new Kit(), S = new Strings(), signs = this.signs = new Signs(); this.boxes = stalls(T, k, signs, S); this.rides = [wheel(T, k, signs), carousel(T, k), swings(T, k), slide(T, k, signs)]; for (const r of this.rides) { r.update(0); g.add(r.g); } signs.add('MERRY-GO-ORCA', '#2f8f8f', 3.4, .6, [CAROUSEL.x, T.at(CAROUSEL.x, CAROUSEL.z - 6.7) + 3.55, CAROUSEL.z - 6.95], PI, '#ffe2a0');
    { // the way in from Lauridsen Boulevard's side
      const { x, z, yaw, w } = ENTRY, y = T.at(x, z), l = new Kit(); for (const s of [-1, 1]) { const [X, Z] = out(ENTRY, s * w / 2, 0), h = T.at(X, Z) - y; l.box(.5, 4.8, .5, { p: [s * w / 2, h + 2.2, 0], c: '#2f6b4f', g: .85 }); l.cyl(0, .5, .6, { p: [s * w / 2, 5.4, 0], r: [0, PI / 4, 0], c: '#e8b53a', g: .5 }, 4); this.boxes.push([X, T.at(X, Z) + 1.4, Z, yaw, .26, 1.6, .26]); } l.box(w + .2, 1.3, .3, { p: [0, 4.5, 0], c: '#2f6b4f', g: .85 }); mount(k, l, x, y, z, yaw); const [fx, fz] = out(ENTRY, 0, .17), [bx, bz] = out(ENTRY, 0, -.17); signs.add('COUNTY FAIR', '#2f6b4f', w - .2, 1.15, [fx, y + 4.5, fz], yaw, '#ffe2a0', 0, 'RED GATE  ·  SINCE 1895'); signs.add('THANKS FOR COMING', '#2f6b4f', w - .2, 1.15, [bx, y + 4.5, bz], yaw + PI, '#ffe2a0'); }
    for (const [n, x, z, yaw, w, e] of HALLS) signs.add(n, '#2f6b4f', w, .8, [x + Math.sin(yaw) * .1, T.at(x + Math.sin(yaw) * 2, z + Math.cos(yaw) * 2) + e + .15, z + Math.cos(yaw) * .1], yaw, '#ffe2a0');
    for (const [n, c, x, z, yaw] of GATES) { const y = T.at(x, z), l = new Kit(); for (const q of [-1.3, 1.3]) l.box(.12, 2.6, .12, { p: [q, 1.3, 0], c: '#f2efe6', g: .8 }); l.box(2.9, .8, .08, { p: [0, 2.2, 0], c, g: .8 }); mount(k, l, x, y, z, yaw); signs.add(n, c, 2.7, .7, [x + Math.sin(yaw) * .07, y + 2.2, z + Math.cos(yaw) * .07], yaw); }
    const m = new THREE.Mesh(k.geo(), KM); m.castShadow = m.receiveShadow = true; g.add(m, signs.mesh()); S.add(g);
    this.glow = pools(T, [...STALLS.map(b => [...out(b, 0, 2.2), 4.2] as [number, number, number]), [WHEEL.x + 2, WHEEL.z, 11], [CAROUSEL.x, CAROUSEL.z, 12], [SWINGS.x, SWINGS.z, 12], [SLIDE.x, SLIDE.z + 21, 7], [TICKETS.x, TICKETS.z + 1.5, 5], [BELL.x, BELL.z - 1, 5], [BOTTLES.x, BOTTLES.z - 2, 5.5], [DUCKS.x, DUCKS.z - 2, 5.5], [-3541.5, 112, 9], [-3553, 113, 7], [ENTRY.x, ENTRY.z, 7], ...[-9, 0, 9].map(q => [...inTent(q, 0), 7] as [number, number, number]), [PIT.x + 1, PIT.z, 4]]); g.add(this.glow.m);
    // animals
    const made = new Map<string, Beast>(); PENS.forEach((p, i) => p.L.forEach(q => { const id = q.k + (q.c ?? ''); if (!made.has(id)) made.set(id, beast(q.k, q.c)); const b = new Standing(made.get(id)!, q.k === 'hen' ? .9 : q.k === 'rabbit' ? .2 : .55), a = beastAt(p, q); b.g.position.set(a.x, T.at(a.x, a.z) + .02, a.z); b.g.rotation.y = a.yaw; g.add(b.g); this.beasts.push({ b, pen: i, yaw: a.yaw }); }));
    { const b = beast('horse', '#8f5a2e', true), G2 = new THREE.Group(), add = (q: THREE.BufferGeometry) => { const w = new THREE.Mesh(q, KM); w.castShadow = true; G2.add(w); return w; }; add(b.body); const s = new Kit(); s.rbox(.46, .12, .6, .05, { p: [0, 1.55, -.08], c: '#4a2c1a', g: .5 }); s.rbox(.6, .05, .78, .02, { p: [0, 1.5, -.08], c: '#c8352c', g: .9 }); s.cyl(.03, .05, .14, { p: [0, 1.66, .18], c: '#4a2c1a' }, 8); add(s.geo()); const head = add(b.head); head.position.set(...b.at); const legs = b.hips!.map(h => { const l = add(b.leg!); l.position.set(...h); return l; }); g.add(G2); this.horse = { g: G2, legs, head }; }
    // things of the games that move
    { const p = new Kit(); p.cyl(.13, .13, .12, { r: [PI / 2, 0, 0], c: '#c8352c', g: .3 }, 16); this.puck = new THREE.Mesh(p.geo(), KM); const b = new Kit(); b.lathe([[0, 0], [.055, 0], [.058, .13], [.028, .19], [.026, .24], [0, .24]], { c: '#f6f3ea', g: .25 }); b.cyl(.06, .06, .035, { p: [0, .08, 0], c: '#c8352c', g: .3 }, 16); this.pins = new THREE.InstancedMesh(b.geo(), kitMat(true), 6); this.pins.frustumCulled = false; this.pins.castShadow = true; const q = new Kit(); q.sph(.045, { c: '#f3f0ea', g: .6 }, 12); this.ball = new THREE.Mesh(q.geo(), KM); this.ball.visible = false; this.aim = new THREE.Mesh(new THREE.RingGeometry(.075, .1, 24), new THREE.MeshBasicMaterial({ color: '#ffe2a0', depthTest: false, transparent: true, side: THREE.DoubleSide })); this.aim.renderOrder = 9; this.aim.visible = false;
      const u = new Kit(); u.sph(.09, { p: [0, .05, 0], s: [.8, .65, 1.1], c: '#f5cf2e', g: .35 }, 14); u.sph(.055, { p: [0, .13, .06], c: '#f5cf2e', g: .35 }, 12); u.cyl(.004, .022, .045, { p: [0, .125, .125], r: [PI / 2, 0, 0], c: '#e07b2a' }, 8); for (const s of [-1, 1]) u.sph(.009, { p: [s * .035, .145, .1], c: '#111' }, 6); this.ducks = new THREE.InstancedMesh(u.geo(), kitMat(true), 14); this.ducks.frustumCulled = false; const w = new Kit(); w.cyl(.018, .02, .95, { p: [0, .25, 0], c: '#a9814f' }, 8); w.cyl(.085, .085, .26, { p: [0, .72, 0], r: [PI / 2, 0, 0], c: '#c8352c', g: .4 }, 14); this.maul = new THREE.Mesh(w.geo(), KM); this.maul.visible = false; this.maul.rotation.set(PI / 2, 0, 0); g.add(this.puck, this.pins, this.ball, this.aim, this.ducks, this.maul); this.setPins(true); }
    const D = this.derby = new Derby(); D.reset(); D.t = -9; D.onBang = (v, me) => { if (v > 7.5) { this.guests.roar(); const o = clamp(.8 - far(ARENA.x, ARENA.z) / 100, 0, .5); if (o > .02) G.snd.event('crowd_ooh', o); } if (me) G.player.shake = Math.min(.45, v * .04); }; D.onWin = i => { this.guests.roar(); const d = far(ARENA.x, ARENA.z); G.snd.event('crowd_cheer', clamp(1.1 - d / 130, 0, .9)); if (!this.driving && d < 75) { G.ui.toast(`Car ${i + 1}, ${i ? NAMES[i] : 'Mystery Meat'}, is the last one running.`, '', 'Demolition derby'); this.stamp('derby'); } };
    { const l = LOTS.fairstage, y0 = Math.max(...([[-5, 2], [5, 2], [0, 2.5]] as const).map(([x, z]) => T.at(...onLot(l, x, z)))) + .77, yaw = front(l); this.folk = new Folk(([['fair1', 'June', -2.4, .2, 'Dance_Sway'], ['fair2', 'Otis', 0, -.4, 'Dance_DJ'], ['fair3', 'Wren', 2.4, .2, 'Dance_Sway']] as const).map(([id, n, a, b, anim]) => { const [x, z] = onLot(l, a, b); return { id, n, x, z, yaw, anim, up: y0 - T.at(x, z) }; })); const [x, z] = onLot(l, 0, -2.05), q = new Kit(); for (const e of [-2.4, 0, 2.4]) { const [X, Z] = onLot(l, e, 1.1); q.cyl(.015, .015, 1.4, { p: [X, y0 + .7, Z], c: '#222' }, 6); q.sph(.05, { p: [X, y0 + 1.43, Z], c: '#333' }, 8); } for (const e of [-4, 4]) { const [X, Z] = onLot(l, e, 1.4); q.box(.55, 1.1, .5, { p: [X, y0 + .55, Z], r: [0, yaw, 0], c: '#1d1f22', g: .8 }); } g.add(new THREE.Mesh(q.geo(), KM)); const s2 = new Signs(); s2.add('THE SALTY DOGS', '#24516b', 5, .75, [x, y0 + 2.1, z], yaw); g.add(s2.mesh()); }
    G.scene.add(g);
  }
  private solid(on: boolean) {
    for (const c of this.cols) G.phys.removeCollider(c, false); this.cols = []; if (!on) return; const T = G.world.T, box = (x: number, y: number, z: number, yaw: number, a: number, h: number, b: number, tip = 0) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, yaw, 0, 'YXZ')); this.cols.push(G.phys.createCollider(G.R.ColliderDesc.cuboid(a, h, b).setTranslation(x, y, z).setRotation(q).setCollisionGroups(grp(CG.PROP, 0xffff)))); }, tub = (x: number, z: number, r: number, h: number) => this.cols.push(G.phys.createCollider(G.R.ColliderDesc.cylinder(h, r).setTranslation(x, T.at(x, z) + h - .3, z).setCollisionGroups(grp(CG.PROP, 0xffff))));
    for (const b of this.boxes) box(...b); tub(CAROUSEL.x, CAROUSEL.z, CAROUSEL.r + .3, 1.9); tub(SWINGS.x, SWINGS.z, 2.85, 1.2); for (const s of [-1, 1]) for (const e of [-1, 1]) { const z = WHEEL.z + e * 4.6; box(WHEEL.x + s * 2.2, T.at(WHEEL.x, z) + 1.4, z, 0, .3, 1.8, .9); } box(WHEEL.x, T.at(WHEEL.x, WHEEL.z) + 1, WHEEL.z, 0, 1, 1.4, 2.4);
    const y = T.at(SLIDE.x, SLIDE.z + SLIDE.len / 2), tip = Math.atan2(SLIDE.h, SLIDE.len); box(SLIDE.x, y + SLIDE.h / 2 - .9, SLIDE.z + SLIDE.len / 2, 0, SLIDE.w / 2, .9, Math.hypot(SLIDE.h, SLIDE.len) / 2, tip); box(SLIDE.x, y + 3, SLIDE.z - 1.1, 0, SLIDE.w / 2, 3.6, 1.1); box(SLIDE.x + 5.6, y + 1.2, SLIDE.z - 2.8, 0, 3.1, 1.6, .6);
  }
}
export const fair = new Fair();
