/** Playing in Edge on an Xbox. Edge starts there with the controller as a mouse pointer; the player holds the Menu button and picks "Use game controls" to hand it to the page.
 *  What is documented, what is only reported and what nobody has tried is in docs/pa/XBOX.md. Everything here does nothing in other browsers. */
import { G } from '../core/ctx';
import { h } from '../ui/dom';
import type { UI } from '../ui/ui';
import { echo } from './console';

type Nav = Navigator & { gamepadInputEmulation?: string };
const padDown = () => !!navigator.getGamepads?.().some(g => g?.connected && (g.buttons.some(b => b.pressed) || g.axes.slice(0, 4).some(v => Math.abs(v) > .35)));

export class Xbox {
  private card = h('div', 'xbhelp'); private asked = false; private kept = false;
  constructor(private ui: UI) {
    const [a, b] = ['Playing with the controller', 'Hold the Menu button (☰), then choose “Use game controls”. Hold it again to get the pointer back.']; this.card.append(h('b', '', a), h('span', '', b)); this.card.setAttribute('role', 'status'); this.card.hidden = true; ui.root.append(this.card);
    addEventListener('keydown', e => { if (e.isTrusted && echo(e, padDown())) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    // B is the browser's Back. A spare step in the history takes it, so it closes a window instead of leaving the game.
    for (const t of ['pointerdown', 'keydown'] as const) addEventListener(t, () => this.keep(), true);
    addEventListener('popstate', () => { if (!this.kept) return; this.kept = false; this.keep(); if (G.input.mode === 'pad') return; /* the game has seen the button itself */ if (ui.window) ui.escape(); else if (G.playing && !G.game.scene) ui.pause(); });
    addEventListener('click', e => { if (e.isTrusted) this.ask(); });
  }
  private keep() { if (this.kept) return; this.kept = true; history.pushState({ stay: true }, ''); }
  /** The older Edge handed over the controller when a page asked. Asked after the first press, because that press is what allows sound. */
  private ask() { const n = navigator as Nav; if (this.asked) return; this.asked = true; try { if ('gamepadInputEmulation' in n) n.gamepadInputEmulation = 'gamepad'; } catch { /* the player can still do it by hand */ } }
  update() { const I = G.input; if (G.playing) this.ask(); this.card.hidden = I.mode === 'pad' || I.typed || !!this.ui.root.querySelector('.title.still'); }
}
