import * as THREE from 'three';

/** Sky light that the distant land (far.ts) gets on top of its own from sunset to sunrise. The streets around the player are lit by the
 *  whole sky then (Sky.update), and without this the land beyond them was several times darker, with a hard edge between the two.
 *  up: how high the sun is, as the y of its direction. */
export function evening(up: number): THREE.Color {
  const S = THREE.MathUtils.smoothstep, night = 1 - S(up, -.1, .09), dusk = S(up, -.16, 0) * (1 - S(up, .1, .3));
  return light.setRGB(NIGHT[0] * night + DUSK[0] * dusk, NIGHT[1] * night + DUSK[1] * dusk, NIGHT[2] * night + DUSK[2] * dusk);
}
const light = new THREE.Color();
export const NIGHT = [.15, .19, .24], DUSK = [.33, .33, .38];
