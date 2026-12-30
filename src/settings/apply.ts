/** Puts the settings into effect and saves them. Called at start-up and after every change. */
import { G } from '../core/ctx';
import { DEFAULT_KEYS, PAD } from '../core/input';
import { saveSettings } from '../core/state';
import { h } from '../ui/dom';
import { rate } from './heat';
import { toned } from './tones';
import './settings.css';

let hears = false;
export function applySettings() {
  if (!hears) { hears = true; document.addEventListener('visibilitychange', () => { if (G.set.bgMute) G.snd.volumes(); }); }
  const s = G.set, I = G.input, root = document.querySelector<HTMLElement>('#ui'), cv = document.querySelector<HTMLElement>('#c'); G.snd.volumes();
  I.sens = s.sens; I.invert = s.invert; I.padSens = s.padSens; I.dead = s.dead; I.tapRun = s.sprintTap; I.keys = { ...DEFAULT_KEYS, ...s.keys }; I.pads = { ...PAD, ...s.pads };
  document.documentElement.style.setProperty('--k', String(s.textScale)); const tone = toned(s.tones); if (cv) cv.style.filter = [s.bright === 1 ? '' : `brightness(${s.bright})`, tone].join(' ').trim();
  for (const [c, on] of [['noMap', !s.hudMap], ['noStats', !s.hudStats], ['noHints', !s.hudHints], ['calm', s.calm], ['solid', s.solid], ['toned', !!tone]] as const) root?.classList.toggle(c, on);
  dispatchEvent(new Event('uw-settings')); saveSettings(s);
}

let last = '';
/** Whether the picture's own settings changed since this was last asked. Setting them up again is slow, and moving a volume slider should not do it. */
export function pictureChanged() { const s = G.set, k = [s.quality, s.view, s.scale, s.auto, s.shadowQ, s.green, s.glow, s.cool].join(); if (k === last) return false; last = k; return true; }

let due = 0, n = 0, from = 0; let el: HTMLElement | undefined;
/** Asked before each frame: true when the limit on frames says to leave this one out. Also counts the frames for the display. */
export function skipFrame(t: number): boolean {
  const cap = rate(); if (cap) { const step = 1000 / cap; if (t < due - step * .3) return true; /* a screen on time to within a few ms is on time */ due = Math.max(due + step, t); }
  n++; if (t - from >= 500) { if (G.set.showFps) { if (!el) { el = h('div', 'fps'); el.setAttribute('aria-hidden', 'true'); G.ui?.root.append(el); } el.textContent = `${Math.round(n * 1000 / (t - from))} fps`; } else if (el) { el.remove(); el = undefined; } n = 0; from = t; }
  return false;
}
/** Automatic resolution aims at 60 frames a second. With a lower limit, a frame that takes that long is not slow. */
export const pace = () => { const cap = rate(); return cap ? Math.min(1, cap / 60) : 1; };
