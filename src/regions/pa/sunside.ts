/** Shade under decks and eaves. Three.js draws shadows from the faces turned away from the sun, so a deck's shadow began at its underside, just where it meets the wall:
 *  the squares of the shadow map fell now above and now below that line, and a row of slanted bright teeth showed along the top of the wall.
 *  Drawn from the sunlit faces the shadow begins a deck's thickness higher, and the join is well inside it. It costs the same. */
import * as THREE from 'three';

export const sunlitSide = <M extends THREE.Material>(m: M): M => { m.shadowSide = THREE.FrontSide; return m; };
