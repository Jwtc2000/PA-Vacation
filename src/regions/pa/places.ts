/** Places to visit in Port Angeles: 20 real ones, from the ferry landing to Hurricane Ridge. A postcard floats at each. Walk or drive into it to collect it; the Postcards app
 *  lists them and leads the way, both maps mark them, and the camera knows them by name. Local to each player and saved in their profile (found, as 's:' + id).
 *  Only public places, so they keep their real names; businesses would need made-up ones (CONTRIBUTING-PA.md rule 14). */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { book } from '../../net/book';
import { REGION } from '../../core/region';
import { PHOTO_SPOTS } from '../../game/data';
import { usd } from '../../game/econ';
import { btn, h, miles } from '../../ui/dom';
import type { Mark, Thing } from './town';

export interface Sight { id: string; n: string; /** Where the postcard floats: open ground beside a street or path. */ x: number; z: number; /** One line for the back of the card. */ t: string; /** What a photo of it shows: middle and size in metres, where that is not the card itself. */ see?: [number, number, number]; /** Sky and ground on the card. */ c: [string, string] }
const SEA: [string, string] = ['#9fd0e8', '#1f5d7a'], WOOD: [string, string] = ['#cfe3c8', '#2f5a3a'], TOWN: [string, string] = ['#f3d9a8', '#8a4b2f'], SNOW: [string, string] = ['#bcdcf2', '#e9eff3'];
export const SIGHTS: Sight[] = [
  { id: 'gateway', n: 'Gateway Transit Center', x: -45, z: -150, t: 'Where every bus in town starts, and where you got off yours.', c: TOWN },
  { id: 'ferry', n: 'Ferry Landing', x: -93, z: -243, see: [-20, -350, 120], t: 'Cars and people sail from here to Victoria, across the strait in Canada.', c: SEA },
  { id: 'pier', n: 'City Pier', x: 165, z: -262, see: [170, -270, 70], t: 'Look north for ships and south for snow.', c: SEA },
  { id: 'beach', n: 'Hollywood Beach', x: 134, z: -158, t: 'A small sandy beach right beside downtown. No movie stars so far.', c: SEA },
  { id: 'fountain', n: 'Conrad Dyar Memorial Fountain', x: -205, z: -68, see: [-214, -63, 35], t: 'The fountain at the foot of the big stairs from downtown up to the bluff.', c: TOWN },
  { id: 'james', n: 'James Viewpoint', x: -405, z: -88, t: 'All of downtown at your feet, and the harbor behind it.', c: SEA },
  { id: 'haynes', n: 'Haynes Viewpoint', x: 258, z: 58, t: 'A pull-out on Front Street with the best harbor view you can have from a parked car.', c: SEA },
  { id: 'westend', n: 'Pebble Beach Park', x: -340, z: -365, t: 'Small pebble beaches on the downtown waterfront, just right for skipping stones.', c: SEA },
  { id: 'estuary', n: 'Valley Creek Estuary Park', x: -555, z: -435, t: 'Where Valley Creek meets the harbor. Herons get here first.', c: WOOD },
  { id: 'veterans', n: 'Veterans Memorial Park', x: -143, z: 186, t: 'A quiet lawn on Lincoln Street, with a bell.', c: WOOD },
  { id: 'court', n: 'Clallam County Courthouse', x: -211, z: 258, see: [-160, 265, 80], t: 'The brick courthouse of 1914. Its tower clock is older than the building.', c: TOWN },
  { id: 'francis', n: '9/11 Memorial Waterfront Park', x: 950, z: 195, t: 'A stretch of the waterfront trail to stop and remember.', c: SEA },
  { id: 'dream', n: 'Dream Playground', x: 699, z: 803, t: 'Neighbors built this playground themselves. More than once.', c: TOWN },
  { id: 'woods', n: 'Webster’s Woods', x: 948, z: 1511, t: 'An art museum with trees instead of walls. Look up, look down, look behind you.', c: WOOD },
  { id: 'college', n: 'Peninsula College', x: 1299, z: 1975, t: 'The college on the hill, with the mountains for a back fence.', c: WOOD },
  { id: 'lincoln', n: 'Lincoln Park', x: -3299, z: 330, t: 'Big trees on the west side of town, next to the fairgrounds.', c: WOOD },
  { id: 'crown', n: 'Crown Park', x: -3144, z: -1525, t: 'The edge of the bluff over the mill, with ships passing below.', c: SEA },
  { id: 'sail', n: 'Sail and Paddle Park', x: -1005, z: -2500, t: 'Halfway out Ediz Hook, which everybody here calls the Spit. The town looks small from here, and the mountains do not.', c: SEA },
  { id: 'hook', n: 'Harborview Park, Ediz Hook', x: 159, z: -2596, t: 'Nearly the end of the long sand spit that makes the harbor a harbor.', c: SEA },
  { id: 'ridge', n: 'Hurricane Ridge', x: -5148, z: 16509, see: [-5148, 16509, 160], t: 'Up in the clouds at the end of a long, long road. Mind the deer.', c: SNOW },
];
/** How close counts, and what the whole set pays. */
export const REACH = 5, BONUS = 750;

export const got = (s: Sight) => G.s.found.includes('s:' + s.id);
const left = () => SIGHTS.filter(s => !got(s));
/** The ones still to find, nearest first. */
export const nearest = () => { const p = G.player.p; return left().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); };

/** The front of a card: sky, far mountains, ground or sea, and the name. */
function face(s: Sight) {
  const c = document.createElement('canvas'), W = c.width = 384, H = c.height = 256, x = c.getContext('2d')!; x.fillStyle = '#fbf7ec'; x.fillRect(0, 0, W, H); x.save(); x.beginPath(); x.rect(12, 12, W - 24, H - 24); x.clip(); x.fillStyle = s.c[0]; x.fillRect(0, 0, W, H);
  const hill = (y: number, a: number, col: string, k: number) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 16; i++) x.lineTo(i / 16 * W, y - Math.abs(Math.sin(i * k + s.id.length)) * a - (i % 2) * a * .3); x.lineTo(W, H); x.fill(); };
  hill(128, 58, '#7f9bb0', 1.7); hill(122, 26, '#f4f7f9', 1.7); hill(140, 18, '#4f6d6a', 2.3); x.fillStyle = s.c[1]; x.fillRect(0, 150, W, H); x.restore();
  x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = '#12303c'; x.lineWidth = 7; x.fillStyle = '#fff'; x.font = '700 22px system-ui'; x.strokeText('Greetings from', W / 2, 176, W - 40); x.fillText('Greetings from', W / 2, 176, W - 40); x.font = '900 38px system-ui'; x.strokeText(s.n, W / 2, 218, W - 44); x.fillText(s.n, W / 2, 218, W - 44);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

class Places implements Thing {
  /** Cards stand in the world only while the player is within SHOW metres, so 20 canvases are never made at once. */
  private cards = new Map<string, THREE.Mesh>(); private geo = new THREE.BoxGeometry(1.8, 1.2, .03); private t = 0;
  init() { if (REGION.id !== 'pa') return; for (const s of SIGHTS) PHOTO_SPOTS.push([s.n, ...s.see ?? [s.x, s.z, 40]] as [string, number, number, number]); }
  private show(s: Sight) {
    const f = new THREE.MeshStandardMaterial({ map: face(s), roughness: .6, emissive: '#ffffff', emissiveIntensity: .25 }); f.emissiveMap = f.map; const e = new THREE.MeshStandardMaterial({ color: '#fbf7ec' }), m = new THREE.Mesh(this.geo, [e, e, e, e, f, f]); m.castShadow = true; m.userData.sight = s.id; G.scene.add(m); this.cards.set(s.id, m); return m;
  }
  private drop(id: string) { const m = this.cards.get(id); if (!m) return; m.removeFromParent(); const L = m.material as THREE.MeshStandardMaterial[]; L[4].map?.dispose(); L[4].dispose(); L[0].dispose(); this.cards.delete(id); }
  update(dt: number) {
    const p = G.player.p; if ((this.t -= dt) < 0) { this.t = .5; for (const s of SIGHTS) { const near = !got(s) && Math.hypot(s.x - p.x, s.z - p.z) < SHOW; if (near && !this.cards.has(s.id)) this.show(s); else if (!near && this.cards.has(s.id)) this.drop(s.id); } }
    for (const [id, m] of this.cards) { const s = SIGHTS.find(q => q.id === id)!; m.position.set(s.x, G.world.T.at(s.x, s.z) + 2.1 + Math.sin(G.t * 1.8) * .1, s.z); m.rotation.y = G.t * .9; if (!G.game.scene && Math.hypot(s.x - p.x, s.z - p.z) < REACH && Math.abs(p.y - m.position.y) < 6) this.take(s); }
  }
  private take(s: Sight) {
    G.s.found.push('s:' + s.id); for (const q of G.world.meta.places) if (Math.hypot(q.x - s.x, q.z - s.z) < 60 && !G.s.found.includes('p:' + q.n)) G.s.found.push('p:' + q.n); // the area sign would say "New place" on top of this
    this.drop(s.id); G.snd.ui('found'); void book.act({ t: 'sight', id: s.id }); const r = G.econ.reward('place', s.n, '', false), n = SIGHTS.length - left().length; G.ui.banner(s.n, `${s.t}\nPostcard ${n} of ${SIGHTS.length}${r.xp ? ` · +${r.xp} XP` : ''}`, true);
    if (G.s.waypoint && Math.hypot(G.s.waypoint.x - s.x, G.s.waypoint.z - s.z) < 3) { G.s.waypoint = null; G.game.reroute(); } if (n === SIGHTS.length) { G.econ.money(BONUS, 'Every postcard in Port Angeles', false); G.ui.banner('Every postcard', `You have seen all of Port Angeles. +${usd(BONUS)}`); } void G.game.save();
  }
  marks(): Mark[] { return SIGHTS.map(s => ({ x: s.x, z: s.z, n: s.n, done: got(s) })); }
}
const SHOW = 220;
export const places = new Places();

/** The Postcards app: what is left, nearest first, then what you have, with a Map button for each. li is the phone's own row. */
export function cardsApp(b: HTMLElement, list: (rows: HTMLElement[]) => void, li: (icon: null, t: string, sub: string, act?: [string, () => void]) => HTMLElement, close: () => void) {
  const go = (s: Sight): [string, () => void] => ['Map', () => { G.game.mark(s.x, s.z, s.n); close(); G.ui.toast(`Marked ${s.n}`, 'note'); }], p = G.player.p, L = nearest(), far = (s: Sight) => miles(Math.hypot(s.x - p.x, s.z - p.z));
  b.append(h('p', 'pt', L.length ? `${SIGHTS.length - L.length} of ${SIGHTS.length} found. A card floats at each place. Find them all for ${usd(BONUS)}.` : 'You have every postcard in Port Angeles.')); if (L.length) b.append(btn(`Nearest: ${L[0].n}`, go(L[0])[1], 'pb'));
  list([...L.map(s => li(null, s.n, `${far(s)} away`, go(s))), ...SIGHTS.filter(got).map(s => li(null, s.n, s.t, go(s)))]);
}
