/** What is drawn over a round of Strait Face: the edge of a sea chart, a boat on the tide between the two scores, a tide staff, a life ring, a lighthouse beam and level lines on faces.
 *  Takes the place of the original's film bars and measuring lines (src/mog/stage.ts) and is called the same way. The parts made of page elements are styled in strait.css. */
import { G, clamp } from '../../core/ctx';
import { Stage, THEM, YOU } from '../../mog/stage';
import type { Face } from '../../mog/face';
import { C } from '../palette';
import './strait.css';

/** The original's loud colours, as ours. */
const OWN: Record<string, string> = { '#e8c547': YOU, '#7dffa0': '#a8e6c1', '#ff7a7a': THEM, '#ff9a5a': '#ffd08a' };
export class ChartStage extends Stage {
  private tide: number | null = null; private at = .5; private was = 0; /** 0 to 1: how far the chart's edge has slid in. */ private rim = 0;
  constructor() { super(); this.el.classList.add('sf'); }
  override open(on: boolean) { super.open(on); this.rim = 0; this.tide = null; this.at = .5; }
  override aura(v: number | null, a = '', b = '') { super.aura(v, a, b); this.tide = v; }
  override text(s: string, x: number, y: number, px: number, c?: string, al?: CanvasTextAlign, body?: boolean, wt?: number) { super.text(s, x, y, px, c && (OWN[c] ?? c), al, body, wt); }
  override begin() {
    super.begin(); const { g, w, h, k } = this, now = performance.now() / 1000, dt = Math.min(.1, now - this.was); this.was = now; this.rim += (1 - this.rim) * (1 - Math.exp(-3 * dt)); if (!this.el.classList.contains('on')) return;
    // the scale along the edge of a chart: dark and light minutes between two thin lines
    const m = 15 * k - (1 - this.rim) * 40 * k, T = 9 * k, step = 46 * k; g.lineWidth = 1.5 * k; g.strokeStyle = C.snow; g.fillStyle = C.ink; g.globalAlpha = .92;
    for (const [x, y, L, up] of [[m, m, w - m * 2, 0], [m, h - m - T, w - m * 2, 0], [m, m + T, h - m * 2 - T * 2, 1], [w - m - T, m + T, h - m * 2 - T * 2, 1]] as const) {
      const n = Math.max(1, Math.round(L / step)), s = L / n; g.fillStyle = C.ink; g.fillRect(x, y, up ? T : L, up ? L : T); g.fillStyle = C.snow; for (let i = 0; i < n; i += 2) g.fillRect(up ? x : x + i * s, up ? y + i * s : y, up ? T : s, up ? s : T); g.strokeRect(x, y, up ? T : L, up ? L : T);
    }
    g.globalAlpha = .55; g.strokeRect(m + T * 2, m + T * 2, w - (m + T * 2) * 2, h - (m + T * 2) * 2); g.globalAlpha = 1;
    if (this.tide !== null) { this.at += (this.tide - this.at) * (1 - Math.exp(-2.6 * dt)); this.water(now); }
  }
  /** Who is ahead: each side's water meets under a small boat, and the boat drifts toward the one who is losing. */
  private water(t: number) {
    const { g, w, h, k } = this, L = Math.max(260, w * .36), x = w / 2 - L / 2, y = h * .085, H = 17 * k, X = x + L * clamp(this.at, .03, .97), wave = (q: number) => Math.sin(q / (21 * k) + t * 1.7) * 2.6 * k + Math.sin(q / (9 * k) - t * 2.3) * k;
    g.save(); g.beginPath(); g.roundRect(x, y - 9 * k, L, H + 13 * k, 7 * k); g.clip(); g.fillStyle = C.ink + 'a8'; g.fillRect(x, y - 9 * k, L, H + 13 * k);
    for (const [a, b, c] of [[x, X, YOU], [X, x + L, THEM]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(a, y + H + 9 * k); for (let q = a; q < b + 4; q += 4) g.lineTo(Math.min(q, b), y + 4 * k + wave(q)); g.lineTo(b, y + H + 9 * k); g.fill(); } g.fillStyle = C.snow; g.globalAlpha = .7; g.fillRect(x + L / 2 - k, y - 9 * k, 2 * k, H + 13 * k); g.restore();
    g.save(); g.translate(X, y + 5 * k + wave(X)); g.rotate((wave(X + 8 * k) - wave(X - 8 * k)) / (16 * k)); g.scale(k * 1.25, k * 1.25); g.shadowColor = '#0008'; g.shadowBlur = 5; g.fillStyle = C.snow; g.beginPath(); g.moveTo(-1, -27); g.lineTo(-1, -5); g.lineTo(13, -5); g.fill(); g.beginPath(); g.moveTo(-3, -22); g.lineTo(-3, -5); g.lineTo(-11, -5); g.fill(); g.fillStyle = C.beacon; g.beginPath(); g.moveTo(-16, -3); g.lineTo(17, -3); g.lineTo(11, 6); g.lineTo(-11, 6); g.fill(); g.restore();
  }
  override scores(y: number, t: number) { const Y = this.h * .865, d = 215 * this.k; for (const [v, c, s] of [[y, YOU, -1], [t, THEM, 1]] as const) { const x = this.w / 2 + s * d, g = this.g; g.fillStyle = C.ink + 'd0'; g.beginPath(); g.roundRect(x - 56 * this.k, Y - 32 * this.k, 112 * this.k, 62 * this.k, 5 * this.k); g.fill(); g.fillStyle = c; g.fillRect(x - 56 * this.k, Y + 25 * this.k, 112 * this.k, 5 * this.k); this.text(String(Math.round(v)), x, Y - 1 * this.k, 44, C.snow); } }
  /** The time left: a rope between the two scores, burning down from both ends. */
  override timer(q: number) { const g = this.g, k = this.k, L = 120 * k * clamp(1 - q, 0, 1), x = this.w / 2, y = this.h * .865; g.lineCap = 'round'; g.strokeStyle = C.ink + 'b0'; g.lineWidth = 11 * k; g.beginPath(); g.moveTo(x - 120 * k, y); g.lineTo(x + 120 * k, y); g.stroke(); g.strokeStyle = '#d9c7a0'; g.lineWidth = 6 * k; g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.stroke(); g.strokeStyle = '#8c7850'; g.lineWidth = 1.6 * k; for (let a = -L; a < L; a += 9 * k) { g.beginPath(); g.moveTo(x + a, y + 3 * k); g.lineTo(x + a + 5 * k, y - 3 * k); g.stroke(); } g.lineCap = 'butt'; }
  /** A tide staff: feet up the side, foam where the float should be, and a buoy for the float. */
  override gauge(m: number, z: number, hw: number, hot: number, lab: [string, string] = ['up', 'down']) {
    const g = this.g, k = this.k, H = 430 * k, W = 58 * k, x = this.w * .735, y = this.h * .46 - H / 2, Y = (v: number) => y + H * (1 - v); g.shadowColor = '#0009'; g.shadowBlur = 14 * k; g.fillStyle = C.snow; g.fillRect(x - 6 * k, y - 12 * k, W + 12 * k, H + 24 * k); g.shadowBlur = 0;
    g.fillStyle = YOU; g.globalAlpha = .45 + .55 * hot; g.fillRect(x - 6 * k, Y(z + hw), W + 12 * k, H * hw * 2); g.globalAlpha = 1; g.fillStyle = C.ink; for (let i = 0; i <= 20; i++) { const big = i % 4 === 0; g.fillRect(x, Y(i / 20) - 1.5 * k, (big ? 26 : 13) * k, 3 * k); } g.shadowColor = 'transparent'; g.font = `750 ${19 * k}px 'National Park Variable',sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; for (let i = 0; i <= 5; i++) g.fillText(String(i * 2), x + 33 * k, Y(i / 5));
    const my = Y(m); g.shadowColor = '#000a'; g.shadowBlur = 8 * k; g.fillStyle = C.beacon; g.beginPath(); g.arc(x - 22 * k, my, 17 * k, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = hot > .5 ? '#fff' : C.fog; g.fillRect(x - 39 * k, my - 4 * k, 34 * k, 8 * k); g.fillStyle = C.beacon; g.beginPath(); g.moveTo(x - 8 * k, my - 9 * k); g.lineTo(x + 8 * k, my); g.lineTo(x - 8 * k, my + 9 * k); g.fill();
    this.text(lab[0], x + W + 24 * k, y + 8 * k, 19, '#fff', 'left', true, 650); this.text(lab[1], x + W + 24 * k, y + H - 8 * k, 19, '#fff', 'left', true, 650);
  }
  /** A life ring closing on the buoy in the middle. */
  override ring(q: number, x: number, y: number, ok = 0) {
    const g = this.g, k = this.k, r = 40 * k; if (q <= 0) { g.fillStyle = ok > 0 ? YOU : ok < 0 ? THEM : C.ink + '90'; g.beginPath(); g.arc(x, y, r * .8, 0, 7); g.fill(); g.strokeStyle = C.snow; g.lineWidth = 3 * k; g.setLineDash([7 * k, 6 * k]); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.setLineDash([]); return; }
    const R = r * (1 + q * 3), a = clamp((1 - q) * 2.4, 0, 1), t = -q * 1.4; g.globalAlpha = a; g.lineWidth = 13 * k; g.strokeStyle = C.snow; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); g.strokeStyle = C.beacon; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x, y, R, t + i * Math.PI / 2 - .3, t + i * Math.PI / 2 + .3); g.stroke(); } g.globalAlpha = 1;
  }
  /** A lighthouse at the bottom of the picture turns its beam; the arrow is where the face points. */
  override arc(a: number, t: number, s: number, hot: number) {
    const g = this.g, k = this.k, x = this.w / 2, y = this.h * .8, R = 215 * k, A = (v: number) => -Math.PI / 2 + v * 1.05, f = g.createRadialGradient(x, y, 20 * k, x, y, R); f.addColorStop(0, '#fff3c9'); f.addColorStop(1, '#fff3c900');
    g.globalAlpha = .6 + .4 * hot; g.fillStyle = f; g.beginPath(); g.moveTo(x, y); g.arc(x, y, R, A(t - s), A(t + s)); g.fill(); g.globalAlpha = 1; g.strokeStyle = C.snow; for (let i = -12; i <= 12; i++) { const q = A(i / 12), L = (i % 3 ? 7 : 15) * k; g.lineWidth = (i % 3 ? 1.6 : 2.6) * k; g.beginPath(); g.moveTo(x + Math.cos(q) * R, y + Math.sin(q) * R); g.lineTo(x + Math.cos(q) * (R + L), y + Math.sin(q) * (R + L)); g.stroke(); }
    g.save(); g.translate(x, y); g.fillStyle = C.snow; g.shadowColor = '#0009'; g.shadowBlur = 8 * k; g.beginPath(); g.moveTo(-11 * k, 0); g.lineTo(11 * k, 0); g.lineTo(18 * k, 50 * k); g.lineTo(-18 * k, 50 * k); g.fill(); g.shadowBlur = 0; g.fillStyle = C.beacon; g.fillRect(-13.5 * k, 16 * k, 27 * k, 11 * k); g.fillRect(-14 * k, -4 * k, 28 * k, 5 * k); g.fillStyle = '#fff3c9'; g.fillRect(-8 * k, -15 * k, 16 * k, 11 * k); g.fillStyle = C.beacon; g.beginPath(); g.moveTo(-12 * k, -15 * k); g.lineTo(0, -28 * k); g.lineTo(12 * k, -15 * k); g.fill(); g.rotate(A(a) + Math.PI / 2); g.translate(0, -R - 24 * k); g.fillStyle = hot > .5 ? YOU : '#fff'; g.shadowBlur = 8 * k; g.beginPath(); g.moveTo(0, 20 * k); g.lineTo(-13 * k, -8 * k); g.lineTo(0, -2 * k); g.lineTo(13 * k, -8 * k); g.fill(); g.restore();
  }
  /** A level laid over a face, with a bubble that settles as the score rises: across the mouth, across the eyes, or down the nose. */
  override scan(f: Face, r: number, q: number, c: string, v: number) {
    const e = clamp(q, 0, 1); if (e <= 0) return; const { g, k } = this, P = (n: string) => { const p = f.at(n).project(G.cam); return [(p.x * .5 + .5) * this.w, (.5 - p.y * .5) * this.h] as const; }, [a, b] = r === 0 ? [P('mthL'), P('mthR')] : r === 1 || r === 5 ? [P('outL'), P('outR')] : [P('top'), P('chin')];
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, L = Math.max(150 * k, Math.hypot(b[0] - a[0], b[1] - a[1]) * .5 + 90 * k) * e; let ang = Math.atan2(b[1] - a[1], b[0] - a[0]); if (Math.abs(ang) > Math.PI / 2) ang -= Math.sign(ang) * Math.PI; const off = (100 - clamp(v, 0, 100)) / 100;
    g.save(); g.translate(cx, cy); g.rotate(ang); g.shadowColor = '#000a'; g.shadowBlur = 5; g.strokeStyle = c; g.lineWidth = 2.6 * k; g.setLineDash([12 * k, 7 * k]); g.beginPath(); g.moveTo(-L, 0); g.lineTo(-34 * k, 0); g.moveTo(34 * k, 0); g.lineTo(L, 0); g.stroke(); g.setLineDash([]); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * L, -10 * k); g.lineTo(s * L, 10 * k); g.stroke(); }
    const bx = L + 44 * k; g.fillStyle = C.ink + 'd8'; g.beginPath(); g.roundRect(bx - 32 * k, -12 * k, 64 * k, 24 * k, 12 * k); g.fill(); g.lineWidth = 2 * k; g.stroke(); g.fillStyle = off < .3 ? '#d8f59a' : c; g.beginPath(); g.ellipse(bx + Math.sin(performance.now() / 260) * off * 16 * k, 0, 10 * k, 7 * k, 0, 0, 7); g.fill(); g.shadowBlur = 0; g.restore();
    if (e > .8) { const s = Math.cos(ang) >= 0 ? 1 : -1; this.text(off < .02 ? 'dead level' : `${(off * 9).toFixed(1)}° off level`, cx + Math.cos(ang) * bx * s, cy + Math.sin(ang) * bx * s + 34 * k, 22, '#fff'); }
  }
}
