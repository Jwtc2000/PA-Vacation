/** Everything that has a key but no controller button or place on the touch screen, as a list to pick from. */
import { G } from '../core/ctx';
import { ACTIONS, type Action } from '../core/input';
import { REGION } from '../core/region';
import { btn, h } from '../ui/dom';
import type { UI } from '../ui/ui';

/** Names that are not in ACTIONS yet are left out, so an action added later shows up by itself. */
const ALWAYS = ['emote', 'photo', 'light', 'cam'], ONLINE = ['chat', 'people', 'mic'], CAMPUS = ['race', 'mission', 'hero', 'pals'], ALONE = ['creative', 'fly', 'undo'];
export function moreList(online: boolean, uw: boolean): Action[] { return [...ALWAYS, ...online ? ONLINE : ALONE, ...uw ? CAMPUS : []].filter((a): a is Action => a in ACTIONS); }
export function moreActions(ui: UI) {
  const { b } = ui.paper('more', 'More actions', true), g = h('div', 'pm two2'); b.append(g);
  for (const a of moreList(G.net.on, REGION.uw)) g.append(btn(ACTIONS[a], () => { ui.close(); G.input.press(a); }, 'btn alt'));
  if (document.fullscreenEnabled) g.append(btn(document.fullscreenElement ? 'Leave full screen' : 'Full screen', () => { ui.close(); if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => { /* not allowed here */ }); }, 'btn alt'));
  (g.firstChild as HTMLElement).focus();
}
