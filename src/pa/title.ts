/** The title screen of Strait Up: Port Angeles, in place of title() in src/ui/menu.ts, which stays as upstream wrote it for the campus.
 *  The menu is the logo at full size: a line that starts as water and ends as a peak. The line is the real climb from City Pier to Hurricane Ridge (climb.ts), the choices are stops along it,
 *  and the sun rides to whichever one is chosen. The camera behind rises with it (titleCam.ts). It opens on the water with only the name and "Click to start"; that press brings the horn, the music and the menu. */
import { accountButton, openAccount } from '../account/panel';
import { G, clamp } from '../core/ctx';
import { REGION } from '../core/region';
import { hasSave, newState, readSave, writeSave } from '../core/state';
import { Net, why, type Want } from '../net/net';
import { randomLook } from '../npc/chars';
import { hop, hopped } from '../regions/travel';
import { btn, h } from '../ui/dom';
import { character, credits, settings } from '../ui/menu';
import type { UI } from '../ui/ui';
import { FOOTER, HEADING, ORIGINAL } from './brand';
import { CLIMB } from './climb';
import { stage } from './titleCam';
import './title.css';

const TOP = Math.max(...CLIMB);
/** How high the climb is, 0 to 1, at x of the way along it. */
export function climb(x: number) { const q = clamp(x, 0, 1) * (CLIMB.length - 1), i = Math.min(CLIMB.length - 2, Math.floor(q)); return (CLIMB[i] + (CLIMB[i + 1] - CLIMB[i]) * (q - i)) / TOP; }
/** The other way round: how far along the climb first reaches this height. */
export function along(y: number) { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (climb(m) < y) a = m; else b = m; } return (a + b) / 2; }

export interface Stop { x: number; y: number; /** The button: left, top, width, height. */ box: [number, number, number, number] }
export interface Plan { up: boolean; small: boolean; line: [number, number][]; stops: Stop[]; /** Where the sun is, s stops along. */ sun: (s: number) => [number, number] }
/** Lays out n stops in a window of w by t pixels, k being the player's text size. Wide windows run the climb across the bottom; narrow ones stand it up on the left, first choice by the thumb. */
export function layout(w: number, t: number, n: number, k = 1): Plan {
  const up = w < 700 || w < t, small = !up && t < 500; let X: (f: number) => number, Y: (f: number) => number, at: number[], box: (x: number, y: number, i: number) => Stop['box'];
  if (up) { const row = clamp((t * .6) / n, 44, 70), foot = Math.max(64, t * .1), low = t - foot - row * .75, high = low - row * (n - 1), x0 = w * .07, x1 = w * .3; X = f => x0 + (x1 - x0) * f; Y = f => low - (low - high) * climb(f); at = Array.from({ length: n }, (_, i) => along(i / (n - 1 || 1))); box = (x, y) => [x + 20, y - row / 2, w - x - 32, row]; }
  else { const pad = Math.max(24, w * .035), first = Math.min(w * .22, Math.max(150, 215 * k)), col = (w - pad * 2 - first) / Math.max(1, n - 1), base = t - (small ? 96 : Math.max(150, t * .2)) , rise = Math.min(t * (small ? .22 : .27), 330); X = f => f * w; Y = f => base - rise * climb(f); at = Array.from({ length: n }, (_, i) => (i ? pad + first + col * (i - 1) + 14 : pad + 14) / w); box = (x, y, i) => [x - 14, y - 4, i ? col - 4 : first - 8, small ? 60 : 118]; }
  const line = Array.from({ length: 121 }, (_, i): [number, number] => [X(i / 120), Y(i / 120)]), stops = at.map((f, i): Stop => { const x = X(f), y = Y(f); return { x, y, box: box(x, y, i) }; });
  return { up, small, line, stops, sun: s => { const i = clamp(Math.floor(s), 0, Math.max(0, n - 2)), f = at[i] + ((at[i + 1] ?? at[i]) - at[i]) * clamp(s - i, 0, 1); return [X(f), Y(f)]; } };
}
/** The notes of F major without the two that clash, from the water up: the title music is in F, so any two sound well together. */
const NOTES = [349.2, 392, 440, 523.3, 587.3, 698.5, 784, 880, 1046.5, 1174.7];
/** Plays something as soon as its recording has arrived, if that is soon: the first press of all is also what starts the download. */
function soon(n: string, f: () => void, left = 24) { if (G.snd['buf'][n]) f(); else if (left) setTimeout(() => soon(n, f, left - 1), 120); }
const horn = (v: number) => soon('horn', () => { G.snd['smp']('horn', v, undefined, .3, 0); G.snd['smp']('horn', v * .9, undefined, .37, 0); });

/** Keys that do not start the game: the browser's own, and those that browsers do not take as leave to play sound. */
const NOT_YET = /^(Escape|Shift|Control|Alt|AltGraph|Meta|CapsLock|Tab|F\d+|Audio.*)$/;
/** What the opening asks for, by what the player is holding: the big words, and a second way under them. */
export const startWords = (mode: string, coarse: boolean): [string, string] => mode === 'pad' ? ['Press A to start', ''] : mode === 'touch' || coarse ? ['Tap to start', ''] : ['Click to start', 'or press any key'];

/** Shows the title screen until the player has a seat somewhere, or chose to play alone. */
export async function title(ui: UI): Promise<void> {
  await openAccount(ui); const had = await readSave(), town = REGION.id !== 'pa' && await hasSave('pa'), link = Net.invite(), there = hopped(); let made = !!had; G.s = had ?? newState('', { ...randomLook(1 + Math.random() * 1e6 | 0), h: 1 });
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); Object.assign(stage, { want: 0, going: false, push: 0, still: calm.matches || !!(G.set as { calm?: boolean }).calm });
  return new Promise(ok => {
    const m = ui.modal('title', undefined, { esc: () => { } }); m.className = 'title paTitle'; const name = h('h1'), st = h('p', 'stl'), nav = h('nav'), foot = h('footer'), art = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), top = h('i', 'end'); name.innerHTML = HEADING; st.setAttribute('role', 'status'); nav.ariaLabel = 'Main menu'; art.setAttribute('aria-hidden', 'true'); top.textContent = 'Hurricane Ridge, 5,242 ft'; top.setAttribute('aria-hidden', 'true');
    { const [a, b] = FOOTER.split('UW Simulator'), l = h('a', '', 'UW Simulator'); l.href = ORIGINAL; l.target = '_blank'; l.rel = 'noopener'; const q = h('a', '', 'Privacy'); q.href = 'privacy.html'; q.target = '_blank'; q.rel = 'noopener'; const t = h('a', '', 'Rules'); t.href = 'terms.html'; t.target = '_blank'; t.rel = 'noopener'; foot.append(a, l, b, ' ', q, ' ', t); } // the way to the original game is its name, in the credit to it; Google and Discord want the notice reachable from the first page
    const box = h('div', 'climb'); box.append(art, top, nav); m.append(name, st, box, foot);
    const B: HTMLButtonElement[] = []; let sel = 0, sun = 0, sp = 0, P: Plan, poll = 0, over = false, busy = false;
    const say = (t: string, bad = false) => { st.textContent = t; st.classList.toggle('bad', bad); };
    /** Chooses a stop: the sun and the camera set off for it. */
    const pick = (i: number, quiet = false) => { if (i === sel && !quiet) return; sel = i; stage.want = B.length > 1 ? i / (B.length - 1) : 0; B.forEach((b, j) => b.classList.toggle('on', j === i)); if (!quiet) G.snd.pluck(NOTES[Math.min(i, NOTES.length - 1)], 2); };
    const bt = (a: string, f: () => void, s = '') => { const b = btn('', () => { G.snd.start(); G.snd.ui('click'); f(); }, ''), i = B.length; b.append(h('b', '', a), h('small', '', s)); b.onfocus = () => pick(i); b.onpointerenter = e => { if (e.pointerType === 'mouse') b.focus({ preventScroll: true }); }; B.push(b); nav.append(b); return b; };
    const done = () => {
      if (over) return; over = true; clearInterval(poll); removeEventListener('resize', draw); removeEventListener('uw-settings', draw); m.classList.add('go'); stage.going = true; stage.want = 0; horn(REGION.id === 'edmonds' ? .8 : .35); G.snd.theme(false);
      setTimeout(() => { if (G.snd.ctx) /* none yet for someone who came by hop() and has pressed nothing here */ G.snd['level']('lake', 0); ui.closeAll(); if (!G.net.on) G.net.rest(); stage.going = false; ok(); }, stage.still ? 0 : 1300); // time for the horn and a last look at the boat
    };
    const save = () => { made = true; void writeSave(G.s).catch(() => { }); }, sure = (f: () => void) => { if (over) return; if (made) f(); else character(ui, () => { save(); f(); }); };
    const go = async (w: Want) => { if (busy || over) return; busy = true; say('Joining…'); const e = await ui.soc.join(w); busy = false; if (!e) { say(''); done(); } else if (e === 'left') say(''); else { say(e === 'off' ? 'The server did not answer. You can still play alone.' : why(e), true); G.snd.ui('fail'); } };
    if (link) bt(`Join ${link}`, () => sure(() => void go({ code: link })), 'Your friend is waiting');
    bt(link ? 'Play anywhere' : 'Play', () => sure(() => void go({})), had?.name ? `Welcome back, ${had.name}` : REGION.id === 'edmonds' ? 'Catch the ferry to Port Angeles' : 'Start downtown');
    if (town) bt('Port Angeles', () => { if (over || busy) return; over = true; m.classList.add('go'); setTimeout(() => hop('pa'), stage.still ? 0 : 500); }, 'Skip the ferry, back to town');
    bt('Servers', () => sure(() => ui.soc.campuses(() => done())), 'Choose one, or invite friends'); bt('Play alone', () => sure(done), 'Just you and the gulls'); bt('Character', () => character(ui, save), 'Name, hair and clothes'); accountButton(ui, bt); bt('Settings', () => settings(ui), 'Graphics, sound, controls'); bt('Credits', () => credits(ui), 'Who made all this');
    // the arrows follow the line: right and up climb, left and down go back
    nav.onkeydown = e => { const d = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.code], to = e.code === 'Home' ? 0 : e.code === 'End' ? B.length - 1 : d ? (sel + d + B.length) % B.length : -1; if (to < 0) return; e.preventDefault(); e.stopPropagation(); B[to].focus({ preventScroll: true }); };

    let marks: Record<string, SVGElement> = {};
    const draw = () => {
      const w = m.clientWidth, t = m.clientHeight, k = G.set.textScale || 1; P = layout(w, t, B.length, k); m.classList.toggle('up', P.up); m.classList.toggle('small', P.small); art.setAttribute('viewBox', `0 0 ${w} ${t}`);
      const D = (L: [number, number][]) => L.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''), L = P.line, d = D(L), last = L[L.length - 1], from = `M-2 ${(L[0][1]).toFixed(1)}L`, shut = P.up ? [[14, -34], [.14, -30], [.3, -12], [.38, -15], [.56, 6], [.66, 3], [.84, 24], [1, 30]].map(([f, q], i) => `L${(last[0] + (i ? 14 + f * (w - last[0]) : f)).toFixed(1)} ${(last[1] + q).toFixed(1)}`).join('') + `V${t + 2}H-2Z` /* down the far side of the peak */ : `L${w + 2} ${last[1]}V${t + 2}H-2Z`, O = [`<path class="hill" d="${from}${d.slice(1)}${shut}"/>`];
      // the lines under it, as in the logo: each lower one a little flatter, until the last is water
      for (let i = 1; i < 5; i++) { const f = i / 4, y0 = L[0][1], low = P.up ? t - 8 : t - 12, wave = 2.5 + f * 2.5, len = 150 + f * 40, base = y0 + (low - y0) * f, N = 60, Q = Array.from({ length: N + 1 }, (_, j): [number, number] => { const x = -len + (w + len * 2) * j / N, h0 = climb(clamp(x / w, 0, 1)) * (P.up ? .14 * t : L[0][1] - last[1]); return [x, base - h0 * (1 - f) ** 1.5 + Math.sin(x / len * Math.PI * 2) * wave * f]; }); O.push(`<path class="w w${i}" style="--l:${len}px" d="${D(Q)}V${t + 40}H${-len}Z"/>`); }
      O.push(`<path class="ridge" d="${d}"/><path class="done" pathLength="1000" d="${d}"/>`, ...P.stops.map(s => `<circle class="stop" cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="${P.small ? 3.5 : 4.5}"/>`), `<g class="sun"><circle r="${P.small ? 20 : 30}" class="glow"/><circle r="${P.small ? 9 : 12}"/></g>`);
      art.innerHTML = O.join(''); marks = { sun: art.querySelector('.sun')!, done: art.querySelector('.done')! }; B.forEach((b, i) => { const [x, y, a, c] = P.stops[i].box; b.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${a.toFixed(1)}px;height:${c.toFixed(1)}px`; }); top.style.cssText = P.up ? 'display:none' : `right:${Math.max(16, w * .02)}px;top:${(last[1] - 30).toFixed(1)}px`; spot = -1;
    }; let spot = -1;
    const shine = () => { // the sun, eased like the camera but quicker
      if (Math.abs(sun - spot) < 1e-4) return; spot = sun; const [x, y] = P.sun(sun), L = P.line; marks.sun.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); let all = 0, to = 0; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); all += l; const u = P.up ? (a[1] - y) / (a[1] - b[1] || 1) : (x - a[0]) / (b[0] - a[0] || 1); if (P.up ? b[1] >= y : b[0] <= x) to = all; else if (u > 0 && u < 1 && to >= all - l - .5) to = all - l + l * u; } marks.done.style.strokeDasharray = `${(to / all * 1000).toFixed(1)} 1001`;
    };
    let last = performance.now(), was = ui.window; const tick = (now: number) => {
      if (!m.isConnected) return; const dt = Math.min(.05, (now - last) / 1000); last = now; if (stage.still) { sun = sel; sp = 0; } else { const w = 9, x = sun - sel, q = (sp + w * x) * dt, e = Math.exp(-w * dt); sp = (sp - w * q) * e; sun = sel + (x + q) * e; } shine();
      if (ui.window !== was) { was = ui.window; if (was?.el === m && !over && document.activeElement !== B[sel]) (m.classList.contains('still') ? open : B[sel]).focus({ preventScroll: true }); } // back from a page: carry on where they were
      if (G.snd.ctx) G.snd['level']('lake', over ? 0 : .5 * (1 - stage.up * .8)); requestAnimationFrame(tick);
    };
    // The opening: the name over the water until the first press, which browsers want before they allow sound. It comes every time, or the menu would be silent until something is pressed.
    const open = h('button', 'open'), ask = h('span'), words = () => { const [a, b] = startWords(G.input.mode, matchMedia('(pointer: coarse)').matches); ask.replaceChildren(h('b', '', a), ...b ? [h('small', '', b)] : []); };
    /** Sound and music, tried again on each press until the browser allows them: it may not count a controller's button, or anything pressed on the page before. */
    const wake = () => { if (over || G.snd.ctx?.state === 'running') { for (const t of ['click', 'keydown']) removeEventListener(t, wake, true); if (over) return; } G.snd.start(); G.snd.theme(); }, listen = () => { wake(); for (const t of ['click', 'keydown']) addEventListener(t, wake, true); };
    const begin = () => { if (!m.classList.contains('still')) return; m.classList.remove('still'); open.remove(); removeEventListener('uw-input', words); removeEventListener('keydown', key, true); listen(); horn(.55); B[0].focus({ preventScroll: true }); };
    const key = (e: KeyboardEvent) => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || NOT_YET.test(e.key) || ui.window?.el !== m) return; e.preventDefault(); e.stopImmediatePropagation(); begin(); };
    G.snd.cue(); draw(); pick(0, true); addEventListener('resize', draw); addEventListener('uw-settings', draw); requestAnimationFrame(tick);
    if (there) { listen(); B[0].focus({ preventScroll: true }); } // on the way to town already
    else { m.classList.add('still'); words(); open.append(ask); open.onclick = begin; m.append(open); addEventListener('uw-input', words); addEventListener('keydown', key, true); open.focus({ preventScroll: true }); }
    const load = async () => { if (busy || over || G.net.queue) return; const r = await G.net.servers(); if (busy || over || !st.isConnected || G.net.on || st.classList.contains('bad')) return; say(!r ? 'Server offline' : r.players ? `${r.players} online` : ''); }; void load(); poll = window.setInterval(() => void load(), 15000);
    if (there && made) void go({}); // chosen on the ferry's page already
  });
}
