/** Writing and choosing from a list with a controller: A on a box to write in opens these keys, A on a list opens its choices. */
import { G } from '../core/ctx';
import { btn, h } from '../ui/dom';
import type { UI } from '../ui/ui';

const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl\'', 'zxcvbnm,.?', '!-_@#&:()/'];
export const keyRows = (digits: boolean) => digits ? ['123', '456', '789', '0'] : ROWS;
/** The text after a key, no longer than the box allows (-1: no limit). */
export const typed = (was: string, k: string, max: number) => k === '⌫' ? [...was].slice(0, -1).join('') : max >= 0 && was.length + k.length > max ? was : was + k;

/** The open keys. Buttons that save the trip across them: X deletes, Y is a space, LB is Shift, Menu is Done. */
let keys: { el: HTMLElement; tap: (i: number) => boolean } | undefined;
export const typingTap = (el: HTMLElement, taps: Set<number>) => { if (keys?.el !== el) return false; for (const i of taps) if (keys.tap(i)) return true; return false; };
export const KEYS_HINT = 'A: type · X: delete · Y: space · LB: capitals · Menu: done · B: close';

const writes = (e: HTMLElement): e is HTMLInputElement => e instanceof HTMLInputElement && !e.readOnly && ['text', 'search', 'number', 'email', 'tel', 'url', 'password'].includes(e.type);
/** Opens what the control needs. False when a press is all it needs. */
export function openTyping(ui: UI, e: HTMLElement) { if (e instanceof HTMLSelectElement) { list(ui, e); return true; } if (writes(e)) { board(ui, e); return true; } return false; }

function board(ui: UI, q: HTMLInputElement) {
  const digits = q.inputMode === 'numeric' || q.type === 'number', el = ui.modal('padkeys'), box = h('div', 'pkeys' + (digits ? ' num' : '')), out = h('p', 'pkout'), grid = h('div', 'pkgrid'); let up = !digits && !q.value;
  const show = () => { out.textContent = q.value || q.placeholder; out.classList.toggle('no', !q.value); for (const b of grid.querySelectorAll<HTMLElement>('[data-k]')) b.textContent = up ? b.dataset.k!.toUpperCase() : b.dataset.k!; };
  const put = (k: string) => { q.value = typed(q.value, up ? k.toUpperCase() : k, q.maxLength); if (k !== '⌫') up = false; q.dispatchEvent(new Event('input', { bubbles: true })); show(); };
  const done = () => { ui.dropTop(); if (!q.isConnected) return; q.focus({ preventScroll: true }); const f = q.form; /* a box with no button of its own waits for Enter */ if (f && !f.querySelector('button:not([type=button])')) f.requestSubmit(); };
  const shift = () => { up = !up; show(); };
  for (const r of keyRows(digits)) { const w = h('div', 'pkrow'); for (const k of r) { const b = btn(k, () => put(k), ''); b.dataset.k = k; w.append(b); } grid.append(w); }
  const w = h('div', 'pkrow'), del = btn('⌫', () => put('⌫'), ''); del.ariaLabel = 'Delete'; if (!digits) w.append(btn('Shift', shift, ''), btn('Space', () => put(' '), 'wide')); w.append(del, btn('Done', done, 'fin')); grid.append(w);
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', q.ariaLabel || q.placeholder || 'Keys'); box.append(out, grid); el.append(box); show(); (grid.querySelector('button') as HTMLElement).focus();
  keys = { el, tap: i => { if (i === 2) put('⌫'); else if (i === 3 && !digits) put(' '); else if (i === 4 && !digits) shift(); else if (i === 9) done(); else return false; G.snd.ui('click'); return true; } };
}
function list(ui: UI, s: HTMLSelectElement) {
  const el = ui.modal('padkeys'), box = h('div', 'pkeys list'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', s.ariaLabel || 'Choose one'); let at: HTMLElement | undefined;
  [...s.options].forEach((o, i) => { if (o.disabled || (!o.value && i === 0)) return; const b = btn(o.text, () => { ui.dropTop(); s.selectedIndex = i; for (const t of ['input', 'change']) s.dispatchEvent(new Event(t, { bubbles: true })); s.focus({ preventScroll: true }); }, i === s.selectedIndex ? 'on' : ''); if (!at || i === s.selectedIndex) at = b; box.append(b); }); el.append(box); at?.focus();
}
