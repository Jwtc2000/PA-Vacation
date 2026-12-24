/** Things to grind and ramps to ride, as they are written in files and as the game uses them. */
import { CatmullRomCurve3, Vector3 } from 'three';
import type { Vec3 } from './state';

export const RAIL_KINDS = ['curb', 'ledge', 'rail', 'seawall', 'coping', 'bench', 'wire'] as const;
export type RailKind = typeof RAIL_KINDS[number];

/** A rail as it is stored: made by tools/, or by hand. */
export interface RailData {
  /** The same after every rebuild of the map, because scores and goals remember it: where it came from, then something lasting such as an OpenStreetMap way. For example 'pa:way/123:2' or 'lab:kink'. */
  id: string; kind: RailKind;
  /** x, y, z, x, y, z ... along the top edge that the trucks sit on. At least two points, at least 5 cm apart. */
  p: number[];
  /** Ends where it starts, without repeating the first point. */ closed?: boolean;
  /** Flat and level, one metre long: the side a rider comes from. A curb is ridden from the street. Left out, either side will do. */ out?: Vec3;
}
/** A rail in use. */
export interface GrindSpline {
  id: string; kind: RailKind; curve: CatmullRomCurve3; /** Metres. */ length: number;
  /** Approach normal, level: which side it can be ridden from. Null for either. */ out: Vec3 | null;
  /** Overall slope from start to end in radians, up positive. slopeAt gives it at one place, and that is what changes speed. */ pitch: number;
}
/** Bends sharper than this split a rail in two when it is made, since a smooth curve would cut the corner. Radians. */
export const MAX_BEND = 35 * Math.PI / 180;

/** Null when the data cannot make a rail. */
export function openRail(d: RailData): GrindSpline | null {
  const P: Vector3[] = []; if (!d.id || d.p.length < 6 || d.p.length % 3 || !d.p.every(Number.isFinite)) return null;
  for (let i = 0; i < d.p.length; i += 3) { const v = new Vector3(d.p[i], d.p[i + 1], d.p[i + 2]); if (P.length && v.distanceTo(P[P.length - 1]) < .05) return null; P.push(v); }
  if (d.closed && P.length < 3) return null; const curve = new CatmullRomCurve3(P, !!d.closed, 'centripetal'); curve.arcLengthDivisions = Math.min(2000, Math.max(50, P.length * 20));
  const length = curve.getLength(), a = P[0], b = P[P.length - 1]; return { id: d.id, kind: d.kind, curve, length, out: d.out ?? null, pitch: d.closed ? 0 : Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)) };
}
/** Slope in radians at s metres along, going the way of dir: up positive. */
export function slopeAt(g: GrindSpline, s: number, dir: 1 | -1 = 1) { const t = g.curve.getTangentAt(Math.min(1, Math.max(0, s / g.length))); return Math.atan2(t.y, Math.hypot(t.x, t.z)) * dir; }

/** A ramp, tagged by hand or by the maker of the map, never guessed from the ground while riding. */
export interface RampData {
  id: string; kind: 'quarter' | 'bank' | 'bowl' | 'roll-in'; /** The lip from left to right, seen from the bottom, as in RailData.p. */ lip: number[];
  /** Level, one metre long, from the lip toward the bottom. */ out: Vec3; /** Metres from bottom to lip, and of the curve; a bank has none. */ height: number; radius?: number;
  /** Ramps it can be crossed to, and how. Both ramps list each other. */ to?: { ramp: string; via: 'spine' | 'hip' }[];
}
/** A named jump: cross from one box to the other in the air or on a rail. */
export interface GapData { id: string; n: string; points: number; /** min x, y, z, max x, y, z. */ from: readonly [number, number, number, number, number, number]; to: readonly [number, number, number, number, number, number] }
/** One file of things to skate, for one 128 m map square, a hand-made overlay or the test park. */
export interface SkateSet { v: 1; rails: RailData[]; ramps: RampData[]; gaps: GapData[] }
