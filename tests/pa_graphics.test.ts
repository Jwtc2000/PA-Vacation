// Picture quality: what the levels and the details set apart from them come to (src/settings/detail.ts), the test that finds the best level, and the wide shadow map (src/world/farshade.ts).
import * as THREE from 'three';
import { DEFAULT_SETTINGS, freshSettings, type Settings } from '../src/core/state';
import { BUDGET, choose } from '../src/settings/best';
import { detail, sharpTex, shadowsOf, type Quality } from '../src/settings/detail';
import { older, over } from '../src/settings/model';
import { FAR_SHADOW, FarShade, teach } from '../src/world/farshade';
import type { World } from '../src/world/world';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const Q: Quality[] = ['low', 'medium', 'high', 'ultra'], at = (o: Partial<Settings>) => ({ ...DEFAULT_SETTINGS, ...o });

/** Every level gives at least what the one below it does. */
export function levelsGoUp() { let was = detail(at({ quality: 'low' })); for (const q of Q.slice(1)) { const d = detail(at({ quality: q })); for (const k of ['ground', 'trees', 'whole', 'grass'] as const) ok(d[k] >= was[k], `${q}: ${k}`); ok(d.shadows!.near >= was.shadows!.near && d.shadows!.far >= was.shadows!.far, `${q}: shadows`); was = d; } ok(!detail(at({ quality: 'low' })).shadows!.far, 'low draws the wide map'); }
/** A detail set apart holds whatever the level is, and one left alone follows it. */
export function detailsStandAlone() {
  for (const q of Q) { ok(shadowsOf(at({ quality: q, shadowQ: 'off' })) === null, 'off'); ok(shadowsOf(at({ quality: q, shadowQ: 'high' }))!.near === 110, 'high'); ok(sharpTex(at({ quality: q, tex: 'high' })) && !sharpTex(at({ quality: q, tex: 'low' })), 'textures'); }
  ok(sharpTex(at({ quality: 'ultra' })) && !sharpTex(at({ quality: 'medium' })), 'textures follow'); ok(detail(at({ green: 1.5, quality: 'high' })).grass === 1, 'more grass than there is');
}
/** Shadows used to be a tick box. */
export function shadowsStayOff() { ok((over(freshSettings(), older({ shadows: false })) as Settings).shadowQ === 'off', 'came back on'); ok((over(freshSettings(), older({ shadows: true })) as Settings).shadowQ === 'auto', 'on'); }
/** The best level that leaves time to spare wins, and a slow machine ends on the lowest. */
export async function bestLevel() { const T = (t: Record<Quality, number>) => choose(async q => t[q]); ok((await T({ ultra: 30, high: BUDGET + 1, medium: 6, low: 3 })).q === 'medium', 'medium'); ok((await T({ ultra: 5, high: 4, medium: 3, low: 2 })).q === 'ultra', 'ultra'); ok((await T({ ultra: 90, high: 80, medium: 70, low: 60 })).q === 'low', 'low'); }
/** three.js still has the lines the wide map is put into, and they are changed only once. */
export function shaderIsTaught() { const C = { lights_fragment_begin: THREE.ShaderChunk.lights_fragment_begin }; teach(C); const s = C.lights_fragment_begin; ok(s.includes('directionalShadowMap[ 1 ]') && s.includes('UNROLLED_LOOP_INDEX == 1 )'), 'not changed'); teach(C); ok(C.lights_fragment_begin === s, 'changed twice'); }
/** The wide map is drawn when there is a reason to, and only then. */
export function wideMapWaits() {
  const scene = new THREE.Scene(), F = new FarShade(scene), sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.position.set(100, 150, 50); const items = new Map([['0_0', new Float32Array([5, 0, 5, 12, 1, 3, 0, 900, 0, 900, 12, 1, 3, 0])]]), w = { sky: { sun }, laid: 1, landmarks: [], trees: { items } } as unknown as World, p = new THREE.Vector3();
  ok(!F.update(w, p, 0) && !F.light.visible, 'drawn while off'); F.set(260, 2048); ok(F.update(w, p, 1), 'not drawn at first'); ok((F as unknown as { trees: THREE.InstancedMesh[] }).trees[0].count === 1, 'trees out of reach'); for (let t = 1; t < 30; t++) ok(!F.update(w, p, t), 'drawn for nothing');
  p.x = 10; ok(!F.update(w, p, 31), 'a few steps'); p.x = 80; ok(F.update(w, p, 32), 'a walk'); (w as { laid: number }).laid = 2; ok(F.update(w, p, 40), 'new streets'); sun.position.set(100, 140, 50); ok(F.update(w, p, 50), 'the sun'); ok(F.draws === 4, `${F.draws} times`); sun.visible = false; ok(!F.update(w, p, 60) && !F.light.visible, 'without a sun');
  ok(F.light.shadow.camera.layers.mask === 1 << FAR_SHADOW, 'draws people and cars too');
}
