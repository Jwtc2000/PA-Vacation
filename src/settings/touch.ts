/** Where the touch buttons sit: the usual places (src/controls/controls.css), with the player's size, side and moves on top. And the screen where they are moved. */
import { G, clamp } from '../core/ctx';
import { buttons } from '../controls/touch';
import { btn, h, seg } from '../ui/dom';
import type { UI } from '../ui/ui';
import { applySettings } from './apply';
import type { Layout, TouchPrefs } from './model';

export interface Spot { x: number; y: number; w: number; h: number }
/** A button's place from its usual one. x and y are the top left corner; W and H are the screen. Bigger buttons spread out from their corner, so they keep their distance, and nothing leaves the screen. */
export function spot(b: Spot, t: Pick<TouchPrefs, 'size' | 'lefty'>, by: readonly [number, number] | undefined, W: number, H: number): Spot {
  const w = b.w * t.size, q = b.h * t.size, right = (W - b.x - b.w) * t.size + (by?.[0] ?? 0), up = (H - b.y - b.h) * t.size + (by?.[1] ?? 0);
  return { x: clamp(t.lefty ? right : W - right - w, 0, Math.max(0, W - w)), y: clamp(H - up - q, 0, Math.max(0, H - q)), w, h: q };
}
export const layoutOf = (kind?: string, skate = false): Layout => !kind ? 'foot' : skate && kind === 'board' ? 'skate' : kind === 'car' || kind === 'plane' ? 'car' : 'ride';
const usual = (t: TouchPrefs, L: Layout) => t.size === 1 && !t.lefty && !Object.keys(t.at[L] ?? {}).length;
const STYLE = ['left', 'top', 'right', 'bottom', 'width', 'height', 'fontSize'] as const;
const done = new WeakMap<HTMLElement, string>();
/** Puts the buttons on show where they belong. Cheap to call every frame: it only works when something changed. */
export function arrange(el: HTMLElement, all: Map<string, HTMLElement>, shown: Partial<Record<string, string>>, kind?: string, skate = false) {
  const t = G.set.touch, L = layoutOf(kind, skate), sig = [L, Object.keys(shown).join(), JSON.stringify(t), innerWidth, innerHeight].join('|'); if (done.get(el) === sig) return; done.set(el, sig);
  el.classList.toggle('lefty', t.lefty); el.style.setProperty('--ta', String(t.alpha)); const on = [...all].filter(([, k]) => !k.hidden); for (const [, k] of all) for (const p of STYLE) k.style[p] = ''; if (usual(t, L)) return;
  const was = on.map(([a, k]) => ({ a, k, b: { x: k.offsetLeft, y: k.offsetTop, w: k.offsetWidth, h: k.offsetHeight }, f: parseFloat(getComputedStyle(k).fontSize) })); // all are read before any is moved
  for (const { a, k, b, f } of was) { const s = spot(b, t, t.at[L]?.[a], el.clientWidth, el.clientHeight); Object.assign(k.style, { left: `${s.x}px`, top: `${s.y}px`, right: 'auto', bottom: 'auto', width: `${s.w}px`, height: `${s.h}px`, fontSize: `${f * t.size}px` }); }
}

const SETS: Record<Layout, { n: string; kind?: string; b: () => Partial<Record<string, string>> }> = {
  foot: { n: 'Walking', b: () => buttons({ mode: 'foot', use: true, ride: true, sab: 'Pick up' }) },
  car: { n: 'Driving', kind: 'car', b: () => buttons({ mode: 'vehicle', kind: 'car' }) },
  ride: { n: 'On wheels', kind: 'bike', b: () => buttons({ mode: 'vehicle', kind: 'bike' }) },
  skate: { n: 'Skateboard', kind: 'board', b: () => buttons({ mode: 'vehicle', kind: 'board', skate: true }) },
};
/** The buttons, to be dragged where the player wants them. Arrow keys move the one in focus. */
export function touchEditor(ui: UI, closed: () => void) {
  const v = ui.modal('touchedit', closed), el = h('div', 'tc tedit'), stick = h('div', 'tstick'), bar = h('div', 'tebar'); let L: Layout = 'foot'; v.classList.add('clear'); stick.append(h('i')); v.append(el, bar);
  const draw = () => {
    const S = SETS[L], b = S.b(), all = new Map<string, HTMLElement>(); el.replaceChildren(stick); done.delete(el); el.classList.toggle('skate', L === 'skate');
    for (const a of ['gas', 'brake', ...Object.keys(b).filter(k => k !== 'gas' && k !== 'brake')]) { if (!b[a]) continue; const k = h('button', `tb tb-${a}`, b[a]); k.type = 'button'; all.set(a, k); el.append(k); hold(k, a); } redo = () => arrange(el, all, b, S.kind, L === 'skate'); redo();
  }; let redo = () => { };
  /** dx toward the middle of the screen, dy up. */
  const move = (a: string, dx: number, dy: number) => { const t = G.set.touch, M = t.at[L] ??= {}, m = M[a] ?? [0, 0]; M[a] = [m[0] + dx, m[1] + dy]; redo(); }, side = () => G.set.touch.lefty ? 1 : -1;
  const hold = (k: HTMLElement, a: string) => {
    let at: [number, number] | null = null; k.onpointerdown = e => { e.preventDefault(); k.focus(); k.setPointerCapture(e.pointerId); at = [e.clientX, e.clientY]; k.classList.add('dn'); };
    k.onpointermove = e => { if (!at) return; const x0 = k.offsetLeft, y0 = k.offsetTop, dx = clamp(e.clientX - at[0], -x0, el.clientWidth - x0 - k.offsetWidth), dy = clamp(e.clientY - at[1], -y0, el.clientHeight - y0 - k.offsetHeight); at = [at[0] + dx, at[1] + dy]; move(a, dx * side(), -dy); };
    k.onpointerup = k.onpointercancel = () => { if (!at) return; at = null; k.classList.remove('dn'); applySettings(); };
    k.onkeydown = e => { const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.code]; if (!d) return; e.preventDefault(); e.stopPropagation(); move(a, d[0] * 8 * side(), -d[1] * 8); applySettings(); };
  };
  bar.append(h('p', '', 'Drag the buttons where you want them.'), seg(L, (Object.keys(SETS) as Layout[]).filter(k => k !== 'skate' || G.veh?.nu).map(k => [k, SETS[k].n]), q => { L = q as Layout; draw(); }), btn('Put these back', () => { delete G.set.touch.at[L]; applySettings(); draw(); }, 'btn alt'), btn('Done', () => ui.close())); draw(); (bar.lastChild as HTMLElement).focus();
}
