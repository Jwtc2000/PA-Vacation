/** The player's profile lives in IndexedDB, settings in localStorage. */
import { REGION, regionSlot, slotOf } from './region';
import type { Look } from '../npc/chars';
import type { Action } from './input';
import { isPhone, phoneSettings } from '../controls/phone';
import { START_MONEY } from '../game/econ.data';
import { more, older, over, type MoreSettings } from '../settings/model';
export interface Post { who: string; text: string; img?: string; likes: number; t: number; mine?: boolean; /** A short video: 8 by 4 square frames on one sheet. */ clip?: string }
export interface Pet { id: 'dog' | 'cat' | 'goose' | 'crow' | 'corgi'; name: string; tricks: number }
export interface SaveState {
  v: number; slot: string; /** The place x and z are in. */ region: string; name: string; look: Look; day: number; hour: number; weather: string; x: number; y: number; z: number; yaw: number;
  posts: Post[]; followers: number; photos: { img: string; t: number; tags: string[] }[]; met: string[]; found: string[]; stats: Record<string, number>; howl: { track: number; on: boolean }; waypoint: null | { x: number; z: number; n: string }; /** A chess game left standing on the Quad. */ chess?: { id: string; white: boolean; moves: number[] }; /** PA-Vacation: cars left standing off the road (src/regions/pa/commandeer.ts). */ kept?: import('../regions/pa/commandeer').Kept[]; /** Port Angeles: the catch, the crab pots, the player's shop and home (src/regions/pa/trade/save.ts). */ trade?: import('../regions/pa/trade/save').Trade; /** Dollars, XP points, things done at least once (kind:id, for first-time pay) and the last 40 wallet lines. See game/econ.ts. */ money: number; xp: number; firsts: string[]; /** Shop item ids bought (econ.data.ts SHOP). */ owned: string[]; /** Time trial bests by course and vehicle: time, ghost (x, z, yaw every 0.1 s), top five times. */ /** Things carried for the U District neighbors. */ bag: string[]; /** The pet from Pets ’R’ Ours, and how many tricks it knows. */ pet?: Pet | null; /** Every pet owned; pet is the one that is out. */ kennel: Pet[]; /** Shop items in use, one per slot (game/gear.ts). */ worn: string[]; /** Paint chosen for owned cars, by shop id. */ carPaint: Record<string, number>; trials: Record<string, { t: number; g: number[]; top?: number[] }>; wallet: { d: number; why: string; t: number }[]; onboard: number; playtime: number; savedAt: number;
}
export interface Settings extends MoreSettings { quality: 'low' | 'medium' | 'high'; view: number; scale: number; auto: boolean; shadows: boolean; fov: number; sens: number; invert: boolean; master: number; music: number; sfx: number; amb: number; keys: Partial<Record<Action, string>>; crowd: number; traffic: number; timeScale: number; subtitles: boolean; shake: boolean; textScale: number; units: 'mph' | 'kmh'; /** Skateboard stance: regular rides left foot forward. */ stance: 'regular' | 'goofy'; /** open: always sending, push: only while the key is held. */ mic: 'open' | 'push'; voice: number; tags: boolean; chat: boolean; /** Swearing in chat comes in stars. */ mild: boolean; /** A real place's clock, daylight and weather follow real life. */ live: boolean }
export const DEFAULT_SETTINGS: Settings = { quality: 'medium', view: 900, scale: 1, auto: true, shadows: true, fov: 62, sens: 1, invert: false, master: .8, music: .5, sfx: .8, amb: .7, keys: {}, crowd: 1, traffic: 1, timeScale: 1, subtitles: true, shake: true, textScale: 1, units: 'mph', stance: 'regular', mic: 'push', voice: 1, tags: true, chat: true, mild: true, live: true, ...more(false) };
/** What this device starts with: a new copy each time. */
export const freshSettings = (): Settings => { const m = more(); return { ...DEFAULT_SETTINGS, ...m, ...phoneSettings(), keys: {}, shake: !m.calm }; };
export function loadSettings(): Settings { try { const s = over(freshSettings(), older(JSON.parse(localStorage.getItem('uwsim.settings') ?? '{}'), isPhone())); delete (s.keys as Record<string, string>).inv; return s; } catch { return freshSettings(); } }
export function saveSettings(s: Settings) { try { localStorage.setItem('uwsim.settings', JSON.stringify(s)); } catch { /* storage blocked: settings last for this visit */ } }
export const VERSION = 4;
export function newState(name: string, look: Look): SaveState {
  return { v: VERSION, slot: SLOT, name, look, day: 0, hour: 9.5, weather: 'clear', region: REGION.id, x: REGION.spawn[0], y: 50, z: REGION.spawn[1], yaw: REGION.spawn[2], posts: [], followers: 12, photos: [], met: [], found: [], stats: {}, howl: { track: 0, on: false }, waypoint: null, money: START_MONEY, xp: 0, firsts: [], owned: [], worn: [], kennel: [], carPaint: {}, bag: [], trials: {}, wallet: [], onboard: 0, playtime: 0, savedAt: 0 };
}
/** Brings older or damaged saves up to the current shape, dropping fields that are gone. Returns null when the data is not a save at all. */
export function migrate(o: unknown): SaveState | null {
  const s = o as Partial<SaveState>; if (!s || typeof s !== 'object' || typeof s.name !== 'string' || !s.look || typeof s.look.shape !== 'string') return null;
  const b = newState(s.name.slice(0, 16), s.look) as unknown as Record<string, unknown>, q = s as Record<string, unknown>; for (const k of [...Object.keys(b), 'chess', 'pet', 'kept', 'trade']) if (q[k] !== undefined && q[k] !== null && (b[k] === undefined || b[k] === null || typeof q[k] === typeof b[k])) b[k] = q[k];
  const r = b as unknown as SaveState; for (const k of ['day', 'hour', 'x', 'y', 'z', 'yaw', 'followers', 'playtime', 'money', 'xp'] as const) if (!Number.isFinite(r[k])) r[k] = newState(r.name, r.look)[k]; r.name = s.name.slice(0, 16); r.hour = ((r.hour % 24) + 24) % 24; r.slot = SLOT; r.v = VERSION; /* a save from another place wakes at this one's start */ if ((q.region ?? 'uw') !== REGION.id) { const n = newState(r.name, r.look); r.x = n.x; r.y = n.y; r.z = n.z; r.yaw = n.yaw; r.waypoint = null; } r.region = REGION.id; return r;
}
const DB = 'uwsim', ST = 'saves', SLOT = slotOf(REGION.id);
function db(): Promise<IDBDatabase> { return new Promise((ok, no) => { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore(ST); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); }
async function tx<T>(m: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction(ST, m), q = f(t.objectStore(ST)); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); } finally { d.close(); } }
/** PA-Vacation: what of the game's state belongs in the save on this computer. Online, money and progress are the server's and stay out of it (src/net/book.ts). */
export const saving = { view: (s: SaveState) => s };
export async function writeSave(s: SaveState) { s.savedAt = Date.now(); await tx('readwrite', o => o.put(JSON.parse(JSON.stringify(saving.view(s))), s.slot)); }
/** Whether a region has been played on this computer. */
export async function hasSave(id: string) { try { return await tx('readonly', o => o.count(slotOf(id))) > 0; } catch { return false; } }
/** The player's profile. Someone coming from the older story version keeps their newest character. */
/** Another region's slot holds that region's progress and is never read here. A region played for the first time takes the name and look of the newest campus character, and nothing else. */
export async function readSave(): Promise<SaveState | null> { try { const k = await tx('readonly', o => o.getAllKeys()), L: SaveState[] = []; for (const q of k) { if (q !== SLOT && regionSlot(q)) continue; const s = migrate(await tx('readonly', o => o.get(q))); if (s) { if (q === SLOT) return s; L.push(s); } } const b = L.sort((a, b) => b.savedAt - a.savedAt)[0] ?? null; return b && !REGION.uw ? newState(b.name, b.look) : b; } catch { return null; } }
