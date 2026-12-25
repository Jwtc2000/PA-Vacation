/** Paid flying jobs for the small planes: a mail round, a sightseeing flight, and crates dropped to trail crews in the mountains. A board beside the planes starts each, on foot or from a plane that stands still; the
 *  Gigs app lists them. Being late, hard landings, dives and crates that miss only cost the tip, so a job can't be lost. What each asks for and pays is jobs.ts, and online the server checks it (server/book.js). Local to each player. */
import * as THREE from 'three';
import { pay as wage } from '../../../../server/gigs.js';
import { G, clamp } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { h, miles } from '../../../ui/dom';
import { past as inPast } from '../past';
import { races } from '../races';
import type { Mark, Thing } from '../town';
import { board, work } from '../work';
import { feet, field, type Ground } from './flight';
import { planes } from './flying';
import { AIR, ASK, ASK_PLANE, GOOD, HOOP, LOST, TALL, WIDE, aim, airTime, fall, type AirJob, type Crate, type Leg } from './jobs';

interface Run { j: AirJob; i: number; /** Seconds since the first takeoff, and the limit. */ t: number; T: number; off: boolean; /** What went wrong for the tip. */ bumps: number }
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
    planes.job = { prompts: L => this.aboard(L), down: s => { if (this.run && s > 3) this.bump('Oof. That one was hard.'); }, crash: () => { if (this.run) this.bump(this.run.j.id === 'tour' ? 'I would like to walk from here. No? All right.' : 'The rest of the load is fine. Go again.'); } };
  }

  // ---------------- starting
  /** Why this one cannot be started now, or ''. */
  private busy() { return this.run || work.run || races.run ? 'finish the job you have first' : ''; }
  private ask(j: AirJob, L: Prompt[]) { if (this.run?.j === j) return; const no = this.busy(); L.push({ label: `${j.n} · ${j.place}${no ? `: ${no}` : ''}`, go: () => no ? G.ui.toast(`${no[0].toUpperCase()}${no.slice(1)}.`, 'note') : this.start(j), d: .6 }); }
  prompts(L: Prompt[]) { if (REGION.id !== 'pa' || inPast.on || G.veh.cur) return; const p = G.player.p, near = AIR.map(j => ({ j, d: Math.hypot(p.x - j.board[0], p.z - j.board[1]) })).filter(q => q.d < ASK).sort((a, b) => a.d - b.d)[0]; if (near) this.ask(near.j, L); }
  /** In a plane: the jobs of the field while it stands there, and the crate to let go. */
  private aboard(L: Prompt[]) {
    const f = planes.going, R = this.run; if (R) { const l = R.j.legs[R.i]; if (l?.k === 'drop' && !f.ground && !this.crate && Math.hypot(l.x - f.x, l.z - f.z) < 1500) L.push({ label: 'Drop the crate', go: () => this.release(l), d: .4 }); return; }
    if (f.ground && Math.abs(f.v) < 2 && !this.busy() && this.here().length) L.push({ label: 'Take a flying job', go: () => void this.choose(), d: .6 });
  }
  /** The jobs of the field the plane stands at. */
  private here() { const f = planes.going; return AIR.filter(j => Math.hypot(f.x - j.board[0], f.z - j.board[1]) < ASK_PLANE); }
  private async choose() { const A = this.here(), i = await G.ui.choose('Flying jobs', [...A.map(j => `${j.n}, ${usd(j.pay)} and a tip`), 'Not now']), j = A[i ?? -1]; if (j && !this.busy() && planes.cur) this.start(j); }
  start(j: AirJob) {
    this.run = { j, i: 0, t: 0, T: airTime(j), off: false, bumps: 0 }; this.crate = null; this.seen = ''; this.dive = this.still = 0; this.box!.style.display = ''; G.snd.ui('found');
    G.ui.banner(j.n, `${planes.cur ? '' : 'Climb into a plane. '}${j.id === 'mail' ? `First to ${j.legs[0].n}: land there and stop.` : j.id === 'tour' ? 'Fly through the yellow rings. The clock starts when you take off.' : `First to ${j.legs[0].n}. The blue circle shows where a crate would land.`}`, true);
  }
  /** Ends the job, with nothing paid if it was not finished. */
  stop() { if (!this.run) return; this.run = null; this.crate = null; this.box!.style.display = 'none'; for (const o of [this.hoop, this.ring, this.spot, this.box3]) o.visible = false; }

  // ---------------- on the way
  private bump(t: string) { const R = this.run!; R.bumps++; G.ui.toast(t, 'warn', R.j.id === 'tour' ? 'Your passenger' : R.j.n); }
  private release(l: Leg) { const f = planes.going, c = Math.cos(f.path) * f.v; this.crate = { x: f.x, y: f.y - 1, z: f.z, vx: Math.sin(f.yaw) * c, vy: Math.sin(f.path) * f.v, vz: Math.cos(f.yaw) * c }; this.to = l; this.box3.visible = true; G.snd.ui('click'); }
  private landed(c: Crate) {
    const l = this.to!, d = Math.hypot(c.x - l.x, c.z - l.z); this.crate = null; if (this.run?.j.legs[this.run.i] !== l) return;
    if (d > LOST) { this.bump(`${feet(d).toLocaleString('en-US')} feet off. Nobody can fetch that one. There is a spare crate: come round again.`); return; } if (d > GOOD) this.run.bumps += .5;
    this.next(d < 15 ? 'Right on the spot!' : d <= GOOD ? 'Good drop.' : 'A bit of a walk for the crew, but they have it.');
  }
  private next(t: string) { const R = this.run!; R.i++; G.snd.ui('click'); const l = R.j.legs[R.i]; if (!l) { this.finish(); return; } G.ui.toast(`${t} Next: ${l.n}.${l.k === 'drop' && l.say ? ` ${l.say}` : ''}`, 'note', R.j.n); }
  update(dt: number) {
    const R = this.run; if (this.crate && dt > 0) { const c = this.crate; let down = false; for (let s = dt; s > 0 && !down; s -= .05) down = fall(c, this.at, Math.min(s, .05)); this.box3.position.set(c.x, c.y, c.z); this.box3.children[1].visible = !down; if (down) this.landed(c); }
    if (!R || !this.run || G.game.scene || dt <= 0) return; const f = planes.going, up = planes.aloft, l = R.j.legs[R.i]; if (!l) return; if (up) R.off = true; if (R.off) R.t += dt;
    if (planes.cur) {
      if (R.j.id === 'tour') { this.dive = up && f.path < -.32 ? this.dive + dt : 0; if (this.dive > 1.2) { this.dive = -6; this.bump(pick(['Is it supposed to point down?', 'My stomach is still up there.', 'Whoa! Level, please!'])); } }
      if (l.k === 'ring') { if (up && Math.hypot(f.x - l.x, f.z - l.z) < WIDE && Math.abs(f.y - this.high(l)) < TALL) { if (l.say) G.ui.toast(l.say, 'note', 'Your passenger'); this.next('Lovely.'); } }
      else if (l.k === 'land') { this.still = !up && Math.abs(f.v) < 1.5 && field(f.x, f.z) === l.n ? this.still + dt : 0; if (this.still > .5) { this.still = 0; this.next(R.j.id === 'mail' ? 'Mail delivered.' : 'Down.'); } }
    } if (this.run) { this.draw(dt); this.hud(R); }
  }
  private high(l: Leg) { return G.world.meta.lake + (l.h ?? 0); }
  private draw(dt: number) {
    const R = this.run!, l = R.j.legs[R.i], c = G.cam.position; if (!l) return; const o: THREE.Object3D = l.k === 'ring' ? this.hoop : this.ring; this.hoop.visible = l.k === 'ring'; this.ring.visible = l.k !== 'ring';
    const p = new V(l.x, l.k === 'ring' ? this.high(l) : this.at(l.x, l.z).y, l.z), d = p.distanceTo(c), k = Math.min(1, FAR / d); o.position.copy(c).lerp(p, k); o.scale.setScalar(k); this.beam.opacity = .6 * clamp((Math.hypot(l.x - c.x, l.z - c.z) - 60) / 400, 0, 1); /* gone up close, where it would hide the view */ if (l.k === 'ring') o.rotation.y = Math.atan2(l.x - planes.going.x, l.z - planes.going.z);
    if (l.k === 'ring' && d < 200) o.rotation.y = this.face; else if (l.k === 'ring') this.face = o.rotation.y;
    const f = planes.going, show = l.k === 'drop' && planes.aloft && !this.crate && Math.hypot(l.x - f.x, l.z - f.z) < 1500; this.spot.visible = show; if (show && (this.aimT -= dt) < 0) { this.aimT = .08; const h = Math.cos(f.path) * f.v, a = aim({ x: f.x, y: f.y - 1, z: f.z, vx: Math.sin(f.yaw) * h, vy: Math.sin(f.path) * f.v, vz: Math.cos(f.yaw) * h }, this.at); this.spot.position.set(a.x, a.y + 1.5, a.z); }
  }
  private face = 0;
  private hud(R: Run) {
    const l = R.j.legs[R.i]; if (!l) return; const p = G.player.p, left = R.T - R.t, t = left > 0 ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}` : 'Late', d = Math.hypot(l.x - p.x, l.z - p.z), a = Math.atan2(l.x - p.x, l.z - p.z) - G.player.yaw, w = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][Math.round(((a / (Math.PI / 4)) % 8 + 8) % 8) % 8];
    const sub = `${l.k === 'land' ? 'Land at' : l.k === 'drop' ? 'Crate for' : 'Ring over'} ${l.n}`, way = `${w} ${miles(d)}${l.k === 'land' ? '' : ` · ${feet(l.k === 'ring' ? l.h! : this.at(l.x, l.z).y - G.world.meta.lake).toLocaleString('en-US')} ft up`} · ${R.i + 1} of ${R.j.legs.length}`; if (t + sub + way === this.seen) return; this.seen = t + sub + way; this.box!.replaceChildren(h('small', '', R.j.n), h('b', '', t), h('small', '', sub), h('small', '', way));
  }
  private finish() {
    const { j, t, T, bumps } = this.run!, { base, tip } = wage(j.pay, 1, 0, 0, t, T, bumps), k = 'air:' + j.id; G.s.stats['gig:' + k] = (G.s.stats['gig:' + k] ?? 0) + 1; G.econ.money(base + tip, `${j.n}, ${j.place}`, k); const r = G.econ.reward('job', 'pa:' + k);
    G.ui.banner(`${j.n} done`, `${t <= T ? 'Right on time. ' : 'A bit late. '}${usd(base)}${tip ? ` + ${usd(tip)} tip` : ', no tip'} · +${r.xp} XP`, true); this.stop(); void G.game.save();
  }

  // ---------------- maps and phone
  marks(): Mark[] { if (REGION.id !== 'pa') return []; const R = this.run; return R ? R.j.legs.slice(R.i).map(l => ({ x: l.x, z: l.z, n: l.n, c: JOB })) : AIR.map(j => ({ x: j.board[0], z: j.board[1], n: j.n, c: JOB })); }
  /** For the phone's first page. */
  glance() { const R = this.run; return R && { app: 'gigs', t: R.j.n, sub: `Next: ${R.j.legs[R.i]?.n ?? 'done'}`, part: clamp(R.i / R.j.legs.length, 0, 1) }; }
}
export const errands = new Errands();

/** A wooden crate under a striped parachute. */
function parcel() {
  const g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(1.1, .9, 1.1), new THREE.MeshStandardMaterial({ color: '#a9793f', roughness: .85 })); box.position.y = .45; box.castShadow = true;
  const dome = new THREE.SphereGeometry(2.6, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(), c = new Float32Array(dome.attributes.position.count * 3), P = dome.attributes.position, A = new THREE.Color('#ff7a3d'), B = new THREE.Color('#fbf7ec'); for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, q = Math.floor((Math.atan2(z, x) / Math.PI + 1) * 4) % 2 ? A : B; for (let j = 0; j < 3; j++) q.toArray(c, (i + j) * 3); } dome.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const chute = new THREE.Group(), top = new THREE.Mesh(dome, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .9 })); top.position.y = 4.4; const S: number[] = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; S.push(0, .9, 0, Math.cos(a) * 2.6, 4.4, Math.sin(a) * 2.6); }
  chute.add(top, new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(S, 3)), new THREE.LineBasicMaterial({ color: '#efe9d8' }))); g.add(box, chute); return g;
}
