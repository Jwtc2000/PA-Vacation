/** The hand-made landmarks of Port Angeles that have a lot in lots.ts. */
import type * as THREE from 'three';
import type { Landmark } from '../../../world/landmarks';
import type { Terrain } from '../../../world/types';
import { buildCarnegie } from './carnegie';
import { buildChurch } from './church';
import { buildHall, buildStudents } from './college';
import { buildCivic } from './civic';
import { buildFederal } from './federal';
import { buildFirehouse } from './firehouse';
import { buildGarage } from './garage';
import { buildLibrary } from './library';
import { buildMast } from './mast';
import { buildSeaLife } from './sealife';
import { buildTransitCenter } from './transitcenter';

export const raise = (T: Terrain, arch: THREE.Material): Landmark[] => [buildFederal, buildCarnegie, buildFirehouse, buildChurch, buildSeaLife, buildLibrary, buildStudents, buildHall, buildTransitCenter, buildGarage, buildCivic, buildMast].map(f => f(T, arch));
