/** The Field Guide: hikes, photographs, tide pools and orcas around Port Angeles, and the phone app that keeps track of them. This puts the parts together for the list of
 *  things to do in town.ts. */
import { G, on } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { APPS, Phone } from '../../../ui/phone';
import { btn, h, miles } from '../../../ui/dom';
import type { Prompt } from '../../../game/game';
import { nowMs, type Tools } from '../life/life';
import { bar } from '../life/skills';
import type { Mark, Thing } from '../town';
import { wild } from './birds';
import { herons, marmots } from './critters';
import { HIKES, VIEWS } from './ground';
import { ANIMALS, around, best, shot, viewBoards, viewMarks } from './photos';
import { CREATURES, POOLS, TIDE, have, kinds, left, pools, tideNo } from './pools';
import { st } from './log';
import { boards } from './signs';
import { part, trails, times } from './trails';
import { CREW, days, known, watch, whereabouts } from './whales';

let up = false;
export const nature: Thing = {
  init() { if (REGION.id === 'pa') on('photo', shot); },
  prompts(L: Prompt[]) { pools.prompts(L); },
  update(dt: number) { if (REGION.id !== 'pa') return; if (!up && G.playing) { up = true; G.scene.add(boards([...trails.boards(), ...viewBoards()])); } trails.update(dt); herons.update(dt); marmots.update(dt); wild.update(dt); pools.update(dt); watch(dt); },
  marks(): Mark[] { return [...trails.marks(), ...pools.marks(), ...viewMarks()]; },
};

const TABS = [['hikes', 'Hikes'], ['photos', 'Photos'], ['pools', 'Pools'], ['orcas', 'Orcas']] as const;
let tab: typeof TABS[number][0] = 'hikes';
/** Has the Field Guide open on one of its pages. */
export const guideAt = (id: string) => { tab = TABS.find(t => t[0] === id)?.[0] ?? 'hikes'; };
const far = (q: { x: number; z: number }) => Math.hypot(q.x - G.player.p.x, q.z - G.player.p.z);
function page(t: Tools, b: HTMLElement) {
  const go = (x: number, z: number, n: string): [string, () => void] => ['Map', () => { G.game.mark(x, z, n); t.ui.close(); G.ui.toast(`Marked ${n}`, 'note'); }], lines = (r: HTMLElement) => { for (const e of r.querySelectorAll<HTMLElement>('.lt b,.lt small')) e.style.whiteSpace = 'normal'; return r; }, stars = (n: number) => n ? '★'.repeat(n) + '☆'.repeat(3 - n) : '';
  const top = h('div', 'two'); for (const [id, n] of TABS) { const k = btn(n, () => { G.snd.ui('click'); tab = id; t.refresh(); }, 'pb' + (id === tab ? '' : ' l')); k.style.paddingInline = '6px'; k.setAttribute('aria-pressed', String(id === tab)); top.append(k); } b.append(top);
  if (tab === 'hikes') { b.append(h('p', 'dt', `${HIKES.filter(times).length} of ${HIKES.length} walked. Pass every post, in any order.`)); t.list(b, HIKES.map(q => { const n = times(q), k = part(q); return bar(lines(t.li(null, `${n ? '✓ ' : ''}${q.n}`, `${miles(q.len)}, ${q.hard.toLowerCase()} · ${k ? `${Math.round(k * 100)}% walked` : `starts ${miles(far({ x: q.p[0], z: q.p[1] }))} away`}`, go(q.p[0], q.p[1], q.n))), k || (n ? 1 : 0)); })); }
  else if (tab === 'photos') {
    b.append(h('p', 'dt', `${ANIMALS.filter(a => best(a.id)).length} of ${ANIMALS.length} animals, ${VIEWS.filter(v => st('v:' + v.id)).length} of ${VIEWS.length} views. Press ${G.input.label('photo')} for the camera.`));
    t.list(b, [...ANIMALS.map(a => lines(t.li(null, `${a.n} ${stars(best(a.id))}`, best(a.id) ? a.t : around(a) ? a.where : `${a.where}. Asleep underground now. To see them anyway, play Marmots under Events in the Today app.`))), ...VIEWS.map(v => { const d = st('v:' + v.id); return lines(t.li(null, `${d ? '✓ ' : ''}${v.n}`, d ? v.t : `Photo point, ${miles(far(v))} away`, go(v.x, v.z, v.n))); })]);
  } else if (tab === 'pools') {
    const m = Math.ceil(((tideNo() + 1) * TIDE - nowMs()) / 60000); b.append(h('p', 'dt', `${kinds()} of ${CREATURES.length} creatures met. The next tide brings others in ${m > 90 ? `${Math.round(m / 60)} hours` : `${m} min`}.`));
    t.list(b, [...POOLS.map((q, i) => { const n = left(i).length; return t.li(null, `Pool at ${q.n}`, `${n ? `${n} to meet` : 'All met this tide'} · ${miles(far(q))} away`, go(q.x, q.z, 'Tide pool')); }), ...CREATURES.map(c => { const n = have(c), dot = h('span'), r = lines(t.li(null, n ? c.n : '? ? ?', n ? `${c.t}${n > 1 ? ` Met ${n} times.` : ''}` : ['Common', 'Uncommon', 'Rare'][c.r])); dot.style.cssText = `display:block;width:26px;height:26px;flex:none;border-radius:50%;border:2px ${n ? 'solid' : 'dashed'} var(--ac);background:${n ? c.c : 'none'}`; r.prepend(dot); return r; })]);
  } else {
    const T = G.transit.clock, w = [whereabouts(0, T), whereabouts(1, T)]; b.append(h('p', 'dt', `${CREW.filter(c => known(c.k)).length} of ${CREW.length} known by name${st('leap') ? ` · ${st('leap')} ${st('leap') === 1 ? 'leap' : 'leaps'} seen` : ''}. Watch for breath over the water, and take a photo to learn who it is.`));
    t.list(b, [...w.map((q, i) => lines(t.li(null, ['The family of five', 'The harbor pair'][i], q.t, q.at ? go(q.at.x, q.at.z, q.at.n) : undefined))), ...CREW.map(c => { const n = days(c.k), k = known(c.k); return lines(t.li(null, k ? c.n : '? ? ?', `${k ? `${c.t} ` : ''}${n ? `Seen on ${n} ${n === 1 ? 'day' : 'days'}` : 'Not seen yet'}`)); })]);
  }
}
/** Adds the app to the phone (src/regions/pa/apps.ts). */
export function guideApp() {
  APPS.guide = { n: 'Field Guide', bg: '#f3f6ea', fg: '#1d2a17', ac: '#3d6b35', i: '<svg viewBox="0 0 58 58" aria-hidden="true"><rect width="58" height="58" fill="#3d6b35"/><path d="M7 45l14-22 8 12 6-9 16 19z" fill="#e6efd8"/><path d="M21 23l-5 8 5-2 4 3 2-1z" fill="#8fb27a"/><circle cx="42" cy="17" r="5" fill="#f0c96a"/></svg>' };
  (Phone.prototype as unknown as Record<string, (this: Tools, b: HTMLElement) => void>).a_guide = function (b) { page(this, b); };
}
