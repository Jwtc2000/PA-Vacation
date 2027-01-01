// Puddles (src/regions/pa/puddles.ts): the ground shader still has every place they hook into.
import { ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PUDDLES, PUD_VAR, SKYLINE } from '../src/regions/pa/puddles';

/** The mirrored sky is darkened through names inside three.js, which an update could change without a word. */
export function threeStillHasTheNames() { const c = THREE.ShaderChunk; ok(c.lights_fragment_begin.includes('vec3 radiance') && c.lights_fragment_begin.includes('vec3 geometryViewDir') && c.lights_fragment_maps.includes('radiance +=') && THREE.ShaderLib.standard.fragmentShader.includes('#include <lights_fragment_maps>') && c.common.includes('inverseTransformDirection')); }
export function groundUsesThem() { const s = readFileSync('src/world/materials.ts', 'utf8'); for (const k of ['${PUDDLES}', '${PUD_VAR}', '+ SKYLINE)']) ok(s.includes(k), k); ok(PUDDLES.startsWith('float pud='), 'pud is set'); ok(s.indexOf('float px=') > 0 && s.indexOf('float px=') < s.indexOf('${PUDDLES}'), 'px comes first'); ok(!!PUD_VAR === !!SKYLINE); }
