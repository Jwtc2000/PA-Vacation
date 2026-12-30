// The settings menu's own rules (src/settings/): what is stored, what a page resets, keys, songs and touch buttons. The window itself is played in the browser.
import { ACTIONS, DEFAULT_KEYS, Input, PAD, type Action } from '../src/core/input';
import { DEFAULT_SETTINGS, freshSettings, type Settings } from '../src/core/state';
import { G } from '../src/core/ctx';
import { bind } from '../src/settings/bind';
import { more, older, over } from '../src/settings/model';
import { PAGES, find, keyGroups, keysOf, page, pageNamed, type Win } from '../src/settings/pages';
import { pick, way } from '../src/settings/songs';
import { layoutOf, spot } from '../src/settings/touch';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const setUp = (device: Win['device'] = 'keys') => { const g = G as unknown as Record<string, unknown>; g.set = freshSettings(); g.playing = false; g.s = { name: 'Ada' }; g.input = { label: (a: Action) => a, pads: { ...PAD }, mode: device }; return { device } as Win; };

/** Every setting there is can be changed somewhere, and that page's reset puts it back. */
export function everySettingHasAPage() { const K = new Set<string>(); for (const d of ['keys', 'pad', 'touch'] as const) { const x = setUp(d); for (const [id] of PAGES) for (const k of keysOf(id, x)) K.add(k); } const lost = Object.keys(DEFAULT_SETTINGS).filter(k => !K.has(k) && k !== 'live'); ok(!lost.length, `on no page: ${lost}`); }
/** No page shows two rows of one name under one heading, and every page has something on it. */
export function pagesAreInOrder() { const x = setUp(); for (const [id] of PAGES) { const P = page(id, x); ok(P.length, `${id} is empty`); for (const g of P) { const T = g.rows.map(r => r.t); ok(new Set(T).size === T.length, `${id}, ${g.n}: ${T}`); } } ok(pageNamed('Sound') === 'Audio' && pageNamed('Social') === 'Online' && pageNamed('nonsense') === 'Graphics', 'old names'); }
/** Searching finds settings by other names people use, on every page. */
export function searchFinds() { const x = setUp(); for (const [q, t] of [['mouse sensitivity', 'Look speed'], ['fps cap', 'Frame limit'], ['motion sickness', 'Less motion'], ['minimap', 'Small map'], ['push to talk', 'Microphone'], ['VOLUME', 'Music'], ['bail', 'Never fall'], ['block', 'Nobody is blocked'], ['crouch', 'Crouch'], ['frolic', 'Frolic'], ['colorblind', 'Color help'], ['closed caption', 'Sounds as text'], ['privacy', 'Your age and state'], ['swearing', 'Profanity filter'], ['profanity', 'Profanity filter']] as const) ok(find(q, x).some(r => r.row.t === t || (t === 'Nobody is blocked' && /list|blocked/.test(r.row.t))), `${q} did not find ${t}`); for (const d of ['keys', 'pad', 'touch'] as const) { const x = setUp(d); ok(find('mouse', x).some(r => r.row.k?.[0] === 'sens'), `mouse, from ${d}`); ok(find('crouch', x).filter(r => r.row.k?.[0] === 'keys' || r.row.k?.[0] === 'pads').length === 2, `crouch, from ${d}`); ok(find('invert', x).length === 1, `invert twice, from ${d}`); } ok(!find('   ', x).length && !find('zebra', x).length, 'found nothing worth finding'); }
/** A stored copy that is old, damaged or from a newer version still gives settings of the right kinds, and what was right in it is kept. */
export function damagedCopies() {
  const s = over(freshSettings(), { quality: 'high', view: 'far', sens: NaN, keys: { jump: 'KeyJ' }, songsOff: 'none', touch: { size: 1.2, at: { car: { gas: [4, 5] } } }, skate: { noBails: true, hud: { score: false } }, future: 1 }), d = freshSettings();
  ok(s.quality === 'high' && s.view === d.view && s.sens === d.sens && s.keys.jump === 'KeyJ' && Array.isArray(s.songsOff) && !('future' in s), 'kinds'); ok(s.touch.size === 1.2 && s.touch.alpha === 1 && s.touch.at.car?.gas[0] === 4, 'touch'); ok(s.skate.noBails && !s.skate.hud.score && s.skate.hud.balance, 'skate'); for (const bad of [null, 3, 'x', []]) ok(over(freshSettings(), bad).fov === d.fov, 'not an object');
}
/** Two copies of the defaults share nothing, so a change never leaks into what reset goes back to. */
export function defaultsAreFresh() { const a = freshSettings(), b = freshSettings(); a.keys.jump = 'KeyJ'; a.songsOff.push('x'); a.skate.hud.score = false; a.touch.at.foot = { jump: [1, 1] }; ok(!b.keys.jump && !b.songsOff.length && b.skate.hud.score && !b.touch.at.foot && !DEFAULT_SETTINGS.keys.jump, 'shared'); ok(more(true).calm, 'a computer that asks for less motion'); }
/** Someone who had turned effects down keeps quiet menus. */
export function menusFollowOldEffects() { ok((older({ sfx: .2 }) as Settings).uiSnd === .2, 'old'); ok((older({ sfx: .2, uiSnd: .5 }) as Settings).uiSnd === .5, 'new'); }
/** After any number of changes no two actions share a key or a button, and undoing the changes is only forgetting them. */
export function bindingNeverShares() {
  let r = 7; const next = (n: number) => (r = r * 48271 % 2147483647) % n, A = Object.keys(ACTIONS) as Action[], keys = { ...DEFAULT_KEYS }, own: Settings['keys'] = {}, pads = { ...PAD }, mine: Settings['pads'] = {}, C = [...Object.values(DEFAULT_KEYS), 'KeyI', 'F1'];
  for (let i = 0; i < 2000; i++) { bind(keys, own, A[next(A.length)], C[next(C.length)]); bind(pads, mine, A[next(A.length)], next(9), -1); const k = Object.values(keys), p = Object.values(pads).filter(v => v >= 0); ok(new Set(k).size === k.length, 'two on one key'); ok(new Set(p).size === p.length, 'two on one button'); }
  ok(JSON.stringify({ ...DEFAULT_KEYS, ...own }) === JSON.stringify(keys), 'saved keys differ'); for (const a of A) ok(({ ...PAD, ...mine })[a] === pads[a], 'saved buttons differ');
}
export function everyActionIsListedOnce() { const L = keyGroups().flatMap(g => g[1]); ok(L.length === Object.keys(ACTIONS).length && new Set(L).size === L.length, 'missing or twice'); }
/** Songs that are off are passed over in the direction of travel, and with all of them off nothing plays. */
export function songsAreSkipped() { const S = ['a', 'b', 'c', 'd'].map(f => ({ n: f, a: '', f })); ok(pick(S, ['b'], 1) === 2 && pick(S, ['b'], 1, -1) === 0 && pick(S, ['d'], 3) === 0 && pick(S, [], -1) === 3, 'skip'); ok(pick(S, ['a', 'b', 'c', 'd'], 2) === -1, 'all off'); ok(way(0, 3, 4) === -1 && way(2, 1, 4) === -1 && way(1, 2, 4) === 1 && way(3, 0, 4) === 1, 'way'); }
/** Touch buttons mirror for a stick on the right, grow from their corner, and cannot leave the screen. */
export function touchButtonsStay() {
  const W = 800, H = 360, b = { x: 702, y: 262, w: 80, h: 80 }, a = spot(b, { size: 1, lefty: false }, undefined, W, H); ok(a.x === 702 && a.y === 262, 'moved for nothing'); ok(spot(b, { size: 1, lefty: true }, undefined, W, H).x === 18, 'mirror'); const big = spot(b, { size: 1.3, lefty: false }, undefined, W, H); ok(big.x + big.w <= W && big.w === 104, 'size');
  for (const by of [[9999, 9999], [-9999, -9999]] as [number, number][]) for (const lefty of [false, true]) { const s = spot(b, { size: 1.3, lefty }, by, W, H); ok(s.x >= 0 && s.y >= 0 && s.x + s.w <= W && s.y + s.h <= H, 'left the screen'); } ok(layoutOf() === 'foot' && layoutOf('board', true) === 'skate' && layoutOf('board') === 'ride' && layoutOf('bike', true) === 'ride' && layoutOf('car') === 'car', 'layout');
}
/** The controller: a changed button works, the old one does not, and a button asked for by the settings does nothing in the game. */
export function controllerFollowsItsButtons() {
  const g = globalThis as unknown as Record<string, unknown>, was = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), add = g.addEventListener, doc = g.document, B = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
  g.addEventListener = () => { }; g.document = { addEventListener() { } }; Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [{ connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: B }] } }); const ev = g.dispatchEvent; g.dispatchEvent = () => true;
  try {
    const I = new Input({ addEventListener() { } } as unknown as HTMLElement, {}), tap = (i: number) => { B[i].pressed = true; I.end(); I.poll(); B[i].pressed = false; }; bind(I.pads, {}, 'jump', 13, -1); tap(13); ok(I.pressed('jump') && !I.pressed('emote'), 'the new button'); I.end(); I.poll(); tap(0); ok(I.pressed('emote') && !I.pressed('jump'), 'the old button'); I.end(); I.poll();
    let got = -1; I.captureBtn = i => { got = i; }; tap(2); ok(got === 2 && !I.pressed('use') && !I.taps.size, 'a button asked for by the settings also played'); ok(I.label('jump', 'pad') === '↓', I.label('jump', 'pad'));
  } finally { g.addEventListener = add; g.document = doc; g.dispatchEvent = ev; if (was) Object.defineProperty(globalThis, 'navigator', was); }
}
/** The profanity filter starts on, and the switch tells the server, which does the filtering. */
export function profanityFilterIsThePlayers() {
  const x = setUp(), g = G as unknown as Record<string, unknown>, sent: unknown[] = [], doc = globalThis.document; g.net = { social: async (d: unknown) => { sent.push(d); return { ok: true }; } }; (globalThis as unknown as Record<string, unknown>).document = { createElement: () => ({}) };
  try {
    ok(freshSettings().mild, 'starts off'); const r = page('Online', x).flatMap(q => q.rows).find(q => q.t === 'Profanity filter')!; ok(r && keysOf('Online', x).includes('mild'), 'not on the Online page');
    const i = r.el!({ ...x, apply() { } } as Win) as HTMLInputElement; ok(i.checked, 'drawn as off'); for (const v of [false, true]) { i.checked = v; i.onchange!({} as Event); ok(G.set.mild === v, `kept as ${G.set.mild}`); ok(JSON.stringify(sent.pop()) === JSON.stringify({ op: 'prefs', strict: v }), 'the server was not told'); }
  } finally { (globalThis as unknown as Record<string, unknown>).document = doc; delete g.net; }
}
