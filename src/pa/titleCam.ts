/** The title screen's camera, in Edmonds and in Port Angeles. It floats all the time, and it climbs: the menu runs from sea level up to the ridge (title.ts), and the higher the choice, the higher the view.
 *  Low, it lies on the water beside the ferry or off City Pier; high, it looks over the whole shore to the Olympics. The campus keeps its circle in main.ts. */
import type { PerspectiveCamera } from 'three';
import { REGION } from '../core/region';

type P3 = [number, number, number]; export interface Shot { at: P3; to: P3 }
/** What the menu asks of the camera: how high (0 the water, 1 the ridge), where it has got to, and how far it has moved in on the way into the game. `still` is for people who asked their computer for less motion. */
export const stage = { want: 0, up: 0, speed: 0, going: false, push: 0, still: false };
/** The light the title is seen in: late, with the sun low over the water ahead in Edmonds, and a little earlier in Port Angeles, where it lights the town from the side. */ export const HOUR = REGION.id === 'edmonds' ? 19.3 : 18.5;

/* Port Angeles: a glide along the waterfront over the harbour, always facing town and the Olympics. */
/** Middle of the glide, over the water off City Pier. */ const MID = [70, -400];
/** Unit vectors along the shore (east-southeast) and out to sea. */ const ALONG = [.86, .51], OUT = [.51, -.86];
/** Half the length of the glide and half the distance between the way out and the way back, in metres. */ const REACH = 250, WIDE = 45;
/** Radians a second: about three minutes there and back. */ const PACE = .035;
/** It opens partway along, already moving. */ const OPEN = -.75;
/** Where the camera is and what it looks at `t` seconds in and `up` of the way to the ridge: x, height above the sea, z of each. */
export function titlePath(t: number, up = 0): Shot {
  const a = t * PACE + OPEN, s = Math.sin(a) * REACH, o = -Math.cos(a) * WIDE + up * 170;
  return { at: [MID[0] + ALONG[0] * s + OUT[0] * o, 44 - Math.cos(a) * 10 + up * 120, MID[1] + ALONG[1] * s + OUT[1] * o], to: [-190 + ALONG[0] * s * .45, 8 + up * 14, -20 + ALONG[1] * s * .45] };
}

/* Edmonds: beside the ferry at its berth, looking west down the Sound to the Olympics, where the boat is going. Three views, sea level to high over the dock, and a smooth way between them. */
const LOW: Shot = { at: [-62, 10, -152], to: [-284, -16, -60] }, MIDDLE: Shot = { at: [50, 52, -128], to: [-316, -60, -60] }, HIGH: Shot = { at: [130, 104, -70], to: [-400, -130, -78] };
export function ferryPath(t: number, up = 0): Shot {
  const i = 1 - up, mix = (k: 'at' | 'to') => [0, 1, 2].map(n => i * i * LOW[k][n] + 2 * i * up * (2 * MIDDLE[k][n] - (LOW[k][n] + HIGH[k][n]) / 2) + up * up * HIGH[k][n]) as P3, at = mix('at'), to = mix('to'), w = 1 + up * 2.5, a = t * .055;
  at[0] += Math.sin(a) * 13 * w; at[2] += Math.sin(a * .73 + 1) * 8 * w; at[1] += Math.sin(t * .5) * .35 * i /* the swell */ + Math.sin(a * 1.3) * 1.2 * w; return { at, to };
}

/** Moves the camera on: `t` seconds into the title, `dt` since the last frame, with the sea at height `sea`. */
export function titleCamera(cam: PerspectiveCamera, t: number, sea: number, dt = 0) {
  const S = stage; if (S.still) { S.up = S.want; S.speed = 0; t = 0; } else if (dt) { // a spring that never overshoots
    const w = 2.3, x = S.up - S.want, k = (S.speed + w * x) * dt, e = Math.exp(-w * dt); S.speed = (S.speed - w * k) * e; S.up = S.want + (x + k) * e; S.push = S.going ? Math.min(1, S.push + dt / 1.6) : 0;
  }
  const { at, to } = (REGION.id === 'edmonds' ? ferryPath : titlePath)(t, S.up); if (REGION.id === 'edmonds' && cam.aspect < 1) { to[0] += (-215 - to[0]) * .8; to[2] += (-35 - to[2]) * .8; to[1] -= 40; } // a phone held upright sees less to the sides: look at the boat, and lift it above the menu
  const p = S.push * S.push * .3; cam.position.set(at[0] + (to[0] - at[0]) * p, sea + at[1], at[2] + (to[2] - at[2]) * p); cam.lookAt(to[0], sea + to[1], to[2]);
}
