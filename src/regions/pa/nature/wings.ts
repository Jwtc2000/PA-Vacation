/** Birds that do things: the crow that keeps you company and the gull that robs you. The crow is "Crow" by Alexei Ostapenko with its own recorded clips (tools/pa/make_crow.mjs);
 * the gull is the one from the shore (../shore/gulls.ts), in its two poses, with the wings bent as it flies.
 * The owner moves root and sets speed, air and beat, then calls update every frame. Front is +z, feet at y = 0. */
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { gltf } from '../../../core/assets';
import { gone, small } from '../../../core/small';
import { parts } from '../shore/things';

const near = (a: number, b: number, r: number, dt: number) => a + (b - a) * (1 - Math.exp(-r * dt));
/** The crow's file is in units of about a centimetre, with the feet well below its origin. */
const CROW = { scale: .0086, feet: 65.55, back: -20.9 };
let crow: Promise<{ scene: THREE.Group; clips: THREE.AnimationClip[] }> | undefined;
const crowFile = () => crow ??= gltf.loadAsync('assets/models/pa/crow.glb').then(f => ({ scene: f.scene, clips: f.animations }));

export class Wings {
  root = new THREE.Group(); speed = 0; /** 0 on its feet to 1 in the air. */ air = 0; /** 0 gliding to 1 beating hard. */ beat = 1; /** Where something in the beak goes. */ mouth = new THREE.Group(); ready: Promise<void>;
  private body = new THREE.Group(); private t = Math.random() * 6; private o = 0; private bt = 1; private caw = 0; private ph = 0; private mix?: THREE.AnimationMixer; private act: Partial<Record<'stand' | 'flap' | 'glide', THREE.AnimationAction>> = {}; private bill?: THREE.Object3D; private legs: THREE.Object3D[] = []; private poses: THREE.Object3D[] = []; private flap = { value: 0 };
  constructor(public kind: 'crow' | 'gull') { this.root.add(this.body); small(this.root, .8); this.ready = kind === 'crow' ? this.black() : this.white(); }
  private async black() {
    const f = await crowFile(), s = SkeletonUtils.clone(f.scene); s.scale.setScalar(CROW.scale); s.position.set(0, CROW.feet * CROW.scale, CROW.back * CROW.scale); this.body.add(s); const find = (n: string) => { let r: THREE.Object3D | undefined; s.traverse(o => { if (o.name === n) r = o; }); return r!; };
    s.traverse(o => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) { m.frustumCulled = false; m.castShadow = m.receiveShadow = true; } }); this.mix = new THREE.AnimationMixer(s); for (const c of f.clips) { const a = this.act[c.name as 'stand'] = this.mix.clipAction(c); a.play(); a.setEffectiveWeight(c.name === 'stand' ? 1 : 0); }
    this.bill = find('Bill'); this.legs = [find('LThigh'), find('RThigh')]; const head = find('Head'); this.act.stand!.time = 0; this.mix.update(0); this.root.updateMatrixWorld(true); const tip = this.root.localToWorld(new THREE.Vector3(0, .179, .165)); head.worldToLocal(tip); this.mouth.position.copy(tip); this.mouth.scale.setScalar(1 / CROW.scale); head.add(this.mouth); for (const a of Object.values(this.act)) a.time = Math.random() * a.getClip().duration;
  }
  private async white() {
    const L = await parts('gull'), m = L.get('stand')!.m, w = m.clone(), flap = this.flap; w.customProgramCacheKey = () => 'gull-wings';
    w.onBeforeCompile = s => { s.uniforms.flap = flap; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float flap;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float k=max(0.,abs(transformed.x)-.09);transformed.y+=flap*k*(.75+k*.9)+.1*k;transformed.x*=1.-abs(flap)*k*.3;}'); };
    this.poses = [new THREE.Mesh(L.get('stand')!.g, m), new THREE.Mesh(L.get('fly')!.g, w)]; for (const p of this.poses) { p.castShadow = p.receiveShadow = true; this.body.add(p); } this.mouth.position.set(0, .3, .25); this.body.add(this.mouth);
  }
  /** Opens the beak for a moment. */
  call() { this.caw = .5; }
  update(dt: number) {
    this.t += dt; this.o = near(this.o, this.air > .5 ? 1 : 0, 10, dt); this.bt = near(this.bt, this.beat, 4, dt); this.caw = Math.max(0, this.caw - dt); const open = this.caw ? Math.abs(Math.sin(this.caw * 13)) : 0, hop = this.air < .5 ? Math.min(1, this.speed / .5) : 0; this.ph += dt * (7 + this.speed * 5);
    this.body.position.y = Math.abs(Math.sin(this.ph)) * .035 * hop; this.body.rotation.x = -open * .12 * (1 - this.o) + hop * .08;
    if (this.mix) { const g = THREE.MathUtils.smoothstep(this.bt, .15, .6), A = this.act; A.stand!.setEffectiveWeight(1 - this.o); A.flap!.setEffectiveWeight(this.o * g); A.glide!.setEffectiveWeight(this.o * (1 - g)); A.flap!.timeScale = 2.2 + this.bt * 1.6; A.stand!.timeScale = 1 - hop; this.mix.update(dt); this.bill!.rotateZ(open * .35); this.legs.forEach((l, i) => l.rotateZ(Math.sin(this.ph + i * Math.PI) * .35 * hop)); }
    if (this.poses.length) { const up = this.o > .5; this.poses[0].visible = !up; this.poses[1].visible = up; this.flap.value = this.bt > .3 ? Math.sin(this.t * 15) * .7 * this.bt : .14 + Math.sin(this.t * 1.3) * .05; if (up) this.body.rotation.x = 0; }
  }
  dispose() { gone(this.root); this.mix?.stopAllAction(); this.root.removeFromParent(); }
}
