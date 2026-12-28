/** Title screen, character editor, settings, pause and credits. */
import { problem } from './problem';
import { settled } from '../regions/travel';
import * as THREE from 'three';
import { G } from '../core/ctx';
import { newState, readSave, writeSave } from '../core/state';
import { Net, why, type Want } from '../net/net';
import { HAIR_TINTS, Person, SKIN_HUE, manifest, randomLook, type Look } from '../npc/chars';
import type { UI } from './ui';
import { settings } from '../settings/window';
import { invite } from './social';
import { btn, h, paged } from './dom';
import { news } from './news';
import { MADE, SMALL_PRINT, TYPE, FOOTER, HEADING, HIDE_UW, PA_TERRAIN, ROOMS, TITLE } from '../pa/brand';
import { strip } from './strip';
import { creditRow } from '../pa/mapcredit';
import { WORDS } from '../regions/words';
import { REGION } from '../core/region';
import { moreActions } from '../controls/more';
import { alone } from '../creative/alone';
import { creativeMenu } from '../creative/menu';
import { wardrobe } from '../pa/wardrobe';
import { accountButton, openAccount } from '../account/panel';

/** A turntable view of a character, drawn with its own small renderer. */
export function preview(look: () => Look) {
  const el = h('canvas'), r = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true }); r.setPixelRatio(Math.min(1.5, devicePixelRatio)); r.setSize(340, 460, false); r.toneMapping = THREE.ACESFilmicToneMapping; const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 340 / 460, .1, 20); cam.position.set(0, 1.12, 4.3); cam.lookAt(0, .9, 0); const k = new THREE.DirectionalLight(0xfff0dd, 3.1), f = new THREE.DirectionalLight(0xbfd0ff, 1.2); k.position.set(2, 3, 3); f.position.set(-3, 1.5, 1); sc.add(k, f, new THREE.HemisphereLight(0xe8eef8, 0x7a7266, 1.5));
  let p: Person | null = null, on = true, t0 = performance.now(), yaw = .35, drag = 0, want = 0, busy = false; el.onpointerdown = e => { drag = e.clientX; el.setPointerCapture(e.pointerId); }; el.onpointermove = e => { if (drag) { yaw += (e.clientX - drag) * .012; drag = e.clientX; } }; el.onpointerup = () => drag = 0; el.style.cursor = 'grab'; el.ariaLabel = 'Character preview. Drag to turn.';
  const dress = async () => { want++; if (busy) return; busy = true; let n = -1; while (n !== want && on) { n = want; if (!p) { p = await Person.make({ ...look() }); sc.add(p.root); } else await p.dress({ ...look() }); } busy = false; }; void dress();
  const fr = (t: number) => { if (!on) return; const dt = Math.min(.05, (t - t0) / 1000); t0 = t; if (p) { p.root.rotation.y = yaw; p.update(dt); } r.render(sc, cam); requestAnimationFrame(fr); }; requestAnimationFrame(fr);
  return { el, dress: () => void dress(), stop: () => { on = false; p?.dispose(); r.dispose(); r.forceContextLoss(); } };
}

export class Loading { el = h('div', 'load'); private u = h('u'); private s = h('p'); constructor(root: HTMLElement) { const t = h('h1'); t.innerHTML = HEADING; const b = h('div', 'bar'); b.append(this.u); this.s.style.fontWeight = '650'; this.el.append(t, this.s, b); root.append(this.el); } set(p: number, s: string) { this.u.style.width = p * 100 + '%'; this.s.textContent = s; } done() { this.el.style.opacity = '0'; setTimeout(() => this.el.remove(), 520); } fail(m: string) { this.s.textContent = m; this.u.style.background = '#ff6f52'; } }

/** Shows the title screen until the player has a seat somewhere, or chose to play alone. */
export async function title(ui: UI): Promise<void> {
  await openAccount(ui); const had = await readSave(); const link = Net.invite(); let made = !!had; G.s = had ?? newState('', { ...randomLook(1 + Math.random() * 1e6 | 0), h: 1 });
  return new Promise(ok => {
    /* The title music starts with the first click or key press, since browsers only allow sound after one. */
    const wake = () => { G.snd.start(); G.snd.theme(); }; addEventListener('pointerdown', wake, { once: true }); addEventListener('keydown', wake, { once: true });
    let poll = 0; const done = () => { clearInterval(poll); removeEventListener('pointerdown', wake); removeEventListener('keydown', wake); G.snd.theme(false); ui.closeAll(); if (!G.net.on) G.net.rest(); ok(); }, sure = (f: () => void) => { if (made) f(); else character(ui, () => { made = true; void writeSave(G.s).catch(() => { }); f(); }); };
    const m = ui.modal('title', undefined, { esc: () => { } }); m.className = TITLE; const t = h('h1'), n = h('nav'), st = h('p', 'stl'); t.innerHTML = HEADING; st.setAttribute('role', 'status'); m.append(t, st, n);
    let busy = false; const go = async (w: Want) => { if (busy) return; busy = true; st.textContent = 'Joining…'; const e = await ui.soc.join(w); busy = false; if (!e) { done(); return; } if (e !== 'left') { st.textContent = e === 'off' ? 'Server unreachable' : why(e); G.snd.ui('fail'); } else st.textContent = ''; };
    const bt = (a: string, f: () => void, s = '') => { const b = btn(a, () => { G.snd.start(); G.snd.ui('click'); f(); }, ''); if (s) b.append(h('small', '', s)); n.append(b); return b; }; const main = link ? bt(`Join ${link}`, () => sure(() => void go({ code: link }))) : bt('Play', () => sure(() => void go({}))); if (link) bt('Play anywhere', () => sure(() => void go({})));
    bt(ROOMS, () => sure(() => ui.soc.campuses(() => done()))); const roy = bt('UW Royale', () => { }); roy.disabled = true; roy.classList.add('soon'); roy.append(h('span', 'soonb', 'Coming soon')); if (HIDE_UW) roy.remove(); bt('Play alone', () => sure(done)); bt('Character', () => character(ui, () => { made = true; void writeSave(G.s).catch(() => { }); })); accountButton(ui, bt); bt('Settings', () => settings(ui)); bt('Credits', () => credits(ui)); m.append(...HIDE_UW ? [] : [news()], h('footer', '', FOOTER)); main.focus();
    const load = async () => { if (busy || G.net.queue) return; const r = await G.net.servers(); if (busy || !st.isConnected || G.net.on) return; st.textContent = !r ? 'Server offline' : r.players ? `${r.players} online` : ''; }; void load(); poll = window.setInterval(() => void load(), 15000);
  });
}
/** The character editor. Changes apply when the player presses the button, to the player and for everyone else. */
export function character(ui: UI, done?: () => void) {
  if (!REGION.uw) { wardrobe(ui, done); return; }
  const s = G.s, L: Look = { ...s.look }; let name = s.name; const pv = preview(() => L), { b, hd } = ui.paper('wardrobe', 'Character', false, () => pv.stop()), w = h('div', 'mk'), l = h('div'); w.append(l, pv.el); b.append(w); strip(ui, hd, 'Character'); const nm = h('input', 'fld'); nm.maxLength = 16; nm.placeholder = 'Your name'; nm.ariaLabel = 'Your name, shown to other players'; nm.value = name; nm.oninput = () => name = nm.value; nm.autocomplete = 'off'; nm.disabled = G.playing && G.net.on;
  const row = (t: string, ...e: HTMLElement[]) => { const r = h('div', 'row'); r.append(h('b', '', t), ...e); l.append(r); }, step = (n: string, lab: string, f: (d: number) => void) => { const q = h('div', 'stp'), a = btn('‹', () => { f(-1); draw(n + '-'); }, 'btn alt'), c = btn('›', () => { f(1); draw(n + '+'); }, 'btn alt'); a.ariaLabel = `Previous ${n}`; c.ariaLabel = `Next ${n}`; a.dataset.k = n + '-'; c.dataset.k = n + '+'; q.append(a, h('span', '', lab), c); return q; }, wrap = (v: number, n: number) => (v + n) % n, err = h('p', 'err');
  const draw = (keep = '') => {
    pv.dress(); l.replaceChildren(); l.append(nm); const SH = ['f0', 'f1', 'm0', 'm1'], set = manifest.shapes[L.shape]; row('Body', step('body', ['Slim A', 'Full A', 'Slim B', 'Full B'][SH.indexOf(L.shape)], d => { L.shape = SH[wrap(SH.indexOf(L.shape) + d, 4)]; L.outfit = 0; L.hair = 0; delete L.cut; })); row('Outfit', step('outfit', set[L.outfit]?.name ?? '', d => L.outfit = wrap(L.outfit + d, set.length))); row('Hair', step('hair', `Style ${L.hair + 1}`, d => { delete L.cut; L.hair = wrap(L.hair + d, manifest.hair[L.shape].length); }));
    const sw = (C: string[], cur: number, f: (i: number) => void, n: string) => { const s = h('div', 'sw'); C.forEach((c, i) => { const k = btn('', () => { f(i); draw(n + i); }, i === cur ? 'on' : ''); k.style.background = c; k.ariaLabel = `${n} ${i + 1}`; k.dataset.k = n + i; s.append(k); }); return s; }, TI = ['#ffffff', '#e8e0ff', '#ffe2b0', '#cfd8e0', '#c9e0cf', '#ffd5cc', '#b79ae8', '#8f98a6'], O = [3, 0, 4, 2, 1, 5]; /* light to dark */
    row('Fabric', sw(TI, TI.indexOf(L.tint ?? '#ffffff'), i => L.tint = TI[i], 'Fabric color')); row('Hair color', sw(HAIR_TINTS, HAIR_TINTS.indexOf(L.hairTint!), i => L.hairTint = HAIR_TINTS[i], 'Hair color')); row('Skin', sw(O.map(i => SKIN_HUE[i]), O.indexOf(L.skin), i => L.skin = O[i], 'Skin tone')); row('Height', step('height', `${Math.floor(((L.h ?? 1) * 69) / 12)}′${Math.round((L.h ?? 1) * 69) % 12}″`, d => L.h = Math.min(1.08, Math.max(.91, (L.h ?? 1) + d * .0146))));
    const k = btn('Done', save); k.style.marginTop = '12px'; l.append(err, k); if (keep) l.querySelector<HTMLElement>(`[data-k="${keep}"]`)?.focus();
  }, save = () => { const n = name.trim(); if (!n) { err.textContent = 'Enter a name'; nm.focus(); return; } s.name = n; s.look = { ...L }; ui.close(); if (G.playing) { void G.player.person.dress({ ...L }); G.net.look(L); void G.game.save(); } done?.(); }; nm.onkeydown = e => { if (e.key === 'Enter') save(); }; draw(); if (!nm.disabled) nm.focus(); else (l.querySelector('button') as HTMLElement).focus();
}
/** The settings have a folder of their own. */
export { applySettings } from '../settings/apply';
export { settings } from '../settings/window';
export function credits(ui: UI) {
  const { b, p } = ui.paper('settings', 'Credits'); p.classList.add('tall', 'wide'); const box = h('div', 'pbox'), rows: HTMLElement[] = [], sec = (t: string, ...q: string[]) => { const d = h('div', 'cr'); d.append(h('h3', '', t), ...q.map(x => h('p', '', x))); rows.push(d); }; b.append(box);
  sec('Maps and measurements', 'Map data © OpenStreetMap contributors, available under the Open Database License (openstreetmap.org/copyright).', REGION.uw ? 'Building heights and terrain: City of Seattle open data and U.S. Geological Survey lidar (3DEP).' : PA_TERRAIN); rows.push(...creditRow()); sec('Characters', 'Bodies, clothes and hair made with MakeHuman assets (CC0' + (REGION.uw ? '' : ', and CC BY where listed below') + '). Siddarth is an original character made for this game. Animations from the Quaternius Universal Animation Library (CC0), with gestures made for this game.'); sec('Space', 'Earth, cloud, planet and star textures by Solar System Scope (solarsystemscope.com/textures), CC BY 4.0 (creativecommons.org/licenses/by/4.0), resized and recolored.'); sec('Type', TYPE); sec('Software', 'three.js, Rapier, Socket.IO, Express, obscenity, Vite and TypeScript.'); sec('Contributors', MADE); sec('Small print', SMALL_PRINT); paged(box, rows, 0, undefined, 'crs');
  type C = { id: string; title?: string; authors?: string[]; license: string; source: string }; void fetch('assets/credits.json').then(r => r.json()).then((c: Record<string, C[]>) => { for (const [k, t] of [['models', 'Model'], ['sounds', 'Sound'], ['art', 'Painting'], ['polyhaven', 'Poly Haven'], ['other', 'Data']]) for (const e of c[k] ?? []) { const d = h('div', 'cr'), a = h('a', '', e.title ?? e.id.replace(/_/g, ' ').replace(/\.\w{3,4}$/, '')); a.href = e.source; a.target = '_blank'; a.rel = 'noreferrer'; d.append(a, h('p', '', `${t}${e.authors?.length ? ' by ' + e.authors.join(', ') : ''}, ${e.license}. Adapted for the game.`)); rows.push(d); } if (box.isConnected) paged(box, rows, 0, undefined, 'crs'); }).catch(() => { });
}
export function pauseMenu(ui: UI) {
  const { b, hd } = ui.paper('pause', 'Menu' /* PA-Vacation: not the original's name */), on = G.net.on, g = h('div', 'pm'), w = h('div', 'pmw'), info = h('dl', 'pmi'), bt = (t: string, f: () => void, c = 'btn alt') => { const k = btn(t, f, c); g.append(k); return k; }; strip(ui, hd, 'Game'); w.append(g, info); b.append(w); bt('Resume', () => ui.close(), 'btn').focus();
  if (on) { bt('Copy invite link', () => void invite()); } bt(on ? `Change ${WORDS.one}` : 'Play with others', () => { ui.close(); ui.soc.campuses(); }); if (alone()) bt('Creative', () => { ui.close(); creativeMenu(ui); }); if (G.input.mode !== 'keys') bt('More actions', () => { ui.close(); moreActions(ui); }); if (G.royale.on) bt('Leave UW Royale', () => { ui.close(); G.royale.quit(); }); if (G.titan.ph === 'fight') bt('Leave mission', () => { ui.close(); void G.titan.leave(); }); if (G.mission.mine) bt('Leave mission', () => { ui.close(); G.mission.leave(); }); bt('Credits', () => credits(ui)); bt('Unstick', () => { ui.close(); void unstick(); }); bt('Report a problem', () => { ui.close(); problem(ui); }); bt('Quit to title', async () => { await G.game.save(); G.net.leave(); settled(); location.href = location.pathname.replace(/([A-Za-z]{6}|[A-Za-z]{4})$/, '') + location.search.replace(/([?&])join=\w*/, '$1'); });
  const E = G.econ.progress(); for (const [k, v] of [[WORDS.One, on ? G.net.code : 'Playing alone'], ['Level', String(E.lvl)], ['To the next level', E.need ? `${E.need - E.into} XP` : 'Top level']] as const) info.append(h('dt', '', k), h('dd', '', v));
}
async function unstick() { const { x: px, z: pz } = G.player.p, near = (r: typeof G.game.ped) => { const [x, z] = r.snap(px, pz); return { x, z, d: Math.hypot(x - px, z - pz) }; }, a = near(G.game.ped), b = a.d > 60 ? near(G.game.gps) : a, to = b.d < a.d ? b : a; /* up the mountain there are roads but no footpaths */ await G.game.travel(to.x, to.z); }
