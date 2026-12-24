/** What a rider is doing, one shape per state. Plain numbers and tuples only, so a state can be saved, replayed, tested without a browser and sent to a server.
 *  Units are the game's: metres, seconds, radians; x east, y up, z south; yaw 0 faces +z. */

/** x, y, z. */
export type Vec3 = readonly [number, number, number];
/** x, y, z, w, as in THREE.Quaternion. */
export type Quat = readonly [number, number, number, number];
export type Stance = 'regular' | 'switch';
/** Which way the rider faces what they are on: chest toward it is front, back toward it is back. */
export type Side = 'front' | 'back';

/** The simulation runs in fixed steps, whatever the frame rate. Everything counted over time is a whole number of these. */
export const HZ = 120, STEP = 1 / HZ;
/** Steps allowed in one frame. The frame loop never passes more than a tenth of a second (src/main.ts). */
export const MAX_STEPS = 12;
/** Top speed over the ground in m/s, for any stat or boost. The server's referee sends a board back above 24 (server/move.js CAPS), so this leaves room for lag. */
export const TOP_SPEED = 20;

/** Shared by every state. */
export interface Body {
  /** Under the middle of the board. */ pos: Vec3; vel: Vec3; /** The board's turn in the world, before flips and grabs. */ rot: Quat; /** The surface under the wheels, or world up in the air. */ up: Vec3;
  stance: Stance; /** The step this state began on, and the one it is at now. */ since: number; tick: number;
}
export interface GroundedRiding extends Body { k: 'GroundedRiding'; /** 0 to 1, loading a pop. */ crouch: number; /** Riding a tagged ramp. */ ramp: string | null; /** Until this step a linking move still keeps the combo. */ linkUntil: number }
export interface Airborne extends Body { k: 'Airborne'; /** Radians turned since take-off. */ spin: number; /** The trick in progress, and how far through it, 0 to 1. */ trick: string | null; part: number; /** Head over heels: turns done, forward positive. */ roll: number; /** Steps since the wheels left, for a late pop. */ off: number }
/** Straight up out of a ramp, held to the plane of its lip until something carries the rider across. */
export interface VertLaunch extends Body { k: 'VertLaunch'; ramp: string; spin: number; trick: string | null; part: number; /** The ramp to land on: the same one, or the far side of a spine or hip, or a bank below. */ to: string; via: 'back' | 'spine' | 'hip' | 'drop' }
export interface RailGrinding extends Body { k: 'RailGrinding'; rail: string; /** Metres along the rail, and the way along it. */ s: number; dir: 1 | -1; trick: string; side: Side; /** Which side the rider came from: +1 is the rail's right, looking along it. */ from: 1 | -1 }
export interface Manualing extends Body { k: 'Manualing'; trick: string; /** Leaning on the nose or the tail. */ end: 'nose' | 'tail' }
export interface WallRiding extends Body { k: 'WallRiding'; /** Out of the wall. */ normal: Vec3; side: Side }
export interface LipStall extends Body { k: 'LipStall'; ramp: string; /** Metres along the lip. */ s: number; trick: string }
export interface OffBoardLocomotion extends Body { k: 'OffBoardLocomotion'; ground: boolean; /** The combo is lost at this step unless the rider is back on; null when there is no combo. */ runOut: number | null }
export interface OffBoardParkour extends Body { k: 'OffBoardParkour'; move: 'ladder' | 'ledge' | 'wallrun' | 'wallflip' | 'doublejump'; normal: Vec3 | null; runOut: number | null }
/** A set fall and getting up again. No ragdoll. */
export interface Bailed extends Body { k: 'Bailed'; why: 'landing' | 'balance' | 'wall' | 'hit'; /** The step the rider is up again. Presses bring it forward. */ upAt: number }

export type SkaterState = GroundedRiding | Airborne | VertLaunch | RailGrinding | Manualing | WallRiding | LipStall | OffBoardLocomotion | OffBoardParkour | Bailed;
export type StateKind = SkaterState['k'];

/** Every change of state that is allowed. Staying in a state is always allowed. A teleport or getting in a car leaves the machine and starts it again. */
export const NEXT: Record<StateKind, readonly StateKind[]> = {
  GroundedRiding: ['Airborne', 'VertLaunch', 'RailGrinding', 'Manualing', 'LipStall', 'OffBoardLocomotion', 'Bailed'],
  Airborne: ['GroundedRiding', 'VertLaunch', 'RailGrinding', 'Manualing', 'WallRiding', 'LipStall', 'OffBoardLocomotion', 'Bailed'],
  VertLaunch: ['GroundedRiding', 'Airborne', 'RailGrinding', 'Manualing', 'WallRiding', 'LipStall', 'OffBoardLocomotion', 'Bailed'],
  RailGrinding: ['GroundedRiding', 'Airborne', 'Manualing', 'OffBoardLocomotion', 'Bailed'],
  Manualing: ['GroundedRiding', 'Airborne', 'VertLaunch', 'RailGrinding', 'LipStall', 'OffBoardLocomotion', 'Bailed'],
  WallRiding: ['GroundedRiding', 'Airborne', 'RailGrinding', 'OffBoardLocomotion', 'Bailed'],
  LipStall: ['GroundedRiding', 'Airborne', 'VertLaunch', 'OffBoardLocomotion', 'Bailed'],
  OffBoardLocomotion: ['GroundedRiding', 'Airborne', 'RailGrinding', 'Manualing', 'OffBoardParkour', 'Bailed'],
  OffBoardParkour: ['Airborne', 'OffBoardLocomotion', 'Bailed'],
  Bailed: ['GroundedRiding', 'OffBoardLocomotion'],
};
export const may = (from: StateKind, to: StateKind) => from === to || NEXT[from].includes(to);
