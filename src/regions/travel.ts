/** Going from one map to another. Each region is a page of its own (`?region=`), so a trip leaves a note for the next page: who is travelling, whether they play online, and that
 *  they skip the title screen. The note is kept until the player has been on the other side for a moment, because a tablet short of memory may reload the page while the new map loads.
 *  It is good for a few tries and a few minutes. */
import { G } from '../core/ctx';
import { REGION } from '../core/region';
import type { Look } from '../npc/chars';
import { readSave } from '../core/state';
import type { UI } from '../ui/ui';

interface Trip { to: string; from: string; at: number; name: string; look: Look; online: boolean; /** The server to land on, with whoever came along. */ code?: string; /** How many times the next page has started on it. */ tries?: number }
const KEY = 'uwsim.trip', THERE = 'strait.there', GOOD = 5 * 60e3, TRIES = 3;
/** Whether a note of this age, already used this often, still counts. */
export const good = (at: number, tries: number, now = Date.now()) => now - at < GOOD && tries < TRIES;
const store = (k: string, v: string | null) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* without storage the next page opens on its title screen */ } };
const read = (): Trip | null => { try { const t = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Trip | null; return t && t.to === REGION.id && good(t.at, t.tries ?? 0) && typeof t.name === 'string' && !!t.look ? t : null; } catch { return null; } };
let here = typeof sessionStorage === 'undefined' ? null : read();
/** The region this page was reached from, or null when it was opened from the title screen. */
export const cameFrom = () => here?.from ?? null;
/** The address of another region's page: the same site, without a room code in the path. */
export function address(to: string, href = location.href) { const u = new URL(href); u.pathname = u.pathname.replace(/\/([A-Za-z]{6}|[A-Za-z]{4})$/, '/'); u.search = `?region=${to}`; u.hash = ''; return u.toString(); }
/** Opens another region's page. The picture is given up first: Safari keeps the page it leaves, and an iPad has no room for two maps. */
function open(to: string) {
  const r = G.r; r.setAnimationLoop(null); r.domElement.addEventListener('webglcontextlost', e => e.stopImmediatePropagation(), { capture: true }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); /* the Back button may bring this page back without its picture */
  r.forceContextLoss(); location.assign(address(to));
}
/** From the title screen straight to a region played before, to go on online where the player left off. */
export function hop(to: string) { store(THERE, `${Date.now()} 0`); open(to); }
/** Whether this page was opened by hop(). Counts as one try. */
export function hopped() { let v = ''; try { v = sessionStorage.getItem(THERE) ?? ''; } catch { return false; } const [at, n] = v.split(' ').map(Number); if (!v || !good(at, n)) { store(THERE, null); return false; } store(THERE, `${at} ${n + 1}`); return true; }
/** The player is there, or has left again: the next page load starts on the title screen. */
export function settled() { store(KEY, null); store(THERE, null); }
/** Fades out with a line of text, saves, and opens the other map. */
export async function travel(to: string, line: string, /** A server's code to arrive on; null to go on alone. */ code?: string | null) {
  const e = document.createElement('div'); e.setAttribute('role', 'status'); e.textContent = line; e.style.cssText = "position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:#0d1a17;color:#f3f1e6;font:700 clamp(20px,3vw,34px) 'Figtree Variable',system-ui,sans-serif;text-align:center;padding:24px;opacity:0;transition:opacity .9s"; document.body.append(e); void e.offsetWidth; e.style.opacity = '1';
  await new Promise(r => setTimeout(r, 1900)); try { await G.game.save(); } catch { /* the trip goes on without a save */ }
  const t: Trip = { to, from: REGION.id, at: Date.now(), name: G.s.name, look: G.s.look, online: G.net.on && code !== null, code: code ?? undefined }; store(KEY, JSON.stringify(t)); if (G.net.on) G.net.leave(); /* frees the seat here at once */ open(to);
}
/** Stands in for the title screen when someone arrives by a trip: they keep their name and look, start at the region's start point, and go back online if they were. False when nobody is arriving. */
export async function arriving(ui: UI): Promise<boolean> {
  if (!here) return false; const t = here; store(KEY, JSON.stringify({ ...t, tries: (t.tries ?? 0) + 1 })); const { newState } = await import('../core/state'); const s = await readSave() ?? newState(t.name, t.look); s.name = t.name; s.look = t.look; [s.x, s.z, s.yaw] = REGION.spawn; s.waypoint = null; G.s = s;
  if (t.online && await ui.soc.join(t.code ? { code: t.code } : {}) && (t.code?.length !== 4 || await ui.soc.join({}))) ui.toast('The server did not answer, so you are playing alone for now.', 'warn'); if (!G.net.on) G.net.rest(); return true;
}
/** A save made out on the water (a dock, a boat) starts at the region's start point instead of under it. */
export function ashore() { const s = G.s, T = G.world.T; if (T.at(s.x, s.z) < G.world.meta.lake + .3) [s.x, s.z, s.yaw] = REGION.spawn; }
