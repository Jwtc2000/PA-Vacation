/** Port Angeles harbour's boats: the ferry to Victoria on its real timetable, the marina with its floating docks, and the big ships at the port.
 *  Only in Port Angeles, and nothing here is built until someone comes within sight of the water. main.ts calls update() once a frame.
 *  The boats are scenery with solid hulls and docks you can walk on. The ones to steer are in boats/. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { Kit, KM } from '../../../world/kit';
import { U } from '../../../world/materials';
import { hash, inPoly } from '../../../world/types';
import { CG, grp } from '../../../world/world';
import { localClock } from '../transit';
import { cityPier } from './citypier';
import DECKS from './decks.json';
import { GANGWAYS, layout, piles, PIERS, SHEDS, SHIPS, type Slip } from './berths';
import { KINDS, logShip, tanker, tug, type Kind } from './boats';
import { ferry, FERRY } from './ferry';
import { pole, quad } from './hull';
import { timberMat } from './planks';
import { BERTH, shipAt } from './sailing';
import { TOWER, tower, towerSolids } from './tower';
import { TERMINAL } from '../works/yardplan';
import { Works } from '../works/works';

/** The floats' deck above the water; boats closer than NEAR are drawn in full and rock, out to FAR as plain shapes; colliders exist within SOLID. */
const DECK = .5, NEAR = 160, FAR = 1500, SOLID = 260;
const WHITE = new THREE.Color('#fff'), TINT = ['#ffffff', '#f4efe2', '#e9eef2', '#ffffff', '#efe9dd'].map(c => new THREE.Color(c));

/** Floating docks, piles, gangways and boathouses, as one mesh. */
function docks(floats: ReturnType<typeof layout>['floats'], shore: (x: number, z: number) => number) {
  const k = new Kit();
  for (const f of floats) { const dx = f.b[0] - f.a[0], dz = f.b[1] - f.a[1], l = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), x = (f.a[0] + f.b[0]) / 2, z = (f.a[1] + f.b[1]) / 2, main = f.w > 1.5; k.box(f.w, .16, l + (main ? .8 : 0), { p: [x, DECK - .08 - (main ? 0 : .03), z], r: [0, yaw, 0], c: main ? '#7f7a71' : '#7a756c', g: .95 }); k.box(f.w - .12, .55, l, { p: [x, DECK - .4, z], r: [0, yaw, 0], c: '#4d4a45', g: .95 });
    if (main) for (let u = .6; u < l; u += 1.2) { const X = f.a[0] + dx / l * u, Z = f.a[1] + dz / l * u, c = Math.cos(yaw) * f.w / 2, q = Math.sin(yaw) * f.w / 2, e = dx / l * .02, g = dz / l * .02, y = DECK + .004; quad(k, [X + c - e, y, Z - q - g], [X - c - e, y, Z + q - g], [X - c + e, y, Z + q + g], [X + c + e, y, Z - q + g], { c: '#4a443c', g: 1 }); } // gaps between the deck boards
    if (main) for (let u = 6; u < l; u += 12) { const X = f.a[0] + dx / l * u, Z = f.a[1] + dz / l * u; k.box(.22, .95, .22, { p: [X, DECK + .47, Z], r: [0, yaw, 0], c: '#e6e7e2' }); k.box(.24, .12, .24, { p: [X, DECK + .9, Z], r: [0, yaw, 0], c: '#ffd9a0', e: 5 }); } }
  for (const [x, z] of piles(floats)) { k.cyl(.19, .19, 6.4, { p: [x, 1.4, z], c: '#5a4636', g: .95 }, 8); k.cyl(.02, .23, .3, { p: [x, 4.7, z], c: '#e8e9e4' }, 8); }
  for (const [a, b] of GANGWAYS) { const y0 = Math.max(shore(a[0], a[1]), DECK + .2), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), X = -dz / l * .75, Z = dx / l * .75, T = (s: number, u: number, h: number): [number, number, number] => [a[0] + dx * u + X * s, y0 + (DECK + .04 - y0) * u + h, a[1] + dz * u + Z * s]; quad(k, T(1, 0, 0), T(1, 1, 0), T(-1, 1, 0), T(-1, 0, 0), { c: '#a9afb1', g: .5, m: .4 }); quad(k, T(1, 0, -.12), T(-1, 0, -.12), T(-1, 1, -.12), T(1, 1, -.12), { c: '#70767a' }); for (const s of [1, -1]) { pole(k, T(s, 0, 1.05), T(s, 1, 1.05), .035, { c: '#c2c8ca', m: .5, g: .4 }); for (let i = 0; i <= 8; i++) { pole(k, T(s, i / 8, 0), T(s, i / 8, 1.05), .025, { c: '#c2c8ca', m: .5, g: .4 }, 4); if (i < 8) pole(k, T(s, i / 8, i % 2 ? 1.05 : 0), T(s, (i + 1) / 8, i % 2 ? 0 : 1.05), .02, { c: '#c2c8ca', m: .5, g: .4 }, 4); } } }
  for (const [i, S] of SHEDS.entries()) { const { x, z } = S, E = new THREE.Euler(0, S.yaw, 0), c = ['#c9cfcd', '#9fb0b8', '#c4b594', '#d5d5cf', '#8fa394', '#b9a58e'][(hash(i, 4) * 6) | 0], at = (px: number, py: number, pz: number): [number, number, number] => { const v = new THREE.Vector3(px, 0, pz).applyEuler(E); return [x + v.x, py, z + v.z]; }, w = S.w / 2 - .1, l = S.l / 2, r = '#d3d6d6';
    for (const s of [1, -1]) { k.box(.12, S.h - .3, S.l, { p: at(s * w, S.h / 2 + .15, 0), r: [0, S.yaw, 0], c }); k.box(1, .5, S.l, { p: at(s * (w - .5), .25, 0), r: [0, S.yaw, 0], c: '#6b655c' }); } k.box(w * 2, S.h - .3, .12, { p: at(0, S.h / 2 + .15, -l), r: [0, S.yaw, 0], c }); k.box(w * 2, .8, .12, { p: at(0, S.h - .4, l), r: [0, S.yaw, 0], c });
    const T = S.h + 1.1, e = w + .3, L = l + .3; quad(k, at(e, S.h - .1, -L), at(0, T, -L), at(0, T, L), at(e, S.h - .1, L), { c: r, g: .5, m: .3 }); quad(k, at(-e, S.h - .1, L), at(0, T, L), at(0, T, -L), at(-e, S.h - .1, -L), { c: r, g: .5, m: .3 }); for (const s of [1, -1]) { const q = s * (l + .02), A = at(-w, S.h - .1, q), B = at(w, S.h - .1, q), C = at(0, T, q); s > 0 ? quad(k, A, B, C, C, { c }) : quad(k, B, A, C, C, { c }); } }
  return k.geo();
}
/** Railings belong on the piers people stroll on and the Coast Guard's; the log and barge wharves west of the terminals have only a low timber edge. */
const people = (o: [number, number][]) => o[0][0] > -700;
/** The deck of a pier on its outline, its top at 0. */
const deck = (o: [number, number][]) => new THREE.ExtrudeGeometry(new THREE.Shape(o.map(q => new THREE.Vector2(...q))), { depth: .7, bevelEnabled: false }).rotateX(Math.PI / 2);
/** Where a pier has an edge to fall off: not where it runs into the shore, nor where another deck carries on. In runs of about 5 m. */
function edges(o: [number, number][], top: number, ground: (x: number, z: number) => number) {
  const r: { x: number; z: number; mx: number; mz: number; l: number; yaw: number }[] = []; for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 5)); for (let j = 0; j < n; j++) {
    const mx = a[0] + dx * (j + .5) / n, mz = a[1] + dz * (j + .5) / n; if (ground(mx, mz) > top - .5) continue; const on = (s: number) => DECKS.filter(q => inPoly(mx + dz / l * s, mz - dx / l * s, q.p)).length; if (on(.6) && on(-.6)) continue; r.push({ x: a[0] + dx * j / n, z: a[1] + dz * j / n, mx, mz, l: l / n, yaw: Math.atan2(dx, dz) }); } } return r;
}
/** A deck on piles: the heavy timber and concrete kind the log ship ties up to. Nothing stands on an edge that runs into the shore; ground says how high that is. rail: for people, not ships. */
function pier(o: [number, number][], top: number, ground: (x: number, z: number) => number, rail: boolean) {
  const k = new Kit(); k.add(deck(o), { p: [0, top, 0], c: '#8b867c', g: .95 });
  for (const { x, z, mx, mz, l, yaw } of edges(o, top, ground)) { k.cyl(.24, .24, top + 6, { p: [x, top / 2 - 3.6, z], c: '#463729', g: .95 }, 7); k.box(.35, .35, l, { p: [mx, top + .17, mz], r: [0, yaw, 0], c: '#5b4a38', g: .95 }); if (rail) { k.box(.1, 1.1, .1, { p: [x, top + .6, z], c: '#4c5458', g: .6 }); for (const h of [.72, 1.12]) k.box(.07, .07, l, { p: [mx, top + h, mz], r: [0, yaw, 0], c: '#4c5458', g: .6 }); } }
  return k.geo();
}
/** The ramp the cars drive aboard by, the towers that lift it and the timber dolphins that catch the stern. In the ferry's own frame, its middle at the berth. */
function slip(land: number) {
  const k = new Kit(), z0 = -52.4, z1 = -71, y1 = Math.max(land, 1.2) + .05, y0 = 3.75; quad(k, [4.4, y0, z0], [-4.4, y0, z0], [-4.4, y1, z1], [4.4, y1, z1], { c: '#777d7c', g: .8 }); for (const s of [1, -1]) { quad(k, [s * 4.4, y0 - .9, z0], [s * 4.4, y0 + .5, z0], [s * 4.4, y1 + .5, z1], [s * 4.4, y1 - .9, z1], { c: '#69706f' }); quad(k, [s * 4.42, y0 - .9, z0], [s * 4.42, y1 - .9, z1], [s * 4.42, y1 + .5, z1], [s * 4.42, y0 + .5, z0], { c: '#69706f' });
    for (const z of [-54.5, -57]) k.cyl(.45, .45, 15, { p: [s * 6.4, 4, z], c: '#8b9190' }, 10); k.box(1, 1, 4, { p: [s * 6.4, 11.4, -55.7], c: '#7c8281' }); for (let i = 0; i < 9; i++) { const a = i * 2.4; k.cyl(.32, .36, 12, { p: [s * (10.6 + Math.cos(a) * (1.2 + i % 3 * .3)), 2.2 + (i % 4) * .3, -55.2 + Math.sin(a) * 1.6], r: [Math.sin(a) * .05, 0, -Math.cos(a) * .05], c: i % 2 ? '#3c2f25' : '#4a3a2d', g: .95 }, 8); } }
  k.box(14.8, 1, 1.2, { p: [0, 11.6, -55.7], c: '#7c8281' }); return { g: k.geo(), slope: Math.atan2(y0 - y1, z0 - z1), y: (y0 + y1) / 2, z: (z0 + z1) / 2, l: Math.hypot(z0 - z1, y0 - y1) };
}
/** The white water a moving ship leaves: behind the stern and out along both sides. */
export function wake() {
  const L = 210, g = new THREE.PlaneGeometry(1, L, 1, 24).rotateX(-Math.PI / 2).translate(0, 0, -L / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) * (18 + 34 * -P.getZ(i) / L));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: U.uTime, night: U.uNight, k: { value: 0 } }, vertexShader: 'varying vec2 v;\n#include <fog_pars_vertex>\nvoid main(){v=vec2(uv.x*2.-1.,-position.z);vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `varying vec2 v;uniform float t,night,k;\n#include <fog_pars_fragment>\nfloat h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float d=v.y/210.,a=abs(v.x),q=n(vec2(v.x*9.,v.y*.35-t*1.6))*.6+n(vec2(v.x*21.,v.y*.9-t*2.4))*.4;float mid=(1.-smoothstep(.18,.62,a))*(1.-d),edge=smoothstep(.55,.85,a)*(1.-smoothstep(.85,1.,a))*.8*(1.-d);float f=smoothstep(.32,.75,q+mid*.35)*(mid+edge)*k;gl_FragColor=vec4(vec3(.82,.88,.9)*(1.-night*.85),f*.8);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 2; return o;
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
export class Harbour {
  private g = new THREE.Group(); private ship = ferry(); private wake = wake(); private body: RAPIER.RigidBody; private near = new Map<Kind, THREE.InstancedMesh>(); private far = new Map<Kind, THREE.InstancedMesh>(); private boats: Slip[]; private floats: ReturnType<typeof layout>['floats'];
  private cols: { x: number; z: number; r: number; make: () => RAPIER.ColliderDesc; c?: RAPIER.Collider }[] = []; private md = 0; private at = new THREE.Vector3(); private lists = new Map<Kind, Slip[]>(); private lake: number; private works: Works; private small: THREE.Mesh;
  constructor() {
    const y = this.lake = G.world.meta.lake, R = G.R, T = G.world.T, L = layout(); this.boats = L.boats; this.floats = L.floats; this.g.position.y = y; G.scene.add(this.g);
    const add = (geo: THREE.BufferGeometry, x = 0, z = 0, yaw = 0) => { const m = new THREE.Mesh(geo, KM); m.position.set(x, 0, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; this.g.add(m); return m; };
    add(docks(this.floats, (x, z) => T.at(x, z) - y)); const top = Math.min(4, Math.max(2.2, T.at(-1040, -688) - y)); const all: { o: [number, number][]; top: number; city?: boolean }[] = [...PIERS.map(o => ({ o, top })), ...DECKS.map(q => ({ o: Array.from({ length: q.p.length / 2 }, (_, i): [number, number] => [q.p[i * 2], q.p[i * 2 + 1]]), top: q.top - y, city: 'city' in q })), { o: TERMINAL.p, top: TERMINAL.top - y }]; for (const q of all) if (!q.city) add(pier(q.o, q.top, (x, z) => T.at(x, z) - y, people(q.o))); const ty = TOWER.top - y, tw = Math.atan2(-TOWER.uz, TOWER.ux); const tm = tower(); add(tm.steel, TOWER.x, TOWER.z, tw).position.y = ty; const wood = (g: THREE.BufferGeometry, x = 0, h = -y, z = 0, yaw = 0) => { const m = add(g, x, z, yaw); m.material = timberMat(); m.position.y = h; return m; }; wood(tm.wood, TOWER.x, ty, TOWER.z, tw);
    const cp = cityPier((x, z) => T.at(x, z)); add(cp.far).position.y = -y; this.small = add(cp.near); this.small.position.y = -y; this.small.castShadow = false; wood(cp.wood); wood(cp.soffit).castShadow = false;
    add(logShip(), SHIPS.log.x, SHIPS.log.z, SHIPS.log.yaw); add(tug(), SHIPS.tug.x, SHIPS.tug.z, SHIPS.tug.yaw); add(tanker(), SHIPS.tanker.x, SHIPS.tanker.z, SHIPS.tanker.yaw).castShadow = false;
    const fx = Math.sin(BERTH.yaw), fz = Math.cos(BERTH.yaw), sl = slip(T.at(BERTH.x - fx * 72, BERTH.z - fz * 72) - y); add(sl.g, BERTH.x, BERTH.z, BERTH.yaw); this.g.add(this.ship, this.wake);
    for (const k of Object.keys(KINDS) as Kind[]) { const n = this.boats.filter(b => b.kind === k).length; if (!n) continue; for (const [m, map, sh] of [[KINDS[k].make(), this.near, true], [KINDS[k].far(), this.far, false]] as const) { const i = new THREE.InstancedMesh(m.geo(), KM, n); i.count = 0; i.visible = false; i.frustumCulled = false; i.castShadow = sh; i.receiveShadow = true; i.setColorAt(0, WHITE); this.g.add(i); map.set(k, i); } this.lists.set(k, []); }
    // what a player bumps into and walks on, made only near them
    const box = (x: number, h: number, z: number, hx: number, hy: number, hz: number, yaw: number, pitch = 0, roll = 0) => { this.cols.push({ x, z, r: Math.max(hx, hz), make: () => R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y + h, z).setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'))).setCollisionGroups(grp(CG.BUILD, 0xffff)).setFriction(.9) }); };
    for (const f of this.floats) { const dx = f.b[0] - f.a[0], dz = f.b[1] - f.a[1]; box((f.a[0] + f.b[0]) / 2, DECK - .5, (f.a[1] + f.b[1]) / 2, f.w / 2, .5, Math.hypot(dx, dz) / 2 + (f.w > 1.5 ? .4 : 0), Math.atan2(dx, dz)); }
    for (const [a, b] of GANGWAYS) { const y0 = Math.max(T.at(a[0], a[1]) - y, DECK + .2), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); box((a[0] + b[0]) / 2, (y0 + DECK) / 2 - .1, (a[1] + b[1]) / 2, .75, .12, Math.hypot(l, y0 - DECK) / 2 + .3, Math.atan2(dx, dz), Math.atan2(y0 - DECK, l)); }
    for (const b of this.boats) { const K = KINDS[b.kind]; box(b.x, .6, b.z, K.B * .42, .75, K.L * .44, b.yaw); } for (const S of SHEDS) box(S.x, S.h / 2, S.z, S.w / 2, S.h / 2, S.l / 2, S.yaw);
    box(SHIPS.log.x, 5, SHIPS.log.z, 13.6, 9, 82, SHIPS.log.yaw); box(SHIPS.tug.x, 1.5, SHIPS.tug.z, 4.4, 2.4, 13, SHIPS.tug.yaw); box(SHIPS.tanker.x, 6, SHIPS.tanker.z, 20, 10, 112, SHIPS.tanker.yaw); box(BERTH.x + fx * sl.z, sl.y - .2, BERTH.z + fz * sl.z, 4.4, .2, sl.l / 2, BERTH.yaw, -sl.slope);
    for (const { o, top } of all.filter(q => people(q.o) && !q.city)) for (const e of edges(o, top, (x, z) => T.at(x, z) - y)) box(e.mx, top + .6, e.mz, .06, .6, e.l / 2, e.yaw); // a railing holds you
    for (const b of towerSolids()) box(TOWER.x + TOWER.ux * b.u - TOWER.uz * b.v, ty + b.h, TOWER.z + TOWER.uz * b.u + TOWER.ux * b.v, b.hu, b.hh, b.hv, tw, 0, b.tilt);
    for (const { o, top } of all) { const X = o.map(q => q[0]), Z = o.map(q => q[1]), x = (Math.min(...X) + Math.max(...X)) / 2, z = (Math.min(...Z) + Math.max(...Z)) / 2, g = deck(o).translate(0, y + top, 0), v = new Float32Array(g.attributes.position.array), i = Uint32Array.from({ length: v.length / 3 }, (_, j) => j); this.cols.push({ x, z, r: Math.hypot(Math.max(...X) - x, Math.max(...Z) - z), make: () => R.ColliderDesc.trimesh(v, i).setCollisionGroups(grp(CG.BUILD, 0xffff)).setFriction(.9) }); }
    this.works = new Works((x, z) => T.at(x, z), y); this.g.add(this.works.g); for (const s of this.works.solids) box(s.x, s.y - y, s.z, s.hx, s.hy, s.hz, s.yaw, s.pitch); for (const s of cp.solids) box(s.x, s.y - y, s.z, s.hx, s.hy, s.hz, s.yaw, s.pitch);
    this.body = G.phys.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()); for (const [hx, hy, hz, h, z] of [[9.6, 5, 40, 4.6, -11], [6, 5, 9, 4.8, 37], [8, 2, 25, 11.4, -6], [7.4, 4, 8, 13.5, 20]]) G.phys.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(0, h, z).setCollisionGroups(grp(CG.BUILD, 0xffff)), this.body);
  }
  update(dt: number) {
    const c = G.cam.position, p = G.player.p; if (--this.md < 0 || Math.hypot(p.x - this.at.x, p.z - this.at.z) > 60) { this.md = 20; this.at.copy(p); /* at once after a teleport, or the player drops through the dock */ this.sort(c, p); }
    // near boats ride the swell
    for (const [k, l] of this.lists) { const m = this.near.get(k)!; for (let i = 0; i < l.length; i++) { const b = l[i], a = b.tint * 40 + b.x, w = KINDS[k].L > 12 ? .6 : 1; E.set(Math.sin(G.t * .9 + a) * .008 * w, b.yaw, Math.sin(G.t * 1.15 + a * 1.7) * .018 * w); m.setMatrixAt(i, M.compose(P.set(b.x, Math.sin(G.t * .8 + a) * .035, b.z), Q.setFromEuler(E), S1)); } if (l.length) m.instanceMatrix.needsUpdate = true; }
    const t = localClock(G.transit.clock * 1000, REGION.live?.tz ?? 'America/Los_Angeles'), s = shipAt(t.sec, +t.ymd.slice(4)); this.ship.visible = !!s; this.body.setEnabled(!!s); const u = (this.wake.material as THREE.ShaderMaterial).uniforms.k; this.wake.visible = !!s && s.v > .4; if (!s) return;
    this.ship.position.set(s.x, s.docked ? 0 : Math.sin(G.t * .5) * .08, s.z); this.ship.rotation.set(0, s.yaw, s.docked ? 0 : Math.sin(G.t * .4) * .006, 'YXZ'); this.body.setNextKinematicTranslation({ x: s.x, y: this.lake, z: s.z }); this.body.setNextKinematicRotation(Q.setFromEuler(E.set(0, s.yaw, 0)));
    if (this.wake.visible) { u.value = Math.min(1, s.v / 6); const b = FERRY.L / 2 - 6; this.wake.position.set(s.x - Math.sin(s.yaw) * b, .07, s.z - Math.cos(s.yaw) * b); this.wake.rotation.y = s.yaw; } void dt;
  }
  /** Three times a second: which boats are drawn how, and which colliders exist. */
  private sort(c: THREE.Vector3, p: THREE.Vector3) {
    this.works.sort(c.x, c.z); this.small.visible = Math.hypot(c.x - 210, c.z + 275) < 330;
    for (const [k, l] of this.lists) { l.length = 0; const n = this.near.get(k)!, f = this.far.get(k)!; let j = 0; for (const b of this.boats) { if (b.kind !== k) continue; const d = Math.hypot(b.x - c.x, b.z - c.z); if (d < NEAR) { n.setColorAt(l.length, TINT[(b.tint * TINT.length) | 0]); l.push(b); } else if (d < FAR) { f.setColorAt(j, WHITE); f.setMatrixAt(j++, M.compose(P.set(b.x, 0, b.z), Q.setFromEuler(E.set(0, b.yaw, 0)), S1)); } } n.count = l.length; n.visible = l.length > 0; f.count = j; f.visible = j > 0; f.instanceMatrix.needsUpdate = true; if (n.instanceColor) n.instanceColor.needsUpdate = true; if (f.instanceColor) f.instanceColor.needsUpdate = true; }
    for (const q of this.cols) { const d = Math.hypot(q.x - p.x, q.z - p.z) - q.r; if (d < SOLID && !q.c) q.c = G.phys.createCollider(q.make()); else if (d > SOLID + 60 && q.c) { G.phys.removeCollider(q.c, false); q.c = undefined; } }
  }
}
let it: Harbour | null = null;
/** Off the water nothing is built: the harbour appears the first time the player is within 2.5 km of the ferry berth, the marina or the Coast Guard's piers, which in town is at once. */
export const harbour = { update(dt: number) { if (REGION.id !== 'pa') return; if (!it) { const p = G.player.p; if (Math.hypot(p.x - BERTH.x, p.z - BERTH.z) > 2500 && Math.hypot(p.x + 1650, p.z + 830) > 2500 && Math.hypot(p.x - 1285, p.z + 2360) > 2500) return; it = new Harbour(); } it.update(dt); }, get on() { return it; } };
