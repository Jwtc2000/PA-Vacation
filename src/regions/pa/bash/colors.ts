/** The colors, names and art of the van bash. Both teams are made up: the Squawks, who scream, and the Ponies, whose van it is. No real team's name, letters, numbers or marks. */
import * as THREE from 'three';
export const NAVY = '#12284a', LIME = '#6fd13a', STEEL = '#9fb0bd', SNOW = '#f3f6f4', ORANGE = '#ee5f1c', BLUE = '#23489c', FONT = '900 {}px "National Park Variable","Overpass Variable",system-ui,sans-serif';
export const font = (px: number) => FONT.replace('{}', String(px));
type C2 = CanvasRenderingContext2D;
export function canvas(w: number, h: number, draw: (c: C2) => void) { const e = document.createElement('canvas'); e.width = w; e.height = h; draw(e.getContext('2d')!); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const poly = (c: C2, f: string, p: number[]) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
/** Our gull, mid-scream: about 200 wide round x, y, looking right. */
export function squawk(c: C2, x: number, y: number, k: number) {
  c.save(); c.translate(x, y); c.scale(k, k); poly(c, SNOW, [-96, 26, -70, -34, -34, -62, 14, -64, 44, -40, 48, -8, 26, 22, 34, 62, -20, 74, -72, 66]);
  poly(c, STEEL, [-96, 26, -72, 4, -46, 24, -52, 40, -24, 40, -34, 58, 34, 62, -20, 74, -72, 66]); poly(c, '#f2b51d', [36, -44, 104, -52, 120, -34, 50, -14]); poly(c, '#f2b51d', [30, 14, 48, -4, 98, 30, 88, 46]); poly(c, '#b3262e', [48, -14, 82, -24, 78, 14, 44, 2]);
  poly(c, NAVY, [-10, -44, 34, -28, 30, -20, -8, -30]); c.fillStyle = LIME; c.beginPath(); c.arc(12, -22, 9, 0, 7); c.fill(); c.fillStyle = NAVY; c.beginPath(); c.arc(15, -22, 4, 0, 7); c.fill();
  c.strokeStyle = LIME; c.lineWidth = 7; c.lineCap = 'round'; for (const a of [-.5, -.1, .3]) { c.beginPath(); c.moveTo(126 + Math.cos(a) * 8, -8 + Math.sin(a) * 40); c.lineTo(126 + Math.cos(a) * 40, -8 + Math.sin(a) * 76); c.stroke(); } c.restore();
}
export function text(c: C2, s: string, x: number, y: number, px: number, f: string, wide = 1e4) { c.fillStyle = f; c.font = font(px); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, wide); }
const zig = (c: C2, y: number, f: string, w = 512, h = 26) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, y + h); for (let x = 0; x <= w; x += h) { c.lineTo(x, y + ((x / h) % 2 ? 0 : h)); } c.lineTo(w, y + h + 14); c.lineTo(0, y + h + 14); c.fill(); };
/** The flags round the lot, 512 by 320. */
export const FLAGS: ((c: C2) => void)[] = [
  c => { c.fillStyle = NAVY; c.fillRect(0, 0, 512, 320); c.fillStyle = LIME; c.fillRect(0, 262, 512, 14); c.fillStyle = STEEL; c.fillRect(0, 284, 512, 8); squawk(c, 226, 134, 1.45); },
  c => { c.fillStyle = LIME; c.fillRect(0, 0, 512, 320); zig(c, 0, NAVY); zig(c, 272, NAVY); text(c, 'GO SQUAWKS', 256, 128, 84, NAVY, 480); text(c, 'BE UNREASONABLY LOUD', 256, 212, 42, NAVY, 470); },
  c => { c.fillStyle = NAVY; c.fillRect(0, 0, 512, 320); c.fillStyle = STEEL; c.fillRect(0, 0, 150, 320); squawk(c, 74, 160, .6); text(c, 'EXTRA', 332, 100, 92, SNOW, 330); text(c, 'FAN', 332, 206, 132, LIME, 330); },
];
/** The Ponies' badge: a horseshoe that hangs the wrong way up, so the luck runs out. */
export function shoe(c: C2, x: number, y: number, r: number, f: string, ink: string) {
  c.save(); c.translate(x, y); c.strokeStyle = f; c.lineWidth = r * .42; c.lineCap = 'butt'; c.beginPath(); c.arc(0, 0, r * .72, Math.PI * .78, Math.PI * 2.22); c.stroke(); c.fillStyle = ink; for (let i = 0; i < 7; i++) { const a = Math.PI * (.9 + i * .2); c.beginPath(); c.arc(Math.cos(a) * r * .72, Math.sin(a) * r * .72, r * .06, 0, 7); c.fill(); } c.restore();
}
