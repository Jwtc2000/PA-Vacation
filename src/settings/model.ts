/** The settings that came with Port Angeles, what they start as, and how a stored copy is read back. The original game's own settings are in src/core/state.ts. No imports from the game, so state.ts and the tests can use it. */
import type { Action } from '../core/input';
import type { Tones } from './tones';
import type { ShadowQ, TexQ } from './detail';
import { newAccess, type AccessibilityConfig } from '../skate/contracts/settings';

/** The touch screen's sets of buttons. */
export const LAYOUTS = ['foot', 'car', 'ride', 'skate'] as const;
export type Layout = typeof LAYOUTS[number];
export interface TouchPrefs { /** Of the usual size. */ size: number; /** How solid the buttons are. */ alpha: number; /** Stick on the right, buttons on the left. */ lefty: boolean; /** How far a button was moved: away from its own side of the screen, and up, in CSS pixels. */ at: Partial<Record<Layout, Record<string, [number, number]>>> }

export interface MoreSettings {
  /** Details that can differ from the quality level (detail.ts). */ shadowQ: ShadowQ; tex: TexQ; /** Trees and grass, of the level's usual amount. */ green: number; /** Glow around bright things, and sun rays. */ glow: boolean;
  /** Soft shade where things meet. */ ao: boolean; /** Frames a second at most. 0 is no limit. */ fpsCap: number; /** Less heat: fewer, slightly smaller pictures (heat.ts). */ cool: boolean; showFps: boolean; bright: number;
  /** What the screen shows during play. */ hudMap: boolean; hudStats: boolean; hudHints: boolean; clock24: boolean;
  /** Clicks and chimes of menus. */ uiSnd: number; mono: boolean; /** Quiet while the game is in the background. */ bgMute: boolean; titleMusic: boolean; /** Files of the songs that are never played. */ songsOff: string[];
  /** Controller buttons that differ from the usual ones. -1: none. */ pads: Partial<Record<Action, number>>; padSens: number; touchSens: number; /** How far a stick moves before it counts. */ dead: number; /** One press of Sprint keeps running. */ sprintTap: boolean; touch: TouchPrefs;
  /** Less motion in menus and in the camera. */ calm: boolean; /** Solid boxes behind text over the world. */ solid: boolean; /** How much longer messages stay. */ linger: number; /** Sounds of the world in words (captions.ts). */ soundText: boolean; /** Help for color blindness (tones.ts). */ tones: Tones; /** Marks on the maps differ in shape, not only in color. */ shapes: boolean;
  /** Rain and snow make cars slide (src/regions/pa/slick.ts). */ slick: boolean;
  /** Help for the skateboard (src/skate/contracts/settings.ts). */ skate: AccessibilityConfig;
}
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; /* no screen: tests */ } };
/** A new copy every time, so that changing a list never changes the defaults. A computer set to reduce motion starts calm. */
export const more = (calm = still()): MoreSettings => ({ shadowQ: 'auto', tex: 'auto', green: 1, glow: true, ao: true, fpsCap: 0, cool: false, showFps: false, bright: 1, hudMap: true, hudStats: true, hudHints: true, clock24: false, uiSnd: .8, mono: false, bgMute: false, titleMusic: true, songsOff: [], pads: {}, padSens: 1, touchSens: 1, dead: .16, sprintTap: false, touch: { size: 1, alpha: 1, lefty: false, at: {} }, calm, solid: false, linger: 1, soundText: false, tones: 'off', shapes: false, slick: true, skate: newAccess() });

type Bag = Record<string, unknown>;
const plain = (v: unknown): v is Bag => !!v && typeof v === 'object' && !Array.isArray(v);
/** Puts what was stored over the defaults. A value of the wrong kind is left out, so a damaged or older copy can never stop the game from starting. */
export function over<T extends object>(base: T, was: unknown): T {
  const o = base as Bag; if (!plain(was)) return base;
  for (const [k, v] of Object.entries(was)) { const b = o[k]; if (b === undefined) continue; if (plain(b)) { if (Object.keys(b).length) over(b, v); else if (plain(v)) o[k] = v; /* an open list, such as keys */ } else if (Array.isArray(b) ? Array.isArray(v) : typeof v === typeof b && (typeof v !== 'number' || Number.isFinite(v))) o[k] = v; }
  return base;
}
/** Older copies. The menus' own volume used to follow the effects. A phone used to start without a frame limit, which on a 120 Hz screen was twice the heat for nothing. */
export function older(was: unknown, phone = false) {
  if (!plain(was)) return was; const o = { ...was }; if (o.uiSnd === undefined && typeof o.sfx === 'number') o.uiSnd = o.sfx;
  if (o.shadowQ === undefined && o.shadows === false) o.shadowQ = 'off'; /* a tick box before */
  if (phone && o.cool === undefined && o.fpsCap === 0) o.fpsCap = 60; return o;
}
