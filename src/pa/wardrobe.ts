/** The character screen of the Port Angeles maps: six bodies, clothes in cloth colours, hats, hair, beards and glasses, on three tabs beside the turning preview.
 * Same behaviour as character() in ui/menu.ts, which hands over to this one outside the campus: changes apply when the player presses Done, to the player and for everyone else. */
import { G } from '../core/ctx';
import { HAIR_TINTS, SKIN_HUE, manifest, type Look } from '../npc/chars';
import { CLOTH, FACE, GLASSES, HATC, HATS, LEGWEAR, freshLook } from '../regions/pa/people';
import { btn, h } from '../ui/dom';
import { preview } from '../ui/menu';
import type { UI } from '../ui/ui';

const BODIES: [string, string][] = [['f0', 'Slim A'], ['f1', 'Full A'], ['f2', 'Older A'], ['m0', 'Slim B'], ['m1', 'Full B'], ['m2', 'Older B']];
const NAMES: Record<string, string> = { crew: 'Crew cut', swept: 'Swept up', sidepart: 'Side part', rows: 'Braided rows', waves: 'Waves', tidebob: 'Short bob', shoulder: 'Shoulder length', long: 'Long', fringe: 'Bangs', plait: 'Pulled back', puffs: 'Two puffs', beanie: 'Beanie', cap: 'Cap', bucket: 'Rain hat', beard: 'Beard', moustache: 'Moustache', glasses: 'Square', shades: 'Round' };
const HAIRS = [...HAIR_TINTS.slice(0, 6), '#6b6a6c', '#a9a9ac', '#d3d1cc', HAIR_TINTS[7]], TONES = [3, 0, 4, 2, 1, 5]; /* light to dark */
/** Puts a look on another body with the same clothes and hair, found by name because each body lists them in its own order. */
export function onBody(l: Look, shape: string, m = manifest) {
  const o = m.shapes[l.shape][l.outfit % m.shapes[l.shape].length].name, H = m.hair[l.shape], n = l.hair < 0 ? '' : H[l.hair % H.length].name; l.shape = shape; l.outfit = Math.max(0, m.shapes[shape].findIndex(q => q.name === o)); if (n) l.hair = Math.max(0, m.hair[shape].findIndex(q => q.name === n)); setExtras(l, (l.x ?? []).filter(x => m.extra?.[shape]?.[x])); return l;
}
const setExtras = (l: Look, x: string[]) => { if (x.length) l.x = x; else delete l.x; };
/** The one of a group (hats, beards or glasses) that a look has on, and a change of it. */
export const has = (l: Look, group: string[]) => l.x?.find(x => group.includes(x)) ?? '', put = (l: Look, group: string[], v: string) => setExtras(l, [...(l.x ?? []).filter(x => !group.includes(x)), ...v ? [v] : []]);

export function wardrobe(ui: UI, done?: () => void) {
  const s = G.s, L: Look = { ...s.look }; let name = s.name, tab = 'Clothes'; if (!manifest.shapes[L.shape]) L.shape = L.shape[0] + '0'; L.outfit %= manifest.shapes[L.shape].length; if (L.hair >= 0) L.hair %= manifest.hair[L.shape].length;
  const pv = preview(() => L), { b } = ui.paper('wardrobe', 'Character', false, () => pv.stop()), w = h('div', 'mk'), l = h('div'); w.append(l, pv.el); b.append(w);
  const nm = h('input', 'fld'); nm.maxLength = 16; nm.placeholder = 'Your name'; nm.ariaLabel = 'Your name, shown to other players'; nm.value = name; nm.oninput = () => name = nm.value; nm.autocomplete = 'off'; nm.disabled = G.playing && G.net.on;
  const err = h('p', 'err'), row = (t: string, ...e: HTMLElement[]) => { const r = h('div', 'row'); r.append(h('b', '', t), ...e); l.append(r); };
  const step = (n: string, lab: string, f: (d: number) => void) => { const q = h('div', 'stp'), one = (d: number, c: string, t: string) => { const k = btn(c, () => { f(d); draw(n + d); }, 'btn alt'); k.ariaLabel = `${t} ${n}`; k.dataset.k = n + d; return k; }; q.append(one(-1, '‹', 'Previous'), h('span', '', lab), one(1, '›', 'Next')); return q; };
  const pick = (n: string, lab: string[], cur: number, f: (i: number) => void) => step(n, lab[cur] ?? lab[0], d => f((Math.max(0, cur) + d + lab.length) % lab.length));
  const sw = (n: string, C: string[], cur: number, f: (i: number) => void) => { const e = h('div', 'sw'); C.forEach((c, i) => { const k = btn('', () => { f(i); draw(n + i); }, i === cur ? 'on' : ''); k.style.background = c; k.ariaLabel = `${n} ${i + 1}`; k.dataset.k = n + i; e.append(k); }); return e; };
  const group = (t: string, n: string, G_: string[]) => { const O = ['', ...G_.filter(x => manifest.extra?.[L.shape]?.[x])]; if (O.length > 1) row(t, pick(n, O.map(x => NAMES[x] ?? 'None'), O.indexOf(has(L, G_)), i => put(L, G_, O[i]))); };
  const T: Record<string, () => void> = {
    Clothes() {
      const set = manifest.shapes[L.shape], o = set[L.outfit]; row('Outfit', pick('outfit', set.map(q => q.name), L.outfit, i => L.outfit = i)); row(o.parts.some(p => p.r === 'cloth1') && o.name !== 'Deckhand Bibs' ? 'Top color' : 'Color', sw('Top color', CLOTH, CLOTH.indexOf(L.tint ?? ''), i => L.tint = CLOTH[i]));
      if (o.parts.some(p => p.r === 'cloth1')) row(o.name === 'Deckhand Bibs' ? 'Shirt color' : 'Pants color', sw('Pants color', LEGWEAR, LEGWEAR.indexOf(L.pant ?? ''), i => L.pant = LEGWEAR[i])); group('Hat', 'hat', HATS); if (has(L, HATS)) row('Hat color', sw('Hat color', HATC, HATC.indexOf(L.hat ?? ''), i => L.hat = HATC[i])); group('Glasses', 'glasses', GLASSES);
    },
    'Hair and face'() { const H = manifest.hair[L.shape]; row('Hair', pick('hair', ['Shaved', ...H.map(q => NAMES[q.name] ?? q.name)], L.hair + 1, i => { delete L.cut; L.hair = i - 1; })); row('Hair color', sw('Hair color', HAIRS, HAIRS.indexOf(L.hairTint ?? ''), i => L.hairTint = HAIRS[i])); group('Beard', 'beard', FACE); row('Skin', sw('Skin tone', TONES.map(i => SKIN_HUE[i]), TONES.indexOf(L.skin), i => L.skin = TONES[i])); },
    Body() { row('Body', pick('body', BODIES.map(q => q[1]), BODIES.findIndex(q => q[0] === L.shape), i => { onBody(L, BODIES[i][0]); delete L.cut; })); const t = Math.round((L.h ?? 1) * 69); row('Height', step('height', `${Math.floor(t / 12)}′${t % 12}″`, d => L.h = Math.min(1.08, Math.max(.91, (L.h ?? 1) + d * .0146)))); },
  };
  const draw = (keep = '') => {
    pv.dress(); l.replaceChildren(nm); const tabs = h('div', 'tabs'); tabs.style.margin = '10px 0 4px'; for (const t in T) { const k = btn(t, () => { tab = t; draw('tab' + t); }, t === tab ? 'on' : ''); k.dataset.k = 'tab' + t; tabs.append(k); } l.append(tabs); T[tab]();
    const foot = h('div', 'stp'), any = btn('Surprise me', () => { const { wear } = L; for (const k in L) delete (L as unknown as Record<string, unknown>)[k]; Object.assign(L, freshLook(manifest), wear ? { wear } : {}); draw('any'); }, 'btn alt'); any.dataset.k = 'any'; foot.style.marginTop = '12px'; foot.append(btn('Done', save), any); l.append(err, foot); if (keep) l.querySelector<HTMLElement>(`[data-k="${keep}"]`)?.focus();
  };
  const save = () => { const n = name.trim(); if (!n) { err.textContent = 'Enter a name'; nm.focus(); return; } s.name = n; s.look = { ...L }; ui.close(); if (G.playing) { void G.player.person.dress({ ...L }); G.net.look(L); void G.game.save(); } done?.(); };
  nm.onkeydown = e => { if (e.key === 'Enter') save(); }; draw(); if (!nm.disabled) nm.focus(); else l.querySelector('button')?.focus();
}
