/** Odd jobs in Port Angeles: pizza and flower deliveries, a boat parts run out Ediz Hook, a ride for someone off the ferry, and picking up litter on Hollywood Beach.
 *  A board on the sidewalk marks each. Start it there with the use key, on foot or from the driver's seat, or find it in the Gigs app; then stop in each lit ring in turn. Being late or bumping your
 *  passenger only costs the tip, so a job can't be lost. Local to each player. The streets and public places are real; the businesses have made-up names (CONTRIBUTING-PA.md rule 14). */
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
import { raceRows } from './races';
import { taleRows } from './tales/tales';
import type { Mark, Thing } from './town';

/** Somewhere to stop: the middle of the ring, its name, and where the person waiting stands. */
export interface Stop { x: number; z: number; n: string; who?: [number, number] }
export interface Gig {
  id: string; n: string; place: string; /** One line for the Gigs app. */ t: string; /** The ring where it starts, on the street, and the board on the sidewalk with the way it faces. */ at: [number, number]; board: [number, number, number]; big: string;
  /** What must carry you: anything with wheels, a car, or your own two feet. */ need?: 'wheels' | 'car' | 'foot'; /** What to say at each stop. */ hand: string; stops: () => Stop[];
  /** Dollars for each stop and for each kilometre between them. */ each: number; km: number;
}
/** Metres to a ring's edge, and how slow counts as stopped. */
export const RING = 6, STILL = 1.5;
/** Speeds the time limit is worked out from, in m/s along the streets: easy to beat without racing. */
export const PACE: Record<string, number> = { car: 11, scooter: 8, bike: 6.5, board: 6, foot: 3.6 };
/** Seconds added to every limit, and the share of the pay that a perfect run earns on top. */
const SLACK = 25, TIP = .6;

const SPOT: Record<string, Stop> = {
  sail: { x: -1008.9, z: -2517, n: 'Sail and Paddle Park', who: [-1008.4, -2514.6] }, hook: { x: 159.1, z: -2601, n: 'Harborview Park, Ediz Hook', who: [159.1, -2598.3] },
  court: { x: -216.6, z: 254.5, n: 'Clallam County Courthouse', who: [-214.2, 256] }, veterans: { x: -165.1, z: 172.1, n: 'Veterans Memorial Park', who: [-162.7, 173.6] },
  salmon: { x: -279.3, z: 36.9, n: 'Salmonberry Inn', who: [-281.7, 35.4] }, otter: { x: -165, z: -152.4, n: 'Sea Otter Hotel', who: [-167.2, -153.8] },
  college: { x: 1291.4, z: 1956.2, n: 'Peninsula College', who: [1292.4, 1958.8] }, park: { x: -3321.7, z: 407, n: 'Lincoln Park', who: [-3321, 404.4] },
};
export const GIGS: Gig[] = [
  { id: 'pizza', n: 'Pizza delivery', place: shopName('Geoduck Pizza'), t: 'Three houses, three hot pizzas. Hot ones tip better.', big: 'DRIVERS WANTED', at: [-28.6, -75], board: [-30.6, -76.2, 1.04], each: 12, km: 14, hand: 'Pizza delivered', stops: () => houses(3, [-28.6, -75], 250, 900) },
  { id: 'flowers', n: 'Flower delivery', place: shopName('Puffin Flowers'), t: 'Three bouquets up Lincoln Street and around the corner. Short enough to walk.', big: 'FLOWERS TO GO', at: [-99.8, 40.4], board: [-101.3, 39.6, 1.02], each: 12, km: 14, hand: 'Flowers delivered', stops: () => [SPOT.veterans, SPOT.court, SPOT.salmon] },
  { id: 'parts', n: 'Boat parts run', place: 'Cormorant Marine & RV', t: 'Two stranded boats out on Ediz Hook. It is a long way around the harbor, so bring wheels.', big: 'PARTS RUNNER WANTED', at: [-1362.2, -682.3], board: [-1364.2, -683.4, 1.09], need: 'wheels', each: 20, km: 14, hand: 'Parts handed over', stops: () => [SPOT.sail, SPOT.hook] },
  { id: 'ride', n: 'Ride from the ferry', place: 'Ferry Landing', t: 'Someone off the boat needs a lift. Needs a car, and every bump comes out of the tip.', big: 'RIDES WANTED', at: [-96.3, -242.9], board: [-93.8, -241.4, -2.12], need: 'car', each: 25, km: 16, hand: 'Dropped off', stops: () => [pick([SPOT.court, SPOT.college, SPOT.park, SPOT.salmon])] },
  { id: 'beach', n: 'Beach cleanup', place: 'Hollywood Beach', t: 'Ten bits of litter on the sand. Walk over each to bag it.', big: 'BEACH CLEANUP', at: [119, -147], board: [119, -147, .6], need: 'foot', each: 2, km: 0, hand: 'Bagged', stops: () => litter(10) },
];
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)], gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** The middles of quiet named streets, one to a street, from lo to hi metres of a point; each stop is on a different street and not beside the last. */
export function houses(n: number, [x, z]: [number, number], lo: number, hi: number, E: NavEdge[] = G.veh.car.e): Stop[] {
  const L: Stop[] = [], o = { x: 0, z: 0, dx: 0, dz: 0 }, C = E.filter(e => { if (e.c !== 'res' || !e.n || e.l < 40) return false; along(e, e.l / 2, o); const d = Math.hypot(o.x - x, o.z - z); return d > lo && d < hi; });
  for (let i = 0; i < 400 && L.length < n && C.length; i++) { const e = pick(C); along(e, e.l / 2, o); const w = e.w / 2, r = [-o.dz, o.dx], s = { x: o.x + r[0] * (w - 2), z: o.z + r[1] * (w - 2), n: `a house on ${e.n}`, who: [o.x + r[0] * (w + 1.5), o.z + r[1] * (w + 1.5)] as [number, number] }; if (!L.some(q => q.n === s.n || gap(q, s) < 150)) L.push(s); }
  // nearest first, then the nearest to that, so the round never doubles back
  const out: Stop[] = []; let at = { x, z }; while (L.length) { L.sort((a, b) => gap(a, at) - gap(b, at)); at = L[0]; out.push(L.shift()!); } return out;
}
/** Dry sand on Hollywood Beach, spread out, nearest to the board first. */
export function litter(n: number, high: (x: number, z: number) => number = (x, z) => G.world.T.at(x, z), lake = G.world?.meta.lake ?? .96): Stop[] {
  const L: Stop[] = []; for (let i = 0; i < 3000 && L.length < n; i++) { const x = 112 + Math.random() * 53, z = -182 + Math.random() * 46, y = high(x, z); if (y > lake + .35 && y < lake + 2.7 && !L.some(q => gap(q, { x, z }) < 6)) L.push({ x, z, n: 'litter' }); }
  return L;
}

interface Run { g: Gig; L: Stop[]; /** Stops done. */ i: number; /** Seconds since the start, and the limit. */ t: number; T: number; km: number; /** Bumps the passenger felt. */ bumps: number; speed: number; still: number }
class Work implements Thing {
  run: Run | null = null; private box?: HTMLElement; private ring?: THREE.Group; private trash = new Map<Stop, THREE.Mesh>(); private seen = '';
  init() {
    for (const g of GIGS) G.scene.add(board(g)); this.box = h('div', 'race sh'); this.box.style.cssText = 'display:none;padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55)'; document.getElementById('ui')!.append(this.box);
    const M = (o: number) => new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide }), R = this.ring = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(RING, RING, 1.1, 48, 1, true), M(.38)), b = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 60, 12, 1, true), M(.16)); a.position.y = .45; b.position.y = 30; R.add(a, b); R.visible = false; G.scene.add(R);
  }
  prompts(L: Prompt[]) {
    const p = G.player.p; for (const g of GIGS) {
      if (this.run?.g.at === g.at || Math.min(Math.hypot(p.x - g.at[0], p.z - g.at[1]), Math.hypot(p.x - g.board[0], p.z - g.board[1])) > (G.veh.cur ? RING : 3.5)) continue; const no = this.run ? 'finish the job you have first' : this.lacks(g);
      L.push({ label: `${g.n} · ${g.place}${no ? `: ${no}` : ''}`, go: () => no ? G.ui.toast(`${no[0].toUpperCase()}${no.slice(1)}.`, 'note') : this.start(g), d: .6 });
    }
  }
  /** What the player still needs for a job, or ''. */
  lacks(g: Gig) { const c = G.veh.cur; return g.need === 'car' && c?.kind !== 'car' ? 'come back in a car' : g.need === 'wheels' && !c ? 'come back on wheels' : g.need === 'foot' && c ? 'get off your wheels first' : ''; }
  start(g: Gig) {
    const L = g.stops(); if (!L.length) return; let km = 0, at = { x: g.at[0], z: g.at[1] }; for (const s of L) { km += g.need === 'foot' ? gap(at, s) : G.game.gps.find(at.x, at.z, s.x, s.z)?.l ?? gap(at, s) * 1.4; at = s; } km /= 1000;
    const pace = PACE[G.veh.cur?.kind ?? 'foot'] ?? PACE.foot; this.run = { g, L, i: 0, t: 0, T: Math.round(km * 1000 / (g.need === 'foot' ? 3 : pace) + SLACK + L.length * 5), km, bumps: 0, speed: 0, still: 0 }; G.snd.ui('found'); G.ui.banner(g.n, g.id === 'beach' ? 'Walk over each bit of litter to bag it.' : `${L.length > 1 ? `${L.length} stops. ` : ''}First to ${L[0].n}. Stop in the yellow ring.`, true);
    if (g.id === 'beach') for (const s of L) { const m = rubbish(); m.position.set(s.x, G.world.T.at(s.x, s.z) + .12, s.z); G.scene.add(m); this.trash.set(s, m); } else this.next(); if (g.id === 'ride') this.fare(false);
    this.box!.style.display = ''; this.seen = '';
  }
  /** Lights the ring at the next stop, leads the way there, and has someone wait on the sidewalk. */
  private next() { const R = this.run!, s = R.L[R.i]; this.ring!.position.set(s.x, G.world.T.at(s.x, s.z), s.z); this.ring!.visible = true; G.game.mark(s.x, s.z, s.n); if (s.who && R.g.id !== 'ride') this.wait(s); }
  private folk = new Map<string, Stop>(); private ids = 0;
  private wait(s: Stop) { const id = 'gig' + this.ids++; this.folk.set(id, s); G.crowd.setActor({ id, name: pick(['Marlys', 'Dale', 'Junie', 'Walt', 'Petra', 'Osmo']), look: someone(), x: s.who![0], z: s.who![1], yaw: Math.atan2(s.x - s.who![0], s.z - s.who![1]), anim: 'Idle_Loop' }); }
  /** Someone stands at the ferry with a bag until a driver takes the job. */
  private fare(on: boolean) { const [x, z] = FARE; if (on) G.crowd.setActor({ id: 'gigfare', name: 'Foot passenger', look: someone(), x, z, yaw: -2.12, anim: 'Idle_Loop' }); else G.crowd.removeActor('gigfare'); this.fared = on; }
  private fared = false;
  update(dt: number) {
    const R = this.run; for (const [id, s] of this.folk) if (R?.L[R.i] !== s && Math.hypot(s.x - G.player.p.x, s.z - G.player.p.z) > 70) { G.crowd.removeActor(id); this.folk.delete(id); } // they stay to wave you off, and go when you are away
    if (!this.fared && R?.g.id !== 'ride' && Math.hypot(FARE[0] - G.player.p.x, FARE[1] - G.player.p.z) > 70) this.fare(true); if (!R) return; if (G.game.scene) return; R.t += dt; const p = G.player.p, c = G.veh.cur, v = c ? Math.abs(c.speed) : 0;
    if (R.g.id === 'beach') { for (const [s, m] of this.trash) { m.rotation.y += dt; if (!c && Math.hypot(p.x - s.x, p.z - s.z) < 1.3) { m.removeFromParent(); this.trash.delete(s); R.i++; G.snd.ui('click'); if (!this.trash.size) { this.finish(); return; } } } }
    else {
      const s = R.L[R.i], ok = R.g.need !== 'car' || c?.kind === 'car'; if (R.g.id === 'ride') { if (R.speed - v > 3) { R.bumps++; G.ui.toast(pick(['Whoa! Easy!', 'My coffee!', 'I just got off a boat. Please.', 'Was that a curb?']), 'warn', 'Your passenger'); } R.speed = v; }
      R.still = ok && v < STILL && Math.hypot(p.x - s.x, p.z - s.z) < RING ? R.still + dt : 0; if (R.still > .4) { R.still = 0; this.hand(s); return; }
    }
    this.hud(R);
  }
  private hand(s: Stop) {
    const R = this.run!; R.i++; if (G.s.waypoint && gap(G.s.waypoint, s) < 1) { G.s.waypoint = null; G.game.reroute(); } G.snd.ui('click'); if (R.g.id === 'ride') this.wait(s); const n = G.crowd.actors.find(a => this.folk.get(a.id) === s)?.n; if (n) G.crowd.bark(n, pick(['Thank you!', 'You’re the best!', 'Right on.', 'Oh, nice!']));
    if (R.i >= R.L.length) { this.finish(); return; } G.ui.toast(`${R.g.hand}. Next: ${R.L[R.i].n}.`, 'note'); this.next();
  }
  /** What the run pays: for the stops and the distance, plus a tip that shrinks with lateness and bumps. */
  pay(R: Pick<Run, 'g' | 'L' | 'km' | 't' | 'T' | 'bumps'>) { const base = Math.round(R.g.each * R.L.length + R.g.km * R.km), late = Math.max(0, R.t - R.T) / R.T; return { base, tip: Math.round(base * TIP * Math.max(0, 1 - late * 4) * .75 ** R.bumps) }; }
  private finish() {
    const R = this.run!, { base, tip } = this.pay(R), n = 'gig:' + R.g.id; G.s.stats[n] = (G.s.stats[n] ?? 0) + 1; G.econ.money(base + tip, `${R.g.n}, ${R.g.place}`, 'gig:' + R.g.id); const r = G.econ.reward('job', 'pa:' + R.g.id);
    G.ui.banner(`${R.g.n} done`, `${R.g.id === 'ride' && R.bumps ? `${R.bumps} ${R.bumps > 1 ? 'bumps' : 'bump'} on the way. ` : R.t <= R.T ? 'Right on time. ' : 'A bit late. '}${usd(base)}${tip ? ` + ${usd(tip)} tip` : ', no tip'} · +${r.xp} XP`, true); this.stop(); void G.game.save();
  }
  /** Ends the job, with nothing paid if it wasn't finished. Whoever is waiting goes once you are away. */
  stop() {
    const R = this.run; if (!R) return; const s = R.L[R.i]; if (s && G.s.waypoint && gap(G.s.waypoint, s) < 1) { G.s.waypoint = null; G.game.reroute(); } this.run = null; this.ring!.visible = false; this.box!.style.display = 'none'; for (const m of this.trash.values()) m.removeFromParent(); this.trash.clear();
  }
  private hud(R: Run) {
    const left = R.T - R.t, t = left > 0 ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}` : 'Late', sub = R.g.id === 'beach' ? `${R.i} of ${R.L.length} bagged` : `${R.L.length > 1 ? `Stop ${R.i + 1} of ${R.L.length}: ` : 'To '}${R.L[R.i].n}`; if (t + sub === this.seen) return; this.seen = t + sub; this.box!.replaceChildren(h('small', '', R.g.n), h('b', '', t), h('small', '', sub));
  }
  marks(): Mark[] { const R = this.run; return R ? R.g.id === 'beach' ? [...this.trash.keys()].map(s => ({ x: s.x, z: s.z, n: 'Litter', c: JOB })) : R.L.slice(R.i).map(s => ({ x: s.x, z: s.z, n: s.n, c: JOB })) : GIGS.map(g => ({ x: g.at[0], z: g.at[1], n: g.n, c: JOB })); }
}
/** Where the ferry passenger waits, beside the board. */
const FARE = [-95.4, -244.3];
/** The color of a job on the maps. */
const JOB = '#ffb020';
export const work = new Work();

const someone = (): Look => { const f = Math.random() < .5; return { shape: (f ? 'f' : 'm') + Math.floor(Math.random() * 2), outfit: Math.floor(Math.random() * 4), hair: Math.floor(Math.random() * 4), skin: Math.floor(Math.random() * 5), tint: pick(['#7a5b3a', '#35506b', '#8a3b3b', '#3f6b4a']), pant: pick(['#2f3a4a', '#4a4436']) }; };
/** A folding sidewalk board with the job on both sides. */
function board(g: Gig) {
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
  const p = G.player.p, R = work.run, far = (g: Gig) => Math.hypot(g.at[0] - p.x, g.at[1] - p.z), did = (g: Gig) => G.s.stats['gig:' + g.id] ?? 0, Ms = [caperRow(), ...taleRows()]; b.append(h('p', 'pt', 'Odd jobs around town. Go to the board on the sidewalk to start one. Be quick for a tip. Races start at the arches.'));
  const D = guide.on && guide.next(); list([...D ? [li(null, 'Your first day, with Dot', D.t, ['Skip', () => { close(); guide.skip(); }])] : [], ...R ? [li(null, `Now: ${R.g.n}`, R.g.id === 'beach' ? `${R.i} of ${R.L.length} bagged` : `Next: ${R.L[R.i].n}`, ['Quit', () => { work.stop(); close(); G.ui.toast('Job dropped. No pay for that one.', 'note'); }])] : [], ...Ms.map(M => li(null, `Mission: ${M.n}`, M.t, M.to ? ['Map', () => { G.game.mark(M.to!.x, M.to!.z, M.to!.n); close(); G.ui.toast(`Marked ${M.to!.n}`, 'note'); }] : undefined)), ...[...GIGS].sort((a, c) => far(a) - far(c)).map(g => li(null, `${g.n} · ${g.place}`, `${g.t} ${miles(far(g))} away${did(g) ? ` · done ${did(g)}×` : ''}`, ['Map', () => { G.game.mark(g.at[0], g.at[1], g.place); close(); G.ui.toast(`Marked ${g.place}`, 'note'); }])), ...raceRows().map(r => li(null, r.n, r.t, ['Map', () => { G.game.mark(r.x, r.z, r.n); close(); G.ui.toast(`Marked ${r.n}`, 'note'); }]))]);
}
