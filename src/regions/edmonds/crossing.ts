/** The Edmonds start of PA-Vacation: the terminal, the ferry you walk or drive onto, and the sailing that ends in Port Angeles.
 *  The game's extras hand over to this in Edmonds (src/regions/campus.ts). The home boat always waits at the ramp, so nobody waits for a sailing; the boards show the
 *  real timetable, and the second boat keeps to it out on the Sound. The crossing is a short one: the boat pulls out with everyone aboard free to walk about, then the
 *  page moves on to the Port Angeles map, where the bus from the other side drops you off (src/regions/pa/arrive.ts). */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';
import { KM } from '../../world/kit';
import { CG, grp } from '../../world/world';
import { CARS, rideMesh } from '../../vehicles/models';
import { Person, type Look } from '../../npc/chars';
import type { Prompt } from '../../game/game';
import { localClock } from '../pa/transit';
import { wake } from '../pa/fleet/harbour';
import { boatGeo, boatGlass, boatSigns, boatSolids, CAR, gateGeo, GATE_SOLID, half, L2, PAX, SEATS, type Solid } from './boat';
import { BERTH, DECK, local, OUT, TURN, world } from './dock';
import { NAMES } from './names';
import { pier } from './pier';
import { rails } from './rails';
import { clock12, next, sister } from './sailing';
import { terminal } from './terminal';
import { travel } from '../travel';

/** Full speed (m/s), how fast it gets there, and how far out the crossing hands over to the next map. */
const TOP = 7.6, PULL = .24, FAR = 430;
/** Everything floats at the map's water level. */
const Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3();
/** How far out the boat is u seconds after it leaves. */
export const out = (u: number) => { const t = TOP / PULL; return u < t ? PULL * u * u / 2 : PULL * t * t / 2 + TOP * (u - t); };
const GLASS = () => new THREE.MeshStandardMaterial({ color: '#9fc6c3', roughness: .08, metalness: .1, transparent: true, opacity: .26, side: THREE.DoubleSide, depthWrite: false, emissive: '#ffd9a0', emissiveIntensity: 0 });
/** Cars waiting on the dock and parked aboard: model, colour, and where (dock s, t; or the boat's x, z). */
const QUEUE: [string, string, number, number][] = [['car8', '#ffffff', -36, 46.7], ['wagon', '#1d3a5f', -29.5, 46.7], ['pickup', '#f3f3ef', -22.5, 46.7], ['car3', '#ffffff', -36.2, 50.1], ['hatch', '#7d161b', -30.4, 50.1], ['van', '#c9cccd', -36, 53.3], ['car2', '#ffffff', -28.8, 53.3], ['sedan', '#4d545b', -22.6, 53.3]];
const ABOARD: [string, string, number, number][] = [['car4', '#ffffff', -3.2, 46], ['hatch2', '#93a4ad', -3.2, 39.5], ['car9', '#ffffff', -3.2, 33.4], ['pickup', '#23402f', 3.2, 45.6], ['car0', '#ffffff', 3.2, 39], ['boxtruck', '#f3f3ef', 0, 28], ['car2', '#ffffff', 3.2, 32.6], ['compact', '#b89526', -3.2, 27.4], ['car8', '#ffffff', -10.3, 20], ['wagon', '#857f6d', -10.3, 12], ['hatch', '#f3f3ef', 10.3, 16], ['car3', '#ffffff', 10.3, 8]];
const RIDERS: [Look, number][] = [[{ shape: 'f0', outfit: 0, hair: 4, skin: 3, hairTint: '#3a2e29', tint: '#c9e0cf', h: .97 }, 6], [{ shape: 'm0', outfit: 2, hair: 2, skin: 1, hairTint: '#8f6640', tint: '#ffe9c9', h: 1 }, 17], [{ shape: 'm0', outfit: 0, hair: 3, skin: 4, hairTint: '#3a2e29', tint: '#d8c9ff', h: 1.02 }, 44], [{ shape: 'f0', outfit: 3, hair: 1, skin: 2, hairTint: '#6b4a2e', tint: '#cfd8e0', h: .98 }, 81], [{ shape: 'm1', outfit: 1, hair: 1, skin: 0, hairTint: '#553a2a', tint: '#8f98a6', h: 1.03 }, 120]];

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
  /** Seconds since the boat left, or -1 at the dock. */ u = -1; private ship = new THREE.Group(); private dock = new THREE.Group(); private body: RAPIER.RigidBody; private at = 0; private gate: THREE.Mesh; private bar: RAPIER.Collider; private wake = wake(); private glass = GLASS(); private sis: THREE.Mesh; private board: ReturnType<typeof terminal>['board']; private tick = 0; private crew: Person[] | null = null; private going = false; private told = false; private lake: number;
  constructor() {
    const T = G.world.T, lake = this.lake = G.world.meta.lake, land = T.at(...world(90, 48)) + .03, t = terminal(land, lake), dock = this.dock, mesh = (g: THREE.BufferGeometry, m: THREE.Material = KM) => { const q = new THREE.Mesh(g, m); q.castShadow = m === KM; q.receiveShadow = true; return q; };
    dock.rotation.y = TURN; const glass = this.glass, g1 = mesh(t.glass, glass); g1.renderOrder = 3; dock.add(mesh(t.geo), g1, t.signs); this.board = t.board; G.scene.add(dock);
    collide(t.solids, p => { const [x, z] = world(p[0], p[2]); return V.set(x, p[1], z).clone(); }, TURN);
    const geo = boatGeo(), hull = mesh(geo), g2 = mesh(boatGlass(), glass); g2.renderOrder = 3; this.ship.add(hull, g2, boatSigns(NAMES.boat)); this.gate = mesh(gateGeo()); this.gate.visible = false; this.ship.add(this.gate); this.ship.rotation.y = OUT; G.scene.add(this.ship, this.wake); this.wake.visible = false; this.wake.rotation.y = OUT;
    const [x, z] = this.pos(0); this.body = G.phys.createRigidBody(G.R.RigidBodyDesc.fixed().setTranslation(x, lake, z)); collide(boatSolids(), turned, OUT, this.body); this.bar = collide([GATE_SOLID], turned, OUT, this.body); this.bar.setEnabled(false); this.ship.position.set(x, lake, z);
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
  /** A point on the map in the boat's own frame: x across, z along, y above the water. */
  aboard(p: THREE.Vector3) { const [s, t] = local(p.x, p.z), x = t - BERTH.t, z = BERTH.s - this.at - s, y = p.y - this.lake; return { x, y, z, on: Math.abs(z) < L2 && Math.abs(x) < half(z) + .1 && y > CAR - .4 && y < 24 }; }
  private map(x: number, y: number, z: number) { const [X, Z] = world(BERTH.s - this.at - z, BERTH.t + x); return V.set(X, this.lake + y, Z); }
  prompts(L: Prompt[]) {
    const P = G.player, a = this.aboard(P.p); if (!a.on || this.going) return;
    if (this.u < 0) { if (P.mode !== 'vehicle' || a.z > -58) L.push({ label: `Sail to ${NAMES.end}`, go: () => this.sail(), d: 1.2, key: P.mode === 'vehicle' ? 'ride' : undefined }); } else if (this.u > 6) L.push({ label: `Skip ahead to ${NAMES.end}`, go: () => void this.arrive(), d: 3 });
    if (P.mode === 'foot' && Math.abs(a.y - PAX) < .6) { let b = -1, d = 1.15; for (const [i, s] of SEATS.entries()) { if (RIDERS.some(r => r[1] === i)) continue; const q = Math.hypot(s.x - a.x, s.z + Math.cos(s.yaw) * .35 - a.z); if (q < d) { d = q; b = i; } } if (b >= 0) { const s = SEATS[b]; L.push({ label: 'Sit down', go: () => { const v = this.map(s.x, PAX, s.z); P.sit(v.x, v.y, v.z, OUT + s.yaw); }, d: .5 }); } }
  }
  sail() {
    if (this.u >= 0) return; const P = G.player; if (P.mode === 'vehicle' || G.veh.cur) { // a car stays aboard as part of the boat; anything smaller is put away
      const c = G.veh.cur!, a = this.aboard(c.pos), type = c.type, color = c.color, yaw = c.yaw, y = c.pos.y; G.veh.leave(true); if (c.kind === 'car') { const q = G.veh.parkedNear(c.pos.x, c.pos.z, 4); if (q) G.veh.takeParked(q); const m = rideMesh(CARS[type].b, CARS[type].paint ? color : '#ffffff'); m.position.set(a.x, y - this.lake, a.z); m.rotation.y = yaw - OUT; this.ship.add(m); const S = CARS[type]; G.phys.createCollider(G.R.ColliderDesc.cuboid(S.w / 2, S.roof / 2, S.len / 2).setTranslation(...turned([a.x, y - this.lake + S.roof / 2, a.z]).toArray()).setRotation(Q.setFromEuler(E.set(0, yaw, 0))).setCollisionGroups(grp(CG.CAR, 0xffff)), this.body); } }
    this.u = 0; this.gate.visible = true; this.bar.setEnabled(true); G.snd['smp']('horn', 1, undefined, .3, 0); G.snd['smp']('horn', .9, undefined, .37, 0); G.ui.banner(`MV ${NAMES.boat}`, `${NAMES.line} to ${NAMES.across}`); setTimeout(() => G.ui.toast('Walk around while you cross: seats and the galley are on this deck’s level, the sun deck is up the stairs at either end.', 'note', 'Welcome aboard'), 2500);
  }
  private async arrive() { if (this.going) return; this.going = true; G.player.frozen = true; await travel('pa', `Kingston, then the 123 bus to ${NAMES.end}`); }
  update(dt: number) {
    this.glass.emissiveIntensity = .9 * G.world.sky.night; const P = G.player, C = G.cam.position; const c = localClock(G.transit.clock * 1000, REGION.live?.tz ?? 'America/Los_Angeles'); if (!this.told && G.playing) { this.told = true; if (this.u < 0 && !this.aboard(P.p).on) G.ui.toast(`The ferry to ${NAMES.end} leaves from the end of this dock. Go through the waiting hall and up the walkway, or drive a car down the lanes.`, 'note', NAMES.terminal); }
    if ((this.tick -= dt) < 0) { this.tick = 5; this.board([[`MV ${NAMES.boat}`, 'Boarding now'], ...next(c.sec, c.dow, 4).map((t, i): [string, string] => [clock12(t), i % 2 ? `MV ${NAMES.sister}` : `MV ${NAMES.boat}`])]); this.seat(); }
    const s = sister(c.sec, c.dow); this.sis.visible = !!s && Math.hypot(s.x - C.x, s.z - C.z) < 3000; if (s) { this.sis.position.set(s.x, this.lake, s.z); this.sis.rotation.y = s.yaw; }
    for (const p of this.crew ?? []) p.update(dt); if (this.u < 0) return;
    // under way: the boat moves, and whoever is aboard with it
    const on = this.aboard(P.p).on, was = this.at; this.u += dt; this.at = out(this.u); const d = this.at - was, [x, z] = this.pos(this.at), [dx, dz] = [x - this.ship.position.x, z - this.ship.position.z]; this.ship.position.set(x, this.lake, z); this.body.setTranslation({ x, y: this.lake, z }, true); if (on || P.mode === 'sit') { P.shift(dx, dz); if (G.veh.cur) { G.veh.cur.pos.x += dx; G.veh.cur.pos.z += dz; G.veh.cur.group.position.x += dx; G.veh.cur.group.position.z += dz; } }
    const v = d / Math.max(dt, 1e-4), [wx, wz] = this.pos(this.at - L2 + 6); this.wake.visible = v > .5; this.wake.position.set(wx, this.lake + .07, wz); (this.wake.material as THREE.ShaderMaterial).uniforms.k.value = Math.min(1, v / 6);
    if (this.at > FAR && !this.going) { if (this.aboard(P.p).on || P.mode === 'sit') void this.arrive(); else if (this.at > FAR + 500) this.home(); }
  }
  /** It left with nobody aboard (you jumped off): the boat is back at the ramp. */
  private home() { this.u = -1; this.at = 0; const [x, z] = this.pos(0); this.ship.position.set(x, this.lake, z); this.body.setTranslation({ x, y: this.lake, z }, true); this.gate.visible = false; this.bar.setEnabled(false); this.wake.visible = false; }
  /** A few passengers in the seats, once someone is near. */
  private seat() { if (this.crew || this.ship.position.distanceTo(G.player.p) > 260) return; const c: Person[] = this.crew = []; for (const [l, i] of RIDERS) void Person.make(l).then(p => { p.play('Sitting_Idle_Loop', 0); const s = SEATS[i]; p.root.position.set(s.x, PAX, s.z); p.root.rotation.y = s.yaw; this.ship.add(p.root); c.push(p); }); }
}
let it: Crossing | null = null;
/** In place of the campus extras: set up, asked for prompts and updated by the game. early() stands the terminal and the boat there before the title screen shows. */
export const edmonds = { early() { it ??= new Crossing(); }, init() { it ??= new Crossing(); it.cars(); }, prompts(L: Prompt[]) { it?.prompts(L); }, update(dt: number) { it?.update(dt); }, get it() { return it; } };
