/** The Edmonds start of PA-Vacation: the terminal, the ferry you walk or drive onto, and the sailing that ends in Port Angeles.
 *  The game's extras hand over to this in Edmonds (src/regions/campus.ts). The home boat always waits at the ramp, so nobody waits for a sailing; the boards show the
 *  real timetable, and the second boat keeps to it out on the Sound. The crossing is a short one: the boat pulls out with everyone aboard free to walk about, then the
 *  page moves on to the Port Angeles map, where the bus from the other side drops you off (src/regions/pa/arrive.ts).
 *  Online the crossing is shared (server/ferry.js): one call takes everyone aboard, they are together in the lounge (lounge.ts), and they go on to the same Port Angeles server. */
import { visit } from '../pa/indoors/visit';
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, clamp } from '../../core/ctx';
import { REGION } from '../../core/region';
import { KM } from '../../world/kit';
import { CG, grp } from '../../world/world';
import { CARS, rideMesh } from '../../vehicles/models';
import { Person, type Look } from '../../npc/chars';
import type { Prompt } from '../../game/game';
import { localClock } from '../pa/transit';
import { wake } from '../pa/fleet/harbour';
import { boatGeo, boatGlass, boatSigns, boatSolids, CAR, gateGeo, GATE_SOLID, half, L2, PAX, SEATS, SUN, WING, type Solid } from './boat';
import { BERTH, DECK, local, OUT, TURN, world } from './dock';
import { NAMES } from './names';
import { pier } from './pier';
import { rails } from './rails';
import { clock12, next, sister } from './sailing';
import { terminal } from './terminal';
import { travel } from '../travel';
import { frame, type Off } from '../../net/frame';
import { FERRY } from '../../../server/ferry.js';
import { Lounge, loungeSolids } from './lounge';
import { names } from './jigsaw';
import { lampRooms, type Lamplit } from '../../pa/peoplelight';
import { overboard } from '../overboard';

/** Full speed (m/s), how fast it gets there, how long the crossing takes, and when a boat that left without the player is replaced at the ramp (seconds). */
const TOP = 7.6, PULL = .24, TRIP = FERRY.TRIP / 1000, NEXT = 70;
/** Everything floats at the map's water level. */
const ASHORE = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3();
/** How far out the boat is u seconds after it leaves. */
export const out = (u: number) => { const t = TOP / PULL; return u < t ? PULL * u * u / 2 : PULL * t * t / 2 + TOP * (u - t); };
const GLASS = () => new THREE.MeshStandardMaterial({ color: '#9fc6c3', roughness: .08, metalness: .1, transparent: true, opacity: .26, side: THREE.DoubleSide, depthWrite: false, emissive: '#ffd9a0', emissiveIntensity: 0 });
/** Cars waiting on the dock and parked aboard: model, colour, and where (dock s, t; or the boat's x, z). */
const QUEUE: [string, string, number, number][] = [['car8', '#ffffff', -36, 46.7], ['wagon', '#1d3a5f', -29.5, 46.7], ['pickup', '#f3f3ef', -22.5, 46.7], ['car3', '#ffffff', -36.2, 50.1], ['hatch', '#7d161b', -30.4, 50.1], ['van', '#c9cccd', -36, 53.3], ['car2', '#ffffff', -28.8, 53.3], ['sedan', '#4d545b', -22.6, 53.3]];
const ABOARD: [string, string, number, number][] = [['car4', '#ffffff', -3.2, 46], ['hatch2', '#93a4ad', -3.2, 39.5], ['car9', '#ffffff', -3.2, 33.4], ['pickup', '#23402f', 3.2, 45.6], ['car0', '#ffffff', 3.2, 39], ['boxtruck', '#f3f3ef', 0, 28], ['car2', '#ffffff', 3.2, 32.6], ['compact', '#b89526', -3.2, 27.4], ['car8', '#ffffff', -10.3, 20], ['wagon', '#857f6d', -10.3, 12], ['hatch', '#f3f3ef', 10.3, 16], ['car3', '#ffffff', 10.3, 8]];
const RIDERS: [Look, number][] = [[{ shape: 'f0', outfit: 0, hair: 4, skin: 3, hairTint: '#3a2e29', tint: '#c9e0cf', h: .97 }, 6], [{ shape: 'm0', outfit: 2, hair: 2, skin: 1, hairTint: '#8f6640', tint: '#ffe9c9', h: 1 }, 17], [{ shape: 'm0', outfit: 0, hair: 3, skin: 4, hairTint: '#3a2e29', tint: '#d8c9ff', h: 1.02 }, 44], [{ shape: 'f0', outfit: 3, hair: 1, skin: 2, hairTint: '#6b4a2e', tint: '#cfd8e0', h: .98 }, 81], [{ shape: 'm1', outfit: 1, hair: 1, skin: 0, hairTint: '#553a2a', tint: '#8f98a6', h: 1.03 }, 120]];

/** The boat's lamplit rooms: the passenger deck in two pieces, for its middle reaches further forward, and the car deck. */
const LIT: Lamplit[] = [[-13, 13, PAX - .1, 11.5, -47, 47, .62], [-6.6, 6.6, PAX - .1, 11.5, -50, 50, .62], [-13, 13, CAR - .1, 8.5, -51, 51, .55]];
const within = (r: readonly number[], x: number, y: number, z: number) => x > r[0] && x < r[1] && y > r[2] && y < r[3] && z > r[4] && z < r[5];

/** The twelve triangles of a box whose corners are listed x, then y, then z. */
const FACES = [2, 3, 7, 2, 7, 6, 0, 4, 5, 0, 5, 1, 0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3];
/** One solid mesh from a list of boxes, on the boat's body or standing still at the dock. A mesh on a fixed body, because walking on separate boxes or on a moving body kept getting stuck. */
function collide(list: Solid[], place: (p: [number, number, number]) => THREE.Vector3, turn: number, body?: RAPIER.RigidBody) {
  const T = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn);
  const v: number[] = [], ix: number[] = [], P = new THREE.Vector3();
  for (const s of list) { const p = place(s.p), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(s.pitch ?? 0, s.yaw ?? 0, 0, 'YXZ')).premultiply(T), n = v.length / 3; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { P.set(x * s.h[0], y * s.h[1], z * s.h[2]).applyQuaternion(q).add(p); v.push(P.x, P.y, P.z); } for (const k of FACES) ix.push(n + k); }
  return G.phys.createCollider(G.R.ColliderDesc.trimesh(new Float32Array(v), new Uint32Array(ix)).setCollisionGroups(grp(CG.BUILD, 0xffff)).setFriction(.9), body);
}
/** A place in the boat's frame, turned the way it lies. The boat's physics body is never turned. */
const turned = (p: [number, number, number]) => new THREE.Vector3(...p).applyAxisAngle(new THREE.Vector3(0, 1, 0), OUT);
export class Crossing {
  /** Seconds since the boat left, or -1 at the dock. */ u = -1; private ship = new THREE.Group(); private dock = new THREE.Group(); private body: RAPIER.RigidBody; private at = 0; private gate: THREE.Mesh; private bar: RAPIER.Collider; private wake = wake(); private glass = GLASS(); /** The boat's own windows: lamplit from outside, clear from inside, so that the lounge has its view at night. */ private panes = GLASS(); private sis: THREE.Mesh; private board: ReturnType<typeof terminal>['board']; private tick = 0; private crew: Person[] | null = null; private going = false; private told = false; /** The shared sailing this boat is making, 0 when it is only the player's. */ private trip = 0; /** The newest sailing seen, on which server, and the call last announced. */ private seen = 0; private code = ''; private called = 0; /** The player is aboard, under way. */ private riding = false; private asked = 0; private lounge = new Lounge(KM); /** Other sailings still in sight. */ private ghosts: THREE.Mesh[] = []; private lake: number; /** The dock's lamplit rooms. */ private halls: Lamplit[] = []; /** Where the player last stood safely on the boat, in its frame, and how long ago they were last aboard: past a few seconds, or once they stand somewhere else, they have left it. */ private spot: [number, number, number] | null = null; private away = 0;
  constructor() {
    const T = G.world.T, lake = this.lake = G.world.meta.lake, land = T.at(...world(90, 48)) + .03, t = terminal(land, lake), dock = this.dock, mesh = (g: THREE.BufferGeometry, m: THREE.Material = KM) => { const q = new THREE.Mesh(g, m); q.castShadow = m === KM; q.receiveShadow = true; return q; };
    dock.rotation.y = TURN; const glass = this.glass, g1 = mesh(t.glass, glass); g1.renderOrder = 3; dock.add(mesh(t.geo), g1, t.signs); this.board = t.board; G.scene.add(dock); this.halls = t.rooms.map((r): Lamplit => [r[0], r[1], r[2], r[3], r[4], r[5], .62]); lampRooms(LIT.length, this.halls, dock); overboard.back = () => this.back();
    collide(t.solids, p => { const [x, z] = world(p[0], p[2]); return V.set(x, p[1], z).clone(); }, TURN);
    const geo = boatGeo(), hull = mesh(geo), g2 = mesh(boatGlass(), this.panes); g2.renderOrder = 3; this.ship.add(hull, g2, boatSigns(NAMES.boat), this.lounge.group); this.gate = mesh(gateGeo()); this.gate.visible = false; this.ship.add(this.gate); this.ship.rotation.y = OUT; G.scene.add(this.ship, this.wake); this.wake.visible = false; this.wake.rotation.y = OUT;
    const [x, z] = this.pos(0); this.body = G.phys.createRigidBody(G.R.RigidBodyDesc.fixed().setTranslation(x, lake, z)); collide([...boatSolids(), ...loungeSolids()], turned, OUT, this.body); this.bar = collide([GATE_SOLID], turned, OUT, this.body); this.bar.setEnabled(false); this.ship.position.set(x, lake, z);
    for (let i = 0; i < 2; i++) { const g = mesh(geo); g.castShadow = g.visible = false; g.rotation.y = OUT; G.scene.add(g); this.ghosts.push(g); }
    { const outside = G.world.outside.bind(G.world); G.world.outside = (x, z) => !this.riding && outside(x, z); } // the crossing goes past the edge of the map
    frame.here = () => this.riding && this.trip ? this.off(this.at) : [0, 0]; frame.at = (x, y, z) => this.trip && this.aboard(V.set(x, y, z)).on ? this.off(this.at) : [0, 0]; frame.of = pid => this.offOf(pid);
    this.sis = mesh(geo); this.sis.castShadow = false; this.sis.visible = false; G.scene.add(this.sis);
    { const q = pier(); G.scene.add(mesh(q.geo)); collide(q.solids, p => new THREE.Vector3(...p), 0); }
    void rails(REGION.data + 'rails.json', (x, z) => T.at(x, z)).then(r => G.scene.add(r), e => console.warn('No railway:', e));
  }
  /** The cars in the lanes and aboard, once the game has loaded the car models. */
  cars() {
    const car = (type: string, color: string, on: THREE.Object3D, x: number, y: number, z: number, yaw: number) => { if (!CARS[type]) return; const m = rideMesh(CARS[type].b, CARS[type].paint ? color : '#ffffff'); m.position.set(x, y, z); m.rotation.y = yaw; m.frustumCulled = true; m.geometry.computeBoundingSphere(); on.add(m); };
    for (const [n, c, s, q] of QUEUE) { car(n, c, this.dock, s, DECK, q, -Math.PI / 2); const [px, pz] = world(s, q), S = CARS[n]; if (S) G.phys.createCollider(G.R.ColliderDesc.cuboid(S.w / 2, S.roof / 2, S.len / 2).setTranslation(px, DECK + S.roof / 2, pz).setRotation(Q.setFromEuler(E.set(0, OUT, 0))).setCollisionGroups(grp(CG.CAR, 0xffff))); }
    for (const [n, c, px, pz] of ABOARD) { const y = Math.abs(px) > 7 ? 5.6 : CAR, S = CARS[n]; car(n, c, this.ship, px, y, pz, 0); if (S) G.phys.createCollider(G.R.ColliderDesc.cuboid(S.w / 2, S.roof / 2, S.len / 2).setTranslation(...turned([px, y + S.roof / 2, pz]).toArray()).setRotation(Q.setFromEuler(E.set(0, OUT, 0))).setCollisionGroups(grp(CG.CAR, 0xffff)), this.body); }
  }
  /** The boat's middle on the map, d metres out. */
  private pos(d: number) { return world(BERTH.s - d, BERTH.t); }
  /** How far d metres out carries things on the map. */
  private off(d: number): Off { const [x, z] = this.pos(d), [a, b] = this.pos(0); return [x - a, z - b]; }
  /** The same for another player, by the sailing the server says they are on. */
  private offOf(pid: string): Off { const F = G.net.ferry, id = F?.on[pid]; if (!F || !id) return [0, 0]; if (id === this.trip) return this.off(this.at); const b = F.out.find(o => o[0] === id); return b ? this.off(out(Math.max(0, (G.net.now() - b[1]) / 1000))) : [0, 0]; }
  /** A point on the map in the boat's own frame: x across, z along, y above the water. */
  aboard(p: THREE.Vector3) { const [s, t] = local(p.x, p.z), x = t - BERTH.t, z = BERTH.s - this.at - s, y = p.y - this.lake; return { x, y, z, on: Math.abs(z) < L2 && Math.abs(x) < half(z) + .1 && y > CAR - .4 && y < 24 }; }
  /** Whether the player belongs to the boat: aboard, or in the air or the water beside it a moment after going over the rail. */
  private belongs(dt: number) {
    const P = G.player, a = this.aboard(P.p); if (a.on) { this.away = 0; const c = G.veh.cur; if ((P.mode === 'sit' || P.ground && !P.rag) && c?.kind !== 'car') { const safe = [CAR, WING, PAX, SUN].some(y => Math.abs(a.y - y) < .15) && Math.abs(a.x) < half(a.z) - .8 && Math.abs(a.z) < 60; if (safe) this.spot = [a.x, a.y, a.z]; else this.spot ??= [9.2, PAX, a.z < 0 ? -53.5 : 53.5]; } return true; }
    if (!this.spot) return false; this.away += dt; if (this.away > 8 || (P.mode === 'foot' && P.ground && !P.rag && P.p.y > this.lake)) this.spot = null; return !!this.spot;
  }
  /** Back aboard for whoever jumped or fell off, also with the boat far out. */
  private back() { if (!this.spot) return null; const v = this.map(...this.spot); return { x: v.x, y: v.y + .1, z: v.z, say: `Man overboard! The crew pulled you back onto the MV ${NAMES.boat}.` }; }
  private map(x: number, y: number, z: number) { const [X, Z] = world(BERTH.s - this.at - z, BERTH.t + x); return V.set(X, this.lake + y, Z); }
  prompts(L: Prompt[]) {
    const P = G.player, a = this.aboard(P.p); if (!a.on || this.going) return;
    if (this.u < 0) { if (P.mode !== 'vehicle' || a.z > -58) { if (!G.net.on || !G.net.ferry?.at) L.push({ label: `Sail to ${NAMES.end}`, go: () => this.call(), d: 1.2, key: P.mode === 'vehicle' ? 'ride' : undefined }); } } else if (this.u > 6) L.push({ label: `Skip ahead to ${NAMES.end}`, go: () => void this.skip(), d: 3 });
    if (P.mode === 'foot' && Math.abs(a.y - PAX) < .6) { let b = -1, d = 1.15; for (const [i, s] of SEATS.entries()) { if (!this.free(i)) continue; const q = Math.hypot(s.x - a.x, s.z + Math.cos(s.yaw) * .35 - a.z); if (q < d) { d = q; b = i; } } if (b >= 0) L.push({ label: 'Sit down', go: () => this.take(b), d: .5 }); this.lounge.prompts(L, a, i => this.take(i), i => this.free(i)); }
  }
  private free(i: number) { if (RIDERS.some(r => r[1] === i)) return false; const v = this.map(SEATS[i].x, PAX, SEATS[i].z); return G.others.free(v.x, v.z); }
  private take(i: number) { const s = SEATS[i], v = this.map(s.x, PAX, s.z); G.player.sit(v.x, v.y, v.z, OUT + s.yaw); }
  /** Asks for the boat to leave: at once alone, after a short wait when others may want to come. */
  private async call() { if (!G.net.on || !G.net.ferry) { this.sail(); return; } const r = await G.net.sail({ op: 'call' }); if (!r.ok && !G.net.ferry?.at) G.ui.toast('The crew did not hear you. Try again in a moment.', 'warn'); }
  /** Leaves the dock. trip is the shared sailing's number, u how many seconds ago it left. */
  sail(trip = 0, u = 0) {
    if (this.u >= 0) return; const P = G.player, on = this.aboard(P.p).on; this.trip = trip; if (on && (P.mode === 'vehicle' || G.veh.cur)) { // a car stays aboard as part of the boat; anything smaller is put away
      const c = G.veh.cur!, a = this.aboard(c.pos), type = c.type, color = c.color, yaw = c.yaw, y = c.pos.y; G.veh.leave(true); if (c.kind === 'car') { const q = G.veh.parkedNear(c.pos.x, c.pos.z, 4); if (q) G.veh.takeParked(q); const m = rideMesh(CARS[type].b, CARS[type].paint ? color : '#ffffff'); m.position.set(a.x, y - this.lake, a.z); m.rotation.y = yaw - OUT; this.ship.add(m); const S = CARS[type]; G.phys.createCollider(G.R.ColliderDesc.cuboid(S.w / 2, S.roof / 2, S.len / 2).setTranslation(...turned([a.x, y - this.lake + S.roof / 2, a.z]).toArray()).setRotation(Q.setFromEuler(E.set(0, yaw, 0))).setCollisionGroups(grp(CG.CAR, 0xffff)), this.body); } }
    this.u = u; this.riding = on; this.gate.visible = true; this.bar.setEnabled(true); G.snd['smp']('horn', 1, undefined, .3, 0); G.snd['smp']('horn', .9, undefined, .37, 0); if (!on) return; G.ui.banner(`MV ${NAMES.boat}`, `${NAMES.line} to ${NAMES.across}`);
    setTimeout(() => { const F = G.net.ferry, L = this.trip && F ? Object.entries(F.on).filter(([p, i]) => i === this.trip && p !== G.net.pid && !G.others.blocked.has(p)).map(([p]) => G.net.members.get(p)?.name ?? '').filter(Boolean) : []; G.ui.toast(`${L.length ? `Crossing with you: ${names(L, 4)}. You will all arrive together. ` : ''}There is a jigsaw in the front lounge, by the wide windows on the passenger deck.`, 'note', 'Welcome aboard'); }, 3500);
  }
  /** Asks first when that would leave the others behind for a while: the same key does it as everything else. */
  private async skip() { const F = G.net.ferry; if (this.trip && F && Object.entries(F.on).some(([p, i]) => i === this.trip && p !== G.net.pid) && await G.ui.choose('Go ahead of the others? You will meet on the same server.', ['Skip ahead', 'Stay aboard'])) return; void this.arrive(); }
  private async arrive() { if (this.going) return; this.going = true; G.player.frozen = true; const r = this.trip && G.net.on ? await G.net.sail({ op: 'land' }) : null; await travel('pa', `Kingston, then the 123 bus to ${NAMES.end}`, r ? r.code ?? (G.net.open ? undefined : null) : undefined); }
  update(dt: number) {
    this.glass.emissiveIntensity = .9 * G.world.sky.night; const P = G.player, C = G.cam.position; { const c = this.aboard(C), inside = c.on && c.y > PAX - .3 && c.y < 11.6 && Math.abs(c.z) < 50; this.panes.emissiveIntensity = inside ? 0 : this.glass.emissiveIntensity; this.panes.opacity = inside ? .08 : .26; } const c = localClock(G.transit.clock * 1000, REGION.live?.tz ?? 'America/Los_Angeles'); if (!this.told && G.playing) { this.told = true; if (this.u < 0 && !this.aboard(P.p).on) G.ui.toast(`The ferry to ${NAMES.end} leaves from the end of this dock. Go through the waiting hall and up the walkway, or drive a car down the lanes.`, 'note', NAMES.terminal); }
    this.lounge.update(dt); this.shared(); const F = G.net.on ? G.net.ferry : null, wait = F?.at ? Math.max(0, Math.ceil((F.at - G.net.now()) / 1000)) : -1;
    if ((this.tick -= dt) < 0) { this.tick = F ? 1 : 5; this.board([[`MV ${NAMES.boat}`, wait >= 0 ? `Leaves in 0:${String(wait).padStart(2, '0')}` : 'Boarding now'], ...next(c.sec, c.dow, 4).map((t, i): [string, string] => [clock12(t), i % 2 ? `MV ${NAMES.sister}` : `MV ${NAMES.boat}`])]); this.seat(); }
    const s = sister(c.sec, c.dow); this.sis.visible = !!s && Math.hypot(s.x - C.x, s.z - C.z) < 3000; if (s) { this.sis.position.set(s.x, this.lake, s.z); this.sis.rotation.y = s.yaw; }
    for (const p of this.crew ?? []) p.update(dt); if (!this.going) { this.belongs(dt); if (G.veh.cur && this.spot && this.away && P.p.y < this.lake - .4) { const b = this.back()!; G.veh.leave(true); P.teleport(b.x, b.y, b.z); G.ui.toast(b.say); } } if (this.u < 0) return;
    // under way: the boat moves, and whoever is aboard with it
    const on = this.riding = this.belongs(0), was = this.at; /* also while falling past the rail, so that the boat's way carries on and nobody else sees a jump */ this.u += dt; { const b = F?.out.find(o => o[0] === this.trip), e = b ? (G.net.now() - b[1]) / 1000 - this.u : 0; this.u = Math.max(0, this.u + (Math.abs(e) > 1.5 ? e : clamp(e, -dt / 2, dt / 2))); } /* everyone's boat keeps the server's time */ this.at = out(this.u); const d = this.at - was, [x, z] = this.pos(this.at), [dx, dz] = [x - this.ship.position.x, z - this.ship.position.z]; this.ship.position.set(x, this.lake, z); this.body.setTranslation({ x, y: this.lake, z }, true); if (on) { P.shift(dx, dz); if (G.veh.cur) { G.veh.cur.pos.x += dx; G.veh.cur.pos.z += dz; G.veh.cur.group.position.x += dx; G.veh.cur.group.position.z += dz; } }
    const v = d / Math.max(dt, 1e-4), [wx, wz] = this.pos(this.at - L2 + 6); this.wake.visible = v > .5; this.wake.position.set(wx, this.lake + .07, wz); (this.wake.material as THREE.ShaderMaterial).uniforms.k.value = Math.min(1, v / 6);
    G.world.sky.grid.pin = on ? this.ship.position : ASHORE; // sunlight through the boat's windows lies still on its floor
    if (this.going) return; if (on) { if (this.u > TRIP) void this.arrive(); } else if (this.u > NEXT) this.home();
  }
  /** Every frame, after the sky has set the light: where the lamplit rooms are now, and no rain in them. */
  light() { lampRooms(0, LIT, this.ship); const C = G.cam.position, a = this.aboard(C), [s, t] = local(C.x, C.z); if (LIT.some(r => within(r, a.x, a.y, a.z)) && Math.abs(a.x) < half(a.z) || this.halls.some(r => within(r, s, C.y, t))) G.world.sky.shelter(); }
  /** Follows the server: a call, a boat leaving, who is aboard, and the other boats out there. */
  private shared() {
    const F = G.net.on ? G.net.ferry : null, now = G.net.now(), P = G.player; for (const g of this.ghosts) g.visible = false; if (!F) { this.trip = 0; this.code = ''; return; }
    if (this.code !== G.net.code) { this.code = G.net.code; this.seen = 0; this.called = 0; this.trip = 0; }
    if (F.at && F.at !== this.called && G.playing) { this.called = F.at; const s = Math.round((F.at - now) / 1000), mine = F.by === G.net.name; if (s > 3) G.ui.toast(this.aboard(P.p).on ? `${mine ? 'You' : F.by} called the boat. It leaves in ${s} seconds.` : `${F.by} is sailing to ${NAMES.end}. The boat leaves in ${s} seconds, and there is room for you.`, 'note', `MV ${NAMES.boat}`); }
    for (const [id, left] of F.out) if (id > this.seen) { this.seen = id; const u = (now - left) / 1000; if (this.u < 0 && u < NEXT - 10) this.sail(id, Math.max(0, u)); }
    // the boats this page is not on, for as long as they are in sight
    let n = 0; for (const [id, left] of F.out) { if (id === this.trip && this.u >= 0) continue; const u = (now - left) / 1000, d = out(Math.max(0, u)), g = this.ghosts[n]; if (!g || u > TRIP) continue; const [x, z] = this.pos(d); g.position.set(x, this.lake, z); g.visible = true; n++; }
    // the server hears once who is aboard, and again if it lost track
    const id = this.riding && this.u >= 0 ? this.trip : 0, had = F.on[G.net.pid] ?? 0; if (id !== had && !this.going && now - this.asked > 700 && !G.net.lost) { this.asked = now; void G.net.sail(id ? { op: 'on', id } : { op: 'off' }); }
  }
  /** It left with nobody aboard (you jumped off): the boat is back at the ramp. */
  private home() { this.u = -1; G.world.sky.grid.pin = ASHORE; this.at = 0; this.trip = 0; this.riding = false; const [x, z] = this.pos(0); this.ship.position.set(x, this.lake, z); this.body.setTranslation({ x, y: this.lake, z }, true); this.gate.visible = false; this.bar.setEnabled(false); this.wake.visible = false; }
  /** A few passengers in the seats, once someone is near. */
  private seat() { if (this.crew || this.ship.position.distanceTo(G.player.p) > 260) return; const c: Person[] = this.crew = []; for (const [l, i] of RIDERS) void Person.make(l).then(p => { p.play('Sitting_Idle_Loop', 0); const s = SEATS[i]; p.root.position.set(s.x, PAX, s.z); p.root.rotation.y = s.yaw; this.ship.add(p.root); c.push(p); }); }
}
let it: Crossing | null = null;
/** In place of the campus extras: set up, asked for prompts and updated by the game. early() stands the terminal and the boat there before the title screen shows. */
export const edmonds = { early() { it ??= new Crossing(); }, init() { it ??= new Crossing(); it.cars(); visit.init(); }, prompts(L: Prompt[]) { it?.prompts(L); visit.prompts(L); }, update(dt: number) { it?.update(dt); visit.update(); }, light() { it?.light(); }, get it() { return it; } };
