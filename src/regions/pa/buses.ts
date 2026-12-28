/** Clam Transit on the map: the buses of transit.ts drawn where the real timetable puts them, and a sign with a departures board at every stop.
 *  vehicles/transit.ts starts this in a region with a timetable (Region.timetable) and hands it the shared clock (the server's when online),
 *  so every player sees the same bus at the same place. Getting on and riding is rider.ts. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';
import { CG, grp } from '../../world/world';
import { busMaker, LEN, WID, type BusView } from '../../vehicles/busmodel';
import { Riding } from './rider';
import { along } from './decks';
import { busesAt, departures, LANE, LIVERY, loadTransit, pointAt, queue, rightOf, stopName, touches, type Bus, type Drawn, type TransitData } from './transit';

/** Buses are drawn within SHOW metres of the player, at most POOL at once; boards are drawn and kept up to date within BOARD metres. */
const SHOW = 450, POOL = 8, BOARD = 60, F = "'Figtree Variable',system-ui,sans-serif";

interface Seat { v: BusView; /** Where the timetable has it now. */ bus?: Bus; body: RAPIER.RigidBody; key: string; s: number; roll: number; open: number; /** Bay offset as drawn: eases to the bus's own, so leaving a bay is a pull-out, not a jump. */ off: number }
interface Stop { /** Buses only end here: no route leaves from it. */ end: boolean; i: number; x: number; z: number; yaw: number; g: THREE.Group | null; draw?: (L: ReturnType<typeof departures>) => void; shown: string }

export class RealBuses {
  private make = busMaker(); /** Where each bus was drawn last frame (queue() keeps buses that were held back behind the bus ahead). */ private last: Drawn = new Map(); private seats: Seat[] = []; private stops: Stop[] = []; private tick = 0;
  /** People on board, the player too. */ readonly riding: Riding;
  constructor(private d: TransitData) {
    this.riding = new Riding(d, () => this.seats, i => this.stops[i].yaw);
    // each stop faces the street its buses take: the nearest point of any path through it
    this.stops = d.stops.map(([, , x, z], i) => { let yaw = 0, best = 1e9; for (const r of d.routes) for (const p of r.pats) for (const [k, s] of p.stops) if (k === i) for (const ds of [-8, 0, 8]) { const q = pointAt(p, s + ds); if (q) { const dd = Math.hypot(q.x - x, q.z - z); if (dd < best && dd > .5) { best = dd; yaw = Math.atan2(q.x - x, q.z - z); } } } return { end: !d.routes.some(r => r.pats.some(p => p.stops.some(([k], j) => k === i && j < p.stops.length - 1))), i, x, z, yaw, g: null, shown: '-' /* not drawn yet: an empty list draws too */ }; });
  }
  update(dt: number, ms: number) {
    const P = G.player.p, now = busesAt(this.d, ms), on = this.riding.on?.key, mine = on && now.find(b => b.key === on), all = queue(now, undefined, undefined, this.last, dt).map(b => ({ b, far: Math.hypot(b.x - P.x, b.z - P.z) })).filter(o => o.far < SHOW).sort((a, b) => a.far - b.far).slice(0, POOL), keep = new Set(all.map(o => o.b.key)); if (mine) keep.add(mine.key); // the player's own bus stays, even in a frame where queue() has no room for it
    for (const s of this.seats) if (s.key && !keep.has(s.key)) { s.key = ''; s.bus = undefined; s.v.g.visible = false; s.body.setEnabled(false); }
    for (const { b, far } of all) { const s = this.seats.find(q => q.key === b.key) ?? (this.room(b) ? this.free(b) : null); if (s) this.place(s, b, far, dt); }
    this.riding.update(dt);
    if ((this.tick -= dt) < 0) { this.tick = 2; this.boards(ms); }
  }
  /** The buses that are drawn, for their sound: where they are and whether the doors are open. */ get near() { return this.seats.filter(s => s.key).map(s => ({ key: s.key, x: s.v.g.position.x, z: s.v.g.position.z, open: s.open > .5 })); }
  /** A bus that comes into view waits until no drawn bus is where it would be: one still easing out of a bay is drawn a little off where queue() has it. */
  private room(b: Bus) { return !this.seats.some(q => q.key && touches(b.x, b.z, { x: q.v.g.position.x, z: q.v.g.position.z, yaw: q.v.g.rotation.y })); }
  /** A bus model not in use, made the first time one is needed. */
  private free(b: Bus) {
    let s = this.seats.find(q => !q.key); if (!s && this.seats.length < POOL) { const v = this.make(), body = G.phys.createRigidBody(G.R.RigidBodyDesc.kinematicPositionBased()); G.phys.createCollider(G.R.ColliderDesc.cuboid(WID / 2, 1.4, LEN / 2).setTranslation(0, 1.6, 0).setCollisionGroups(grp(CG.CAR, CG.CHAR)), body); G.scene.add(v.g); this.seats.push(s = { v, body, key: '', s: 0, roll: 0, open: 0, off: 0 }); }
    if (!s) return null; s.key = b.key; s.off = b.off ?? 0; s.s = b.s; s.open = b.at >= 0 ? 1 : 0; s.v.sign(b.sign); s.v.g.visible = true; s.body.setEnabled(true); return s;
  }
  private place(s: Seat, b: Bus, far: number, dt: number) {
    const at0 = b.s, v = s.v, c = pointAt(b.pat, at0) ?? b /* the path itself: b.x, b.z are already moved into the lane */, f = pointAt(b.pat, at0 + LEN * .4) ?? c, k = pointAt(b.pat, at0 - LEN * .4) ?? c, yaw = Math.hypot(f.x - k.x, f.z - k.z) > 1 ? Math.atan2(f.x - k.x, f.z - k.z) : b.yaw, yf = along(f.x, f.z, yaw), yk = along(k.x, k.z, yaw); s.bus = b;
    const want = b.off ?? 0; s.off += THREE.MathUtils.clamp(want - s.off, -1.2 * dt, 1.2 * dt); const at = rightOf((f.x + k.x) / 2, (f.z + k.z) / 2, yaw, LANE + s.off); v.g.position.set(at.x, (yf + yk) / 2, at.z); v.g.rotation.set(-Math.atan2(yf - yk, LEN * .8), yaw, 0, 'YXZ'); s.body.setNextKinematicTranslation(v.g.position); s.body.setNextKinematicRotation(new THREE.Quaternion().setFromEuler(v.g.rotation));
    const moved = at0 - s.s; s.s = at0; if (Math.abs(moved) < 20) s.roll += moved / .48; if (far > 150) return; v.inside.visible = far < 110;
    s.open = THREE.MathUtils.clamp(s.open + (b.at >= 0 && b.leaves > 2 ? dt : -dt) / 1.1, 0, 1); v.doors(s.open); for (const w of v.wheels) w.rotation.x = s.roll * (w.parent!.userData.flip as number);
    const name = (i: number) => stopName(this.d.stops[i]?.[1] ?? '').replace(/^Port Angeles /, ''); v.next.text(b.at >= 0 ? name(b.at) : b.next >= 0 ? `Next: ${name(b.next)}` : b.sign);
  }
  /** Signs near the player: made when first seen, their boards redrawn with the next departures. */
  private boards(ms: number) {
    const P = G.player.p; for (const q of this.stops) { if (Math.hypot(q.x - P.x, q.z - P.z) > BOARD) continue; if (!q.g) this.sign(q); const L = departures(this.d, q.i, ms), key = L.map(d => `${d.sign}|${Math.round(d.in / 60)}`).join(); if (key !== q.shown) { q.shown = key; q.draw!(L); } }
  }
  /** A pole with the Clam Transit flag and a lit board, by the kerb, facing the street. */
  private sign(q: Stop) {
    const g = new THREE.Group(), name = stopName(this.d.stops[q.i][1]), pole = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 3, 8), new THREE.MeshStandardMaterial({ color: '#9aa0a8', metalness: .6, roughness: .4 })); pole.position.y = 1.5; g.add(pole);
    const face = (w: number, h: number, px: number) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: '#fff', emissiveMap: t, emissiveIntensity: .35 })); /* one-sided: the back is a plain panel, so nothing reads mirrored from behind */ return { c, t, m }; };
    const flag = face(.5, .6, 256), x = flag.c.getContext('2d')!, w = flag.c.width, h = flag.c.height; x.fillStyle = LIVERY.navy; x.fillRect(0, 0, w, h); x.fillStyle = LIVERY.stripe; x.fillRect(0, h * .38, w, h * .08); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${h * .16}px ${F}`; x.fillText('BUS', w / 2, h * .2); x.font = `700 ${h * .09}px ${F}`; x.fillText(LIVERY.name, w / 2, h * .58, w * .9); x.font = `500 ${h * .07}px ${F}`; x.fillText(name.replace(/^Port Angeles /, ''), w / 2, h * .76, w * .92); flag.t.needsUpdate = true; flag.m.position.set(.281, 2.65, 0); flag.m.rotation.y = Math.PI / 2; g.add(flag.m); /* the same flag on its other face, so it reads right from both ways along the street */ const flip = flag.m.clone(); flip.position.x = .259; flip.rotation.y = -Math.PI / 2; g.add(flip);
    const plate = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: .6 }), fp = new THREE.Mesh(new THREE.BoxGeometry(.018, .6, .5), plate); fp.position.set(.27, 2.65, 0); g.add(fp);
    const board = face(.6, .5, 384); board.m.position.set(0, 1.55, .06); g.add(board.m); const back = new THREE.Mesh(new THREE.BoxGeometry(.64, .54, .03), plate); back.position.set(0, 1.55, .04); g.add(back);
    q.draw = L => { const x = board.c.getContext('2d')!, w = board.c.width, h = board.c.height; x.fillStyle = '#0b1530'; x.fillRect(0, 0, w, h); x.fillStyle = LIVERY.navy; x.fillRect(0, 0, w, h * .2); x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = `700 ${h * .09}px ${F}`; x.fillText(name, w * .04, h * .1, w * .92);
      if (!L.length) { x.fillStyle = '#c9d2e3'; x.font = `500 ${h * .08}px ${F}`; x.fillText(q.end ? 'Drop-off only' : 'No more buses today', w * .04, h * .32, w * .92); if (q.end) x.fillText('Buses leave from the next bay', w * .04, h * .48, w * .92); }
      L.forEach((d, i) => { const y = h * (.32 + i * .19), m = Math.floor(d.in / 60); x.textAlign = 'left'; x.fillStyle = LIVERY.sign; x.font = `700 ${h * .085}px ${F}`; x.fillText(d.sign, w * .04, y, w * .66); x.textAlign = 'right'; x.fillText(m < 1 ? 'now' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60}`, w * .96, y, w * .26); });
      board.t.needsUpdate = true; };
    g.position.set(q.x, G.world.T.at(q.x, q.z), q.z); g.rotation.y = q.yaw; G.scene.add(g); q.g = g;
  }
}

/** Loads the region's timetable and starts its buses. */
export async function realBuses() { return new RealBuses(await loadTransit(REGION.data)); }
