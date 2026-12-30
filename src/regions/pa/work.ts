/** Odd jobs in Port Angeles: pizza and flower deliveries, a boat parts run out Ediz Hook, a ride for someone off the ferry, and picking up litter on Hollywood Beach.
 *  A board on the sidewalk marks each. Start it there with the use key, on foot or from the driver's seat, or find it in the Gigs app; then stop in each lit ring in turn. Being late or bumping your
 *  passenger only costs the tip, so a job can't be lost. Online, others can join in: the server (server/crew.js) then picks the stops, checks them off and shares out the pay. Otherwise local to each player. The streets and public places are real; the businesses have made-up names (CONTRIBUTING-PA.md rule 14). */
import { BAG, JOBS, PACE, RING, SLACK, SPOT, pay as wage, type JobId } from '../../../server/gigs.js';
import { shopName } from '../../pa/brands';
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { usd } from '../../game/econ';
import type { Prompt } from '../../game/game';
import type { Look } from '../../npc/chars';
import { h, miles } from '../../ui/dom';
import { along, type NavEdge } from '../../vehicles/vehicles';
import { caperRow } from './caper';
import { guide } from './guide';
import { lightRow } from './light/light';
import { errands } from './planes/errands';
import { AIR } from './planes/jobs';
import { raceRows } from './races';
import { taleRows } from './tales/tales';
import type { Crew } from '../../../server/crew.js';
import { together } from './together';
import { cab } from './duty';
import type { Mark, Thing } from './town';

/** Somewhere to stop: the middle of the ring, its name, and where the person waiting stands. */
export interface Stop { x: number; z: number; n: string; who?: [number, number] }
export interface Gig {
  id: JobId | 'first' /* the one with Dot */; n: string; place: string; /** One line for the Gigs app. */ t: string; /** The ring where it starts, on the street, and the board on the sidewalk with the way it faces. */ at: [number, number]; board: [number, number, number]; big: string;
  /** What must carry you: anything with wheels, a car, or your own two feet. */ need?: 'wheels' | 'car' | 'foot'; /** What to say at each stop. */ hand: string; stops: () => Stop[];
  /** Dollars for each stop and for each kilometre between them. */ each: number; km: number; /** The most people who can share it. */ most: number;
}
/** How slow counts as stopped. */
export const STILL = 1.5;
export { PACE, RING };

export const GIGS: Gig[] = [
  { id: 'pizza', ...JOBS.pizza, n: 'Pizza delivery', place: shopName('Geoduck Pizza'), t: 'Three houses, three hot pizzas. Hot ones tip better.', big: 'DRIVERS WANTED', board: [-30.6, -76.2, 1.04], hand: 'Pizza delivered', stops: () => houses(3, [-28.6, -75], 250, 900) },
  { id: 'flowers', ...JOBS.flowers, n: 'Flower delivery', place: shopName('Puffin Flowers'), t: 'Three bouquets up Lincoln Street and around the corner. Short enough to walk.', big: 'FLOWERS TO GO', board: [-101.3, 39.6, 1.02], hand: 'Flowers delivered', stops: () => [SPOT.veterans, SPOT.court, SPOT.salmon] },
  { id: 'parts', ...JOBS.parts, n: 'Boat parts run', place: 'Cormorant Marine & RV', t: 'Two stranded boats out on the Spit. It is a long way around the harbor, so bring wheels.', big: 'PARTS RUNNER WANTED', board: [-1364.2, -683.4, 1.09], hand: 'Parts handed over', stops: () => [SPOT.sail, SPOT.hook] },
  { id: 'ride', ...JOBS.ride, n: 'Ride from the ferry', place: 'Ferry Landing', t: 'Someone off the boat needs a lift. Needs a car, and every bump comes out of the tip.', big: 'RIDES WANTED', board: [-93.8, -241.4, -2.12], hand: 'Dropped off', stops: () => [pick([SPOT.court, SPOT.college, SPOT.park, SPOT.salmon])] },
  { id: 'beach', ...JOBS.beach, n: 'Beach cleanup', place: 'Hollywood Beach', t: 'Ten bits of litter on the sand. Walk over each to bag it.', big: 'BEACH CLEANUP', board: [119, -147, .6], hand: 'Bagged', stops: () => litter(10) },
];
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)], gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** The edge of the pavement halfway along a street, and someone on the sidewalk there. */
export function house(e: NavEdge): Stop { const o = { x: 0, z: 0, dx: 0, dz: 0 }; along(e, e.l / 2, o); const w = e.w / 2, r = [-o.dz, o.dx]; return { x: o.x + r[0] * (w - 2), z: o.z + r[1] * (w - 2), n: `a house on ${e.n}`, who: [o.x + r[0] * (w + 1.5), o.z + r[1] * (w + 1.5)] }; }
/** Named quiet streets whose middle is from lo to hi metres of a point. */
export const quiet = ([x, z]: [number, number], lo: number, hi: number, E: NavEdge[]) => { const o = { x: 0, z: 0, dx: 0, dz: 0 }; return E.filter(e => { if (e.c !== 'res' || !e.n || e.l < 40) return false; along(e, e.l / 2, o); const d = Math.hypot(o.x - x, o.z - z); return d > lo && d < hi; }); };
/** The middles of quiet named streets, one to a street, from lo to hi metres of a point; each stop is on a different street and not beside the last. */
export function houses(n: number, [x, z]: [number, number], lo: number, hi: number, E: NavEdge[] = G.veh.car.e): Stop[] {
  const L: Stop[] = [], C = quiet([x, z], lo, hi, E);
  for (let i = 0; i < 400 && L.length < n && C.length; i++) { const s = house(pick(C)); if (!L.some(q => q.n === s.n || gap(q, s) < 150)) L.push(s); }
  // nearest first, then the nearest to that, so the round never doubles back
  const out: Stop[] = []; let at = { x, z }; while (L.length) { L.sort((a, b) => gap(a, at) - gap(b, at)); at = L[0]; out.push(L.shift()!); } return out;
}
/** Dry sand on Hollywood Beach, spread out, nearest to the board first. */
export function litter(n: number, high: (x: number, z: number) => number = (x, z) => G.world.T.at(x, z), lake = G.world?.meta.lake ?? .96): Stop[] {
  const L: Stop[] = []; for (let i = 0; i < 3000 && L.length < n; i++) { const x = 112 + Math.random() * 53, z = -182 + Math.random() * 46, y = high(x, z); if (y > lake + .35 && y < lake + 2.7 && !L.some(q => gap(q, { x, z }) < 6)) L.push({ x, z, n: 'litter' }); }
  return L;
}

interface Run { g: Gig; L: Stop[]; /** Stops done. */ i: number; /** Seconds since the start, and the limit. */ t: number; T: number; km: number; /** Bumps the passenger felt. */ bumps: number; speed: number; still: number; /** A job done with others: which, what the server last said of its stops (as in L, where i is the one this player is heading for), and when each was last claimed. */ crew?: number; S?: Crew['stops']; asked?: Map<number, number> }
class Work implements Thing {
  run: Run | null = null; private box?: HTMLElement; private ring?: THREE.Group; private trash = new Map<Stop, THREE.Mesh>(); private seen = '';
  init() {
    together.sides.job = { about: on => { const g = GIGS.find(q => q.id === on); return g ? { n: g.n, x: g.at[0], z: g.at[1] } : null; }, bring: c => ({ car: 'Bring a car.', wheels: 'Bring wheels.', foot: 'This one is done on foot.', any: 'Any way of getting around will do.' })[JOBS[c.on as JobId].need ?? 'any'], busy: () => !!this.run };
    for (const g of GIGS) G.scene.add(board(g)); this.box = h('div', 'race sh'); this.box.style.cssText = 'display:none;padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55)'; document.getElementById('ui')!.append(this.box);
    const M = (o: number) => new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide }), R = this.ring = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(RING, RING, 1.1, 48, 1, true), M(.38)), b = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 60, 12, 1, true), M(.16)); a.position.y = .45; b.position.y = 30; R.add(a, b); R.visible = false; G.scene.add(R);
  }
  prompts(L: Prompt[]) {
    const p = G.player.p, M = together.busy; for (const g of GIGS) {
      if (this.run?.g.at === g.at || Math.min(Math.hypot(p.x - g.at[0], p.z - g.at[1]), Math.hypot(p.x - g.board[0], p.z - g.board[1])) > (G.veh.cur ? RING : 3.5)) continue; if (M?.k === 'job' && M.on === g.id && M.phase === 'open') { L.push({ label: `${M.host === G.net.pid ? 'Start the job' : 'Waiting to start'}: ${g.n} (${M.who.length} of you)`, go: () => void together.wait(M), d: .5 }); continue; }
      const O = this.run || M || errands.run ? undefined : together.list.find(q => q.k === 'job' && q.on === g.id && together.free(q)); if (O) L.push({ label: `Help ${together.name(O.host)}: ${g.n}`, go: () => void together.join(O), d: .5 });
      const no = this.run || M || errands.run || cab.driving ? 'finish the job you have first' : this.lacks(g);
      L.push({ label: `${g.n} · ${g.place}${no ? `: ${no}` : ''}`, go: () => no ? G.ui.toast(`${no[0].toUpperCase()}${no.slice(1)}.`, 'note') : void this.offer(g), d: .6 });
    }
  }
  /** With others here, asks whether to share it. */
  private async offer(g: Gig) { if (!together.company) { this.start(g); return; } const i = await G.ui.choose(g.n, ['Do it with other players', 'Do it alone']); if (i === 0) void together.open('job', g.id); else if (i === 1 && !this.run && !this.lacks(g)) this.start(g); }
  /** What the player still needs for a job, or ''. */
  lacks(g: Gig) { const c = G.veh.cur; return g.need === 'car' && c?.kind !== 'car' ? 'come back in a car' : g.need === 'wheels' && !c ? 'come back on wheels' : g.need === 'foot' && c ? 'get off your wheels first' : ''; }
  start(g: Gig) {
    const L = g.stops(); if (!L.length) return; let km = 0, at = { x: g.at[0], z: g.at[1] }; for (const s of L) { km += g.need === 'foot' ? gap(at, s) : G.game.gps.find(at.x, at.z, s.x, s.z)?.l ?? gap(at, s) * 1.4; at = s; } km /= 1000;
    const pace = PACE[G.veh.cur?.kind ?? 'foot'] ?? PACE.foot; this.run = { g, L, i: 0, t: 0, T: Math.round(km * 1000 / (g.need === 'foot' ? 3 : pace) + SLACK + L.length * 5), km, bumps: 0, speed: 0, still: 0 }; G.snd.ui('found'); G.ui.banner(g.n, g.id === 'beach' ? 'Walk over each bit of litter to bag it.' : `${L.length > 1 ? `${L.length} stops. ` : ''}First to ${L[0].n}. Stop in the yellow ring.`, true);
    if (g.id === 'beach') for (const s of L) { const m = rubbish(); m.position.set(s.x, G.world.T.at(s.x, s.z) + .12, s.z); G.scene.add(m); this.trash.set(s, m); } else this.next(); if (g.id === 'ride') this.fare(false);
    this.box!.style.display = ''; this.seen = '';
  }
  /** Follows the job with others that the player is in: the wait, the stops as they are made by anyone, and the pay. */
  private lobby = 0; private follow() {
    const M = together.mine, R = this.run; if (R?.crew) {
      if (M?.id !== R.crew) { this.stop(); G.ui.toast(G.net.on ? 'That job is over.' : 'Connection lost. The job is over.', 'warn'); return; } if (M.phase === 'over') { this.paid(R, M); return; } this.sync(R, M);
    } else if (M?.k === 'job' && !R && M.phase === 'run') this.begin(M);
    const O = M?.k === 'job' && M.phase === 'open' ? M : null; if (!this.run && (O || this.lobby)) { this.box!.style.display = O ? '' : 'none'; if (O) { const { t, sub } = together.waiting(O), k = t + sub; if (k !== this.seen) { this.seen = k; this.box!.replaceChildren(h('small', '', together.about(O)?.n ?? ''), h('b', '', t), h('small', '', sub)); } } } this.lobby = O?.id ?? 0;
  }
  private begin(M: Crew) {
    const g = GIGS.find(q => q.id === M.on)!; this.run = { g, L: M.stops, S: M.stops, i: -1, t: 0, T: M.T, km: 0, bumps: 0, speed: 0, still: 0, crew: M.id, asked: new Map() }; this.seen = ''; this.box!.style.display = ''; G.snd.ui('found'); if (g.id === 'ride') this.fare(false);
    G.ui.banner(g.n, g.id === 'beach' ? 'Bag the litter together. Walk over each bit.' : g.id === 'ride' ? `Your passenger is going to ${M.stops.find(s => s.by === G.net.pid)?.n ?? 'town'}.` : `${M.stops.length} stops between you. Split up, and stop in the yellow rings.`, true);
    if (g.id === 'beach') for (const s of M.stops) if (!s.done) { const m = rubbish(); m.position.set(s.x, G.world.T.at(s.x, s.z) + .12, s.z); G.scene.add(m); this.trash.set(s, m); } this.sync(this.run, M);
  }
  /** Takes over what the server says: which stops are done and by whom. Then heads for the nearest one left, better one that no other helper is closer to. */
  private sync(R: Run, M: Crew) {
    R.t = Math.max(0, -together.left(M)); if (R.S === M.stops && R.i >= 0) return; const was = R.S!, old = R.L[R.i], at = (s: Stop, L: Stop[]) => L.find(q => q.x === s.x && q.z === s.z);
    for (const s of M.stops) if (s.done && !(at(s, was) as Crew['stops'][number] | undefined)?.done && s.done !== G.net.pid && R.g.id !== 'beach') G.ui.toast(`${together.name(s.done)}: ${s.n}, done.`, 'note');
    if (R.g.id === 'beach') for (const [s, m] of this.trash) if ((at(s, M.stops) as Crew['stops'][number] | undefined)?.done) { m.removeFromParent(); this.trash.delete(s); } R.S = R.L = M.stops; for (const [id, s] of this.folk) { const q = at(s, M.stops); if (q) this.folk.set(id, q); } if (R.g.id === 'beach') { R.i = 0; return; }
    const p = G.player.p, mates = M.who.filter(q => q.pid !== G.net.pid).map(q => G.others.map.get(q.pid)).filter(o => o?.s).map(o => ({ x: o!.x, z: o!.z })), cost = (s: Stop) => gap(s, p) + (mates.some(q => gap(q, s) < gap(s, p) - 5) ? 1e5 : 0), left = M.stops.filter(s => this.open(s)); const keep = old && left.find(s => s.x === old.x && s.z === old.z), to = keep ?? left.sort((a, b) => cost(a) - cost(b))[0];
    if (!to) { R.i = M.stops.length; this.ring!.visible = false; if (old && G.s.waypoint && gap(G.s.waypoint, old) < 1) { G.s.waypoint = null; G.game.reroute(); } return; } R.i = M.stops.indexOf(to); if (!keep) this.next();
  }
  /** A stop that this player can still make. */
  private open(s: Crew['stops'][number]) { return !s.done && (!s.by || s.by === G.net.pid); }
  /** Tells the server about a stop, again if it wasn't heard. It answers with a new list. */
  private claim(R: Run, i: number) { if (G.t - (R.asked!.get(i) ?? -9) < .8) return; R.asked!.set(i, G.t); void together.hand(i).then(ok => { if (!ok || this.run !== R) return; G.snd.ui('click'); const s = R.L[i]; if (s && R.g.id === 'ride') this.wait(s); const n = s && G.crowd.actors.find(a => this.folk.get(a.id) === s)?.n; if (n) G.crowd.bark(n, pick(['Thank you!', 'You’re the best!', 'Right on.', 'Oh, nice!'])); }); }
  private paid(R: Run, M: Crew) {
    const w = M.res, made = together.me(M)?.done ?? 0; this.stop(); if (!w || !made) { G.ui.banner(w ? `${R.g.n} done` : 'Time is up', w ? 'The others got there first. Make a stop to earn a share.' : 'The job was not finished, so there is no pay.', true); return; }
    const n = 'gig:' + R.g.id; G.s.stats[n] = (G.s.stats[n] ?? 0) + 1; G.econ.money(w.base + w.tip, `${R.g.n}, ${R.g.place}`, 'gig:' + R.g.id); const r = G.econ.reward('job', 'pa:' + R.g.id); G.ui.banner(`${R.g.n} done`, `${w.late ? 'A bit late. ' : 'Right on time. '}${w.n > 1 ? `Your share of ${w.n}: ` : ''}${usd(w.base)}${w.tip ? ` + ${usd(w.tip)} tip` : ', no tip'} · +${r.xp} XP`, true); void G.game.save();
  }
  /** Lights the ring at the next stop, leads the way there, and has someone wait on the sidewalk. */
  private next() { const R = this.run!, s = R.L[R.i]; this.ring!.position.set(s.x, G.world.T.at(s.x, s.z), s.z); this.ring!.visible = true; G.game.mark(s.x, s.z, s.n); if (s.who && R.g.id !== 'ride') this.wait(s); }
  private folk = new Map<string, Stop>(); private ids = 0;
  private wait(s: Stop) { const id = 'gig' + this.ids++; this.folk.set(id, s); G.crowd.setActor({ id, name: pick(['Marlys', 'Dale', 'Junie', 'Walt', 'Petra', 'Osmo']), look: someone(), x: s.who![0], z: s.who![1], yaw: Math.atan2(s.x - s.who![0], s.z - s.who![1]), anim: 'Idle_Loop' }); }
  /** Someone stands at the ferry with a bag until a driver takes the job. */
  private fare(on: boolean) { const [x, z] = FARE; if (on) G.crowd.setActor({ id: 'gigfare', name: 'Foot passenger', look: someone(), x, z, yaw: -2.12, anim: 'Idle_Loop' }); else G.crowd.removeActor('gigfare'); this.fared = on; }
  private fared = false;
  update(dt: number) {
    this.follow(); const R = this.run; for (const [id, s] of this.folk) if (R?.L[R.i] !== s && Math.hypot(s.x - G.player.p.x, s.z - G.player.p.z) > 70) { G.crowd.removeActor(id); this.folk.delete(id); } // they stay to wave you off, and go when you are away
    if (!this.fared && R?.g.id !== 'ride' && Math.hypot(FARE[0] - G.player.p.x, FARE[1] - G.player.p.z) > 70) this.fare(true); if (!R) return; if (G.game.scene) return; if (!R.crew) R.t += dt; const p = G.player.p, c = G.veh.cur, v = c ? Math.abs(c.speed) : 0;
    if (R.crew && R.g.id === 'beach') { for (const [s, m] of this.trash) { m.rotation.y += dt; if (!c && Math.hypot(p.x - s.x, p.z - s.z) < BAG) this.claim(R, R.L.findIndex(q => q.x === s.x && q.z === s.z)); } }
    else if (R.g.id === 'beach') { for (const [s, m] of this.trash) { m.rotation.y += dt; if (!c && Math.hypot(p.x - s.x, p.z - s.z) < BAG) { m.removeFromParent(); this.trash.delete(s); R.i++; G.snd.ui('click'); if (!this.trash.size) { this.finish(); return; } } } }
    else {
      const here = R.S?.findIndex(q => this.open(q) && Math.hypot(p.x - q.x, p.z - q.z) < RING) ?? -1, s = R.crew ? R.L[here] : R.L[R.i], ok = !!s && (R.g.need !== 'car' || c?.kind === 'car'); if (R.g.id === 'ride') { if (R.speed - v > 3) { R.bumps++; if (R.crew) together.bump(); G.ui.toast(pick(['Whoa! Easy!', 'My coffee!', 'I just got off a boat. Please.', 'Was that a curb?']), 'warn', 'Your passenger'); } R.speed = v; }
      R.still = ok && v < STILL && Math.hypot(p.x - s.x, p.z - s.z) < RING ? R.still + dt : 0; if (R.still > .4) { R.still = 0; if (R.crew) this.claim(R, here); else { this.hand(s); return; } }
    }
    this.hud(R);
  }
  private hand(s: Stop) {
    const R = this.run!; R.i++; if (G.s.waypoint && gap(G.s.waypoint, s) < 1) { G.s.waypoint = null; G.game.reroute(); } G.snd.ui('click'); if (R.g.id === 'ride') this.wait(s); const n = G.crowd.actors.find(a => this.folk.get(a.id) === s)?.n; if (n) G.crowd.bark(n, pick(['Thank you!', 'You’re the best!', 'Right on.', 'Oh, nice!']));
    if (R.i >= R.L.length) { this.finish(); return; } G.ui.toast(`${R.g.hand}. Next: ${R.L[R.i].n}.`, 'note'); this.next();
  }
  /** What the run pays: for the stops and the distance, plus a tip that shrinks with lateness and bumps. */
  pay(R: Pick<Run, 'g' | 'L' | 'km' | 't' | 'T' | 'bumps'>) { return wage(R.g.each, R.L.length, R.g.km, R.km, R.t, R.T, R.bumps); }
  private finish() {
    const R = this.run!, { base, tip } = this.pay(R), n = 'gig:' + R.g.id; G.s.stats[n] = (G.s.stats[n] ?? 0) + 1; G.econ.money(base + tip, `${R.g.n}, ${R.g.place}`, 'gig:' + R.g.id); const r = G.econ.reward('job', 'pa:' + R.g.id);
    G.ui.banner(`${R.g.n} done`, `${R.g.id === 'ride' && R.bumps ? `${R.bumps} ${R.bumps > 1 ? 'bumps' : 'bump'} on the way. ` : R.t <= R.T ? 'Right on time. ' : 'A bit late. '}${usd(base)}${tip ? ` + ${usd(tip)} tip` : ', no tip'} · +${r.xp} XP`, true); this.stop(); void G.game.save();
  }
  /** Ends the job, with nothing paid if it wasn't finished. Whoever is waiting goes once you are away. */
  stop() {
    const R = this.run; if (!R) return; if (R.crew && together.mine?.id === R.crew && together.mine.phase !== 'over') together.quit();
    const s = R.L[R.i]; if (s && G.s.waypoint && gap(G.s.waypoint, s) < 1) { G.s.waypoint = null; G.game.reroute(); } this.run = null; this.ring!.visible = false; this.box!.style.display = 'none'; for (const m of this.trash.values()) m.removeFromParent(); this.trash.clear();
  }
  private hud(R: Run) {
    const left = R.T - R.t, t = left > 0 ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}` : 'Late', made = R.crew ? this.made(R) : R.i, sub = R.g.id === 'beach' ? `${made} of ${R.L.length} bagged` : R.crew ? `${R.L[R.i] ? `To ${R.L[R.i].n}` : 'Waiting for the others'} · ${made} of ${R.L.length} done` : `${R.L.length > 1 ? `Stop ${R.i + 1} of ${R.L.length}: ` : 'To '}${R.L[R.i].n}`; if (t + sub === this.seen) return; this.seen = t + sub; this.box!.replaceChildren(h('small', '', R.g.n), h('b', '', t), h('small', '', sub));
  }
  /** Stops made by anyone. */
  made(R: Run) { return R.S?.filter(s => s.done).length ?? R.i; }
  marks(): Mark[] { const R = this.run; return R?.crew && R.g.id !== 'beach' ? R.S!.filter(s => this.open(s)).map(s => ({ x: s.x, z: s.z, n: s.n, c: JOB })) : R ? R.g.id === 'beach' ? [...this.trash.keys()].map(s => ({ x: s.x, z: s.z, n: 'Litter', c: JOB })) : R.L.slice(R.i).map(s => ({ x: s.x, z: s.z, n: s.n, c: JOB })) : GIGS.map(g => ({ x: g.at[0], z: g.at[1], n: g.n, c: JOB })); }
}
/** Where the ferry passenger waits, beside the board. */
const FARE = [-95.4, -244.3];
/** The color of a job on the maps. */
const JOB = '#ffb020';
export const work = new Work();

export const someone = (): Look => { const f = Math.random() < .5; return { shape: (f ? 'f' : 'm') + Math.floor(Math.random() * 2), outfit: Math.floor(Math.random() * 4), hair: Math.floor(Math.random() * 4), skin: Math.floor(Math.random() * 5), tint: pick(['#7a5b3a', '#35506b', '#8a3b3b', '#3f6b4a']), pant: pick(['#2f3a4a', '#4a4436']) }; };
/** A folding sidewalk board with the job on both sides. */
export function board(g: Pick<Gig, 'big' | 'place' | 'board'> & { id: string }) {
  const c = document.createElement('canvas'), W = c.width = 256, H = c.height = 384, x = c.getContext('2d')!; x.fillStyle = '#6b4a2b'; x.fillRect(0, 0, W, H); x.fillStyle = '#1e2a2a'; x.fillRect(14, 14, W - 28, H - 28); x.textAlign = 'center'; x.fillStyle = '#ffd34d'; const w = g.big.split(' '); x.font = '900 46px system-ui'; w.forEach((q, i) => x.fillText(q, W / 2, 80 + i * 52, W - 44));
  x.fillStyle = '#f4f1e8'; x.font = '700 26px system-ui'; x.fillText(g.place, W / 2, 290, W - 44); x.font = '22px system-ui'; x.fillText('Ask here', W / 2, 330, W - 44); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const f = new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), e = new THREE.MeshStandardMaterial({ color: '#6b4a2b' }), b = new THREE.Group(), [bx, bz, yaw] = g.board; for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.72, 1.08, .03), [e, e, e, e, f, e]); m.rotation.set(-.2, s > 0 ? 0 : Math.PI, 0, 'YXZ'); m.position.set(0, .53, s * .13); m.castShadow = true; b.add(m); }
  b.position.set(bx, G.world.T.at(bx, bz), bz); b.rotation.y = yaw; b.name = 'gig:' + g.id; return b;
}
/** A can, a bottle or a crumpled bag, bright enough to spot on the sand. */
function rubbish() {
  const k = Math.floor(Math.random() * 3), m = new THREE.Mesh(k === 0 ? new THREE.CylinderGeometry(.09, .09, .26, 10) : k === 1 ? new THREE.CylinderGeometry(.06, .1, .36, 10) : new THREE.IcosahedronGeometry(.2, 0), new THREE.MeshStandardMaterial({ color: ['#d8412f', '#3f9b6a', '#f2f2ee'][k], emissive: ['#d8412f', '#3f9b6a', '#f2f2ee'][k], emissiveIntensity: .35, roughness: .4 })); m.rotation.z = k < 2 ? Math.PI / 2 : .4; m.castShadow = true; return m;
}

/** The Gigs app: the job you have, then all of them, nearest first, with a Map button for each. li is the phone's own row. */
export function gigsApp(b: HTMLElement, list: (rows: HTMLElement[]) => void, li: (icon: null, t: string, sub: string, act?: [string, () => void]) => HTMLElement, close: () => void) {
  const p = G.player.p, R = work.run, far = (g: { at: readonly number[] }) => Math.hypot(g.at[0] - p.x, g.at[1] - p.z), did = (g: { id: string }) => G.s.stats['gig:' + g.id] ?? 0, Ms = [caperRow(), lightRow(), ...taleRows()]; b.append(h('p', 'pt', 'Odd jobs around town. Go to the board on the sidewalk to start one. Be quick for a tip. Races start at the arches. With others online, you can share a job or race each other.'));
  const M = together.busy, crews: HTMLElement[] = M && !R ? [li(null, `Waiting: ${together.about(M)?.n ?? ''}`, together.names(M), ['Leave', () => { together.quit(); close(); }])] : R ? [] : together.list.filter(c => together.free(c)).map(c => li(null, `${together.name(c.host)}: ${together.about(c)?.n ?? ''}`, `${c.k === 'race' ? 'A race' : 'A job to share'}. ${together.sides[c.k]!.bring(c)}`, ['Join', () => { void together.join(c); close(); }]));
  const D = guide.on && guide.next(); list([...cab.rows(li, close), ...D ? [li(null, 'Your first day, with Dot', D.t, ['Skip', () => { close(); guide.skip(); }])] : [], ...crews, ...R ? [li(null, `Now: ${R.g.n}`, R.g.id === 'beach' ? `${work.made(R)} of ${R.L.length} bagged` : R.L[R.i] ? `Next: ${R.L[R.i].n}` : 'Waiting for the others', ['Quit', () => { work.stop(); close(); G.ui.toast('Job dropped. No pay for that one.', 'note'); }])] : [], ...errands.run ? [li(null, `Now: ${errands.run.j.n}`, `Next: ${errands.run.L[errands.run.i]?.n ?? (errands.run.crew ? 'waiting for the others' : 'done')}`, ['Quit', () => { errands.stop(); close(); G.ui.toast('Job dropped. No pay for that one.', 'note'); }])] : [], ...Ms.map(M => li(null, `Mission: ${M.n}`, M.t, M.to ? ['Map', () => { G.game.mark(M.to!.x, M.to!.z, M.to!.n); close(); G.ui.toast(`Marked ${M.to!.n}`, 'note'); }] : undefined)), ...[...GIGS, ...AIR.map(j => ({ id: 'air:' + j.id, n: j.n, place: j.place, t: j.t, at: j.board }))].sort((a, c) => far(a) - far(c)).map(g => li(null, `${g.n} · ${g.place}`, `${g.t} ${miles(far(g))} away${did(g) ? ` · done ${did(g)}×` : ''}`, ['Map', () => { G.game.mark(g.at[0], g.at[1], g.place); close(); G.ui.toast(`Marked ${g.place}`, 'note'); }])), ...raceRows().map(r => li(null, r.n, r.t, ['Map', () => { G.game.mark(r.x, r.z, r.n); close(); G.ui.toast(`Marked ${r.n}`, 'note'); }]))]);
}
