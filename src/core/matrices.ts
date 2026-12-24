/** Works out where things are only for what can be seen. three.js does it for every object in the scene each frame, and most of ours are hidden: people indoors, far props, parts of missions. */
import * as THREE from 'three';
type Obj = THREE.Object3D & { /** Its children were left out while it was hidden. */ held?: boolean };
let lean = false;
/** Changes scene.updateMatrixWorld(), which the renderer calls. A hidden object still gets its own place, since hideSmall() and others read it; what is inside it waits until it shows. A call on any other object does everything, as before. */
export function onlyShown(scene: THREE.Scene) {
  const P = THREE.Object3D.prototype, all = P.updateMatrixWorld;
  P.updateMatrixWorld = function (this: Obj, force?: boolean) {
    if (!lean) { all.call(this, force); return; }
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || force) { if (this.matrixWorldAutoUpdate) { if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); } this.matrixWorldNeedsUpdate = false; force = true; }
    if (!this.visible) { this.held = true; return; } if (this.held) { this.held = false; force = true; }
    for (const c of this.children) c.updateMatrixWorld(force);
  };
  scene.updateMatrixWorld = function (force) { lean = true; try { P.updateMatrixWorld.call(this, force); } finally { lean = false; } };
}
