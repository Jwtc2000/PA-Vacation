/** How close to the eye the picture starts. A depth buffer spends nearly all of its steps on the first metres: starting 8 cm from the eye, two surfaces 400 m off have to be 13 cm apart
 *  before it can tell which is in front, so trim, roofs and shop fronts on far buildings flickered. Starting at 30 cm makes that four times finer. The start only moves out while nothing
 *  solid is close to the eye, and comes back at once when something is, so that no wall is cut open. */
import * as THREE from 'three';
import { G, clamp } from './ctx';
import { CG, grp } from '../world/world';

/** The closest start, what the camera was made with, and the furthest. */
export const CLOSE = .08, OPEN = .3;
/** Corners of the start lie further from the eye than its middle: by this much for a view this wide. */
export const corner = (fov: number, aspect: number) => { const t = Math.tan(fov * Math.PI / 360); return Math.hypot(1, t, t * aspect); };
/** The start for a clear space of so many metres round the eye. */
export const nearFor = (clear: number, fov: number, aspect: number) => clamp(clear * .85 / corner(fov, aspect), CLOSE, OPEN);
const at = new THREE.Vector3();
/** Metres to the nearest solid thing, up to what matters. */
function clearance(c: THREE.Camera) { at.setFromMatrixPosition(c.matrixWorld); let d = Math.max(0, at.y - G.world.T.at(at.x, at.z)); const p = G.phys.projectPoint(at, true, undefined, grp(CG.CHAR, CG.TERRAIN | CG.BUILD | CG.PROP | CG.CAR)); if (p) d = Math.min(d, Math.hypot(p.point.x - at.x, p.point.y - at.y, p.point.z - at.z)); return d; }
/** Sets the start for the picture about to be drawn. Looking out of the player's own eyes keeps the closest one: hands and handlebars are right there. */
export function setNear(c: THREE.PerspectiveCamera, dt: number) { const to = G.playing && G.player?.first ? CLOSE : nearFor(clearance(c), c.fov, c.aspect), n = to < c.near ? to : Math.min(to, c.near + dt * .4); if (Math.abs(n - c.near) < .002) return; c.near = n; c.updateProjectionMatrix(); }
