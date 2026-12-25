/** PA-Vacation: the account button and panel on the title screen. Not there at all when the server has no accounts. */
import { G } from '../core/ctx';
import type { SaveState } from '../core/state';
import { btn, h } from '../ui/dom';
import type { UI } from '../ui/ui';
import { account, begin, level, remove, signIn, signOut, type Provider, type Which } from './account';
import { mayPlay } from '../social/gate';
import { open } from '../social/me';
import { CONTACT } from '../../server/rules.js';

const NAME: Record<Provider, string> = { google: 'Google', discord: 'Discord' };
const about = (s: SaveState) => `$${Math.round(s.money).toLocaleString('en-US')}, ${Math.round(s.playtime / 60)} min played, ${new Date(s.savedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`;
/** Before the title screen: finishes a sign-in and brings the saved progress. */
export async function openAccount(ui: UI) {
  const bad = await begin(); if (bad) ui.toast(`Not signed in: ${bad}`, 'warn');
  await level(async (here, cloud): Promise<Which> => { let i = -1; /* closing the question is not an answer: one of the two is about to be replaced */ while (i < 0) i = await ui.choose('This computer and your account have different progress. Which do you want to keep?', [`This computer: ${about(here)}`, `Your account: ${about(cloud)}`]); return i ? 'account' : 'here'; }).catch(e => console.error(e));
}
export function accountButton(ui: UI, bt: (a: string, f: () => void, s?: string) => HTMLElement) { if (account.on) bt(account.signedIn ? 'Account' : 'Sign in', () => panel(ui), account.signedIn ? 'Signed in' : account.required ? 'Needed to play with others' : 'Keeps your progress'); }
export function panel(ui: UI) {
  const { b } = ui.paper('account', account.signedIn ? 'Account' : 'Sign in', true), msg = h('p', 'sub'); msg.setAttribute('role', 'status');
  const priv = h('a', 'sub', 'Privacy notice'); priv.href = 'privacy.html'; priv.target = '_blank'; priv.rel = 'noopener'; const terms = h('a', 'sub', 'Player rules and terms'); terms.href = 'terms.html'; terms.target = '_blank'; terms.rel = 'noopener';
  if (!account.signedIn) {
    b.append(h('p', '', 'Your progress follows you to any computer. Google or Discord gives us your email address, name and picture. Other players only ever see your player name.')); const g = h('div', 'pm'); g.style.marginTop = '14px'; b.append(g);
    // Accounts are for adults, like online play, so the same questions come first: nothing is asked of Google or Discord about anyone who may not play online.
    for (const p of account.providers) g.append(btn(`Continue with ${NAME[p]}`, async () => { if (!await mayPlay(ui)) { /* closing the question is not an answer */ if (open()) msg.textContent = 'Signing in is not available to you. You can still play alone.'; return; } msg.textContent = `Opening ${NAME[p]}…`; signIn(p).catch(() => { msg.textContent = `${NAME[p]} did not answer. Try again.`; G.snd.ui('fail'); }); }));
  } else {
    b.append(h('p', '', 'You are signed in. Progress is saved to your account while you play. Photos stay on this computer.')); const g = h('div', 'pm'), out = btn('Sign out', () => { out.disabled = true; void signOut().then(() => location.reload()); }, 'btn alt'); let sure = false;
    const del = btn('Delete account', () => { if (!sure) { sure = true; del.textContent = 'Delete it for good'; msg.textContent = 'This deletes your saved progress and friends list. It cannot be undone.'; return; } del.disabled = true; void remove().then(ok => { if (ok) location.reload(); else { del.disabled = false; msg.textContent = `That did not work. Try again in a minute, or write to ${CONTACT}.`; G.snd.ui('fail'); } }); }, 'btn alt'); g.style.marginTop = '14px'; g.append(out, del); b.append(g);
  }
  b.append(msg, priv, terms);
}
