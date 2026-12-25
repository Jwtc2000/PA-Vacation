/** "Report a problem" in the menu: a letter to the owner with what they need to find a bug already in it. The player sees every word first and sends it from their own mail; the game sends nothing. */
import { CONTACT } from '../../server/rules.js';
import { G } from '../core/ctx';
import { REGION } from '../core/region';
import { btn, h } from './dom';
import type { UI } from './ui';

/** The lines about the game and the computer. Nobody's name, account or address is in them. */
export function details(o: { map: string; x: number; z: number; riding?: string; online: boolean; screen: string; quality: string; card: string; browser: string; build: string }) {
  return [`Map: ${o.map}, at ${Math.round(o.x)}, ${Math.round(o.z)}${o.riding ? `, in or on: ${o.riding}` : ''}`, `Playing: ${o.online ? 'with others' : 'alone'}`, `Game: ${o.build}`, `Graphics: ${o.quality}, ${o.screen}`, `Graphics card: ${o.card}`, `Browser: ${o.browser}`].join('\n');
}
export const letter = (what: string) => `mailto:${CONTACT}?subject=${encodeURIComponent('Strait Up: a problem')}&body=${encodeURIComponent(`What happened, and what were you doing?\n\n\n\n${what}`)}`;
export function problem(ui: UI) {
  let card = 'unknown'; try { const g = G.r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); card = String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)).slice(0, 120); } catch { /* it stays unknown */ }
  const main = [...document.scripts].map(s => /index-([\w-]{8})\.js/.exec(s.src)?.[1]).find(Boolean) ?? 'unknown', p = G.player.p, t = details({ map: REGION.name, x: p.x, z: p.z, riding: G.veh.cur?.kind, online: G.net.on, screen: `${innerWidth} × ${innerHeight}`, quality: G.set.quality, card, browser: navigator.userAgent, build: main });
  const { b } = ui.paper('problem', 'Report a problem', true), box = h('pre', 'probd', t), a = h('a', 'btn', 'Write an email'), row = h('div', 'pm probr'); a.href = letter(t);
  const cp = btn('Copy the details', () => void navigator.clipboard.writeText(`${t}`).then(() => { cp.textContent = 'Copied'; }, () => { cp.textContent = 'Could not copy'; }), 'btn alt');
  b.append(h('p', '', `Something broken, or a question about a mute or a closed account? Write to ${CONTACT}. The owner of the game reads it.`), h('p', 'sub', 'These details help to find a bug. They go into the email for you to see, and you can take out what you like.'), box, row); row.append(a, cp); a.focus();
}
