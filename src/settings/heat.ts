/** Keeps phones cool. Heat comes from how many pictures a second are drawn and how large they are, so nothing here changes what is in the picture: no picture is drawn that nobody would miss, and cool mode, which the player turns on, draws fewer and slightly smaller ones. */
import { G } from '../core/ctx';
import { isPhone } from '../controls/phone';

/** What cool mode draws: pictures a second at most, and their size against the usual. */
export const COOL = { fps: 30, scale: .85 };
/** The most pictures a second the settings allow. 0 is no limit. */
export const rate = () => { const s = G.set; return !s.cool ? s.fpsCap : s.fpsCap ? Math.min(s.fpsCap, COOL.fps) : COOL.fps; };
/** Size of the 3D picture against the screen. */
export const size = () => G.set.scale * (G.set.cool ? COOL.scale : 1);

/** Pictures a second worth drawing behind a window that stops the game. Alone, the world stands still behind it; with others it goes on. The title screen's slow camera does with 30 on a phone. 0: as many as there are. */
export const behind = (playing: boolean, paused: boolean, online: boolean, phone: boolean) => playing ? paused ? online ? 30 : 10 : 0 : phone ? 30 : 0;
let next = 0, phone: boolean | undefined;
/** Asked before the 3D picture is drawn: true when the one on the screen will do. Menus over it keep the full rate, since they are part of the page. */
export function stands(now: number) {
  const f = behind(G.playing, !!G.ui?.paused, !!G.net?.on, phone ??= isPhone()); if (!f) { next = 0; return false; }
  if (now < next - 2) return true; next = Math.max(next + 1000 / f, now); return false;
}
/** The next picture has to be drawn: a new size empties the canvas. */
export const redraw = () => { next = 0; };

const TOLD = 'uwsim.warm'; let played = 0;
/** Once, after a few minutes on a phone: that there is something to do about a warm one. */
export function hint(dt: number) {
  if (played < 0 || !(phone ??= isPhone())) return; if ((played += dt) < 240 || G.ui.blocking || G.game.scene) return; played = -1;
  try { if (localStorage.getItem(TOLD) || G.set.cool) return; localStorage.setItem(TOLD, '1'); } catch { return; /* storage blocked: it would come up every time */ }
  G.ui.toast('Cool mode uses less power. It is in Settings, under Graphics.', 'note', 'Phone getting warm?');
}
