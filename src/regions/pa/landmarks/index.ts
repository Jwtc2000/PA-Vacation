/** The hand-made landmarks of Port Angeles that have a lot in lots.ts. */
import type * as THREE from 'three';
import type { Landmark } from '../../../world/landmarks';
import type { Terrain } from '../../../world/types';
import { buildFederal } from './federal';

export const raise = (T: Terrain, arch: THREE.Material): Landmark[] => [buildFederal].map(f => f(T, arch));
