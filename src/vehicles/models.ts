/** Vehicles. Bodies are CC-BY models baked to one mesh each (docs/assets.json lists authors); parked and moving cars share them. */
import * as THREE from 'three';
import { loadBaked, type Baked } from '../core/assets';
import { POLICE } from '../regions/police';
import { REGION } from '../core/region';
import { PA_DRIVING, PA_MODELS, PA_PAINT, PA_PARKED, PA_WIRE } from '../regions/pa/fleet/mix';
import { CALLED, OWN_PAINT } from '../pa/models';
import { logTruck } from '../regions/pa/fleet/logtruck';
import { BOATS, type BoatId } from '../regions/pa/boats/float';
import { boatBaked } from '../regions/pa/boats/hulls';
import { FLEET, FLYERS } from '../regions/pa/planes/flight';
import { planeBaked } from '../regions/pa/planes/models';
export interface CarSpec { name: string; len: number; w: number; roof: number; paint: boolean; b: Baked }
const NAMES: Record<string, string> = { sedan: 'old sedan', sedan2: 'land yacht', wagon: 'wagon', pickup: 'pickup', hatch: 'hatchback', hatch2: 'new hatchback', van: 'work van', compact: 'compact', boxtruck: 'box truck', ambulance: 'ambulance', police: POLICE.car, bus: 'city bus', foodtruck: 'ice cream truck', pizzatruck: 'pizza truck', car0: 'city car', car1: 'coupe', car2: 'crossover', car3: 'minivan', car4: 'off-roader', car5: 'big pickup', car6: 'faded sedan', car7: 'midlife crisis', car8: 'SUV', car9: 'estate car', uwfm: 'UWFM 5' };
import { JOKES, makeJoke } from './jokes';
import { oddball } from '../regions/pa/fleet/oddballs';
import { dirtbike } from '../regions/pa/backroads/dirtbike';
export const CARS: Record<string, CarSpec> = {};
/** The secret car (mission/secret.ts). Never parked by the world and never driven by traffic. */
export const SECRET = 'uwfm';
/** Weighted lists: what parks at the kerb and what drives past. */
const CAMPUS = ['sedan', 'wagon', 'hatch', 'hatch', 'hatch2', 'hatch2', 'hatch2', 'compact', 'compact', 'pickup', 'van', 'car0', 'car0', 'car1', 'car2', 'car2', 'car3', 'car4', 'car5', 'car6', 'car8', 'car8', 'car9', 'car9', 'sedan2'];
const CAMPUS_DRIVES = [...CAMPUS, 'hatch2', 'car2', 'car8', 'car3', 'boxtruck', 'van', 'car7'];
/* PA-Vacation: Port Angeles has its own mix (src/regions/pa/fleet/mix.ts); WIRE below keeps the campus order everywhere. */
export const PARKED = REGION.uw ? CAMPUS : PA_PARKED, DRIVING = REGION.uw ? CAMPUS_DRIVES : PA_DRIVING;
/** Every car a player can drive, in the order the network packet counts them. Add new ones at the end. */
export const WIRE = [...CAMPUS_DRIVES, ...JOKES, SECRET, /* PA-Vacation: commandeered out of traffic */ 'police', 'ambulance', 'foodtruck', 'pizzatruck', 'bus', ...PA_WIRE];
export const PAINT = ['#c9cccd', '#f3f3ef', '#17191c', '#4d545b', '#1d3a5f', '#7d161b', '#23402f', '#857f6d', '#3b2a6b', '#8d4a1d', '#93a4ad', '#b89526'];
export async function loadVehicles() { const N: Record<string, string> = REGION.uw ? NAMES : { ...NAMES, ...PA_MODELS, ...CALLED }; await Promise.all(Object.keys(N).map(async id => { const b = await loadBaked(id); CARS[id] = { name: N[id], len: b.size.z, w: Math.min(b.size.x, id === 'bus' ? 2.6 : id.endsWith('truck') || b.size.z > 6.5 ? 2.4 : 1.95), roof: Math.min(b.size.y, 3), paint: ['sedan', 'sedan2', 'wagon', 'pickup', 'hatch', 'hatch2', 'van', 'compact', 'boxtruck', ...PA_PAINT, ...(REGION.uw ? [] : OWN_PAINT)].includes(id), b }; })); for (const id of JOKES) { const b = REGION.uw ? makeJoke(id) : oddball(id); CARS[id] = { name: (REGION.uw ? { couch: 'motorized couch', hotdog: 'hot dog car', swan: 'swan boat' } : { couch: 'hot tub on wheels', hotdog: 'salmon car', swan: 'geoduck on wheels' })[id], len: b.size.z, w: b.size.x, roof: b.size.y, paint: false, b }; } if (!REGION.uw) { const b = logTruck(); CARS.logtruck = { name: 'log truck', len: b.size.z, w: 2.4, roof: 3, paint: false, b }; { const d = dirtbike(); CARS.dirtbike = { name: 'dirt bike', len: d.size.z, w: .8, roof: 1.2, paint: true, b: d }; } for (const id of FLEET) { const b = planeBaked(id); CARS[id] = { name: FLYERS[id].n, len: b.size.z, w: 1.4, roof: 2.4, paint: false, b }; } for (const id of Object.keys(BOATS) as BoatId[]) CARS[id] = { name: BOATS[id].n, len: BOATS[id].L, w: BOATS[id].B, roof: 1, paint: false, b: boatBaked(id) }; } }
/** Fans out a tinted copy for a single vehicle the player rides. */
export function rideMesh(b: Baked, color: string) { const m = b.roll.clone(); m.onBeforeCompile = b.roll.onBeforeCompile; m.customProgramCacheKey = b.roll.customProgramCacheKey; const i = new THREE.InstancedMesh(b.g.clone(), m, 1); i.geometry.setAttribute('aRoll', new THREE.InstancedBufferAttribute(new Float32Array(1), 1)); i.geometry.setAttribute('aSteer', new THREE.InstancedBufferAttribute(new Float32Array(1), 1)); i.setMatrixAt(0, new THREE.Matrix4()); i.setColorAt(0, new THREE.Color(color)); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; return i; }
