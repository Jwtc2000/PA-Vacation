/** The age question before online play. It is neutral on purpose: it asks for a date, does not say what the answer decides, and does not say why when the answer is no.
 *  Playing alone never asks. */
import type { UI } from '../ui/ui';
import { btn, h } from '../ui/dom';
import { answer, real, setAnswer, years } from './me';

/** The age online play is for. */ export const ADULT = 18;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Resolves to true when this player may play online, asking first if it never has. */
export function mayPlay(ui: UI): Promise<boolean> {
  const was = answer(); if (was) return Promise.resolve(was === 'yes');
  return new Promise(ok => {
    let out = false; const { b } = ui.paper('age', 'Your date of birth', true, () => ok(out)), f = h('form', 'born'), err = h('p', 'err'), num = (t: string, n: number) => { const q = h('input', 'fld'); q.placeholder = t; q.ariaLabel = t; q.inputMode = 'numeric'; q.maxLength = n; q.autocomplete = 'off'; return q; };
    const m = h('select', 'fld'), d = num('Day', 2), y = num('Year', 4), none = h('option', '', 'Month'); m.ariaLabel = 'Month'; none.value = ''; m.append(none, ...MONTHS.map((t, i) => { const o = h('option', '', t); o.value = String(i + 1); return o; })); const go = btn('Continue', () => { }, 'btn'); go.type = 'submit'; err.setAttribute('role', 'alert');
    f.append(m, d, y, go); f.onsubmit = e => { e.preventDefault(); const Y = +y.value, M = +m.value, D = +d.value; if (!/^\d{4}$/.test(y.value.trim()) || !M || !real(Y, M, D)) { err.textContent = 'Enter a full date.'; return; } out = years(Y, M, D) >= ADULT; setAnswer(out); ui.dropTop(); };
    b.append(h('p', 'sub', 'Online play asks this once. The date stays on this device and is not saved.'), f, err); m.focus();
  });
}
