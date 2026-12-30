/** Help for color blindness: colors that would look alike are moved apart before they reach the screen. The picture and both maps go through one small filter that the graphics card runs.
 *  How each kind of color blindness sees: Machado, Oliveira and Fernandes, "A Physiologically-based Model for Simulation of Color Vision Deficiency" (2009), at full strength, on linear light. */
export type Tones = 'off' | 'red' | 'green' | 'blue'; type M3 = number[][];
/** red: protanopia, green: deuteranopia, blue: tritanopia. */
export const SEES: Record<Exclude<Tones, 'off'>, M3> = {
  red: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]],
  green: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]],
  blue: [[1.255528, -.076749, -.178779], [-.078411, .930809, .147602], [.004733, .691367, .3039]],
};
/** Where the part of a color that is not seen goes instead. */
const MOVE: Record<Exclude<Tones, 'off'>, M3> = { red: [[0, 0, 0], [.7, 1, 0], [.7, 0, 1]], green: [[1, .7, 0], [0, 0, 0], [0, .7, 1]], blue: [[1, 0, .7], [0, 1, .7], [0, 0, 0]] };
const times = (a: M3, b: M3) => a.map(r => b[0].map((_, j) => r.reduce((s, v, k) => s + v * b[k][j], 0)));
/** Red, green and blue in linear light in, and out. Greys stay as they are. */
export function matrix(k: Exclude<Tones, 'off'>): M3 { const S = SEES[k], lost = S.map((r, i) => r.map((v, j) => (i === j ? 1 : 0) - v)); return times(MOVE[k], lost).map((r, i) => r.map((v, j) => v + (i === j ? 1 : 0))); }
/** The filter for the picture, in the form CSS wants, or ''. */
export function toned(k: Tones): string {
  let s = document.getElementById('tones'); if (k === 'off' || !Object.hasOwn(SEES, k)) { s?.remove(); return ''; }
  if (!s) { document.body.insertAdjacentHTML('beforeend', '<svg id="tones" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="tonesf" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix"/></filter></svg>'); s = document.getElementById('tones')!; }
  s.querySelector('feColorMatrix')!.setAttribute('values', matrix(k).map(r => [...r.map(v => v.toFixed(4)), 0, 0].join(' ')).join(' ') + ' 0 0 0 1 0'); return 'url(#tonesf)';
}
