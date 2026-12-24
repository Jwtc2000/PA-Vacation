/** Which save wins when a player signs in on another computer, and what is sent (src/account/account.ts). */
import assert from 'node:assert/strict';
import type { SaveState } from '../src/core/state';
const mem = new Map<string, string>(); (globalThis as Record<string, unknown>).localStorage ??= { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) };
const S = (savedAt: number, playtime = 999) => ({ savedAt, playtime }) as SaveState;
export async function choosesTheSaveWithNewProgress() {
  const { choose } = await import('../src/account/account'), at = (n: number, uid = 'me') => ({ uid, at: n });
  assert.equal(choose(S(5), null, null, 'me'), 'here', 'first sign-in keeps this computer'); assert.equal(choose(null, S(5), null, 'me'), 'account', 'a new computer gets the account'); assert.equal(choose(S(9, 5), S(5), null, 'me'), 'account', 'a character made a moment ago does not replace real progress');
  assert.equal(choose(S(9), S(5), at(5), 'me'), 'here', 'played on here'); assert.equal(choose(S(5), S(9), at(5), 'me'), 'account', 'played on elsewhere'); assert.equal(choose(S(8), S(9), at(5), 'me'), 'ask', 'played on both'); assert.equal(choose(S(9), S(5), at(9, 'you'), 'me'), 'ask', "someone else's progress on this computer"); assert.equal(choose(S(9), S(9), null, 'me'), 'here', 'the same save');
}
export async function picturesStayHere() { const { slim } = await import('../src/account/account'), s = { photos: [{ img: 'data:x', t: 1, tags: [] }], posts: [{ who: 'a', text: 'b', img: 'data:y', clip: 'data:z', likes: 1, t: 2 }], money: 3 } as unknown as SaveState, r = slim(s); assert.deepEqual(r.photos, []); assert.deepEqual(r.posts, [{ who: 'a', text: 'b', likes: 1, t: 2 }]); assert.equal(s.photos.length, 1); }
