/** The settings window: pages down the side, a search box over them, and what each page changes on the right. The settings themselves are in pages.ts. */
import { G } from '../core/ctx';
import { strip } from '../ui/strip';
import { ACTIONS, type Action, type Mode } from '../core/input';
import { freshSettings } from '../core/state';
import { answer } from '../social/me';
import { friends } from '../social/friends';
import { btn, h } from '../ui/dom';
import type { UI } from '../ui/ui';
import { padName } from '../controls/names';
import { applySettings } from './apply';
import { FIXED, bind } from './bind';
import { PAGES, find, keysOf, page, pageNamed, type Row, type Win } from './pages';

/** The page the player was on last, for as long as the game is open. */
let last = 'Graphics';
export function settings(ui: UI, first = last) {
  const { b, p, hd } = ui.paper('settings', 'Settings', false, () => { stop(); open = false; }), side = h('div', 'sside'), box = h('label', 'sfind'), q = h('input', 'fld'), tabs = h('nav', 'tabs'), main = h('div', 'smain'), pane = h('div', 'spane'), foot = h('footer'), note = h('p', 'sub'), one = btn('', () => reset(false), 'btn alt'), all = btn('', () => { if (sure) reset(true); else { sure = true; all.textContent = 'Yes, reset everything'; note.textContent = 'This puts every setting on every page back, keys too. Your progress stays.'; } }, 'btn alt');
  let cur = pageNamed(first), sure = false, open = true; p.classList.add('sset'); strip(ui, hd, 'Settings'); q.type = 'search'; q.placeholder = 'Find a setting'; q.ariaLabel = 'Find a setting'; q.autocomplete = 'off'; q.maxLength = 40; tabs.ariaLabel = 'Pages of settings'; note.setAttribute('role', 'status'); pane.tabIndex = -1;
  box.append(q); side.append(box, tabs); foot.append(note, one, all); main.append(pane, foot); b.append(side, main);
  const stop = () => { G.input.capture = undefined; G.input.captureBtn = undefined; };
  const x: Win = {
    ui, device: G.input.mode, apply: applySettings, setDevice(m: Mode) { x.device = m; draw(); }, again() { if (open) draw(); },
    /** The next key or button goes to the action. The other device calls it off. */
    rebind(a: Action, k: HTMLButtonElement) {
      stop(); const I = G.input, s = G.set, pad = this.device === 'pad', end = (t = '') => { stop(); draw(); note.textContent = t; };
      if (pad && !I.pad.on) { note.textContent = 'Connect a controller and press any button on it first.'; return; }
      for (const o of pane.querySelectorAll('.wait')) { o.classList.remove('wait'); o.textContent = (o as HTMLElement).dataset.was ?? ''; } k.dataset.was = k.textContent ?? ''; k.classList.add('wait'); k.textContent = pad ? 'Press a button' : 'Press a key'; k.focus();
      const tell = (o?: Action) => o ? I.label(o, this.device) === 'Not set' ? `${ACTIONS[o]} has no button now.` : `Swapped: ${ACTIONS[o]} is now ${I.label(o, this.device)}.` : '';
      I.capture = c => { if (pad || (c === 'Escape' && a !== 'cancel')) { end(); return; } const o = bind(I.keys, s.keys, a, c); applySettings(); end(tell(o)); };
      I.captureBtn = i => { if (!pad) { end(); return; } if (i === FIXED) { end(`${padName(FIXED)} always opens the menu.`); return; } const o = bind(I.pads, s.pads, a, i, -1); applySettings(); end(tell(o)); };
    },
  };
  const own = x; let id = 0; const line = (r: Row, where = '', x: Win = own) => {
    const off = r.off?.() ?? '', c = r.el?.(x), label = c instanceof HTMLInputElement || !!c?.querySelector('input'), e = h(label ? 'label' : 'div', 'row'), t = h('div'), n = `st${id++}`, d = off || r.d; e.dataset.t = r.t; if (r.t) { const T = h('b', '', r.t); T.id = n; t.append(T); } if (where) t.append(h('small', 'where', where)); if (d) { const D = h('small', '', d); D.id = n + 'd'; t.append(D); } e.append(t); if (!c) { e.classList.add('says'); return e; } e.append(c);
    const f = c.matches('.seg') ? c : c.querySelector('input') ?? c; if (c.matches('.seg')) c.setAttribute('role', 'group'); if (c.matches('.seg,.key')) f.setAttribute('aria-labelledby', n); if (d) f.setAttribute('aria-describedby', n + 'd'); if (off) { e.classList.add('off'); for (const i of [c, ...c.querySelectorAll('*')]) if (i instanceof HTMLInputElement || i instanceof HTMLButtonElement) i.disabled = true; } return e;
  };
  /** Draws the page or what was found, and keeps the player's place on it. */
  const draw = (top = false) => {
    if (!open) return; const f = document.activeElement as HTMLElement | null, fr = f && pane.contains(f) ? f.closest<HTMLElement>('.row') : null, F = 'button,input,a', key = fr?.dataset.t, i = fr ? [...fr.querySelectorAll(F)].indexOf(f!) : -1, same = fr ? [...pane.querySelectorAll<HTMLElement>('.row')].filter(r => r.dataset.t === key).indexOf(fr) : 0, at = top ? 0 : pane.scrollTop;
    const words = q.value.trim(); sure = false; note.textContent = ''; all.textContent = 'Reset everything'; one.textContent = `Reset ${cur}`; for (const t of tabs.children) { const on = !words && t.textContent === cur; t.className = on ? 'on' : ''; if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); }
    if (words) { const L = find(words, x); pane.replaceChildren(h('h3', '', L.length ? `${L.length} found` : 'Nothing found'), ...L.length ? L.map(r => line(r.row, `${r.page} › ${r.under}`, r.x)) : [h('p', 'sub', 'Try another word, such as volume, camera or keys.')]); one.hidden = true; }
    else { pane.replaceChildren(...page(cur, x).map(g => { const s = h('section'), H = h('h3', '', g.n); s.append(H); if (g.d) s.append(h('p', 'sub', g.d)); s.append(...g.rows.map(r => line(r))); return s; })); one.hidden = !keysOf(cur, x).length; }
    pane.scrollTop = at; if (key !== undefined) { const r = [...pane.querySelectorAll<HTMLElement>('.row')].filter(r => r.dataset.t === key)[same], L = r?.querySelectorAll<HTMLElement>(F), was = f?.closest('.seg') ? r?.querySelector<HTMLElement>('.on') : L?.[i]; (was ?? tabs.querySelector<HTMLElement>('.on'))?.focus({ preventScroll: true }); }
  };
  const show = (n: string) => { stop(); cur = last = n; q.value = ''; draw(true); if (n === 'Online' && answer() === 'yes') void (G.net.on ? friends.load() : friends.hello()).then(() => { if (cur === 'Online' && !q.value) draw(); }).catch(() => { }); };
  /** Puts back what this page changes, or everything. */
  const reset = (every: boolean) => { stop(); const s = G.set, d = freshSettings(), K = every ? Object.keys(d) as (keyof typeof d)[] : keysOf(cur, x); for (const k of K) (s as unknown as Record<string, unknown>)[k] = d[k]; applySettings(); if (K.includes('mild')) void G.net.social({ op: 'prefs', strict: s.mild }); draw(); note.textContent = every ? 'Every setting is back to how it started.' : `${cur} is back to how it started.`; };
  tabs.append(...PAGES.map(([n]) => btn(n, () => show(n), ''))); q.oninput = () => { stop(); draw(true); };
  q.onkeydown = e => { if (e.code === 'Escape' && q.value) { e.preventDefault(); e.stopPropagation(); q.value = ''; draw(true); } else if (e.code === 'ArrowDown' || e.code === 'Enter') { e.preventDefault(); pane.querySelector<HTMLElement>('button:not(:disabled),input:not(:disabled),a')?.focus(); } };
  // up and down go from row to row, also on sliders and switches, which would otherwise keep the arrow keys to themselves
  pane.addEventListener('keydown', e => { const t = e.target as HTMLElement, d = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0; if (!d || !(t instanceof HTMLInputElement)) return; e.preventDefault(); const L = [...pane.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),a')]; (L[L.indexOf(t) + d] ?? (d < 0 ? tabs.querySelector<HTMLElement>('.on') : one.hidden ? all : one))?.focus(); });
  pane.addEventListener('focusin', e => (e.target as HTMLElement).closest('.row')?.scrollIntoView({ block: 'nearest' }));
  show(cur); tabs.querySelector<HTMLElement>('.on')?.focus();
}
