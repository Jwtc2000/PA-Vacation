/** What each level of picture quality stands for, and the details a player has set apart from it. Numbers only, so that the tests can use it. */
export type Quality = 'low' | 'medium' | 'high' | 'ultra';
/** Sharpness of the sun's shadows. auto: what the quality level uses. */
export type ShadowQ = 'auto' | 'off' | Quality;
/** Sharpness of textures. auto: what the quality level uses. */
export type TexQ = 'auto' | 'low' | 'high';
export interface Shadows { /** Metres around the player with sharp shadows. */ near: number; /** Pixels across that shadow map. */ map: number; /** Metres around the player with plain shadows of buildings and trees. 0: none. */ far: number; /** Pixels across the map for those. */ farMap: number }

export const SHADOWS: Record<Quality, Shadows> = {
  low: { near: 55, map: 1024, far: 0, farMap: 0 },
  medium: { near: 85, map: 2048, far: 260, farMap: 2048 },
  high: { near: 110, map: 3072, far: 420, farMap: 3072 },
  ultra: { near: 130, map: 4096, far: 640, farMap: 4096 },
};
const LEVEL = {
  low: { ground: 80, trees: 35, whole: 10, grass: .35 },
  medium: { ground: 100, trees: 50, whole: 18, grass: .75 },
  high: { ground: 130, trees: 70, whole: 32, grass: 1 },
  ultra: { ground: 160, trees: 90, whole: 45, grass: 1 },
};
/** How far one can see, set along with the quality. */
export const VIEW: Record<Quality, number> = { low: 560, medium: 900, high: 1300, ultra: 1600 };

/** Whether the best models and textures that do not fit on every graphics card are used. */
export const fine = (q?: string) => q === 'high' || q === 'ultra';
export const sharpTex = (s?: { quality: Quality; tex: TexQ }) => !!s && (s.tex === 'auto' ? fine(s.quality) : s.tex === 'high');
export const shadowsOf = (s: { quality: Quality; shadowQ: ShadowQ }): Shadows | null => s.shadowQ === 'off' ? null : SHADOWS[s.shadowQ === 'auto' ? s.quality : s.shadowQ];

/** Everything the quality level and the details come to: distances in metres, grass from 0 to 1. */
export function detail(s: { quality: Quality; shadowQ: ShadowQ; green: number }) {
  const L = LEVEL[s.quality], g = s.green; return { ground: L.ground, trees: L.trees * g, whole: L.whole * g, grass: Math.min(1, L.grass * g), shadows: shadowsOf(s) };
}
