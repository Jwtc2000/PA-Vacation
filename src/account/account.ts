/** PA-Vacation: the browser's side of player accounts (server/accounts.js). Signing in is optional unless the server asks for it.
 *  The sign-in library loads only for someone who is signed in or presses a sign-in button. */
import type { AuthClient } from '@supabase/auth-js';
import { REGION } from '../core/region';
import type { SIGN_IN } from '../../server/rules.js';
import { migrate, readSave, writeSave, type SaveState } from '../core/state';

interface Open { on: boolean; required: boolean; url: string; key: string; providers: Provider[] }
export type Provider = keyof typeof SIGN_IN;
const API = `${(import.meta.env.VITE_SERVER_URL as string | undefined) ?? ''}/api/account`, KEY = 'pa.account', MARK = 'pa.account.saved', EVERY = 3 * 60000;
const OFF: Open = { on: false, required: false, url: '', key: '', providers: [] };
type Auth = InstanceType<typeof AuthClient>;
let open = OFF, auth: Auth | null = null, uid = '';
export const account = { get on() { return open.on; }, get required() { return open.required; }, get providers() { return open.providers; }, get signedIn() { return !!uid; } };

const wait = <T,>(p: Promise<T>, ms: number, or: T) => Promise.race([p, new Promise<T>(ok => setTimeout(() => ok(or), ms))]);
const stored = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
async function client() {
  if (auth) return auth; const { AuthClient } = await import('@supabase/auth-js');
  auth = new AuthClient({ url: `${open.url}/auth/v1`, headers: { apikey: open.key }, storageKey: KEY, flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true });
  auth.onAuthStateChange((_e, s) => { uid = s?.user.id ?? ''; }); return auth;
}
/** Asks the server whether accounts are on, and finishes a sign-in that just came back from Google, Discord or another. Returns what went wrong, if anything. */
export async function begin(): Promise<string> {
  open = await wait(fetch(API).then(async r => r.ok && /json/.test(r.headers.get('content-type') ?? '') ? { ...OFF, ...await r.json() as Partial<Open> } : OFF).catch(() => OFF), 4000, OFF); if (!open.on) return '';
  const q = new URLSearchParams(location.search), back = q.has('code') || q.has('error_description'); if (!back && !stored(KEY)) return '';
  const a = await client(), { error } = await a.initialize(); uid = (await a.getSession()).data.session?.user.id ?? '';
  if (back) { for (const k of ['code', 'error', 'error_code', 'error_description']) q.delete(k); history.replaceState(null, '', location.pathname + (q.size ? `?${q}` : '')); }
  return back && !uid ? error?.message ?? 'Sign-in did not finish' : '';
}
/** The sign-in token for the game server, fresh, or nothing for a guest. */
export async function token(): Promise<string> { if (!uid || !auth) return ''; return wait(auth.getSession().then(r => r.data.session?.access_token ?? '').catch(() => ''), 5000, ''); }
/** Leaves for the sign-in page and comes back to this same address, so an invite link still works. */
export async function signIn(provider: Provider) { const { error } = await (await client()).signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname + location.search, /* Microsoft leaves the email address out unless asked, and Supabase needs one */ ...provider === 'azure' ? { scopes: 'email' } : {} } }); if (error) throw error; }
/** The save on this computer stays. */
export async function signOut() { await auth?.signOut({ scope: 'local' }); uid = ''; mark(null); }
const call = async (path = '', o: RequestInit = {}) => fetch(API + path, { ...o, headers: { Authorization: `Bearer ${await token()}`, ...o.body ? { 'Content-Type': 'application/json' } : {} } });
export async function remove(): Promise<boolean> { const r = await call('', { method: 'DELETE' }).catch(() => null); if (!r?.ok) return false; await signOut(); return true; }

// ---------------- progress
/** Which account and which version this computer's save was last level with. */
interface Mark { uid: string; at: number }
const mark = (m: Mark | null) => { try { if (m) localStorage.setItem(`${MARK}.${REGION.id}`, JSON.stringify(m)); else localStorage.removeItem(`${MARK}.${REGION.id}`); } catch { /* storage blocked */ } };
const marked = (): Mark | null => { try { return JSON.parse(stored(`${MARK}.${REGION.id}`) ?? 'null') as Mark | null; } catch { return null; } };
/** Pictures are large and stay on the computer that took them. */
export const slim = (s: SaveState): SaveState => ({ ...s, photos: [], posts: s.posts.map(({ img: _i, clip: _c, ...p }) => p) });
export type Which = 'here' | 'account' | 'ask';
/** Which save to go on with. Only asks when both have something the other lacks. */
export function choose(here: SaveState | null, cloud: SaveState | null, m: Mark | null, id: string): Which {
  if (!cloud) return 'here'; if (!here || !here.savedAt) return 'account'; const mine = m?.uid === id;
  if (mine && cloud.savedAt <= m.at) return 'here'; if (mine && here.savedAt <= m.at) return 'account';
  return !mine && here.playtime < 60 ? 'account' : here.savedAt === cloud.savedAt ? 'here' : 'ask';
}
let lastPush = 0, sent = 0;
/** Brings this computer's save and the account's level. ask() is shown both when they have gone separate ways. */
export async function level(ask: (here: SaveState, cloud: SaveState) => Promise<Which>): Promise<void> {
  if (!uid) return; const r = await wait(call(`/save?region=${REGION.id}`).catch(() => null), 6000, null); if (!r?.ok) return;
  const d = await r.json() as { at: number; data: unknown } | null, cloud = d && migrate(d.data), here = await readSave(); let w = choose(here, cloud, marked(), uid); if (w === 'ask') w = await ask(here!, cloud!);
  if (w === 'account' && cloud) { cloud.photos = here?.photos ?? []; await writeSave(cloud); mark({ uid, at: cloud.savedAt }); } else if (here?.savedAt) await push(here);
}
async function push(s: SaveState, last = false): Promise<void> {
  const at = s.savedAt, body = JSON.stringify(slim(s)); lastPush = Date.now(); const r = await call(`/save?region=${REGION.id}`, { method: 'PUT', body, keepalive: last && body.length < 60000 }).catch(() => null);
  if (r?.ok) { sent = Math.max(sent, at); mark({ uid, at: sent }); } else if (r) console.warn('The account did not take the save:', r.status);
}
/** Called after each save on this computer. Copies it to the account every few minutes, and when the page is put away. */
export function keep(s: SaveState) { if (uid && s.savedAt > sent && (document.hidden || Date.now() - lastPush > EVERY)) void push(s, document.hidden); }
