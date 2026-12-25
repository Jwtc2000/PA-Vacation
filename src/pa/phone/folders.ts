/** Where every app lives on the phone, what it is for, and how search finds it. Only words and lists; the drawing is in phone.ts.
 *  A new app needs nothing here: until it has a line it goes in the first folder. Things that are always there, like walking or getting on a board, are not apps. */
import type { APPS } from '../../ui/phone';

/** One tap away, along the bottom of the first page. */
export const DOCK = ['maps', 'chat', 'cam', 'howl'];
export interface Folder { id: string; n: string; apps: string[] }
export const FOLDERS: Folder[] = [
  { id: 'do', n: 'Things to do', apps: ['today', 'gigs', 'trade', 'journal', 'guide', 'cards', 'jobs'] },
  { id: 'go', n: 'Getting around', apps: ['uber', 'lemon', 'garage'] },
  { id: 'us', n: 'People', apps: ['people', 'folk', 'insta', 'emote', 'ss'] },
  { id: 'me', n: 'You', apps: ['look', 'shop', 'wallet', 'set'] },
];
/** One line under each app's name, then other words that should find it. */
export const ABOUT: Record<string, [string, string?]> = {
  today: ['Three small jobs a day, and your skills', 'daily tasks stamps skills events festival finds beach challenge'],
  gigs: ['Odd jobs, races and missions', 'work job money earn delivery pizza flowers parts ferry ride litter cleanup race mission story history'],
  trade: ['Fishing, your market table and your home', 'fish crab market sell rent apartment home house furniture'],
  guide: ['Hikes, animals, tide pools and orcas', 'hike trail walk wildlife animal photo tide pool orca whale nature'],
  journal: ['Everything you have found, caught and seen', 'collection collect birds bird fish crab log checklist progress journal rank'],
  cards: ['The postcards you have found', 'collect landmarks'],
  jobs: ['Work, errands and races', 'work money race errand'],
  uber: ['A car to the main stops', 'taxi cab ride travel teleport fast'],
  lemon: ['Scooters near you', 'scooter rent wheels'],
  garage: ['Call or paint a car you own', 'car vehicle drive paint respray tune'],
  people: ['Who is here, and your friends', 'friends invite server online players mute block report'],
  folk: ['The locals you know, and where they are', 'neighbors neighbours locals townspeople names friends talk residents'],
  insta: ['Photos, posts and followers', 'photo feed post social likes'],
  emote: ['Wave, dance, sit', 'gesture dance wave sit'],
  ss: ['He flies. He will come and get you', 'hero fly siddarth'],
  look: ['Clothes, hair and face', 'clothes outfit hair wardrobe character'],
  shop: ['Clothes, pets and car parts', 'buy store pet dog cat hat upgrade'],
  wallet: ['Your money, level and payments', 'money cash level xp pay balance'],
  set: ['Graphics, sound, keys', 'options graphics sound volume keys controls quality'],
  maps: ['The whole town', 'map directions pin navigate where'], chat: ['Write to everyone here', 'message text talk'], cam: ['Take a photo', 'photo picture'], howl: ['Music', 'music song radio play band'],
};
type Apps = typeof APPS;
/** The folders with something in them, holding only apps that exist, in order. An app nobody has given a place goes in the first. */
export function folders(apps: Apps): Folder[] {
  const known = new Set([...DOCK, ...FOLDERS.flatMap(f => f.apps)]), lost = Object.keys(apps).filter(k => !known.has(k));
  return FOLDERS.map((f, i) => ({ ...f, apps: [...f.apps.filter(k => k in apps), ...i ? [] : lost] })).filter(f => f.apps.length);
}

/** How well a name (and its other words) answers what was typed: 0 is not at all. The start of the name beats the start of a word in it, then other words, then the middle of a word. */
export function score(q: string, n: string, also = '') {
  const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f’'.-]/g, '').toLowerCase().trim(), a = plain(q), b = plain(n); if (!a) return 0;
  const starts = (s: string, w: string) => s.split(/[^\p{L}\p{N}]+/u).some(k => k.startsWith(w)); if (b.startsWith(a)) return 5; const W = a.split(/\s+/);
  if (W.every(w => starts(b, w))) return 4; const all = `${b} ${plain(also)}`; if (W.every(w => starts(all, w))) return 3; return a.length > 2 && b.includes(a) ? 1 : 0;
}
/** The best answers first, and among equals the order they came in. */
export function find<T extends { n: string; also?: string }>(q: string, L: T[], most = 24): T[] { return L.map((t, i) => ({ t, i, s: score(q, t.n, t.also) })).filter(e => e.s).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, most).map(e => e.t); }
