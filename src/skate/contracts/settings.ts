/** The rider's stats and the settings that make skating easier, harder or just different. */
export const STATS = ['ollie', 'speed', 'air', 'hangtime', 'spin', 'flip', 'switch', 'balance'] as const;
export type Stat = typeof STATS[number];
export const STAT_TOP = 10;
/** Each stat from 0 to 10. earned grows by doing the thing and never falls. set is what the player dialled in the pause menu, up to what is earned; the game uses set. Every move works at 0. */
export interface SkaterStats { v: 1; earned: Record<Stat, number>; set: Record<Stat, number> }
export const newStats = (n = 3): SkaterStats => { const r = () => Object.fromEntries(STATS.map(s => [s, n])) as Record<Stat, number>; return { v: 1, earned: r(), set: r() }; };

export interface AccessibilityConfig {
  v: 1; perfectBalance: boolean; noBails: boolean; /** Up at once after a fall. */ instantRecovery: boolean; alwaysSpecial: boolean;
  /** Minutes in a timed run. */ runMinutes: 2 | 5 | 10 | 60;
  /** How fast skating goes, .5 to 3. Only alone: other players and the server share one clock. */ pace: number;
  /** Weather changes how the wheels hold. Off unless asked for. */ realGrip: boolean;
  /** Degrees added to the game's own field of view, and how the camera follows. Look only. */ fov: number; camera: 'near' | 'far' | 'low';
  /** Look only. */ hud: { score: boolean; balance: boolean; special: boolean; trickNames: boolean };
}
export const PACE = [.5, 3] as const;
export const newAccess = (): AccessibilityConfig => ({ v: 1, perfectBalance: false, noBails: false, instantRecovery: false, alwaysSpecial: false, runMinutes: 2, pace: 1, realGrip: false, fov: 0, camera: 'near', hud: { score: true, balance: true, special: true, trickNames: true } });
/** Whether runs count on a shared board. Stories, goals and unlocks never look at this. */
export const ranked = (a: AccessibilityConfig) => !a.perfectBalance && !a.noBails && !a.instantRecovery && !a.alwaysSpecial && a.runMinutes === 2 && a.pace === 1 && !a.realGrip;
