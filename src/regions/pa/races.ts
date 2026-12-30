/** Three street races in Port Angeles, and one on foot along the Spit; along real roads: out Ediz Hook, around downtown the way its one-way streets run, and up the mountain road toward Hurricane Ridge.
 *  Go to the arch and press the use key. In a car two rivals race you; on a scooter, bike or board you race the clock. Your best run comes back as a ghost.
 *  Traffic keeps off the course while you race. Online, other players can race you instead of the rivals: the server (server/crew.js) starts everybody together and keeps the time and the places. Otherwise local to each player. The campus's own courses (server/courses.js, src/game/trials.ts) stay as they are; src/regions/campus.ts gives
 *  their place in the game to these, and a race here also counts as a time trial (G.trials.run) for everything that has to wait for one. */
import * as THREE from 'three';
import { G, clamp, damp, lerp } from '../../core/ctx';
import { usd } from '../../game/econ';
import type { Prompt } from '../../game/game';
import { fmt } from '../../game/trials';
import { h, miles } from '../../ui/dom';
import { CG, grp } from '../../world/world';
import { ease, under } from './slick';
import type { Crew } from '../../../server/crew.js';
import { together } from './together';
import type { Mark, Thing } from './town';
import { GATE } from '../../../server/gigs.js';

type P2 = [number, number];
export interface Race { id: string; n: string; t: string; /** Junctions it passes, in order, and how much of the way is left out at the start and at the end, in metres. */ via: P2[]; cut: [number, number]; /** The rivals' top speed in m/s. */ top: number; /** Run, not driven. */ foot?: boolean }
export const RACES: Race[] = [
  { id: 'pa-hook', n: 'The Spit Run', t: 'From the marina, past the mill and all the way out along Ediz Hook.', via: [[-1417, -571], [314, -2600]], cut: [40, 100], top: 29 },
  { id: 'pa-loop', n: 'Downtown Loop', t: 'Out on First Street, back on Front Street, the way the one-ways run.', via: [[-68, 5], [877, 589], [937, 492], [-290, -267], [-351, -171], [-68, 5]], cut: [40, 12], top: 24 },
  { id: 'pa-climb', n: 'Mountain Road Climb', t: 'Five miles up Hurricane Ridge Road, all of it uphill.', via: [[430, 2215], [1, 8946]], cut: [165, 200], top: 27 },
  { id: 'pa-dash', n: 'The Spit Dash', t: 'On foot, down the middle of the Spit with salt water on both sides.', via: [[-985, -2478], [285, -2604]], cut: [120, 20], top: 8, foot: true },
];
/** What carries the player: a vehicle's kind, or their own feet. */
const ridden = () => G.veh.cur?.kind ?? (G.player.mode === 'foot' ? 'foot' : '');
const RIVALS = [
  { n: 'Dot “Shortcut” Lindgren', car: 'hatch2', c: '#d9562b', k: .97, hi: 'I know a shortcut. I won’t need it.', pass: 'Hey! I was admiring the view!', win: 'Told you.' },
  { n: 'Big Earl', car: 'pickup', c: '#3b6b4f', k: .87, hi: 'She’s got 300,000 miles on her. Let’s go.', pass: 'Go on ahead, I’ve got groceries back there.', win: 'Well, how about that.' },
];

/** A way along the roads, measured in metres. */
export class Way {
  acc = [0]; L = 0;
  constructor(public pts: P2[]) { for (let i = 1; i < pts.length; i++) this.acc.push(this.L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
  private seg(s: number) { let a = 1, b = this.pts.length - 1; while (a < b) { const m = (a + b) >> 1; if (this.acc[m] < s) a = m + 1; else b = m; } return a; }
  at(s: number): P2 { s = clamp(s, 0, this.L); const i = this.seg(s), k = (s - this.acc[i - 1]) / (this.acc[i] - this.acc[i - 1] || 1), [a, b] = [this.pts[i - 1], this.pts[i]]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }
  /** The heading there, eased over a car's length. */
  dir(s: number) { const a = this.at(s - 3), b = this.at(s + 3); return Math.atan2(b[0] - a[0], b[1] - a[1]); }
  /** The nearest spot between two distances along the way, and how far off it is. */
  near(x: number, z: number, from = 0, to = this.L) {
    let s = from, d = 1e9; for (let i = this.seg(clamp(from, 0, this.L)); i < this.pts.length && this.acc[i - 1] <= to; i++) { const [ax, az] = this.pts[i - 1], dx = this.pts[i][0] - ax, dz = this.pts[i][1] - az, l = Math.hypot(dx, dz) || 1e-6, q = clamp(this.acc[i - 1] + ((x - ax) * dx + (z - az) * dz) / l, Math.max(from, this.acc[i - 1]), Math.min(to, this.acc[i])) - this.acc[i - 1], e = Math.hypot(ax + dx / l * q - x, az + dz / l * q - z); if (e < d) { d = e; s = this.acc[i - 1] + q; } }
    return { s, d };
  }
  /** Without its first and last metres. */
  trim(a: number, b: number) { const e = this.L - b; return new Way([this.at(a), ...this.pts.filter((_, i) => this.acc[i] > a + .5 && this.acc[i] < e - .5), this.at(e)]); }
}
const STEP = 5, turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** How fast a careful driver takes each STEP metres: slow through the corners, braking for them early, gathering speed after. Seconds is how long the whole way takes like that. */
export function pace(w: Way, top: number) {
  const n = Math.ceil(w.L / STEP) + 1, v = Array.from({ length: n }, (_, i) => Math.min(top, Math.sqrt(7 / Math.max(1e-4, turn(w.dir(i * STEP - 8), w.dir(i * STEP + 8)) / 16)))); v[0] = 2;
  for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * 4 * STEP)); for (let i = n - 2; i > 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 6 * STEP));
  let seconds = 0; for (let i = 1; i < n; i++) seconds += STEP / ((v[i] + v[i - 1]) / 2); return { v, seconds };
}
/** The way through a race's junctions by the given router. */
export function route(r: Race, find: (x0: number, z0: number, x1: number, z1: number, oneway: boolean) => { p: P2[] } | null) {
  const p: P2[] = []; for (let i = 1; i < r.via.length; i++) for (const q of find(...r.via[i - 1], ...r.via[i], true)?.p ?? []) if (!p.length || Math.hypot(q[0] - p[p.length - 1][0], q[1] - p[p.length - 1][1]) > 1.5) p.push([q[0], q[1]]);
  return p.length > 1 ? new Way(p).trim(...r.cut) : null;
}

/** Every GATE metres of a race, then the finish: what the server judges a race between players by (server/pa_town.json, made by tools/make_pa_crew.mjs). */
export function checkpoints(w: Way): P2[] { const L: P2[] = []; for (let s = 0; s < w.L - GATE / 3; s += GATE) L.push(w.at(s)); return [...L, w.at(w.L)]; }
/** Where each racer lines up: two abreast, the first at the line and the rest behind. */
export function grid(w: Way, slot: number): P2 { const a = w.dir(0), [x, z] = off(w, 0, slot % 2 ? -2.2 : 2.2), b = (slot >> 1) * 7; return [x - Math.sin(a) * b, z - Math.cos(a) * b]; }

interface Course { r: Race; w: Way; v: number[]; /** Seconds to beat when there are no rivals, for a car. */ par: number }
/** Top speeds without a car, to set the time to beat. */
const SLOW: Record<string, number> = { scooter: 11.5, bike: 9, board: 8, foot: 5.4 };
interface Bot { r: typeof RIVALS[number]; g: THREE.Group; free: () => void; s: number; v: number; side: number; roll: number; done: number; said: number }
interface Run { c: Course; kind: string; t0: number; s: number; off: number; bots: Bot[]; ghost: number[]; rec: number[]; recT: number; warned: boolean; /** A race against other players: which, and how far along each was last seen to be. */ crew?: number; at: Map<string, number> }
/** Seconds between a ghost's marks, and metres from the middle of the road that still count as on the course. */
const TICK = .25, WIDE = 40;

const WORD = ['first', 'second', 'third'], nth = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

class Races implements Thing {
  courses: Course[] = []; run: Run | null = null; private box?: HTMLElement; private big?: HTMLElement; private count = -1; private rings: THREE.Mesh[] = []; private ghost?: { g: THREE.Group; free: () => void }; private seen = '';
  private get best() { return (G.s.trials ??= {}) as Record<string, { t: number; g: number[]; top?: number[] }>; }
  init() {
    together.sides.race = { about: on => { const c = this.courses.find(q => q.r.id === on); if (!c) return null; const [x, z] = c.w.at(0); return { n: c.r.n, x, z }; }, bring: c => `Be at the arch ${c.kind === 'foot' ? 'on foot' : c.kind === 'car' ? 'in a car' : `on a ${c.kind === 'board' ? 'skateboard' : c.kind}`} when it starts.`, busy: () => !!this.run };
    for (const r of RACES) { const w = route(r, (a, b, c, d, o) => G.game.gps.find(a, b, c, d, o)); if (!w) continue; const { v, seconds } = pace(w, r.top); this.courses.push({ r, w, v, par: seconds / RIVALS[0].k }); G.scene.add(arch(w, 0, r.n, '#ffd34d'), arch(w, w.L, 'Finish', '#ffffff')); }
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(4.5, .22, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: i ? .35 : .8 })); m.visible = false; G.scene.add(m); this.rings.push(m); }
    this.box = h('div', 'race sh'); this.box.style.cssText = 'display:none;padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55)'; this.big = h('div', 'count'); this.big.style.display = 'none'; document.getElementById('ui')!.append(this.box, this.big);
  }
  par(c: Course, kind: string) { return kind === 'car' ? c.par : c.w.L / (SLOW[kind] ?? 8); }
  prompts(L: Prompt[]) {
    const p = G.player.p, M = together.busy; if (this.run) return; for (const c of this.courses) {
      const [x, z] = c.w.at(0); if (Math.hypot(p.x - x, p.z - z) > (M ? 25 : 10)) continue; if (M) { if (M.k === 'race' && M.on === c.r.id && M.phase === 'open') L.push({ label: M.host === G.net.pid && M.who.length > 1 ? `Start the race: ${c.r.n} (${M.who.length} racing)` : `Waiting to race: ${c.r.n}`, go: () => void together.wait(M), d: .4 }); continue; }
      if (G.trials.run) return; // following the pickup (caper.ts), which sets off from the same spot
      const O = together.list.find(q => q.k === 'race' && q.on === c.r.id && together.free(q)); if (O) L.push({ label: `Join ${together.name(O.host)}’s race: ${c.r.n}`, go: () => void together.join(O), d: .3 });
      const kind = ridden(), fit = !!c.r.foot === (kind === 'foot') && !!kind, b = fit && this.best[`${c.r.id}:${kind}`]; L.push({ label: `Race: ${c.r.n}${fit ? b ? ` (best ${fmt(b.t)})` : '' : c.r.foot ? ': come on foot' : ': come back on wheels'}`, go: () => fit ? void this.offer(c) : G.ui.toast(c.r.foot ? 'This one is run. Leave the wheels by the road.' : 'Come back in a car, or on a scooter, bike or board.', 'note'), d: .4 });
    }
  }
  /** With others here, asks who to race. */
  private async offer(c: Course) { if (!together.company) { this.start(c); return; } const i = await G.ui.choose(c.r.n, ['Race other players', G.veh.cur?.kind === 'car' ? 'Race Dot and Big Earl' : 'Race the clock']); if (i === 0) void together.open('race', c.r.id); else if (i === 1 && !!c.r.foot === (ridden() === 'foot') && !this.run) this.start(c); }
  start(c: Course, crew?: Crew) {
    const r = G.veh.cur, kind = ridden(), yaw = c.w.dir(0), [x, z] = crew ? grid(c.w, together.me(crew)?.slot ?? 0) : off(c.w, 0, 2.4), y = G.world.T.at(x, z) + .2; if (r) { r.pos.set(x, y, z); r.yaw = yaw; r.speed = 0; } G.player.teleport(x, y, z, yaw); G.player.cy = yaw + Math.PI;
    const best = this.best[`${c.r.id}:${kind}`], R: Run = this.run = { c, kind, t0: G.t + 3, s: 0, off: 0, bots: [], ghost: crew ? [] : best?.g ?? [], rec: [], recT: 0, warned: false, crew: crew?.id, at: new Map() }; this.count = 9; this.seen = '';
    G.trials.run = { c: { c: { pts: c.w.pts, near: (a: number, b: number) => c.w.near(a, b) } }, bots: [] } as never; // keeps traffic off the course and other games waiting, and draws the course on both maps
    if (r && R.ghost.length > 6) { this.ghost = G.veh.spare(r.type, '#88ccff'); this.ghost.g.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) { m.transparent = true; m.opacity = .35; m.depthWrite = false; } }); this.ghost.g.visible = false; G.scene.add(this.ghost.g); }
    if (kind === 'car' && !crew) RIVALS.forEach((q, i) => { const { g, free } = G.veh.spare(q.car, q.c); G.scene.add(g); R.bots.push({ r: q, g, free, s: i ? -7 : 0, v: 0, side: i ? 2.4 : -2.4, roll: 0, done: 0, said: 0 }); }); if (R.bots.length) { const q = RIVALS[Math.floor(Math.random() * 2)]; G.ui.toast(q.hi, 'note', q.n); }
    this.box!.style.display = this.big!.style.display = ''; G.snd.ui('click');
  }
  /** Follows the race against others that the player is in: the wait, lining up at the count, and what became of it. */
  private follow() {
    const M = together.mine, R = this.run; if (R?.crew) {
      const me = M?.id === R.crew ? together.me(M) : undefined; if (!me) { this.stop(G.net.on ? 'You are out of the race.' : 'Connection lost. Race over.'); return; } if (me.time) { this.finish(me.time / 1000, M); return; } if (M!.phase === 'over') { this.stop('Time is up. Race over.'); return; }
    } else if (M?.k === 'race' && !R) {
      const c = this.courses.find(q => q.r.id === M.on); if (M.phase === 'count' && c && ridden() === M.kind) { this.start(c, M); return; }
      if (M.phase === 'count' || M.phase === 'run' && !together.me(M)?.time) { together.quit(); G.ui.toast('The race started without you.', 'note'); }
    }
    const O = M?.k === 'race' && M.phase === 'open' ? M : null; if (!this.run && (O || this.lobby)) { this.box!.style.display = O ? '' : 'none'; if (O) { const { t, sub } = together.waiting(O), n = this.courses.find(q => q.r.id === O.on)?.r.n ?? '', k = t + sub; if (k !== this.seen) { this.seen = k; this.box!.replaceChildren(h('small', '', n), h('b', '', t), h('small', '', sub)); } } else if (!M && this.lobby && G.net.on) this.alone(this.lobby); }
    this.lobby = O; if (M?.k === 'race' && M.phase === 'over' && this.shown !== M.id) { this.shown = M.id; const L = M.who.filter(q => q.time).sort((a, b) => a.time - b.time); if (L.length > 1) G.ui.toast(L.map((q, i) => `${i + 1}. ${together.name(q.pid)} ${fmt(q.time / 1000)}`).join('  '), 'note', 'Results'); }
  }
  private lobby: Crew | null = null; private shown = 0;
  /** The wait ended with no race: nobody else came to the line, or the player wasn't there. */
  private alone(was: Crew) { if (together.quits.has(was.id)) return; const c = this.courses.find(q => q.r.id === was.on), p = G.player.p; if (!c) return; const [x, z] = c.w.at(0); if (ridden() === was.kind && Math.hypot(p.x - x, p.z - z) < 60) { G.ui.toast(was.kind === 'car' ? 'Nobody else came to the line, so Dot and Big Earl will race you.' : 'Nobody else came to the line. Race the clock!', 'note'); this.start(c); } else G.ui.toast('The race started without you.', 'note'); }
  /** How far along another racer is, looking only near the last checkpoint the server saw them pass. */
  private along(R: Run, q: Crew['who'][number]) { if (q.time) return R.c.w.L + 1e6 - q.time; const o = G.others.map.get(q.pid), lo = q.gate * GATE; if (!o?.s) return Math.max(lo, R.at.get(q.pid) ?? 0); const s = R.c.w.near(o.x, o.z, lo - 40, lo + GATE + 60).s; R.at.set(q.pid, s); return s; }
  update(dt: number) {
    together.update(); this.follow(); const R = this.run; if (!R) return; const r = G.veh.cur, w = R.c.w, p = G.player.p; if (ridden() !== R.kind) { this.stop(R.c.r.foot ? 'You stopped running. Race over.' : 'You got off. Race over.'); return; }
    const M = R.crew ? together.mine : undefined; if (M) R.t0 = G.t + together.left(M); const left = R.t0 - G.t, t = Math.max(0, -left); G.veh.hold = left > 0; if (left > 0) { if (r) r.speed = 0; const n = Math.ceil(left); if (n !== this.count) { this.count = n; this.pop(String(n)); G.snd.ui('click'); } } else if (this.count > 0) { this.count = 0; this.pop('GO!'); G.snd.ui('found'); setTimeout(() => { if (this.count === 0) this.big!.textContent = ''; }, 700); }
    // how far along: only a stretch around the last spot counts, so a short cut across town doesn't
    const at = w.near(p.x, p.z, R.s - 80, R.s + 150); if (at.d < WIDE && left <= 0) R.s = Math.max(R.s, at.s); R.off = at.d > WIDE ? R.off + dt : 0; if (R.off > .5 && !R.warned) { R.warned = true; G.ui.toast('Off course. Get back to the yellow rings.', 'warn'); } if (!R.off) R.warned = false; if (R.off > 8) { this.stop('Off course. Race over.'); return; }
    if (R.s > w.L - 4 && left <= 0 && !M) { this.finish(t); return; } // against others, the server says when
    this.rings.forEach((m, i) => { const s = (Math.floor(R.s / 120) + 1 + i) * 120; m.visible = s < w.L; if (m.visible) { const [x, z] = w.at(s); m.position.set(x, G.world.T.at(x, z) + 2.4, z); m.rotation.y = w.dir(s); } });
    if (left <= 0 && (R.recT -= dt) <= 0) { R.recT += TICK; R.rec.push(Math.round(p.x * 10), Math.round(p.z * 10), Math.round((r?.yaw ?? G.player.yaw) * 100)); }
    if (this.ghost) { const k = t / TICK, i = Math.floor(k), A = R.ghost; this.ghost.g.visible = left <= 0 && i * 3 + 5 < A.length; if (this.ghost.g.visible) { const f = k - i, x = lerp(A[i * 3], A[i * 3 + 3], f) / 10, z = lerp(A[i * 3 + 1], A[i * 3 + 4], f) / 10; this.ghost.g.position.set(x, G.world.T.at(x, z), z); this.ghost.g.rotation.y = A[i * 3 + 2] / 100; } }
    const yaw = w.dir(at.s), [cx, cz] = w.at(at.s), mine = (cz - p.z) * -Math.sin(yaw) + (cx - p.x) * Math.cos(yaw); for (const b of R.bots) this.drive(b, R, mine, left, t, dt);
    const others = M ? M.who.filter(q => q.pid !== G.net.pid).map(q => this.along(R, q)) : R.bots.map(b => b.s), place = 1 + others.filter(s => s > R.s).length, sub = `${M || others.length ? `${nth(place)} of ${others.length + 1}` : `To beat: ${fmt(this.par(R.c, R.kind))}`} · ${miles(w.L - R.s)} to go`, k = fmt(t) + sub; if (k !== this.seen) { this.seen = k; this.box!.replaceChildren(h('small', '', R.c.r.n), h('b', '', fmt(t)), h('small', '', sub)); }
  }
  /** A rival follows the road at its own pace, a little quicker when far behind you and slower when far ahead, and moves over for you and for anything standing in the road. */
  private drive(b: Bot, R: Run, mine: number, left: number, t: number, dt: number) {
    const w = R.c.w, gap = R.s - b.s, want = left > 0 ? 0 : b.done ? Math.max(0, (w.L + 26 - b.s) * .7) : R.c.v[clamp(Math.floor(b.s / STEP), 0, R.c.v.length - 1)] * b.r.k * ease(under(...w.at(b.s))) * (1 + clamp(gap / 400, -.14, .1)); b.v = left > 0 ? 0 : lerp(b.v, want, damp(3, dt)); b.s += b.v * dt;
    if (!b.done && b.s >= w.L) { b.done = t; G.ui.toast(b.r.win, 'note', b.r.n); } if (gap > 4 && gap < 12 && b.said < t && t > 8) { b.said = t + 60; G.ui.toast(b.r.pass, 'note', b.r.n); }
    if (Math.abs(gap) < 9 && Math.abs(mine - b.side) < 2.6) b.side += (mine > 0 ? -1 : 1) * 3 * dt; if (Math.abs(gap) < 200) dodge(w, b, dt);
    b.side = clamp(b.side, -4, 4); stand(w, b, dt);
  }
  private pop(t: string) { const e = this.big!; e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  private finish(t: number, M?: Crew) {
    const R = this.run!, came = M ? 1 + M.who.filter(q => q.time && q.time < t * 1000).length : 0, key = `${R.c.r.id}:${R.kind}`, b = this.best[key], better = !b || t < b.t, won = M ? came === 1 && M.n > 1 : R.bots.length ? R.bots.every(q => !q.done) : t <= this.par(R.c, R.kind), top = [...b?.top ?? [], t].sort((a, c) => a - c).slice(0, 5); this.best[key] = better ? { t, g: R.rec.slice(0, 6000), top } : { ...b, top };
    const purse = won ? Math.round(R.c.w.L / 1000 * 12) : 0, rw = G.econ.reward(won ? 'raceWin' : 'race', 'trial:' + R.c.r.id); if (purse) G.econ.money(purse, `Prize: ${R.c.r.n}`, 'race:' + R.c.r.id); const place = came || 1 + R.bots.filter(q => q.done).length, field = M ? M.n > 1 : !!R.bots.length;
    G.ui.banner(won ? field ? 'You win!' : 'You beat the clock!' : field ? `You came in ${WORD[place - 1] ?? nth(place)}` : 'Finished', `${R.c.r.n}: ${fmt(t)}${better ? ' · new best' : ` · best ${fmt(b.t)}`}\n+${rw.xp} XP, +${usd(rw.money + purse)}`, true); this.stop(''); void G.game.save();
  }
  stop(msg: string) {
    const R = this.run; if (!R) return; if (R.crew && msg) together.quit(); // a finished race stays, for the results
    for (const b of R.bots) b.free(); this.ghost?.free(); this.ghost = undefined; for (const m of this.rings) m.visible = false; this.run = null; G.trials.run = null; G.veh.hold = false; this.box!.style.display = this.big!.style.display = 'none'; this.big!.textContent = ''; this.count = -1; if (msg) G.ui.toast(msg, 'warn');
  }
  marks(): Mark[] { return this.run ? [] : this.courses.map(c => { const [x, z] = c.w.at(0); return { x, z, n: c.r.n, c: '#ff6b4a' }; }); }
}
export const races = new Races();
/** A spot to the right (or left, below zero) of the middle of the road; past the finish it runs straight on. */
export function off(w: Way, s: number, side: number): P2 { const [x, z] = w.at(s), a = w.dir(s), on = Math.max(0, s - w.L); return [x - Math.cos(a) * side + Math.sin(a) * on, z + Math.sin(a) * side + Math.cos(a) * on]; }

/** Something driving along a way: metres along, speed, metres to the right of the middle, its model and how far its wheels have turned. */
export interface Driver { g: THREE.Group; s: number; v: number; side: number; roll: number }
/** Around a stopped bus or car on the clearer side. */
export function dodge(w: Way, b: Driver, dt: number) {
  const ahead = 6 + b.v * .8, clear = (side: number) => { const [x, z] = off(w, b.s, side), [u, v] = off(w, b.s + ahead, side), l = Math.hypot(u - x, v - z) || 1, y = G.world.T.at(x, z) + 1, q = G.phys.castRay(new G.R.Ray({ x, y, z }, { x: (u - x) / l, y: (G.world.T.at(u, v) + 1 - y) / l, z: (v - z) / l }), l, true, undefined, grp(CG.CHAR, CG.CAR)); return q ? q.timeOfImpact : l; };
  if (clear(b.side) < ahead - 1) b.side += (clear(b.side - 3.2) > clear(b.side + 3.2) ? -1 : 1) * 5 * dt;
}
/** Puts its model on the road there, and turns the wheels. */
export function stand(w: Way, b: Driver, dt: number) {
  const yaw = w.dir(b.s), [x, z] = off(w, b.s, b.side), T = G.world.T, f = [Math.sin(yaw), Math.cos(yaw)]; b.g.position.set(x, T.at(x, z), z); b.g.rotation.set(-Math.atan2(T.at(x + f[0] * 1.6, z + f[1] * 1.6) - T.at(x - f[0] * 1.6, z - f[1] * 1.6), 3.2), yaw, 0, 'YXZ'); b.roll += b.v * dt * 3;
  const a = (b.g.children[0] as THREE.InstancedMesh | undefined)?.geometry?.attributes.aRoll as THREE.InstancedBufferAttribute | undefined; if (a) { a.array[0] = b.roll % (Math.PI * 10); a.needsUpdate = true; }
}

/** Two timber posts and a banner across the road. */
function arch(w: Way, s: number, t: string, c: string) {
  const g = new THREE.Group(), [x, z] = w.at(s), T = G.world.T, y = T.at(x, z), yaw = w.dir(s), M = new THREE.MeshStandardMaterial({ color: '#5a3d26', roughness: .85 }), H = 6.4, half = 8.2; g.position.set(x, y, z); g.rotation.y = yaw;
  for (const k of [-1, 1]) { const [px, pz] = off(w, s, -k * half), b = T.at(px, pz) - y, m = new THREE.Mesh(new THREE.CylinderGeometry(.2, .24, H - b, 10), M); m.position.set(k * half, (H + b) / 2, 0); m.castShadow = true; g.add(m); }
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 112; const q = cv.getContext('2d')!; q.fillStyle = '#0f3b4c'; q.fillRect(0, 0, 1024, 112); q.fillStyle = '#9fd3e6'; q.fillRect(0, 0, 1024, 7); q.fillRect(0, 105, 1024, 7); q.fillStyle = c; q.font = '900 66px system-ui'; q.textAlign = 'center'; q.fillText(t.toUpperCase(), 512, 80, 980);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const F = new THREE.MeshStandardMaterial({ map: tx, roughness: .7 }), b = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 1.6, .12), [M, M, M, M, F, F]); b.position.y = H - .9; b.castShadow = true; g.add(b); g.name = 'race:' + t; return g;
}

/** Rows for the Gigs app (work.ts): each race with your best times. */
export const raceRows = () => races.courses.map(c => { const b = Object.entries(G.s.trials ?? {}).filter(([k]) => k.startsWith(c.r.id + ':')).map(([k, v]) => `${k.split(':')[1]} ${fmt(v.t)}`).join(', '), [x, z] = c.w.at(0); return { n: `Race: ${c.r.n}`, t: `${c.r.t} ${miles(c.w.L)}. ${b ? `Best: ${b}` : `To beat: ${c.r.foot ? `${fmt(races.par(c, 'foot'))} on foot` : `${fmt(c.par)} in a car`}`}`, x, z }; });
