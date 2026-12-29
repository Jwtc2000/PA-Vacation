/** The hand-made landmarks of Port Angeles that have a lot in lots.ts. */
import type * as THREE from 'three';
import type { Landmark } from '../../../world/landmarks';
import type { Terrain } from '../../../world/types';
import { buildCarnegie } from './carnegie';
import { buildChurch } from './church';
import { buildHall, buildStudents } from './college';
import { buildCivic } from './civic';
import { buildFederal } from './federal';
import { buildFerryhall } from './ferryhall';
import { buildFerryoffice } from './ferryoffice';
import { buildFirehouse } from './firehouse';
import { buildGarage } from './garage';
import { buildHarborHall } from './harborhall';
import { buildHotel } from './hotel';
import { buildHotelWing } from './hotelwing';
import { buildShingles } from './shingles';
import { buildLibrary } from './library';
import { buildMast } from './mast';
import { buildPavilion } from './pavilion';
import { buildPierhall } from './pierhall';
import { buildHobbyshop, buildWinebar } from './quayshops';
import { buildSeaLife } from './sealife';
import { buildTransitCenter } from './transitcenter';
import { buildVisitors } from './visitors';
import { buildWharfhall } from './wharfhall';
import { buildPumphouse, buildWarehouse } from './yardworks';

export const raise = (T: Terrain, arch: THREE.Material): Landmark[] => [buildFederal, buildCarnegie, buildFirehouse, buildChurch, buildSeaLife, buildLibrary, buildStudents, buildHall, buildTransitCenter, buildGarage, buildCivic, buildHarborHall, buildHotel, buildHotelWing, buildShingles, buildPavilion, buildPumphouse, buildWarehouse, buildHobbyshop, buildWinebar, buildVisitors, buildWharfhall, buildFerryhall, buildFerryoffice, buildPierhall, buildMast].map(f => f(T, arch));
