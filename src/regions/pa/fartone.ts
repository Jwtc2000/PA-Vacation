/** The far view on Low. There the game draws straight to the canvas and not into the picture that post.ts finishes, so every shader has to turn its light into screen colors itself. Those of the far view did
 *  not: hills and far trees stood nearly black behind a bright town. In the other levels these two lines do nothing. */
import * as THREE from 'three';

const TAIL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
export const toned = (glsl: string) => /<colorspace_fragment>/.test(glsl) ? glsl : glsl.replace(/\}\s*$/, TAIL);
export function toneFar(scene: THREE.Object3D) {
  scene.traverse(o => { const m = (o as THREE.Mesh).material; if (!(m instanceof THREE.ShaderMaterial)) return; const f = toned(m.fragmentShader); if (f !== m.fragmentShader) { m.fragmentShader = f; m.needsUpdate = true; } });
}
