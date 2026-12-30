/** Everything besides keyboard and mouse: notices which device is in use, runs the controller menus and the touch controls. */
import { G } from '../core/ctx';
import { h } from '../ui/dom';
import type { UI } from '../ui/ui';
import { PadMenus, hint, tabRow } from './pad';
import { Touch } from './touch';
import { KEYS_HINT } from './typing';
import { isXbox } from './console';
import { Xbox } from './xbox';
import './controls.css';

class Controls {
  private pads!: PadMenus; private touch!: Touch; private ui!: UI; private xbox?: Xbox; private help = h('div', 'padhelp');
  init(ui: UI) {
    this.ui = ui; this.pads = new PadMenus(ui); this.touch = new Touch(ui); const I = G.input, root = ui.root, show = () => { root.dataset.input = I.mode; }; show(); root.append(this.help); addEventListener('uw-input', show); if (isXbox) this.xbox = new Xbox(ui); const mouse = () => { if (!isXbox || performance.now() - I.padAt > 1000) I.use('keys'); }; /* on an Xbox the pointer is the controller too */
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') I.use('touch'); else if (e.pointerType === 'mouse') mouse(); }, true); addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && Math.hypot(e.movementX, e.movementY) > 3) mouse(); });
    addEventListener('gamepadconnected', e => { if (G.playing) ui.toast(e.gamepad.mapping === 'standard' ? 'A jumps, X interacts, Y gets on and off wheels. Menu has the rest.' : 'This browser does not know this controller’s buttons. Try Chrome or Edge.', 'note', 'Controller connected'); });
    addEventListener('gamepaddisconnected', () => { if (I.mode !== 'pad') return; I.use('keys'); if (!G.playing) return; if (!ui.blocking && !G.game.scene) ui.pause(); ui.toast('Controller disconnected', 'warn'); });
  }
  update(dt: number) {
    const I = G.input, ui = this.ui; this.pads.update(dt); if (ui.photoMode && I.taps.has(1)) { I.consume('crouch'); I.press('cancel'); } this.touch.update(); this.xbox?.update();
    const m = ui.window, t = m && I.mode === 'pad' ? m.el.querySelector('.pkout') ? KEYS_HINT : hint(m.kind, !!m.el.querySelector('.tabs') || !!tabRow(m.el).length, !!m.el.querySelector('.pgr')) : ''; if (this.help.textContent !== t) this.help.textContent = t;
  }
}
export const controls = new Controls();
