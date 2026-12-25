/** The paid flying jobs: where each starts, what it asks for and what it pays, and how a dropped crate falls. Numbers only: the server (server/book.js) and the tests read this too. Metres, seconds, dollars. */
import type { Ground } from './flight';

/** land: come down at that field and stop. ring: fly through it, h metres above the sea. drop: let a crate go so that it lands there. */
export interface Leg { k: 'land' | 'ring' | 'drop'; x: number; z: number; n: string; h?: number; /** What the passenger says there, or what to know on the way. */ say?: string; /** Seconds to spare for the climb. */ wait?: number }
export type AirId = 'mail' | 'tour' | 'drop';
export interface AirJob { id: AirId; n: string; place: string; /** One line for the Gigs app. */ t: string; big: string; /** The board beside the planes, and the way it faces. */ board: [number, number, number]; pay: number; legs: Leg[] }

export const AIR: AirJob[] = [
  { id: 'mail', n: 'Mail flight', place: 'Port Angeles airport', t: 'Mail for Lawson Airpark and for the Coast Guard out on the Spit, then home. Land at each and stop. Gentle landings tip better.', big: 'MAIL PILOT WANTED', board: [-4612.4, 144.2, 2.85], pay: 170, legs: [
    { k: 'land', x: 2352, z: 4347, n: 'Lawson Airpark' }, { k: 'land', x: 1264, z: -2548, n: 'Ediz Hook' }, { k: 'land', x: -5074, z: -91, n: 'the airport' } ] },
  { id: 'tour', n: 'Sightseeing flight', place: 'Port Angeles airport', t: 'One passenger, one camera. Fly through the rings over the Spit, the harbor and the college, then land back at the airport. No diving.', big: 'TOUR PILOT WANTED', board: [-4609.6, 145, 2.85], pay: 150, legs: [
    { k: 'ring', x: -2830, z: -1881, h: 190, n: 'the start of the Spit', say: 'So the whole harbor is behind this one strip of sand?' }, { k: 'ring', x: 1750, z: -2560, h: 170, n: 'the end of the Spit', say: 'Hello, Coast Guard! Can they see me waving?' },
    { k: 'ring', x: 215, z: -420, h: 150, n: 'City Pier', say: 'I had lunch down there! Everything is so small!' }, { k: 'ring', x: 1299, z: 1975, h: 300, n: 'Peninsula College', say: 'Oh, look at those mountains. I need a bigger camera.' }, { k: 'land', x: -5074, z: -91, n: 'the airport' } ] },
  { id: 'drop', n: 'Trail crew supply drop', place: 'Lawson Airpark', t: 'Three crates for the trail crews up in the mountains. Fly low over each orange ring and let one go. It ends with the last crate.', big: 'DROP PILOT WANTED', board: [2568.4, 4030, .25], pay: 190, legs: [
    { k: 'drop', x: 418, z: 9372, n: 'Heart O’ the Hills' }, { k: 'drop', x: 4405, z: 11812, n: 'Lookout Rock' }, { k: 'drop', x: -5148, z: 16509, n: 'Hurricane Ridge', say: 'The last one is a mile up, behind higher peaks. Climb before you go.', wait: 220 } ] },
];
/** How near counts: to the middle of a ring in the air (across, and up or down), and of a crate to its target: close enough to be a good one, and too far for anybody to fetch. */
export const HOOP = 45, WIDE = 70, TALL = 60, GOOD = 45, LOST = 130;
/** From the board: how near on foot, and in a plane that stands still. */
export const ASK = 3, ASK_PLANE = 60;
/** Kilometres from the board through every leg. */
export function airKm(j: AirJob) { let d = 0, x = j.board[0], z = j.board[1]; for (const l of j.legs) { d += Math.hypot(l.x - x, l.z - z); x = l.x; z = l.z; } return d / 1000; }
/** The stops that players share when they do one together: all but the way home. One each at most. */
export const shared = (j: AirJob) => j.id === 'drop' ? j.legs : j.legs.slice(0, -1);
/** Seconds that still count as on time: an easy cruise, and time to come round, land and take off again. */
export const airTime = (j: AirJob) => Math.round(airKm(j) * 1000 / 48 + 50 + j.legs.reduce((a, l) => a + (l.k === 'land' ? 60 : 12) + (l.wait ?? 0), 0));

/** A crate under its parachute. */
export interface Crate { x: number; y: number; z: number; vx: number; vy: number; vz: number }
/** Moves it on. True once it is down. */
export function fall(c: Crate, at: Ground, dt: number) { const k = Math.exp(-dt / 1.1); c.vx *= k; c.vz *= k; c.vy += (-11 - c.vy) * (1 - Math.exp(-dt / .8)); c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const g = at(c.x, c.z).y; if (c.y > g) return false; c.y = g; return true; }
/** Where one let go now would come down. */
export function aim(c: Crate, at: Ground) { const o = { ...c }; for (let i = 0; i < 900 && !fall(o, at, .1); i++); return o; }
