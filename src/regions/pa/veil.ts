/** The air between the ground and the clouds. Fog, rain and falling snow hide the sky as they hide a street: wholly along the horizon, less overhead. Without it a clear picture of clouds stood over the fog. For the sky dome in src/world/sky.ts. */
import type * as THREE from 'three';

/** Haze thinner than this belongs to dry weather, and the sky's own pictures already have it. */
const DRY = .0009;
/** Metres of such air overhead. */
const DEEP = 430;
/** How much of the sky is hidden at a height above the horizon (0 to 1, the sine of the angle), for a fog density as in WX. */
export const hidden = (density: number, up: number) => 1 - Math.exp(-Math.max(0, density - DRY) * DEEP / (Math.max(up, 0) + .05));
/** Sets the dome's uniform: the colour of the fog, and how much air there is. The great storm over Pullman paints a sky of its own. */
export function veil(u: THREE.Vector4, fog: THREE.Color, density: number, storm = 0) { u.set(fog.r, fog.g, fog.b, Math.max(0, density - DRY) * DEEP * (1 - storm)); }
export const VEIL = 'vec3 veil(vec3 c,float up,vec4 m){up=max(up,0.);return mix(c,m.rgb*(1.+.22*up),1.-exp(-m.w/(up+.05)));}';
