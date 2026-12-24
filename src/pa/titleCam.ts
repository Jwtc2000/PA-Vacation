/** The Port Angeles title screen's camera. The campus one circles a point and keeps it in the middle; this one glides along the waterfront over the harbour, always facing town and the Olympics, with downtown left of the middle so the menu sits over quieter ground on the right. */
import type { PerspectiveCamera } from 'three';

/** Middle of the glide, over the water off City Pier. */ const MID = [70, -400];
/** Unit vectors along the shore (east-southeast) and out to sea. */ const ALONG = [.86, .51], OUT = [.51, -.86];
/** Half the length of the glide and half the distance between the way out and the way back, in metres. */ const REACH = 250, WIDE = 45;
/** Radians a second: about three minutes there and back, no faster than the old circle. */ const PACE = .035;
/** It opens partway along, already moving. */ const OPEN = -.75;

/** Where the camera is and what it looks at `t` seconds in: x, height above the sea, z of each. Eastward it runs close and low, and back it runs farther out and higher. */
export function titlePath(t: number): { at: [number, number, number]; to: [number, number, number] } {
  const a = t * PACE + OPEN, s = Math.sin(a) * REACH, o = -Math.cos(a) * WIDE;
  return { at: [MID[0] + ALONG[0] * s + OUT[0] * o, 62 + o * .4, MID[1] + ALONG[1] * s + OUT[1] * o], to: [-190 + ALONG[0] * s * .45, 30, -20 + ALONG[1] * s * .45] };
}
/** Puts the camera `t` seconds along the glide, with the sea at height `sea`. */
export function titleCamera(cam: PerspectiveCamera, t: number, sea: number) { const { at, to } = titlePath(t); cam.position.set(at[0], sea + at[1], at[2]); cam.lookAt(to[0], sea + to[1], to[2]); }
