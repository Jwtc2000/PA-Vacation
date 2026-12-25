/** What makes a face here: eye colour, brows that match the hair, a glint in the eye, and shadow kept in the folds of the body and its clothes. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';
import { manifest, type Look } from '../../npc/chars';

const DARK = [1, 5], num = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x5bd1e995) >>> 0; return h ^ h >>> 13; };
/** Eye colour: the same for the same person on every computer, since it comes from body, skin and hair. Dark skin or black hair goes with brown eyes. */
export function eyesOf(l: Look, E = manifest?.eyes): string | undefined {
  if (!E) return undefined; if (DARK.includes(l.skin) || l.skin === 2 && l.shape[1] !== '2' || !l.hairTint || bright(l.hairTint) < .05) return E[0]; return E[num(l.shape + l.skin + l.hairTint) % E.length];
}
const c = new THREE.Color(), bright = (h: string) => { c.set(h); return c.r * .3 + c.g * .6 + c.b * .1; };
/** Brows are a shade darker than the hair. */
export function browOf(l: Look) { if (REGION.uw) return '#2a1e18'; c.set(l.hairTint ?? '#553a2a').multiplyScalar(bright(l.hairTint ?? '#553a2a') > .3 ? .5 : .62); c.g *= .9; c.b *= .78; return '#' + c.getHexString(); }
/** Bodies, clothes and shoes made here carry the shadow of their own folds in their corners (tools/pa/make_people.py). */
export const shaded = (r: string) => !REGION.uw && (r === 'body' || r === 'shoes' || r.startsWith('cloth'));
/** The sky's reflection in the eye, a small dot up and to one side. Without it eyes look like buttons in the shade. */
export function glint(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=vec3(.75,.8,.85)*pow(max(dot(normal,normalize(normalize(vViewPosition)+vec3(-.32,.42,.1))),0.),420.)*min(1.,dot(outgoingLight,vec3(1.))*3.);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'eyeglint';
}
/** Creases in cloth are drawn on every quality setting but the lowest. */
export const creased = () => !REGION.uw && G.set?.quality !== 'low';
