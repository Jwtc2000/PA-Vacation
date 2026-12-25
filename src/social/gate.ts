/** What stands before online play and before signing in: two questions and the player rules. The questions are neutral on purpose: they do not say what the answers decide,
 *  and nobody is told why when the answer is no. Playing alone never asks. The server asks to see all three (server/social.js). */
import type { UI } from '../ui/ui';
import { btn, h } from '../ui/dom';
import { ABROAD, STATES, agree, answer, offered, open, place, real, setAnswer, setPlace, years } from './me';

/** The age online play is for. */ export const ADULT = 18;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The rules in short. The whole of them, and the terms, are in public/terms.html. */
const SHORT = ['You are 18 or older, and you play from the United States, but not from New York or Louisiana.', 'Be decent: no harassment, threats, hate or sexual content, in chat, by voice or in names.', 'Keep private things private, yours and other people’s: no addresses, phone numbers or passwords.', 'No cheating, no spam and no selling.', 'Whoever breaks the rules can be warned, muted or put out, for a while or for good.', 'Chat is checked by a filter, not read by a person as it happens. Mute, block and report are in the people list.'];
const choice = (label: string, first: string, L: [string, string][]) => { const s = h('select', 'fld'), none = h('option', '', first); s.ariaLabel = label; none.value = ''; s.append(none, ...L.map(([v, t]) => { const o = h('option', '', t); o.value = v; return o; })); return s; };

/** Resolves to true when this player may play online, asking first for whatever it does not know yet. */
export async function mayPlay(ui: UI): Promise<boolean> {
  if (!open() && (!answer() || !place())) await questions(ui); if (!open() && answer() && place()) await rules(ui); return open() === 'yes';
}
function questions(ui: UI): Promise<void> {
  return new Promise(ok => {
    const { b } = ui.paper('age', 'Before you go on', true, () => ok()), f = h('form', 'born'), err = h('p', 'err'), num = (t: string, n: number) => { const q = h('input', 'fld'); q.placeholder = t; q.ariaLabel = t; q.inputMode = 'numeric'; q.maxLength = n; q.autocomplete = 'off'; return q; };
    const askAge = !answer(), askPlace = !place(), m = choice('Month', 'Month', MONTHS.map((t, i) => [String(i + 1), t])), d = num('Day', 2), y = num('Year', 4), s = choice('State', 'Choose one', [...STATES, ABROAD].map(t => [t, t])), go = btn('Continue', () => { }, 'btn'); go.type = 'submit'; s.classList.add('state'); err.setAttribute('role', 'alert');
    if (askAge) f.append(h('p', 'q', 'Your date of birth'), m, d, y); if (askPlace) f.append(h('p', 'q', 'The state you are in'), s); f.append(go);
    f.onsubmit = e => {
      e.preventDefault(); const Y = +y.value, M = +m.value, D = +d.value; if (askAge && (!/^\d{4}$/.test(y.value.trim()) || !M || !real(Y, M, D))) { err.textContent = 'Enter a full date.'; return; } if (askPlace && !s.value) { err.textContent = 'Choose a state.'; return; }
      if (askAge) setAnswer(years(Y, M, D) >= ADULT); if (askPlace) setPlace(offered(s.value)); ui.dropTop();
    };
    b.append(h('p', 'sub', 'Your answers stay on this device. The date and the state are not saved.'), f, err); (askAge ? m : s).focus();
  });
}
function rules(ui: UI): Promise<void> {
  return new Promise(ok => {
    const { b } = ui.paper('rules', 'The rules for playing online', true, () => ok()), l = h('ul', 'sub'), f = h('div', 'pft'), p = h('p', 'sub'), link = (t: string, u: string) => { const a = h('a', '', t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; };
    for (const t of SHORT) l.append(h('li', '', t)); p.append('By choosing “I agree” you accept the ', link('player rules and terms', 'terms.html'), '. The ', link('privacy notice', 'privacy.html'), ' says what is kept about you.');
    const go = btn('I agree', () => { agree(); ui.dropTop(); }); f.append(go, btn('Not now', () => ui.dropTop(), 'btn alt')); b.append(l, p, f); go.focus();
  });
}
