/** Every setting: its page, its heading, its words and what it changes. window.ts draws them; a new setting is one entry here. */
import { counting, declined, setCounting } from '../net/counts';
import { G } from '../core/ctx';
import { ACTIONS, type Action, type Mode } from '../core/input';
import { REGION } from '../core/region';
import type { Settings } from '../core/state';
import { TOUCH_NAMES } from '../controls/names';
import { TRACKS } from '../audio/sound';
import { account } from '../account/account';
import { panel } from '../account/panel';
import { friends } from '../social/friends';
import { answer, open } from '../social/me';
import { WORDS } from '../regions/words';
import { PACE, ranked, type AccessibilityConfig } from '../skate/contracts/settings';
import { btn, h, seg } from '../ui/dom';
import type { UI } from '../ui/ui';
import { pick, way, type Song } from './songs';
import { touchEditor } from './touch';
import { FIXED } from './bind';
import { COOL } from './heat';
import { VIEW, type Quality } from './detail';
import { findBest } from './best';

/** What a row can ask of the window it is in. */
export interface Win { ui: UI; /** Puts the settings into effect. */ apply(): void; /** Draws the page again, after a change that shows elsewhere on it. */ again(): void; device: Mode; setDevice(m: Mode): void; /** Waits for a key or controller button for an action. */ rebind(a: Action, b: HTMLButtonElement): void }
export interface Row {
  /** Title and, where the title is not enough, one line about it. */ t: string; d?: string; /** Other words people search for. */ w?: string; /** Left out when false. */ if?: () => boolean; /** Shown but switched off, and why. */ off?: () => string;
  /** The settings it changes. The page's reset button puts them back. */ k?: (keyof Settings)[]; /** The control. None for a line that only says something. */ el?: (x: Win) => HTMLElement;
}
export interface Group { n: string; d?: string; rows: Row[] }
export interface Page { id: string; g: Group[] }

type Of<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];
const pc = (v: number) => `${Math.round(v * 100)}%`;
const range = (get: () => number, set: (v: number) => void, a: number, z: number, st: number, f: (v: number) => string) => (x: Win) => {
  const w = h('div', 'stp'), i = h('input'), o = h('span', '', f(get())), fill = () => { i.style.setProperty('--v', `${(+i.value - a) / (z - a) * 100}%`); i.setAttribute('aria-valuetext', f(+i.value)); }; i.type = 'range'; i.min = String(a); i.max = String(z); i.step = String(st); i.value = String(get()); fill();
  i.oninput = () => { set(+i.value); o.textContent = f(+i.value); fill(); x.apply(); }; w.append(i, o); return w;
};
const tick = (get: () => boolean, set: (v: boolean) => void, redraw = false) => (x: Win) => { const i = h('input'); i.type = 'checkbox'; i.checked = get(); i.onchange = () => { set(i.checked); x.apply(); if (redraw) x.again(); }; return i; };
const some = (get: () => string, set: (v: string) => void, O: [string, string][], redraw = false) => (x: Win) => seg(get(), O, v => { set(v); x.apply(); if (redraw) x.again(); });
type More = Pick<Row, 'd' | 'w' | 'if' | 'off'>;
const sl = (t: string, k: Of<number>, a: number, z: number, st: number, f = pc, m: More = {}): Row => ({ t, k: [k], ...m, el: range(() => G.set[k], v => { G.set[k] = v; }, a, z, st, f) });
const ck = (t: string, k: Of<boolean>, m: More = {}, then?: (v: boolean) => void): Row => ({ t, k: [k], ...m, el: tick(() => G.set[k], v => { G.set[k] = v; then?.(v); }, !!then) });
const se = (t: string, k: keyof Settings, O: [string, string][], m: More = {}, then?: (v: string) => void): Row => ({ t, k: [k], ...m, el: some(() => String(G.set[k]), v => { (G.set as unknown as Record<string, unknown>)[k] = typeof G.set[k] === 'number' ? +v : v; then?.(v); }, O, !!then) });
const go = (t: string, b: string | (() => string), f: (x: Win) => void, m: More = {}): Row => ({ t, ...m, el: x => btn(typeof b === 'string' ? b : b(), () => f(x), 'btn alt') });
const say = (t: string, d = '', m: More = {}): Row => ({ t, d, ...m });

const graphics = (): Group[] => [
  { n: 'Heat and battery', rows: [
    ck('Cool mode', 'cool', { d: `Keeps a phone or laptop cooler and its battery going longer: ${COOL.fps} frames a second and a slightly softer picture.`, w: 'heat hot warm phone battery saver low power performance fan' }, () => { }) ] },
  { n: 'Picture quality', rows: [
    se('Quality', 'quality', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], { d: 'Low is for phones and older computers, Ultra for strong graphics cards. The sharpest textures load the next time the game starts.', w: 'preset performance speed fps lag slow graphics' }, v => { G.set.view = VIEW[v as Quality]; }),
    go('Find the best quality', 'Test', x => { void findBest().then(m => { x.apply(); x.again(); G.ui.toast(m, 'note', 'Graphics'); }); }, { d: 'Draws the place you are standing in at each level for a moment and keeps the best one that runs smoothly.', w: 'benchmark auto detect recommended optimal', off: () => G.playing ? '' : 'Start playing first.' }),
    ck('Automatic resolution', 'auto', { d: 'Softens the picture for a moment when the game slows down.', w: 'dynamic scaling performance' }), sl('Resolution', 'scale', .5, 1.5, .05, pc, { w: 'sharpness render scale blurry' }),
    se('Frame limit', 'fpsCap', [['0', 'None'], ['60', '60'], ['30', '30']], { d: 'A limit saves battery and keeps fans quiet.', w: 'fps cap framerate battery heat', off: () => G.set.cool ? `Cool mode holds it at ${COOL.fps}.` : '' }) ] },
  { n: 'Detail', rows: [
    sl('View distance', 'view', 400, 1600, 50, v => G.set.units === 'kmh' ? `${v} m` : `${Math.round(v * .3281) * 10} ft`, { w: 'draw distance fog far' }), se('Shadows', 'shadowQ', [['auto', 'Auto'], ['off', 'Off'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], { d: 'Auto follows the quality above. On High and Ultra, buildings and trees far down the street have shadows too.', w: 'shadow sun distance' }),
    ck('Soft contact shading', 'ao', { d: 'The faint shade in corners and under cars.', w: 'ambient occlusion ssao', off: () => G.set.quality === 'low' ? 'Not used on low quality.' : '' }),
    sl('Trees and grass', 'green', .3, 1.5, .1, pc, { d: 'How far off trees are drawn in full, and how thick the grass is.', w: 'foliage vegetation plants lod' }), se('Textures', 'tex', [['auto', 'Auto'], ['low', 'Smaller'], ['high', 'Full size']], { d: 'Auto follows the quality above. Changes the next time the game starts.', w: 'texture memory sharp blurry' }),
    ck('Glow and sun rays', 'glow', { w: 'bloom god rays light shafts', off: () => G.set.quality === 'low' ? 'Not used on low quality.' : '' }),
    sl('People on the streets', 'crowd', 0, 1.5, .1, pc, { w: 'crowds pedestrians npc' }), sl('Traffic', 'traffic', 0, 1.5, .1, pc, { w: 'cars busy' }) ] },
];
const display = (): Group[] => [
  { n: 'Picture', rows: [
    { t: 'Full screen', w: 'fullscreen window', if: () => !!globalThis.document?.fullscreenEnabled, el: x => { const i = h('input'); i.type = 'checkbox'; i.checked = !!document.fullscreenElement; i.onchange = () => { void (i.checked ? document.documentElement.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen()).catch(() => { }).then(() => { if (i.isConnected) x.again(); }); }; return i; } },
    sl('Brightness', 'bright', .7, 1.4, .05, pc, { w: 'gamma dark light night' }), sl('Field of view', 'fov', 45, 90, 1, v => `${v}°`, { d: 'How wide the camera sees.', w: 'fov camera zoom' }) ] },
  { n: 'On screen', rows: [
    ck('Small map', 'hudMap', { w: 'minimap hud' }), ck('Clock, money and level', 'hudStats', { w: 'hud stats time cash' }), ck('Hints for what you can do here', 'hudHints', { d: 'Such as “E: open the door”.', w: 'prompts hud interact' }), ck('Speech bubbles', 'subtitles', { d: 'What people say as you walk past.', w: 'subtitles captions' }), ck('Frames a second', 'showFps', { w: 'fps counter framerate performance' }) ] },
  { n: 'Units', rows: [se('Distance and speed', 'units', [['mph', 'Miles'], ['kmh', 'Kilometers']], { w: 'mph km/h metric units feet meters' }), { t: 'Clock', k: ['clock24'], w: 'time 24 hour am pm', el: some(() => String(G.set.clock24), v => { G.set.clock24 = v === 'true'; }, [['false', '12 hour'], ['true', '24 hour']]) }] },
];
const songs = (): Group[] => {
  const S = TRACKS as Song[], kinds = [...new Set(S.map(q => q.g ?? ''))];
  return kinds.map((g, i) => ({ n: !g ? 'Songs' : `Songs: ${g}`, d: i ? undefined : 'Songs that are off are skipped on the phone.', rows: S.filter(q => (q.g ?? '') === g).map(q => ({ t: q.n, d: q.a, k: ['songsOff'], w: 'music song streamer mute track', el: tick(() => !G.set.songsOff.includes(q.f), v => {
    G.set.songsOff = v ? G.set.songsOff.filter(f => f !== q.f) : [...G.set.songsOff, q.f]; const now = G.snd.track; if (G.snd.playing && S[now]?.f === q.f && !v) { if (pick(S, G.set.songsOff, now, way(now, now + 1, S.length)) < 0) G.snd.stop(); else G.snd.play(now + 1); }
  }) } as Row)) }));
};
const voiceOn = () => !!(G.playing && G.net?.on && G.net.voice);
const audio = (): Group[] => [
  { n: 'Volume', rows: [sl('Everything', 'master', 0, 1, .05, pc, { w: 'master volume sound mute' }), sl('Music', 'music', 0, 1, .05), sl('Effects', 'sfx', 0, 1, .05, pc, { w: 'sfx cars footsteps' }), sl('Weather and town', 'amb', 0, 1, .05, pc, { w: 'ambience ambient birds rain sea' }), sl('Menus', 'uiSnd', 0, 1, .05, pc, { w: 'interface clicks ui' }), sl('Other players’ voices', 'voice', 0, 1.5, .05, pc, { w: 'voice chat' })] },
  { n: 'Voice chat', rows: [
    { t: 'Voice chat', w: 'microphone talk proximity', if: voiceOn, el: x => btn(G.voice.on ? 'Turn off' : 'Turn on', () => { if (G.voice.on) { G.voice.leave(); x.again(); } else void G.voice.join().then(() => x.again()); }, 'btn alt') },
    say('Voice chat', G.net?.on ? 'Turned off on this server.' : `Can be turned on once you share a ${WORDS.one} with someone.`, { if: () => !voiceOn(), w: 'microphone talk proximity' }),
    se('Microphone', 'mic', [['push', 'Hold to talk'], ['open', 'Always on']], { d: `${G.input.label('mic')} is the talk key.`, w: 'push to talk open mic ptt' }) ] },
  { n: 'Listening', rows: [ck('Same sound in both ears', 'mono', { d: 'For one earbud, or hearing on one side.', w: 'mono hearing accessibility' }), ck('Quiet in the background', 'bgMute', { d: 'Silent while another tab or app covers the game, voices too.', w: 'mute tab focus' }), ck('Music on the title screen', 'titleMusic', { w: 'menu music' })] },
  ...songs(),
];
/** Which heading an action's key is under. One that is not listed goes under the last. */
const KEYS: [string, Action[]][] = [['Moving', ['fwd', 'back', 'left', 'right', 'sprint', 'walk', 'crouch', 'jump', 'flip']], ['Doing things', ['use', 'ride', 'sab', 'horn', 'light', 'emote', 'photo']], ['Screens and people', ['phone', 'map', 'cam', 'chat', 'mic', 'people', 'cancel']], ['Playing alone', ['creative', 'fly', 'undo']]];
/** The actions there are now: another place can take some of them out of the list (src/regions/campus.ts). */
export function keyGroups(): [string, Action[]][] { const all = Object.keys(ACTIONS) as Action[], seen = new Set(KEYS.flatMap(k => k[1])), rest = all.filter(a => !seen.has(a)); return [...KEYS.map(([n, L]) => [n, L.filter(a => all.includes(a))] as [string, Action[]]), ...rest.length ? [['More', rest] as [string, Action[]]] : []]; }
const plainName = (a: Action) => ACTIONS[a].replace(/ \(.*\)$/, '');
const DEVICE: Record<Mode, string> = { keys: 'Keyboard and mouse', pad: 'Controller', touch: 'Touch screen' };
const controls = (x: Win): Group[] => {
  const D = x.device, on = (m: Mode) => () => x.device === m, dev: Row = { t: 'Show', w: 'device keyboard controller gamepad touch', el: () => seg(D, (Object.keys(DEVICE) as Mode[]).map(m => [m, DEVICE[m]]), v => x.setDevice(v as Mode)) }, T = () => G.set.touch;
  const L: Group[] = [{ n: 'Device', rows: [dev] }, { n: 'Looking around', rows: [
    sl('Look speed', 'sens', .2, 3, .05, pc, { if: on('keys'), w: 'mouse sensitivity' }), sl('Look speed', 'padSens', .2, 3, .05, pc, { if: on('pad'), w: 'controller sensitivity right stick' }), sl('Look speed', 'touchSens', .2, 3, .05, pc, { if: on('touch'), w: 'touch sensitivity finger' }),
    ck('Invert looking up and down', 'invert', { d: 'On every device.', w: 'invert vertical y axis inverted' }), sl('Stick dead spot', 'dead', .05, .4, .01, pc, { if: on('pad'), d: 'Raise it if the view drifts on its own.', w: 'deadzone drift' }) ] }];
  if (D === 'touch') {
    L.push({ n: 'Buttons', rows: [
      { t: 'Stick side', k: ['touch'], w: 'left handed lefty', el: some(() => T().lefty ? 'r' : 'l', v => { T().lefty = v === 'r'; }, [['l', 'Left'], ['r', 'Right']]) },
      { t: 'Button size', k: ['touch'], el: range(() => T().size, v => { T().size = v; }, .8, 1.3, .05, pc) }, { t: 'How solid buttons are', k: ['touch'], w: 'opacity transparent see through', el: range(() => T().alpha, v => { T().alpha = v; }, .3, 1, .05, pc) },
      { ...go('Move the buttons', 'Arrange', w => touchEditor(w.ui, () => w.again()), { d: 'Drag each one where your thumb wants it.', w: 'remap layout position' }), k: ['touch'] } ] },
      { n: 'What the buttons do', rows: (Object.keys(TOUCH_NAMES) as Action[]).filter(a => a in ACTIONS && a !== 'fwd' && a !== 'back' && a !== 'left' && a !== 'right').map(a => ({ t: plainName(a), el: () => h('kbd', '', TOUCH_NAMES[a]) })) }); return L;
  }
  if (D === 'keys') L.push({ n: 'Running', rows: [{ t: 'Sprint key', k: ['sprintTap'], w: 'toggle hold run', el: some(() => String(G.set.sprintTap), v => { G.set.sprintTap = v === 'true'; }, [['false', 'Hold'], ['true', 'Press once']]) }] });
  keyGroups().forEach(([n, A], i) => L.push({ n, d: i ? undefined : D === 'pad' ? 'Pick one, then press the button you want. The left stick moves you, and Menu always opens the menu.' : 'Pick one, then press the key you want. Esc cancels.', rows: A.filter(a => D === 'keys' || !['fwd', 'back', 'left', 'right'].includes(a)).map(a => ({
    t: plainName(a), k: [D === 'keys' ? 'keys' : 'pads'], w: 'key button remap rebind binding', el: w => { const l = G.input.label(a, D), b = btn(l.startsWith('Menu ›') ? 'Not set' : l, () => { }, 'btn alt key'); b.onclick = e => { e.preventDefault(); w.rebind(a, b); }; if (D === 'pad' && G.input.pads[a] === FIXED) b.disabled = true; return b; } } as Row)) }));
  return L;
};
const game = (): Group[] => [
  { n: 'Time and weather', rows: [ck(`Real ${REGION.name} time and weather`, 'live', { if: () => !!REGION.live, d: 'Clock, sunrise, sunset and sky follow real life.', w: 'live clock day night sun' }), sl('Speed of time', 'timeScale', .25, 3, .25, v => `${v}×`, { d: REGION.live ? 'Only alone, with real time off.' : 'Only when you play alone.', w: 'day length clock' })] },
  { n: 'Driving', rows: [ck('Slippery roads in rain and snow, and on gravel', 'slick', { d: 'Cars slide more and need longer to stop. Most of all in winter on the road to Hurricane Ridge.', w: 'weather grip ice wet handling car traction' })] },
  { n: 'Skateboard', rows: [se('Stance', 'stance', [['regular', 'Left foot first'], ['goofy', 'Right foot first']], { w: 'regular goofy skate' })] },
];
const S = () => G.set.skate, sk = (t: string, k: 'perfectBalance' | 'noBails' | 'instantRecovery' | 'alwaysSpecial' | 'realGrip', d = '', w = ''): Row => ({ t, d, w: 'skateboard skate assist mod ' + w, k: ['skate'], el: tick(() => S()[k], v => { S()[k] = v; }, true) });
const skh = (t: string, k: keyof AccessibilityConfig['hud']): Row => ({ t, w: 'skateboard skate hud', k: ['skate'], el: tick(() => S().hud[k], v => { S().hud[k] = v; }) });
const access = (): Group[] => [
  { n: 'Reading', rows: [sl('Text size', 'textScale', .85, 1.4, .05, pc, { w: 'font bigger larger' }), ck('Solid boxes behind text', 'solid', { d: 'Easier to read over bright streets and snow.', w: 'contrast background hud' }), sl('Messages stay for', 'linger', 1, 3, .25, v => v === 1 ? 'Usual' : `${v}×`, { d: 'Notices, headlines and speech bubbles.', w: 'subtitles captions slow reading time' })] },
  { n: 'Seeing', rows: [se('Color help', 'tones', [['off', 'Off'], ['red', 'Red'], ['green', 'Green'], ['blue', 'Blue']], { d: 'For color blindness. Moves colors that look alike further apart: Red for protanopia, Green for deuteranopia, Blue for tritanopia.', w: 'colorblind colourblind color blind colour deuteranopia protanopia tritanopia vision filter' }), ck('Shapes on the maps', 'shapes', { d: 'Your goal is a diamond, other players are squares, people from town are circles, and places are triangles.', w: 'colorblind colourblind markers icons dots minimap' })] },
  { n: 'Hearing', rows: [ck('Sounds as text', 'soundText', { d: 'Writes horns, crashes, animals and cars coming up behind you, and which way they are.', w: 'captions subtitles closed caption deaf hard of hearing' })] },
  { n: 'Motion', rows: [ck('Less motion', 'calm', { d: 'No swaying, shaking or stretching of the view, a still title screen, and menus that do not slide.', w: 'reduce motion sickness nausea animation' }, v => { G.set.shake = !v; }), ck('Camera shake', 'shake', { w: 'motion', off: () => G.set.calm ? 'Off while Less motion is on.' : '' })] },
  { n: 'Skateboard help', rows: [
    sk('Never lose balance', 'perfectBalance', '', 'manual grind'), sk('Never fall', 'noBails', '', 'bail'), sk('Get up at once', 'instantRecovery', '', 'recovery'), sk('Special always ready', 'alwaysSpecial', '', 'meter'), sk('Weather changes grip', 'realGrip', 'Rain and snow make wheels slide. Not in use yet.', 'wet'),
    { t: 'Length of a timed run', d: 'Not in use yet.', w: 'skateboard minutes', k: ['skate'], el: some(() => String(S().runMinutes), v => { S().runMinutes = +v as 2; }, [['2', '2 min'], ['5', '5'], ['10', '10'], ['60', '60']], true) }, { t: 'Speed of skating', d: 'Only when you play alone.', w: 'skateboard slow game speed', k: ['skate'], el: range(() => S().pace, v => { S().pace = v; }, PACE[0], PACE[1], .1, v => `${+v.toFixed(1)}×`) },
    say('', ranked(S()) ? 'With these settings your runs count on shared boards.' : 'Runs with help or another length do not count on shared boards. Stories, goals and unlocks always count.', { w: 'skateboard ranked leaderboard' }) ] },
  { n: 'Skateboard view', rows: [{ t: 'Camera', d: 'Not in use yet.', w: 'skateboard', k: ['skate'], el: some(() => S().camera, v => { S().camera = v as 'near'; }, [['near', 'Near'], ['far', 'Far'], ['low', 'Low']]) }, { t: 'Wider view', d: 'Added to the field of view while skating.', w: 'skateboard fov', k: ['skate'], el: range(() => S().fov, v => { S().fov = v; }, 0, 30, 1, v => `${v}°`) }, skh('Score', 'score'), skh('Balance meter', 'balance'), skh('Special meter', 'special'), skh('Trick names', 'trickNames')] },
];
/** A page of its own, in a new tab. */
const leaf = (t: string, f: string, w: string): Row => ({ t, w, el: () => { const a = h('a', 'btn alt', 'Read'); a.href = f; a.target = '_blank'; a.rel = 'noopener'; return a; } });
const online = (): Group[] => [
  { n: 'Chat', rows: [ck('Show chat', 'chat', { d: 'Messages above the small map.', w: 'text messages' }), { ...ck('Profanity filter', 'mild', { d: 'Swear words in chat show as stars, only for you. Slurs, links and phone numbers are hidden either way.', w: 'hide swearing swear bad words language censor' }), el: tick(() => G.set.mild, v => { G.set.mild = v; void G.net.social({ op: 'prefs', strict: v }); }) }, ck('Names above players', 'tags', { w: 'name tags nametags' })] },
  { n: 'Blocked players', d: 'You do not see them, and neither of you gets the other’s chat or voice.', rows: [
    ...friends.list.blocks.map(b => ({ t: b.name, w: 'block unblock', el: (x: Win) => btn('Unblock', () => void friends.unblock(b).then(() => x.again()), 'btn alt') } as Row)),
    say(friends.list.ok ? 'Nobody is blocked' : 'Your list is on the server', friends.list.ok ? '' : answer() === 'yes' ? 'It shows here when the server can be reached.' : 'It shows here once you have played online.', { if: () => !friends.list.blocks.length, w: 'block list blocklist' }),
    go('People here', 'Open', x => { x.ui.closeAll(); x.ui.soc.people(); }, { if: () => G.playing && !!G.net?.on, d: 'Mute, block or report someone.', w: 'report mute block players' }) ] },
  { n: 'Privacy', rows: [
    say('Your age and state', open() === 'yes' ? 'You answered the questions about your age and your state. Online play and voice chat are open to you.' : open() === 'no' ? 'Online play is not open on this device. Playing alone is.' : 'Before you play online you are asked for your date of birth and your state, and to agree to the player rules. The state is asked again every three months.', { w: 'age birthday 18 adult state place' }),
    leaf('Player rules and terms', 'terms.html', 'rules terms conduct ban mute appeal'),
    say('Your voice', 'Goes through the game server and is not recorded there. Other players never see your internet address. Voice chat is under Audio.', { w: 'voice privacy ip microphone' }),
    { t: 'Count my first steps', d: declined() ? 'Off, because your browser asks sites not to track.' : 'Tells our server, once and without anything about you, that a new player got this far, so that we see where people get stuck.', w: 'analytics statistics tracking telemetry privacy', el: tick(counting, setCounting) },
    leaf('Privacy notice', 'privacy.html', 'privacy policy data') ] },
];
const acct = (): Group[] => [
  { n: 'You', rows: [
    go(G.s?.name || 'No name yet', 'Name and look', x => { if (G.playing) x.ui.closeAll(); x.ui.wardrobe(); }, { d: G.s?.name ? 'Your name, as other players see it.' : undefined, w: 'character name look clothes outfit player' }),
    go(account.signedIn ? 'Signed in' : 'Not signed in', () => account.signedIn ? 'Sign out or delete' : 'Sign in', x => panel(x.ui), { if: () => account.on, d: account.signedIn ? 'Your progress follows you to any computer.' : 'Sign in to keep your progress on any computer.', w: 'account login log in out delete' }),
    say('Account', 'There are no accounts here yet, so there is nothing to sign in to.', { if: () => !account.on, w: 'sign in login' }) ] },
  { n: 'Progress', rows: [
    { t: 'Your progress', d: account.signedIn ? 'Saved in this browser and in your account.' : 'Saved in this browser as you play. Clearing its data erases it.', w: 'save', el: G.playing ? () => { const b = btn('Save now', () => { b.disabled = true; void G.game.save().then(ok => { b.textContent = ok ? 'Saved' : 'Not saved'; }); }, 'btn alt'); return b; } : undefined } ] },
];
/** The pages in order. id is the name on the tab, and what ui.settings(id) takes. */
export const PAGES: [string, (x: Win) => Group[]][] = [['Graphics', graphics], ['Display', display], ['Audio', audio], ['Controls', controls], ['Game', game], ['Accessibility', access], ['Online', online], ['Account', acct]];
/** Names the tabs had before, still used by other parts of the game. */
const OLD: Record<string, string> = { Sound: 'Audio', Social: 'Online' };
export const pageNamed = (n: string) => PAGES.some(p => p[0] === n) ? n : OLD[n] ?? 'Graphics';
/** The rows of a page that fit where the player is, without empty headings. */
export const page = (id: string, x: Win): Group[] => PAGES.find(p => p[0] === id)![1](x).map(g => ({ ...g, rows: g.rows.filter(r => r.if?.() ?? true) })).filter(g => g.rows.length);
export interface Hit { page: string; under: string; row: Row; /** The window as this row sees it: a controller's row is found from the keyboard too. */ x: Win }
/** Rows with every word of q in their words, heading or page, for every device, the one in use first. Those with it in the title come first. */
export function find(q: string, x: Win): Hit[] {
  const W = q.toLowerCase().split(/\s+/).filter(Boolean); if (!W.length) return []; const out: (Hit & { s: number })[] = [], seen = new Set<string>(), D = [x.device, ...(Object.keys(DEVICE) as Mode[]).filter(m => m !== x.device)];
  for (const [id] of PAGES) for (const m of id === 'Controls' ? D : [x.device]) { const v = { ...x, device: m }; for (const g of page(id, v)) for (const r of g.rows) {
    const k = [id, g.n, r.t, r.k ?? ''].join('|'); if (seen.has(k)) continue; seen.add(k); const own = id === 'Controls' && g.n !== 'Device' && r.k?.[0] !== 'invert' ? DEVICE[m] : '', t = r.t.toLowerCase(), all = `${t} ${r.d ?? ''} ${r.w ?? ''} ${g.n} ${id} ${own}`.toLowerCase();
    if (W.every(w => all.includes(w))) out.push({ page: id, under: own ? `${own} › ${g.n}` : g.n, row: r, x: v, s: W.every(w => t.includes(w)) ? 0 : 1 });
  } }
  return out.sort((a, b) => a.s - b.s);
}
/** The settings a page changes. */
export const keysOf = (id: string, x: Win) => [...new Set(page(id, x).flatMap(g => g.rows.flatMap(r => r.k ?? [])))];
