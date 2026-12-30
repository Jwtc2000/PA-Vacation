/** Paid flying jobs for the small planes: a mail round, a sightseeing flight, and crates dropped to trail crews in the mountains. A board beside the planes starts each, on foot or from a plane that stands still; the
 *  Gigs app lists them. Being late, hard landings, dives and crates that miss only cost the tip, so a job can't be lost. What each asks for and pays is jobs.ts, and online the server checks it (server/book.js). 
 *  With other players online, one can be shared (../together.ts, server/crew.js): its stops are split between the planes and the pay is shared. */
import * as THREE from 'three';
import type { Crew, CrewStop } from '../../../../server/crew.js';
import { pay as wage } from '../../../../server/gigs.js';
import { G, clamp } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { h, miles } from '../../../ui/dom';
import { past as inPast } from '../past';
import { races } from '../races';
import { together } from '../together';
import type { Mark, Thing } from '../town';
import { board, work } from '../work';
import { feet, field, type Ground } from './flight';
import { planes } from './flying';
import { AIR, ASK, ASK_PLANE, GOOD, HOOP, LOST, TALL, WIDE, aim, airTime, fall, type AirJob, type Crate, type Leg } from './jobs';

interface Run { j: AirJob; /** Its stops, and the one the player is heading for. */ L: Leg[]; i: number; /** Seconds since the first takeoff, and the limit. */ t: number; T: number; off: boolean; /** What went wrong for the tip. */ bumps: number; /** One done with others: which, what the server last said of its stops (the same as L), and those being claimed. */ crew?: number; S?: CrewStop[]; asked?: Set<number> }
/** The colour of a job on the maps, and of its rings. Metres: nothing is drawn farther than FAR, so what is beyond is drawn there, smaller. */
const JOB = '#ffb020', FAR = 2200, V = THREE.Vector3, pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

class Errands implements Thing {
  run: Run | null = null; private box?: HTMLElement; private seen = '';
  private hoop!: THREE.Mesh; private beam!: THREE.MeshBasicMaterial; private ring!: THREE.Group; private spot!: THREE.Mesh; private box3!: THREE.Group; private crate: Crate | null = null; private to: Leg | null = null; private dive = 0; private still = 0; private aimT = 0;
  private at: Ground = (x, z) => ({ y: Math.max(G.world.T.at(x, z), G.world.meta.lake), wet: false });

  init() {
    if (REGION.id !== 'pa') return; for (const j of AIR) G.scene.add(board({ id: 'air:' + j.id, big: j.big, place: j.place, board: j.board })); this.box = h('div', 'race sh'); this.box.style.cssText = 'display:none;padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55)'; document.getElementById('ui')!.append(this.box);
    const M = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false }), mesh = (g: THREE.BufferGeometry, m: THREE.Material, y = 0) => { const q = new THREE.Mesh(g, m); q.position.y = y; return q; };
    this.beam = M('#ff5a00', .5); /* orange and blue show on snow, where yellow and white do not */ this.hoop = mesh(new THREE.TorusGeometry(HOOP, 3, 10, 56), M('#ffd34d', .85)); this.ring = new THREE.Group(); this.ring.add(mesh(new THREE.CylinderGeometry(GOOD, GOOD, 12, 56, 1, true), M('#ff5a00', .8), 4), mesh(new THREE.CylinderGeometry(3, 3, 700, 12, 1, true), this.beam, 350));
    this.spot = mesh(new THREE.RingGeometry(5, 9, 32).rotateX(-Math.PI / 2), M('#1557ff', .95)); this.box3 = parcel(); for (const o of [this.hoop, this.ring, this.spot, this.box3]) { o.visible = false; o.frustumCulled = false; G.scene.add(o); }
    together.sides.air = { about: on => { const j = AIR.find(q => q.id === on); return j ? { n: j.n, x: j.board[0], z: j.board[1] } : null; }, bring: c => `Get into a plane or a helicopter at ${AIR.find(j => j.id === c.on)!.place}, or wherever you left one.`, busy: () => !!this.run };
    planes.job = { prompts: L => this.aboard(L), down: s => { if (this.run && s > 3) this.bump('Oof. That one was hard.'); }, crash: () => { if (this.run) this.bump(this.run.j.id === 'tour' ? 'I would like to walk from here. No? All right.' : 'The rest of the load is fine. Go again.'); } };
  }

  // ---------------- starting
  /** Why this one cannot be started now, or ''. */
  private busy() { return this.run || work.run || races.run || together.busy ? 'finish the job you have first' : ''; }
  private ask(j: AirJob, L: Prompt[]) { if (this.run?.j === j || this.wait(j, L)) return; const no = this.busy(); L.push({ label: `${j.n} · ${j.place}${no ? `: ${no}` : ''}`, go: () => no ? G.ui.toast(`${no[0].toUpperCase()}${no.slice(1)}.`, 'note') : void this.offer(j), d: .6 }); }
  /** What other players have to do with this job: the wait for them, true if so, and one of theirs to help with. */
  private wait(j: AirJob, L: Prompt[]) {
    const M = together.busy; if (M?.k === 'air' && M.on === j.id && M.phase === 'open') { L.push({ label: `${M.host === G.net.pid ? 'Start the job' : 'Waiting to start'}: ${j.n} (${M.who.length} of you)`, go: () => void together.wait(M), d: .5 }); return true; }
    const O = this.busy() ? undefined : together.list.find(q => q.k === 'air' && q.on === j.id && together.free(q)); if (O) L.push({ label: `Help ${together.name(O.host)}: ${j.n}`, go: () => void together.join(O), d: .5 }); return false;
  }
  /** With others here, asks whether to share it. */
  private async offer(j: AirJob) { if (!together.company) { this.start(j); return; } const i = await G.ui.choose(j.n, ['Do it with other players', 'Do it alone']); if (i === 0) void together.open('air', j.id); else if (i === 1 && !this.busy()) this.start(j); }
  prompts(L: Prompt[]) { if (REGION.id !== 'pa' || inPast.on || G.veh.cur) return; const p = G.player.p, near = AIR.map(j => ({ j, d: Math.hypot(p.x - j.board[0], p.z - j.board[1]) })).filter(q => q.d < ASK).sort((a, b) => a.d - b.d)[0]; if (near) this.ask(near.j, L); }
  /** In a plane: the jobs of the field while it stands there, and the crate to let go. */
  private aboard(L: Prompt[]) {
    const f = planes.going, R = this.run; if (R) { const d = (q: Leg) => Math.hypot(q.x - f.x, q.z - f.z), l = this.open(R).filter(q => q.k === 'drop' && d(q) < 1500).sort((a, b) => d(a) - d(b))[0]; if (l && !f.ground && !this.crate) L.push({ label: 'Drop the crate', go: () => this.release(l), d: .4 }); return; }
    if (f.ground && Math.abs(f.v) < 2) for (const j of this.here()) if (this.wait(j, L)) return;
    if (f.ground && Math.abs(f.v) < 2 && !this.busy() && this.here().length) L.push({ label: 'Take a flying job', go: () => void this.choose(), d: .6 });
  }
  /** The jobs of the field the plane stands at. */
  private here() { const f = planes.going; return AIR.filter(j => Math.hypot(f.x - j.board[0], f.z - j.board[1]) < ASK_PLANE); }
  private async choose() { const A = this.here(), i = await G.ui.choose('Flying jobs', [...A.map(j => `${j.n}, ${usd(j.pay)} and a tip`), 'Not now']), j = A[i ?? -1]; if (j && !this.busy() && planes.cur) await this.offer(j); }
  start(j: AirJob) {
    this.run = { j, L: j.legs, i: 0, t: 0, T: airTime(j), off: false, bumps: 0 }; this.crate = null; this.seen = ''; this.dive = this.still = 0; this.box!.style.display = ''; G.snd.ui('found');
    G.ui.banner(j.n, `${planes.cur ? '' : 'Climb into a plane. '}${j.id === 'mail' ? `First to ${j.legs[0].n}: land there and stop.` : j.id === 'tour' ? 'Fly through the yellow rings. The clock starts when you take off.' : `First to ${j.legs[0].n}. The blue circle shows where a crate would land.`}`, true);
  }
  /** Ends the job, with nothing paid if it was not finished. */
  stop() { const R = this.run; if (!R) return; if (R.crew && together.mine?.id === R.crew && together.mine.phase !== 'over') together.quit(); this.run = null; this.crate = null; this.box!.style.display = 'none'; for (const o of [this.hoop, this.ring, this.spot, this.box3]) o.visible = false; }

  // ---------------- with other players
  /** The stops that this player can still make: only the next one alone, any that is left with others. */
  private open(R: Run): Leg[] { return R.S ? R.S.filter((s, i) => !s.done && !R.asked!.has(i)) as Leg[] : R.L.slice(R.i, R.i + 1); }
  /** Follows the job with others that the player is in: the wait, the stops as they are made by anyone, and the pay. */
  private lobby = 0; private follow() {
    const M = together.mine, R = this.run; if (R?.crew) {
      if (M?.id !== R.crew) { this.stop(); G.ui.toast(G.net.on ? 'That job is over.' : 'Connection lost. The job is over.', 'warn'); return; } if (M.phase === 'over') { this.paid(R, M); return; } this.sync(R, M);
    } else if (M?.k === 'air' && !R && M.phase === 'run') this.begin(M);
    const O = M?.k === 'air' && M.phase === 'open' ? M : null; if (!this.run && (O || this.lobby)) { this.box!.style.display = O ? '' : 'none'; if (O) { const { t, sub } = together.waiting(O), k = t + sub; if (k !== this.seen) { this.seen = k; this.box!.replaceChildren(h('small', '', together.about(O)?.n ?? ''), h('b', '', t), h('small', '', sub)); } } } this.lobby = O?.id ?? 0;
  }
  private begin(M: Crew) {
    const j = AIR.find(q => q.id === M.on)!, S = M.stops, p = G.player.p, far = (s: CrewStop) => Math.hypot(s.x - p.x, s.z - p.z); this.run = { j, L: S as Leg[], S, i: -1, t: 0, T: M.T, off: true, bumps: 0, crew: M.id, asked: new Set() }; this.crate = null; this.seen = ''; this.dive = this.still = 0; this.box!.style.display = ''; G.snd.ui('found');
    // all set off from the same field, so each takes another stop first
    const left = S.filter(s => !s.done).sort((a, b) => far(a) - far(b)), n = M.who.findIndex(m => m.pid === G.net.pid), to = left[Math.max(0, n) % Math.max(1, left.length)]; this.run.i = to ? S.indexOf(to) : S.length;
    G.ui.banner(j.n, `${planes.cur ? '' : 'Climb into a plane. '}${S.length} ${j.id === 'tour' ? 'rings' : j.id === 'drop' ? 'crates' : 'landings'} between you, in any order. ${to ? `Start with ${to.n}.` : ''}`, true);
  }
  /** Takes over what the server says: which stops are done and by whom. Then heads for the nearest one left, better one that no other helper is closer to. */
  private sync(R: Run, M: Crew) {
    R.t = Math.max(0, -together.left(M)); if (R.S === M.stops) return; const was = R.S!, old = R.L[R.i]; M.stops.forEach((s, i) => { if (s.done && !was[i]?.done && s.done !== G.net.pid) G.ui.toast(`${together.name(s.done)}: ${s.n}, done.`, 'note', R.j.n); });
    R.S = M.stops; R.L = M.stops as Leg[]; const p = G.player.p, gap = (s: Leg, q: { x: number; z: number }) => Math.hypot(s.x - q.x, s.z - q.z), mates = M.who.filter(q => q.pid !== G.net.pid).map(q => G.others.map.get(q.pid)).filter(o => o?.s).map(o => ({ x: o!.x, z: o!.z })), cost = (s: Leg) => gap(s, p) + (mates.some(q => gap(s, q) < gap(s, p) - 50) ? 1e6 : 0), left = this.open(R);
    const keep = old && left.find(s => s.x === old.x && s.z === old.z), to = keep ?? left.sort((a, b) => cost(a) - cost(b))[0]; R.i = to ? R.L.indexOf(to) : R.L.length; if (to && !keep) G.ui.toast(`Next: ${to.n}.${to.k === 'drop' && to.say ? ` ${to.say}` : ''}`, 'note', R.j.n);
  }
  /** Tells the server about a stop, a few times if it wasn't heard or our last place has not reached it yet. It answers everyone with a new list. */
  private async claim(l: Leg, t: string) {
    const R = this.run!, i = R.L.indexOf(l); if (i < 0 || R.asked!.has(i)) return; R.asked!.add(i); let ok = false; for (let n = 0; n < 6 && !ok && this.run === R && !R.S![i]?.done; n++) { if (n) await new Promise(r => setTimeout(r, 400)); ok = await together.hand(i); }
    if (this.run !== R) return; if (ok) { G.snd.ui('click'); G.ui.toast(t, 'note', R.j.n); } else { R.asked!.delete(i); if (!R.S![i]?.done) G.ui.toast(`${l.n} did not count. Try it once more.`, 'warn', R.j.n); }
  }
  private paid(R: Run, M: Crew) {
    const w = M.res, made = together.me(M)?.done ?? 0, k = 'air:' + R.j.id; this.stop(); if (!w || !made) { G.ui.banner(w ? `${R.j.n} done` : 'Time is up', w ? 'The others got there first. Make a stop to earn a share.' : 'The job was not finished, so there is no pay.', true); return; }
    G.s.stats['gig:' + k] = (G.s.stats['gig:' + k] ?? 0) + 1; G.econ.money(w.base + w.tip, `${R.j.n}, ${R.j.place}`, k); const r = G.econ.reward('job', 'pa:' + k); G.ui.banner(`${R.j.n} done`, `${w.late ? 'A bit late. ' : 'Right on time. '}${w.n > 1 ? `Your share of ${w.n}: ` : ''}${usd(w.base)}${w.tip ? ` + ${usd(w.tip)} tip` : ', no tip'} · +${r.xp} XP`, true); void G.game.save();
  }

  // ---------------- on the way
  private bump(t: string) { const R = this.run!; R.bumps++; if (R.crew) together.bump(); G.ui.toast(t, 'warn', R.j.id === 'tour' ? 'Your passenger' : R.j.n); }
  private release(l: Leg) { const f = planes.going, c = Math.cos(f.path) * f.v; this.crate = { x: f.x, y: f.y - 1, z: f.z, vx: Math.sin(f.yaw) * c, vy: Math.sin(f.path) * f.v, vz: Math.cos(f.yaw) * c }; this.to = l; this.box3.visible = true; G.snd.ui('click'); }
  private landed(c: Crate) {
    const R = this.run, was = this.to!, d = Math.hypot(c.x - was.x, c.z - was.z); this.crate = null; const l = R && this.open(R).find(q => q.x === was.x && q.z === was.z); if (!l) return;
    if (d > LOST) { this.bump(`${feet(d).toLocaleString('en-US')} feet off. Nobody can fetch that one. There is a spare crate: come round again.`); return; } if (d > GOOD) R.bumps += .5;
    this.made(l, d < 15 ? 'Right on the spot!' : d <= GOOD ? 'Good drop.' : 'A bit of a walk for the crew, but they have it.');
  }
  private made(l: Leg, t: string) { if (this.run!.crew) void this.claim(l, t); else this.next(t); }
  private next(t: string) { const R = this.run!; R.i++; G.snd.ui('click'); const l = R.L[R.i]; if (!l) { this.finish(); return; } G.ui.toast(`${t} Next: ${l.n}.${l.k === 'drop' && l.say ? ` ${l.say}` : ''}`, 'note', R.j.n); }
  update(dt: number) {
    this.follow(); const R = this.run; if (this.crate && dt > 0) { const c = this.crate; let down = false; for (let s = dt; s > 0 && !down; s -= .05) down = fall(c, this.at, Math.min(s, .05)); this.box3.position.set(c.x, c.y, c.z); this.box3.children[1].visible = !down; if (down) this.landed(c); }
    if (!R || !this.run || G.game.scene || dt <= 0) return; const f = planes.going, up = planes.aloft, L = this.open(R); if (!R.crew) { if (up) R.off = true; if (R.off) R.t += dt; }
    if (planes.cur) {
      if (R.j.id === 'tour') { this.dive = up && f.path < -.32 && f.v > 20 /* not a helicopter coming down */ ? this.dive + dt : 0; if (this.dive > 1.2) { this.dive = -6; this.bump(pick(['Is it supposed to point down?', 'My stomach is still up there.', 'Whoa! Level, please!'])); } }
      const l = L.find(q => q.k === 'ring' ? up && Math.hypot(f.x - q.x, f.z - q.z) < WIDE && Math.abs(f.y - this.high(q)) < TALL : q.k === 'land' && !up && Math.abs(f.v) < 1.5 && field(f.x, f.z) === q.n);
      if (l?.k === 'ring') { if (l.say) G.ui.toast(l.say, 'note', 'Your passenger'); this.made(l, 'Lovely.'); } this.still = l?.k === 'land' ? this.still + dt : 0; if (l && this.still > .5) { this.still = 0; this.made(l, R.j.id === 'mail' ? 'Mail delivered.' : 'Down.'); }
    } if (this.run) { this.draw(dt); this.hud(R); }
  }
  private high(l: Leg) { return G.world.meta.lake + (l.h ?? 0); }
  private draw(dt: number) {
    const R = this.run!, l = R.L[R.i], c = G.cam.position; if (!l) { this.hoop.visible = this.ring.visible = this.spot.visible = false; return; } const o: THREE.Object3D = l.k === 'ring' ? this.hoop : this.ring; this.hoop.visible = l.k === 'ring'; this.ring.visible = l.k !== 'ring';
    const p = new V(l.x, l.k === 'ring' ? this.high(l) : this.at(l.x, l.z).y, l.z), d = p.distanceTo(c), k = Math.min(1, FAR / d); o.position.copy(c).lerp(p, k); o.scale.setScalar(k); this.beam.opacity = .6 * clamp((Math.hypot(l.x - c.x, l.z - c.z) - 60) / 400, 0, 1); /* gone up close, where it would hide the view */ if (l.k === 'ring') o.rotation.y = Math.atan2(l.x - planes.going.x, l.z - planes.going.z);
    if (l.k === 'ring' && d < 200) o.rotation.y = this.face; else if (l.k === 'ring') this.face = o.rotation.y;
    const f = planes.going, show = l.k === 'drop' && planes.aloft && !this.crate && Math.hypot(l.x - f.x, l.z - f.z) < 1500; this.spot.visible = show; if (show && (this.aimT -= dt) < 0) { this.aimT = .08; const h = Math.cos(f.path) * f.v, a = aim({ x: f.x, y: f.y - 1, z: f.z, vx: Math.sin(f.yaw) * h, vy: Math.sin(f.path) * f.v, vz: Math.cos(f.yaw) * h }, this.at); this.spot.position.set(a.x, a.y + 1.5, a.z); }
  }
  private face = 0;
  private hud(R: Run) {
    const l = R.L[R.i], made = R.S?.filter(s => s.done).length ?? 0; if (!l) { const k = 'wait' + made; if (k !== this.seen) { this.seen = k; this.box!.replaceChildren(h('small', '', R.j.n), h('small', '', 'Waiting for the others'), h('small', '', `${made} of ${R.L.length} done`)); } return; } const p = G.player.p, left = R.T - R.t, t = left > 0 ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}` : 'Late', d = Math.hypot(l.x - p.x, l.z - p.z), a = Math.atan2(l.x - p.x, l.z - p.z) - G.player.yaw, w = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][Math.round(((a / (Math.PI / 4)) % 8 + 8) % 8) % 8];
    const sub = `${l.k === 'land' ? 'Land at' : l.k === 'drop' ? 'Crate for' : 'Ring over'} ${l.n}`, way = `${w} ${miles(d)}${l.k === 'land' ? '' : ` · ${feet(l.k === 'ring' ? l.h! : this.at(l.x, l.z).y - G.world.meta.lake).toLocaleString('en-US')} ft up`} · ${R.S ? `${made} of ${R.L.length} done` : `${R.i + 1} of ${R.L.length}`}`; if (t + sub + way === this.seen) return; this.seen = t + sub + way; this.box!.replaceChildren(h('small', '', R.j.n), h('b', '', t), h('small', '', sub), h('small', '', way));
  }
  private finish() {
    const { j, t, T, bumps } = this.run!, { base, tip } = wage(j.pay, 1, 0, 0, t, T, bumps), k = 'air:' + j.id; G.s.stats['gig:' + k] = (G.s.stats['gig:' + k] ?? 0) + 1; G.econ.money(base + tip, `${j.n}, ${j.place}`, k); const r = G.econ.reward('job', 'pa:' + k);
    G.ui.banner(`${j.n} done`, `${t <= T ? 'Right on time. ' : 'A bit late. '}${usd(base)}${tip ? ` + ${usd(tip)} tip` : ', no tip'} · +${r.xp} XP`, true); this.stop(); void G.game.save();
  }

  // ---------------- maps and phone
  marks(): Mark[] { if (REGION.id !== 'pa') return []; const R = this.run; return R ? (R.S ? this.open(R) : R.L.slice(R.i)).map(l => ({ x: l.x, z: l.z, n: l.n, c: JOB })) : AIR.map(j => ({ x: j.board[0], z: j.board[1], n: j.n, c: JOB })); }
  /** For the phone's first page. */
  glance() { const R = this.run; return R && { app: 'gigs', t: R.j.n, sub: `Next: ${R.L[R.i]?.n ?? (R.crew ? 'waiting for the others' : 'done')}`, part: clamp((R.S ? R.S.filter(s => s.done).length : R.i) / R.L.length, 0, 1) }; }
}
export const errands = new Errands();

/** A wooden crate under a striped parachute. */
function parcel() {
  const g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(1.1, .9, 1.1), new THREE.MeshStandardMaterial({ color: '#a9793f', roughness: .85 })); box.position.y = .45; box.castShadow = true;
  const dome = new THREE.SphereGeometry(2.6, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(), c = new Float32Array(dome.attributes.position.count * 3), P = dome.attributes.position, A = new THREE.Color('#ff7a3d'), B = new THREE.Color('#fbf7ec'); for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, q = Math.floor((Math.atan2(z, x) / Math.PI + 1) * 4) % 2 ? A : B; for (let j = 0; j < 3; j++) q.toArray(c, (i + j) * 3); } dome.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const chute = new THREE.Group(), top = new THREE.Mesh(dome, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .9 })); top.position.y = 4.4; const S: number[] = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; S.push(0, .9, 0, Math.cos(a) * 2.6, 4.4, Math.sin(a) * 2.6); }
  chute.add(top, new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(S, 3)), new THREE.LineBasicMaterial({ color: '#efe9d8' }))); g.add(box, chute); return g;
}
