/** What a paintball player carries: a marker with its hopper and air tank, and a mask. Both are set on the person every frame, after the animation, and the arms are bent to hold the marker. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Person } from '../../../npc/chars';
import { limb } from '../../../npc/pose';

const INK = '#0b2530', SNOW = '#eef3ef';
/** How far the eyes are over the head's joint, in metres. */
export const EYES = .04;
const mat = (c: string, rough = .5, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
/** A marker pointing along +z, grip at the origin. c: the team's colour. */
function marker(c: string) {
  const g = new THREE.Group(), add = (m: THREE.Mesh, x: number, y: number, z: number) => { m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  add(new THREE.Mesh(new THREE.BoxGeometry(.045, .07, .26), mat(c, .4, .3)), 0, .055, .08); add(new THREE.Mesh(new THREE.CylinderGeometry(.011, .013, .34, 10), mat(INK, .3, .6)), 0, .065, .37).rotation.x = Math.PI / 2;
  add(new THREE.Mesh(new THREE.BoxGeometry(.035, .1, .04), mat(INK, .8)), 0, -.03, .02).rotation.x = -.25; add(new THREE.Mesh(new THREE.BoxGeometry(.03, .08, .035), mat(INK, .8)), 0, -.02, .17);
  const hop = add(new THREE.Mesh(new THREE.SphereGeometry(.075, 14, 10), mat(INK, .35)), 0, .17, .06); hop.scale.set(.8, .75, 1.35); add(new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .05, 8), mat(INK, .5)), 0, .105, .08);
  add(new THREE.Mesh(new THREE.CapsuleGeometry(.036, .17, 4, 10), mat(SNOW, .3, .2)), 0, -.035, -.13).rotation.x = Math.PI / 2 - .25; return g;
}
/** A paintball mask: a wide lens in a frame, a guard over the mouth and chin, a short peak and a strap. Looks along +z, with the eyes at the origin. */
function mask(c: string) {
  const g = new THREE.Group(), add = (m: THREE.Mesh, x: number, y: number, z: number, rx = 0) => { m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; g.add(m); return m; };
  add(new THREE.Mesh(new RoundedBoxGeometry(.176, .088, .06, 3, .024), mat(c, .55)), 0, 0, .08); add(new THREE.Mesh(new RoundedBoxGeometry(.154, .062, .02, 3, .009), mat(INK, .08, .6)), 0, .002, .106);
  add(new THREE.Mesh(new RoundedBoxGeometry(.118, .095, .06, 3, .024), mat(c, .6)), 0, -.088, .07, .22); for (const y of [-.072, -.092, -.112]) add(new THREE.Mesh(new THREE.BoxGeometry(.07, .007, .012), mat(INK, .8)), 0, y, .104 + (y + .072) * .25, .22);
  add(new THREE.Mesh(new THREE.BoxGeometry(.16, .01, .06), mat(c, .6)), 0, .056, .1, .2);
  const strap = add(new THREE.Mesh(new THREE.TorusGeometry(.098, .011, 6, 24), mat(INK, .9)), 0, .004, -.01); strap.rotation.x = Math.PI / 2; strap.scale.set(1, 1.12, 1); return g;
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), R = new THREE.Vector3(), POLE = new THREE.Vector3(), H = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
export class Gear {
  gun: THREE.Group; face: THREE.Group; /** The end of the barrel, in the world, as of the last hold(). */ tip = new THREE.Vector3(); /** Kicks back after a shot. */ kick = 0;
  constructor(scene: THREE.Object3D, c: string) { this.gun = marker(c); this.face = mask(c); scene.add(this.gun, this.face); this.show(false); }
  show(on: boolean) { this.gun.visible = this.face.visible = on; }
  /** Puts the mask on p's head. */
  wear(p: Person, yaw: number, pitch = 0) { const h = p.bones.Head; if (!h) return; h.getWorldPosition(H); this.face.position.copy(H); this.face.position.y += EYES * (p.look.h ?? 1); this.face.rotation.copy(E.set(-pitch * .5, yaw, 0)); }
  /** Holds the marker at the shoulder, pointing along yaw and pitch (up is positive), with both hands on it. up: lowered when 0, shouldered when 1. Call after the person's animation. */
  hold(p: Person, yaw: number, pitch: number, up: number, dt: number) {
    this.kick = Math.max(0, this.kick - dt * 9); const chest = p.bones.spine_03 ?? p.bones.spine_02; if (!chest) return; chest.getWorldPosition(A); const pt = pitch * up - (1 - up) * .7;
    D.set(Math.sin(yaw) * Math.cos(pt), Math.sin(pt), Math.cos(yaw) * Math.cos(pt)); R.set(Math.cos(yaw), 0, -Math.sin(yaw)); // forward, and the person's left
    this.gun.position.copy(A).addScaledVector(R, -.13).addScaledVector(D, .2 - this.kick * .035); this.gun.position.y += .05 * up - .12 * (1 - up); this.gun.rotation.copy(E.set(-pt, yaw, 0)); this.gun.updateMatrixWorld(true); this.tip.set(0, .065, .55).applyMatrix4(this.gun.matrixWorld);
    const b = p.bones, arm = (s: 'l' | 'r', z: number, y: number) => { const top = b['upperarm_' + s], mid = b['lowerarm_' + s], end = b['hand_' + s]; if (!top || !mid || !end) return; B.set(0, y, z).applyMatrix4(this.gun.matrixWorld); POLE.set(0, -1, 0).addScaledVector(R, s === 'r' ? -.8 : .8); limb(top, mid, end, B, POLE); };
    arm('r', .0, -.03); arm('l', .19, -.02);
  }
  free() { this.gun.removeFromParent(); this.face.removeFromParent(); }
}
