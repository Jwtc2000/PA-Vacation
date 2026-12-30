/** Touch controls: a stick under the left thumb, dragging anywhere else to look, and buttons that change with what the player is doing. */
import { armed } from '../regions/pa/bash/armed';
import { isCopter } from '../regions/pa/planes/flight';
import { G, clamp } from '../core/ctx';
import type { Action } from '../core/input';
import { h } from '../ui/dom';
import type { UI } from '../ui/ui';
import { fly } from '../creative/fly';
import { moreActions } from './more';
import { arrange } from '../settings/touch';
import { touchButtons, touchCss } from '../skate/input';

/** How far the stick moves, in CSS pixels, and how far past that a drag means running. */
const REACH = 52, RUN = 1.5, /** Fingers move less than mice. */ LOOK = 2.6;
/** Stick position for a drag: full tilt at the edge, a small dead spot in the middle, and running well past the edge. */
export function tilt(dx: number, dy: number) { const l = Math.hypot(dx, dy), m = clamp((l / REACH - .12) / .88, 0, 1); return { x: l ? dx / l * m : 0, y: l ? dy / l * m : 0, run: l > REACH * RUN }; }

type Pedal = 'gas' | 'brake';
interface Now { mode: string; kind?: string; use?: boolean; ride?: boolean; sab?: string; held?: boolean; /** On a board with the new skating (src/skate/play.ts). */ skate?: boolean; low?: boolean; fly?: boolean; photo?: boolean; /** In a helicopter. */ rotor?: boolean }
/** The buttons on show, and what each says. */
export function buttons(n: Now): Partial<Record<Action | Pedal, string>> {
  if (n.photo) return { use: 'Shoot', photo: 'Done' };
  if (n.mode === 'sit') return { jump: 'Stand' };
  if (n.mode === 'vehicle' && n.kind === 'car') return { gas: 'Gas', brake: 'Brake', jump: 'Hand­brake', sprint: 'Fast', horn: 'Horn', ride: 'Exit' };
  if (n.mode === 'vehicle' && n.kind === 'plane') return { gas: n.rotor ? 'Ahead' : 'Gas', brake: n.rotor ? 'Back' : 'Brake', jump: 'Up', crouch: 'Down', ...n.ride ? { ride: 'Exit' } : {} };
  if (n.mode === 'vehicle' && n.kind === 'boat') return { sprint: 'Fast', ...n.use ? { use: 'Use' } : {}, ...n.ride ? { ride: 'Ashore' } : {} };
  if (n.mode === 'vehicle' && n.kind === 'board' && n.skate) return touchButtons();
  if (n.mode === 'vehicle' && n.kind === 'board') return { jump: 'Ollie', use: 'Trick', flip: 'Flip', sprint: 'Push', ride: 'Exit' };
  if (n.mode === 'vehicle') return { jump: 'Jump', flip: 'Flip', sprint: n.kind === 'scooter' ? 'Drift' : 'Fast', horn: 'Bell', ride: 'Exit' };
  if (n.mode !== 'foot') return n.use ? { use: 'Use' } : {};
  if (n.fly) return { jump: 'Up', walk: 'Down', fly: 'Stop flying' };
  if (n.held) return { jump: 'Jump', sab: 'Throw', flip: 'Set down' };
  return { jump: 'Jump', flip: 'Flip', crouch: n.low ? 'Stand' : 'Crouch', ride: n.ride ? 'Ride' : 'Board', ...n.use ? { use: 'Use' } : {}, ...n.sab ? { sab: 'Grab' } : {} };
}
const ALL: (Action | Pedal)[] = ['gas', 'brake', 'jump', 'use', 'ride', 'sab', 'flip', 'crouch', 'sprint', 'horn', 'photo', 'walk', 'fly', 'sense'];

export class Touch {
  private el = h('div', 'tc'); private base = h('div', 'tstick'); private knob = h('i'); private turn = h('p', 'tturn', 'Turn your phone sideways to play'); private b = new Map<Action | Pedal, HTMLButtonElement>(); private on = new Map<Action | Pedal, number>(); private move: { id: number; x: number; y: number } | null = null; private looks = new Map<number, { x: number; y: number; x0: number; y0: number; t: number }>(); private shown = false; private running = false; private gap = 0; /** Whether the sprint is down because of us, not a key. */ private fast = false;
  constructor(private ui: UI) {
    const { el, base } = this; el.hidden = true; base.append(this.knob); el.append(base); ui.root.prepend(el); ui.root.append(this.turn); { const s = document.createElement('style'); s.textContent = touchCss(); document.head.append(s); }
    for (const a of ALL) { const k = h('button', `tb tb-${a}`); k.type = 'button'; k.tabIndex = -1; k.hidden = true; k.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (this.on.has(a)) return; k.setPointerCapture(e.pointerId); this.on.set(a, e.pointerId); this.press(a, true); }; k.onpointerup = k.onpointercancel = k.onlostpointercapture = e => { if (this.on.get(a) === e.pointerId) this.free(a); }; this.b.set(a, k); el.append(k); }
    const top = h('div', 'ttop'), t = (n: string, f: () => void) => { const k = h('button', '', n); k.type = 'button'; k.tabIndex = -1; k.onclick = f; top.append(k); return k; }, tap = (a: Action) => () => G.input.press(a);
    t('Menu', tap('cancel')); t('Phone', tap('phone')).classList.add('tph'); t('View', tap('cam')); t('•••', () => moreActions(ui)).ariaLabel = 'More actions'; el.append(top);
    el.onpointerdown = e => {
      if ((e.target as HTMLElement).closest('button')) return; e.preventDefault(); el.setPointerCapture(e.pointerId); const left = (G.set.touch.lefty ? innerWidth - e.clientX : e.clientX) < innerWidth * .42 && e.clientY > innerHeight * .3;
      if (left && !this.move && !this.ui.photoMode) { this.move = { id: e.pointerId, x: e.clientX, y: e.clientY }; base.style.left = `${e.clientX}px`; base.style.top = `${e.clientY}px`; base.classList.add('on'); this.steer(0, 0); }
      else { this.looks.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp }); this.gap = 0; }
    };
    el.onpointermove = e => {
      if (this.move?.id === e.pointerId) { this.steer(e.clientX - this.move.x, e.clientY - this.move.y); return; } const l = this.looks.get(e.pointerId); if (!l) return; const dx = e.clientX - l.x, dy = e.clientY - l.y; l.x = e.clientX; l.y = e.clientY;
      if (this.looks.size === 1) { const k = LOOK * G.set.touchSens / G.set.sens; /* the finger has a speed of its own, not the mouse's */ G.input.mx += dx * k; G.input.my += dy * k; return; }
      const [a, b] = [...this.looks.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (this.gap && Math.abs(d - this.gap) > 14) { G.input.wheel -= Math.sign(d - this.gap); this.gap = d; } else if (!this.gap) this.gap = d; // two fingers bring the camera nearer or further
    };
    el.onpointerup = el.onpointercancel = e => { if (this.move?.id === e.pointerId) { this.rest(); return; } this.looks.delete(e.pointerId); this.gap = 0; };
    // the small map opens the big one, and the lines that say what a button would do can be tapped themselves
    ui.root.addEventListener('click', e => { if (G.input.mode !== 'touch' || !G.playing || ui.window) return; const q = e.target as HTMLElement; const a = q.closest<HTMLElement>('.prm [data-a]')?.dataset.a; if (a) G.input.press(a as Action); else if (q.closest('.mini')) G.input.press('map'); });
    addEventListener('blur', () => this.drop()); addEventListener('uw-input', () => { if (G.input.mode !== 'touch') this.drop(); });
  }
  private press(a: Action | Pedal, on: boolean) { const I = G.input; this.b.get(a)!.classList.toggle('dn', on); if (a === 'gas') I.stick.rt = on ? 1 : 0; else if (a === 'brake') I.stick.lt = on ? 1 : 0; else if (a === 'sprint') this.sprint(); else I.hold(a, on); }
  private free(a: Action | Pedal) { if (this.on.delete(a)) this.press(a, false); }
  private sprint() { const w = this.running || this.on.has('sprint'); if (w !== this.fast) { this.fast = w; G.input.hold('sprint', w); } }
  private steer(dx: number, dy: number) {
    const k = G.veh.cur?.kind, car = k === 'car' || k === 'plane', q = tilt(dx, dy), l = Math.hypot(dx, dy) || 1, s = Math.min(1, REACH / l), I = G.input; I.stick.x = q.x; I.stick.y = car ? 0 : q.y; /* the pedals drive a car or a plane, so steering never brakes it */
    this.running = q.run && !G.veh.cur; this.base.classList.toggle('run', this.running); this.sprint(); this.knob.style.transform = `translate(${dx * s}px,${dy * s}px)`;
  }
  private rest() { this.move = null; G.input.stick.x = G.input.stick.y = 0; this.running = false; this.sprint(); this.base.classList.remove('on', 'run'); this.base.style.left = this.base.style.top = this.knob.style.transform = ''; }
  /** Lets go of everything. */
  private drop() { for (const a of [...this.on.keys()]) this.free(a); this.rest(); this.looks.clear(); }
  update() {
    const I = G.input, touch = I.mode === 'touch', ui = this.ui, on = touch && G.playing && !ui.window && !ui.hidden && !G.game?.scene && !G.chess?.on && !G.mog?.on && !G.foot?.on;
    if (on !== this.shown) { this.shown = on; this.el.hidden = !on; if (!on) this.drop(); } this.turn.hidden = !(touch && G.playing && innerHeight > innerWidth && innerWidth < 600); if (!on) return;
    const P = G.player, pr = G.game.prompts, W = buttons({ mode: P.mode, kind: G.veh.cur?.kind, skate: !!G.veh.nu, use: armed.on || pr.some(p => p.key !== 'ride'), ride: pr.some(p => p.key === 'ride'), sab: G.carry.prompt(), held: !!G.carry.kind, low: P.crouch?.want, fly: fly.on, photo: ui.photoMode, rotor: isCopter(G.veh.cur?.type ?? '') });
    this.el.classList.toggle('skate', !!G.veh.nu && G.veh.cur?.kind === 'board'); this.el.classList.toggle('plane', G.veh.cur?.kind === 'plane'); for (const [a, k] of this.b) { const t = W[a]; if (k.hidden !== !t) { k.hidden = !t; if (!t) this.free(a); } if (t && k.textContent !== t) k.textContent = t; } this.base.hidden = ui.photoMode; arrange(this.el, this.b, W, G.veh.cur?.kind, !!G.veh.nu);
  }
}
