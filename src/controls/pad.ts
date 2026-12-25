/** Using the game's windows with a controller: the D-pad or left stick moves to the nearest button that way, A presses it, B goes back, LB and RB turn tabs. */
import { G } from '../core/ctx';
import type { UI } from '../ui/ui';
import { openTyping, typingTap } from './typing';

export interface Box { x: number; y: number; w: number; h: number }
/** The best box to move to from one, in a direction. Straight ahead beats near but off to the side; with nothing that way it comes round from the far end. */
export function towards(from: Box, all: Box[], dx: number, dy: number): number {
  const mid = (b: Box) => [b.x + b.w / 2, b.y + b.h / 2], [fx, fy] = mid(from); let best = -1, bs = Infinity, far = -1, fs = -Infinity;
  all.forEach((b, i) => {
    const [x, y] = mid(b), on = (x - fx) * dx + (y - fy) * dy, off = Math.abs((x - fx) * dy) + Math.abs((y - fy) * dx), gap = dx ? Math.max(0, b.y - from.y - from.h, from.y - b.y - b.h) : Math.max(0, b.x - from.x - from.w, from.x - b.x - b.w);
    if (on > 2) { const s = on + gap * 3 + off * .3 + (dx && gap ? 90 : 0); /* sideways stays on its own line if there is anything on it */ if (s < bs) { bs = s; best = i; } } else if (on < -2 && !gap && -on > fs) { fs = -on; far = i; }
  });
  return best >= 0 ? best : far;
}
/** Windows where the stick or the buttons already play a game of their own. There only the D-pad moves, as before. */
const GAMES = new Set(['job', 'kit', 'foot', 'footend', 'barber', 'mog', 'roy']);
export const box = (e: Element): Box => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
export class PadMenus {
  private wait = 0; private seen?: object; private last = new WeakMap<HTMLElement, { e: HTMLElement; b: Box }>();
  constructor(private ui: UI) { }
  private all(el: HTMLElement) { return [...el.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select,a[href]')].filter(q => q.offsetParent && q.tabIndex >= 0); }
  /** The control the player is on. A window that redrew itself has lost it, so the one nearest to where it was takes over. */
  private at(el: HTMLElement, L: HTMLElement[]) {
    const a = document.activeElement as HTMLElement; if (L.includes(a)) return a; const was = this.last.get(el); if (!was) return null; if (L.includes(was.e)) return was.e;
    return L.reduce<HTMLElement | null>((p, q) => { const d = (e: Element) => Math.hypot(box(e).x - was.b.x, box(e).y - was.b.y); return !p || d(q) < d(p) ? q : p; }, null);
  }
  private go(el: HTMLElement, e?: HTMLElement | null) { if (!e) return; e.focus({ preventScroll: true }); this.last.set(el, { e, b: box(e) }); }
  update(dt: number) {
    const I = G.input, m = this.ui.window; if (!m || !I.pad.on || I.capture || I.captureBtn) return; if (this.seen !== m) { this.seen = m; this.wait = .38; /* the press that opened the window does not also move in it */ } const el = m.el, own = GAMES.has(m.kind), map = !!m.pad; m.pad?.(dt); if (this.ui.window !== m) { I.hush(); return; }
    const sx = own || map ? 0 : I.pad.x, sy = own || map ? 0 : I.pad.y, dx = (I.padHeld(15) ? 1 : 0) - (I.padHeld(14) ? 1 : 0) || (Math.abs(sx) > .55 && Math.abs(sx) > Math.abs(sy) ? Math.sign(sx) : 0), dy = dx ? 0 : (I.padHeld(13) ? 1 : 0) - (I.padHeld(12) ? 1 : 0) || (Math.abs(sy) > .55 ? Math.sign(sy) : 0);
    if (!dx && !dy) this.wait = 0; else if (this.wait <= 0 || (this.wait -= dt) <= 0) { this.wait = this.wait === 0 ? .38 : .11; this.move(el, dx, dy); }
    if (I.taps.size) I.hush(); /* first, since a button may press an action for the game itself */
    if (typingTap(el, I.taps)) return;
    if (I.taps.has(0)) { if (m.step) m.step(); else { const L = this.all(el), a = this.at(el, L); if (!a) this.go(el, L[0]); else { this.go(el, a); if (!openTyping(this.ui, a)) a.click(); } } }
    else if (I.taps.has(1) || (I.taps.has(9) && m.kind === 'pause')) this.ui.escape();
    else if (I.taps.has(4)) this.tab(el, -1); else if (I.taps.has(5)) this.tab(el, 1); else if (I.taps.has(6) && !own && !map) this.page(el, -1); else if (I.taps.has(7) && !own && !map) this.page(el, 1);
  }
  private move(el: HTMLElement, dx: number, dy: number) {
    const L = this.all(el), a = this.at(el, L); if (!a) { this.go(el, L[0]); return; }
    if (dx && a instanceof HTMLInputElement && a.type === 'range') { if (dx > 0) a.stepUp(); else a.stepDown(); a.dispatchEvent(new Event('input', { bubbles: true })); this.go(el, a); return; }
    const s = dy ? a.closest('.spane') : null, I = s ? L.filter(q => s.contains(q)) : [], to = I[towards(box(a), I.map(box), dx, dy)]; if (to && (box(to).y - box(a).y) * dy > 2) { this.go(el, to); return; } // in a list that scrolls, every row comes before what is under the list
    const O = s ? L.filter(q => q === a || !s.contains(q)) : L; this.go(el, O[towards(box(a), O.map(box), dx, dy)] ?? a);
  }
  /** The next tab, or the next page of a list that has pages. */
  private tab(el: HTMLElement, d: number) {
    const T = [...el.querySelectorAll<HTMLElement>('.tabs button')], i = T.findIndex(t => t.classList.contains('on')); if (T.length) { T[(i + d + T.length) % T.length].click(); this.go(el, el.querySelector<HTMLElement>('.tabs .on')); return; }
    const Q = tabRow(el), j = Q.findIndex(t => t.ariaPressed === 'true'); if (j >= 0) { Q[(j + d + Q.length) % Q.length].click(); this.go(el, tabRow(el).find(t => t.ariaPressed === 'true')); return; } this.page(el, d);
  }
  /** Turns the page of a list that has pages. */
  private page(el: HTMLElement, d: number) {
    const P = el.querySelectorAll<HTMLButtonElement>('.pgr button'); if (P.length) P[d < 0 ? 0 : P.length - 1].click();
  }
}
/** The tabs along the top of a phone app. */
export const tabRow = (el: HTMLElement) => [...el.querySelector('.ab>.two:has([aria-pressed])')?.querySelectorAll<HTMLElement>('button[aria-pressed]') ?? []];
/** The line of help under a window. */
export function hint(kind: string, tabs: boolean, pages = false) { return kind === 'map' ? 'Left stick: move · RT and LT: zoom · X: set a pin · A: press · B: close' : GAMES.has(kind) ? '' : `A: pick · B: back${tabs ? ' · LB and RB: tabs' : ''}${pages ? ' · LT and RT: pages' : ''}`; }
