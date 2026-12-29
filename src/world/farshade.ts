/** Shadows past the sharp ones. The sun's shadow map ends some 100 m from the player, and everything beyond stood in full sun: a street looked lit from inside as soon as it ran a block.
 *  This is a second, wider map with only what throws a shadow one can see from there: buildings and trees. None of it moves, so the map is drawn again only when the player has
 *  walked some way, the sun has moved or new streets have arrived, and not with every picture.
 *  It is a second light that gives no light. The shader takes the sun's shadow from the sharp map up close and from this one farther off. */
import * as THREE from 'three';
import { ShadowGrid } from '../core/shadows';
import type { World } from './world';

/** Meshes on this layer are drawn into the wide shadow map. */
export const FAR_SHADOW = 2;
/** Where the shader looks. Three.js puts lights that throw shadows first, in the order they were added: 0 is the sun, 1 is the wide map. */
const LINE = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
const BOTH = `#if NUM_DIR_LIGHT_SHADOWS == 2
		if ( directLight.visible && receiveShadow ) {
			vec2 fsE = abs( vDirectionalShadowCoord[ 0 ].xy * 2. - 1. ), fsF = abs( vDirectionalShadowCoord[ 1 ].xy * 2. - 1. );
			float fsK = smoothstep( .86, .97, max( fsE.x, fsE.y ) ), fsN = 1., fsW = 1.;
			if ( fsK < 1. ) fsN = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
			if ( fsK > 0. ) fsW = mix( getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ), 1., smoothstep( .88, .99, max( fsF.x, fsF.y ) ) );
			directLight.color *= mix( fsN, fsW, fsK );
		}
		#else
		${LINE}
		#endif`;
const LIT = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';

/** Teaches every lit material about the wide map. Before any of them is made. Throws when three.js has changed the lines it looks for, which a test notices. */
export function teach(C: { lights_fragment_begin: string } = THREE.ShaderChunk) {
  const s = C.lights_fragment_begin; if (s.includes('fsK')) return; const at = s.indexOf('DirectionalLight directionalLight;'), head = s.slice(0, at), tail = s.slice(at);
  if (at < 0 || !tail.includes(LINE) || !tail.includes(LIT)) throw new Error('three.js changed how the sun is shaded: see src/world/farshade.ts');
  C.lights_fragment_begin = head + tail.replace(LINE, BOTH).replace(LIT, `#if !( NUM_DIR_LIGHT_SHADOWS == 2 && UNROLLED_LOOP_INDEX == 1 )\n\t\t${LIT}\n\t\t#endif`);
}

/** Plain crowns: from this far off a tree's shadow is a cone or a ball. They are never seen themselves. */
function crowns(fir: boolean) { const g = fir ? new THREE.ConeGeometry(.5, .9, 6, 1).translate(0, .55, 0) : new THREE.IcosahedronGeometry(.5, 1).scale(1, .72, 1).translate(0, .64, 0); g.deleteAttribute('uv'); return g; }
const MAX = 6000, M = new THREE.Matrix4();

export class FarShade {
  /** Metres from the middle to the edge of the map. 0: off. */ private r = 0;
  readonly light = new THREE.DirectionalLight(0, 1); private grid = new ShadowGrid(); private at = new THREE.Vector3(1e9, 0, 0); private dir = new THREE.Vector3(); private seen = -1; private t = -1e9;
  private trees: THREE.InstancedMesh[]; private done = new WeakSet<object>(); /** How often the map was drawn. */ draws = 0;
  constructor(scene: THREE.Scene) {
    const l = this.light, s = l.shadow; l.castShadow = true; l.visible = false; s.autoUpdate = false; s.camera.near = 1; s.camera.far = 1500; s.camera.layers.set(FAR_SHADOW); scene.add(l, l.target);
    const m = new THREE.MeshBasicMaterial(); this.trees = [true, false].map(f => { const i = new THREE.InstancedMesh(crowns(f), m, MAX); i.count = 0; i.castShadow = true; i.frustumCulled = false; i.layers.set(FAR_SHADOW); scene.add(i); return i; });
  }
  /** r: how far the shadows reach, n: pixels across the map. */
  set(r: number, n: number) {
    this.r = r; const s = this.light.shadow; this.t = -1e9; this.at.x = 1e9; if (!r) { this.light.visible = false; s.map?.dispose(); s.map = null; return; }
    if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; } const c = s.camera; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); const px = 2 * r / n; s.normalBias = px * 1.6; s.bias = -.0006;
  }
  /** After the sun has been set for this frame, before the picture is drawn. True when the map has to be drawn. */
  update(w: World, p: THREE.Vector3, t: number) {
    const sun = w.sky.sun, l = this.light; l.visible = this.r > 0 && sun.visible && sun.castShadow; if (!l.visible) return false;
    const L = sun.position.clone().sub(sun.target.position).normalize(), moved = Math.hypot(p.x - this.at.x, p.z - this.at.z) > this.r * .12, turned = L.dot(this.dir) < Math.cos(.004), grew = w.laid !== this.seen;
    if (!(moved || turned || grew) || !moved && t - this.t < (turned && L.dot(this.dir) < .999 ? .15 : 1)) return false;
    this.at.copy(p); this.dir.copy(L); this.seen = w.laid; this.t = t; const c = this.grid.place(L, p, this.r * 2 / l.shadow.mapSize.x); l.target.position.copy(c); l.position.copy(c).addScaledVector(L, 700); l.updateMatrixWorld(); l.target.updateMatrixWorld();
    for (const m of w.landmarks) if (!this.done.has(m.obj)) { this.done.add(m.obj); m.obj.traverse(o => { if (o.castShadow) o.layers.enable(FAR_SHADOW); }); }
    this.plant(w.trees.items, p); l.shadow.needsUpdate = true; this.draws++; return true;
  }
  private plant(items: Map<string, Float32Array>, p: THREE.Vector3) {
    const n = [0, 0], R = this.r * 1.1, A = this.trees; for (const it of items.values()) for (let i = 0; i < it.length; i += 7) {
      const h = it[i + 3]; if (h < 1.5 || Math.abs(it[i] - p.x) > R || Math.abs(it[i + 2] - p.z) > R) continue; const k = it[i + 4] === 1 ? 0 : 1; if (n[k] >= MAX) continue;
      const wide = Math.min(h * 1.1, Math.max(it[i + 5] * 1.7, h * (k ? .45 : .28))); A[k].setMatrixAt(n[k]++, M.makeScale(wide, h, wide).setPosition(it[i], it[i + 1], it[i + 2]));
    }
    A.forEach((m, k) => { m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = true; });
  }
}
