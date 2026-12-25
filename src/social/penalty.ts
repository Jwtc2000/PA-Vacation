/** What a player is told when the owner has warned, muted or put them out (server/social.js), and where to write when that looks wrong. */
import { CONTACT } from '../../server/rules.js';
import { G } from '../core/ctx';
import { btn, h } from '../ui/dom';

/** Why an account is closed, and until when. for is a reason for a report, or 'check' while the owner reads what a player wrote about their age. */
export interface Shut { for?: string; till?: number; /** The number of a shut address, for the player to pass on. */ ref?: string }
export type Penalty = { op: 'warn'; why: string } | { op: 'mute'; why: string; till: number } | { op: 'unmute' };
const FOR: Record<string, string> = { harassment: 'harassment or bullying', threats: 'threats', hate: 'hate speech', sexual: 'sexual content', private: 'sharing private details', voice: 'abuse in voice chat', cheating: 'cheating' };
const because = (w = '') => FOR[w] ? ` for ${FOR[w]}` : '', when = (t: number) => new Date(t).toLocaleString([], { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
/** One paragraph for a player whose account is closed. */
export function shutText(d: Shut): string {
  if (d.for === 'check') return `Your account is paused because you wrote that you are under 18. If that is wrong, write to ${CONTACT}.`;
  return `This account is closed${because(d.for)}${d.till ? ` until ${when(d.till)}` : ''}. If you think that is a mistake, write to ${CONTACT}.`;
}
/** For a new account at an address somebody was put out from. It may well be somebody else, so it says how to get in. */
export const addressText = (d: Shut) => `New accounts cannot play from this internet address for now, because someone was put out from it. If that was not you, write to ${CONTACT} with the number ${d.ref ?? ''}.`;
let told = 0;
export function penalty(d: Penalty) {
  if (d.op === 'unmute') { G.ui.toast('You can chat and talk again.'); return; }
  if (d.op === 'mute') { if (performance.now() - told < 4000) return; told = performance.now(); if (G.voice?.on) G.voice.reset(); G.ui.toast(`You are muted${because(d.why)} until ${when(d.till)}. Nobody gets your chat or voice. Questions: ${CONTACT}`, 'warn'); return; }
  // A warning waits until the player is in the game, and comes back at the next visit until they have pressed the button.
  const show = () => {
    if (!G.net.on) return; if (!G.playing || G.ui.top) { setTimeout(show, 1500); return; }
    const { b } = G.ui.paper('warned', 'A warning from the owner', true), ok = btn('I understand', () => { void G.net.social({ op: 'read' }); G.ui.dropTop(); }), a = h('a', 'sub', 'Player rules'), f = h('div', 'pft'); a.href = 'terms.html'; a.target = '_blank'; a.rel = 'noopener';
    b.append(h('p', '', `The owner of the game is warning you${because(d.why)}. Please stop. If it goes on, you will be muted or your account will be closed.`), h('p', 'sub', `If you think this is a mistake, write to ${CONTACT}.`), f); f.append(ok, a); ok.focus();
  };
  show();
}
