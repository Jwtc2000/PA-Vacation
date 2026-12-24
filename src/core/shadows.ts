/** Keeps the sun's shadows still. The shadow map is a grid of small squares laid over the world. If the grid shifts by part of a square, or is drawn a frame late,
 *  every shadow edge moves a little, which looks like flickering light. */
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), I = new THREE.Quaternion();
/** How far the light turns before the shadows follow, in radians (0.05°). The real sun takes about 12 seconds, and a 10 m pole's shadow then moves by a few centimetres at most. */
const TURN = .05 * Math.PI / 180;

export class ShadowGrid {
  /** Where the grid is pinned. Normally the world; aboard something large that moves, its position, so that light through its windows stays still on its floor. */
  pin = new THREE.Vector3(); private held = new THREE.Vector3();
  /** Turns L into the direction the shadows use, and returns the point near p to centre them on, a whole number of squares from the pin. size is one square in metres. */
  place(L: THREE.Vector3, p: THREE.Vector3, size: number) {
    if (this.held.distanceToSquared(L) > TURN * TURN) this.held.copy(L); L.copy(this.held);
    Q.setFromRotationMatrix(M.lookAt(L, O, UP)); // the axes the shadow camera itself uses; any others do not line up with its squares
    const c = p.clone().sub(this.pin).applyQuaternion(I.copy(Q).invert()); c.x = Math.round(c.x / size) * size; c.y = Math.round(c.y / size) * size; return c.applyQuaternion(Q).add(this.pin);
  }
}

/** Whether to redraw the shadows this frame. Every other frame saves time, but whatever moves then has its shadow in the wrong place every other frame.
 *  So they are drawn every frame on medium and high quality with time to spare, and always while the player is carried along or moving fast (speed in m/s). */
export const shadowsDue = (tick: number, low: boolean, ms: number, speed: number) => speed > 2.5 || (!low && ms <= 20) || tick % 2 === 0;
