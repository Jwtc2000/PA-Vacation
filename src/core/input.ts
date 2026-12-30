/** Named actions over keyboard, mouse and gamepad, with rebinding. */
import { TOUCH_NAMES, padName } from '../controls/names';
import { isXbox } from '../controls/console';
export const ACTIONS = { fwd: 'Move forward', back: 'Move back', left: 'Move left', right: 'Move right', sprint: 'Sprint', walk: 'Walk slowly', crouch: 'Crouch', jump: 'Jump / ollie', flip: 'Backflip (with jump)', use: 'Interact', ride: 'Get on or off wheels', phone: 'Phone', map: 'Map', hero: 'Call Siddarth', pals: 'Husk and Bob', chat: 'Text chat', mic: 'Talk / mute', emote: 'Emotes', people: 'Who is here', race: 'Join a race', mission: 'Join a mission', sab: 'Pick up, throw, use an item', sense: 'Husky Sense (UW Royale)', cam: 'Change camera', horn: 'Bell / wave', light: 'Flashlight', photo: 'Take photo', creative: 'Creative menu (alone)', fly: 'Fly (alone)', undo: 'Remove last spawn (alone)', cancel: 'Back / pause' } as const;
export type Action = keyof typeof ACTIONS;
export const DEFAULT_KEYS: Record<Action, string> = { fwd: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'ShiftLeft', walk: 'AltLeft', crouch: 'KeyC', jump: 'Space', flip: 'KeyX', use: 'KeyE', ride: 'KeyF', phone: 'ArrowUp', map: 'KeyN', hero: 'KeyM', pals: 'KeyO', chat: 'KeyT', mic: 'KeyB', emote: 'KeyG', people: 'Tab', race: 'KeyJ', mission: 'KeyY', sab: 'KeyQ', sense: 'KeyR', cam: 'KeyV', horn: 'KeyH', light: 'KeyL', photo: 'KeyP', creative: 'KeyK', fly: 'KeyZ', undo: 'KeyU', cancel: 'Escape' };
/** Which device the player used last. Prompts name its buttons. */
export type Mode = 'keys' | 'pad' | 'touch';
/** Xbox layout. B (1) crouches in play and goes back in the menus (src/controls/pad.ts); actions without a button are under Menu, More actions. */
export const PAD: Partial<Record<Action, number>> = { jump: 0, flip: 5, cancel: 9, use: 2, ride: 3, phone: 12, map: 8, emote: 13, sprint: 10, cam: 11, horn: 14, light: 15, sab: 4, walk: 6, crouch: 1, sense: 7 };
export class Input {
  down = new Set<string>(); private hit = new Set<Action>(); private padPrev: boolean[] = []; mx = 0; my = 0; wheel = 0; locked = false; keys: Record<Action, string>; pad = { x: 0, y: 0, rx: 0, ry: 0, lt: 0, rt: 0, on: false }; enabled = true; capture?: (code: string) => void; click = false; rmb = false; /** Left button held down while the mouse is captured. */ lmb = false; sens = 1; invert = false; /** The controller's own look speed, how far a stick moves before it counts, and its buttons, with the player's changes. */ padSens = 1; dead = .16; pads: Partial<Record<Action, number>> = { ...PAD }; /** The next controller button goes here instead of to the game. */ captureBtn?: (i: number) => void; /** One press of the sprint key keeps the sprint on until the player stops. */ tapRun = false; private idle = 0; mode: Mode = 'keys'; /** When the controller was last used. */ padAt = -1e4; /** A letter was typed, so there is a keyboard. */ typed = false; /** What the on-screen stick and pedals say (src/controls/touch.ts). */ stick = { x: 0, y: 0, lt: 0, rt: 0 }; /** Gamepad buttons that went down this frame. */ taps = new Set<number>(); /** Pressing the left stick keeps the sprint on until the stick is let go. */ private run = false; private dt = 1 / 60;
  constructor(public el: HTMLElement, keys: Partial<Record<Action, string>>) {
    this.keys = { ...DEFAULT_KEYS, ...keys };
    addEventListener('keydown', e => { if (e.isTrusted) { this.use('keys'); if (/^(Key|Digit)/.test(e.code)) this.typed = true; } if (this.capture) { e.preventDefault(); e.stopImmediatePropagation(); /* the window it was asked from would take Escape as its own */ const c = this.capture; this.capture = undefined; c(e.code); return; } const t = e.target as HTMLElement; if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') { if (e.code !== 'Escape') return; t.blur(); } if (!e.repeat) { this.down.add(e.code); for (const a in this.keys) if (this.keys[a as Action] === e.code) this.hit.add(a as Action); } if (['Space', 'ArrowUp', 'ArrowDown', 'AltLeft'].includes(e.code) || (e.code === 'Tab' && this.enabled)) e.preventDefault(); });
    addEventListener('keyup', e => this.down.delete(e.code)); addEventListener('blur', () => { this.down.clear(); this.lmb = false; });
    addEventListener('mousemove', e => { if (this.locked || this.rmb) { this.mx += e.movementX; this.my += e.movementY; } });
    el.addEventListener('mousedown', e => { if (e.button === 2) this.rmb = true; if (e.button === 0) { if (this.locked) this.click = this.lmb = true; else if (this.enabled) this.lock(); } }); addEventListener('mouseup', e => { if (e.button === 2) this.rmb = false; if (e.button === 0) this.lmb = false; }); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', e => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockerror', () => { this.asked = 0; });
    document.addEventListener('pointerlockchange', () => {
      const had = this.locked, own = this.own; this.locked = document.pointerLockElement === el; this.asked = 0; if (this.locked) { if (!this.wanted) this.release(); return; }
      this.own = false; if (had && !own) this.lost?.();
    });
    // The browser only hands over the mouse around a click or a key press. These run after the button under the mouse has done its work.
    for (const t of ['click', 'keydown'] as const) addEventListener(t, e => { if (!(e instanceof KeyboardEvent && e.code === 'Escape')) this.grab(); });
  }
  /** A window with its own buttons is open, so the mouse stays free until lock() is called. */
  free = false; /** Whether the game is in a state where it may hold the mouse. Set by the game. */ gate: () => boolean = () => true; /** The player took the mouse back with Escape. Not called when the game let go of it, nor when a request failed. */ lost?: () => void;
  /** When the request still waiting for an answer was made. */ private asked = 0; /** The game itself is letting go. */ private own = false; private tryT = 0;
  /** On an Xbox a held pointer would strand a player who has only the controller, so there it waits for a keyboard. */ get wanted() { return this.mode !== 'touch' && (!isXbox || this.typed) && !this.free && this.gate(); }
  use(m: Mode) { if (m === this.mode) return; this.mode = m; dispatchEvent(new Event('uw-input')); }
  private release() { this.own = true; document.exitPointerLock(); }
  /** Asks for the mouse, one request at a time. */
  private grab() {
    const now = performance.now(), ua = (navigator as { userActivation?: { isActive: boolean } }).userActivation; if (this.locked || !this.wanted || (this.asked && now - this.asked < 1000) || (ua && !ua.isActive)) return; this.asked = now;
    try { const p = this.el.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => { this.asked = 0; }); } catch { this.asked = 0; /* pointer lock unavailable: right-drag still looks around */ }
  }
  /** Run once a frame: lets go when a window needs the mouse, and asks again if the last request was refused. */
  sync(dt: number) { if (this.locked) { if (!this.wanted && !this.own) this.release(); this.tryT = .4; } else if ((this.tryT -= dt) <= 0) { this.tryT = .4; this.grab(); } }
  /** The request waits until the current click is dealt with, so closing one window to open the next never takes the mouse in between. */
  lock() { this.free = false; queueMicrotask(() => this.grab()); }
  unlock() { this.free = true; if (this.locked && !this.own) this.release(); }
  poll(dt = 1 / 60) {
    this.dt = Math.min(dt, .1); this.taps.clear(); const s = this.stick;
    const D = this.dead, K = this.keys, tap = this.tapRun && this.mode === 'keys'; if (tap) { if (this.hit.has('sprint')) this.run = !this.run; this.idle = [K.fwd, K.back, K.left, K.right].some(k => this.down.has(k)) ? 0 : this.idle + this.dt; if (this.idle > .5) this.run = false; }
    const g = navigator.getGamepads?.().find(q => q && q.connected && (q.mapping === 'standard' || (isXbox && q.buttons.length > 15 && q.axes.length > 3))), dz = (v: number) => Math.abs(v) < D ? 0 : (v - Math.sign(v) * D) / (1 - D); this.pad.on = !!g; if (!g) { Object.assign(this.pad, { x: s.x, y: s.y, rx: 0, ry: 0, lt: s.lt, rt: s.rt }); this.padPrev = []; if (!tap) this.run = false; return; }
    Object.assign(this.pad, { x: dz(g.axes[0]) + s.x, y: dz(g.axes[1]) + s.y, rx: dz(g.axes[2]), ry: dz(g.axes[3]), lt: Math.max(s.lt, g.buttons[6].value), rt: Math.max(s.rt, g.buttons[7].value) });
    g.buttons.forEach((b, i) => { if (b.pressed && !this.padPrev[i]) this.taps.add(i); }); if (this.captureBtn && this.taps.size) { const f = this.captureBtn, [i] = this.taps; this.captureBtn = undefined; this.taps.clear(); this.padPrev = g.buttons.map(b => b.pressed); this.use('pad'); f(i); return; } if (this.taps.size || g.axes.slice(0, 4).some(v => Math.abs(v) > .35)) { this.use('pad'); this.padAt = performance.now(); } if (this.taps.has(this.pads.sprint ?? -1)) this.run = !this.run; if (Math.hypot(this.pad.x, this.pad.y) < .3 && this.pad.rt < .1 && !tap) this.run = false;
    for (const a in this.pads) { if (this.taps.has(this.pads[a as Action]!)) this.hit.add(a as Action); } this.padPrev = g.buttons.map(b => b.pressed);
  }
  held(a: Action) { return this.enabled && this.raw(a); }
  /** Like held, but also while the game has taken control away, for scripted scenes. */
  raw(a: Action) { return this.down.has(this.keys[a]) || (a === 'sprint' && this.run) || (this.pads[a] !== undefined && this.padHeld(this.pads[a]!)); }
  padHeld(i: number) { return this.pad.on && !!this.padPrev[i]; }
  /** An on-screen button goes down or up. It stands in for the action's key, so everything that asks for the key hears it. */
  hold(a: Action, on: boolean) { if (on) { this.down.add(this.keys[a]); this.hit.add(a); } else this.down.delete(this.keys[a]); }
  /** Forgets this frame's presses, once a window has used them. */
  hush() { this.hit.clear(); }
  pressed(a: Action) { return this.hit.has(a); }
  consume(a: Action) { const r = this.hit.has(a); this.hit.delete(a); return r; }
  press(a: Action) { this.hit.add(a); }
  axis() { if (!this.enabled) return { x: 0, y: 0 }; const x = (this.down.has(this.keys.right) ? 1 : 0) - (this.down.has(this.keys.left) ? 1 : 0) + this.pad.x, y = (this.down.has(this.keys.fwd) ? 1 : 0) - (this.down.has(this.keys.back) ? 1 : 0) - this.pad.y, l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y }; }
  look() { const o = { x: this.mx * .0023 * this.sens, y: this.my * .0023 * this.sens * (this.invert ? -1 : 1) }; this.mx = this.my = 0; if (this.enabled || !this.free) { const f = this.dt * 60; /* the same turn at any frame rate */ o.x += this.pad.rx * .045 * f * this.padSens; o.y += this.pad.ry * .03 * f * this.padSens * (this.invert ? -1 : 1); } return o; }
  end() { this.hit.clear(); this.wheel = 0; this.click = false; }
  /** The name of the button for an action, on the device in use or on the one asked for. */
  label(a: Action, m = this.mode) { if (m === 'pad') { const b = this.pads[a]; return b === undefined ? `Menu › ${ACTIONS[a].replace(' (alone)', '')}` : b < 0 ? 'Not set' : padName(b); } if (m === 'touch') return TOUCH_NAMES[a] ?? `••• › ${ACTIONS[a].replace(' (alone)', '')}`; return this.keys[a].replace(/^Key|^Digit/, '').replace('ArrowUp', '↑').replace('ShiftLeft', 'Shift').replace('Escape', 'Esc').replace('AltLeft', 'Alt'); }
}
