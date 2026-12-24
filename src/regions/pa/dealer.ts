/** Port Angeles's car dealer. On the campus cars are sold at Jerimiah Motors, once his errand is done (src/mission/errands.ts); the errands are switched off
 *  outside the campus, and here this lot takes their place (src/regions/campus.ts). It stands on a real used-car lot on East First Street (US 101 east,
 *  OpenStreetMap shop=car), under a parody name with no real logo (CONTRIBUTING-PA.md rule 14). It sells the same cars as Jerimiah, open from the start;
 *  each car still needs its level. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { SHOP } from '../../game/econ.data';
import { usd } from '../../game/econ';
import type { Prompt } from '../../game/game';
import { WORDS } from '../words';

/** Metres along East First Street (eastbound) from the point beside the lot, and in from the street's centre line toward the lot. */
const ST = { x: 811.5, z: 548.4 }, AL = { x: .852, z: .523 }, IN = { x: .523, z: -.852 };
const at = (along: number, into: number) => ({ x: ST.x + AL.x * along + IN.x * into, z: ST.z + AL.z * along + IN.z * into });
/** The way the lot's cars face: nose out, to the street. */
const OUT = Math.atan2(-IN.x, -IN.z);
/** The sales office's door: the middle of the wall of the lot's own small eight-sided building that faces the cars, and the way out through it. */
const DOOR = { x: 827.35, z: 523.8, yaw: -.504 };
/** The sign at the front of the lot, 2 m clear of the sidewalk; where to stand to buy, 1.6 m out from the office door; three cars for sale in a row;
 *  and where a car you buy waits for you. All of it is open ground in the map. */
export const LOT = { sign: at(-5, 12.5), door: DOOR, desk: { x: DOOR.x + Math.sin(DOOR.yaw) * 1.6, z: DOOR.z + Math.cos(DOOR.yaw) * 1.6 }, stock: [at(-14, 17), at(-8, 17), at(-2, 17)], sold: at(5, 17) };
/** The cars for sale in the row: model and paint. */
const STOCK: [string, number][] = [['hatch', 2], ['wagon', 3], ['sedan2', 4]];

/** A board's face, drawn on a canvas: dark teal with a light-blue stripe, the name in big letters and a line under it. */
function face(w: number, h: number, big: string, small: string, size: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.fillStyle = '#0f3b4c'; x.fillRect(0, 0, w, h); x.fillStyle = '#9fd3e6'; x.fillRect(0, h * .72, w, h * .05);
  x.fillStyle = '#f4f1e8'; x.textAlign = 'center'; x.font = `bold ${size}px system-ui`; x.fillText(big, w / 2, h * .55, w - 22); x.font = `${Math.round(size * .4)}px system-ui`; x.fillText(small, w / 2, h * .94, w - 22);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t });
}
/** The sign on two posts, a door and a "Sales" board on the office, and the cars for sale. Made once, when the game is set up. */
export async function carLot() {
  const T = G.world.T, s = LOT.sign, y = T.at(s.x, s.z), g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: '#2b2f36' });
  // the sign's face toward the street, and a plain back board behind it, so it never reads mirrored from the lot
  const b = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.75), face(512, 128, WORDS.dealer.toUpperCase(), 'Every deal a Strait deal.', 56)); b.position.set(s.x, y + 4, s.z); b.rotation.y = OUT; g.add(b);
  const back = new THREE.Mesh(new THREE.BoxGeometry(7.1, 1.85, .08), dark); back.position.set(s.x + IN.x * .05, y + 4, s.z + IN.z * .05); back.rotation.y = OUT; back.castShadow = true; g.add(back);
  // the office door in a dark frame wide enough to cover the window the wall has there, with the board over it, a hand's width proud of the wall (whose mesh is a few cm off its outline)
  const d = LOT.door, dy = T.at(d.x, d.z), out = (m: THREE.Mesh, up: number, o: number) => { m.position.set(d.x + Math.sin(d.yaw) * o, dy + up, d.z + Math.cos(d.yaw) * o); m.rotation.y = d.yaw; g.add(m); };
  out(new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.3), dark), 1.15, .12); out(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.05), new THREE.MeshStandardMaterial({ color: '#1d4f63', roughness: .5 })), 1.03, .13); out(new THREE.Mesh(new THREE.PlaneGeometry(1.6, .4), face(256, 64, 'SALES', 'Cars · walk right in', 30)), 2.33, .14);
  for (const k of [-3.6, 3.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.15, 4.6, .15), new THREE.MeshStandardMaterial({ color: '#333' })); p.position.set(s.x + AL.x * k, T.at(s.x + AL.x * k, s.z + AL.z * k) + 2.3, s.z + AL.z * k); p.castShadow = true; g.add(p); }
  G.scene.add(g); STOCK.forEach(([m, paint], i) => { const q = LOT.stock[i]; G.veh.park(m, paint, q.x, T.at(q.x, q.z), q.z, OUT); });
}
/** At the sales office's door. */
export function carPrompts(L: Prompt[]) { const p = G.player.p; if (Math.hypot(p.x - LOT.desk.x, p.z - LOT.desk.z) < 3) L.push({ label: `${WORDS.dealer}: buy a car`, go: () => void sell(), d: .5 }); }
/** Jerimiah's list and prices. A bought car waits on the lot, and the Garage app can call it to you. */
async function sell() {
  const L = SHOP.filter(i => i.kind === 'car' && !i.secret), lv = G.econ.level, i = await G.ui.choose(`${WORDS.dealer} · you have ${usd(G.s.money)}`, [...L.map(c => `${c.n} · ${usd(c.price)}${G.s.owned.includes(c.id) ? ' · yours' : lv < c.lvl ? ` · level ${c.lvl}` : ''}`), 'Just looking']);
  const c = L[i]; if (!c) return; if (G.s.owned.includes(c.id)) { G.ui.toast('You already own that one. Your Garage app can bring it to you.', 'note'); return; } if (lv < c.lvl) { G.ui.toast(`That one needs level ${c.lvl}.`, 'warn'); return; }
  if (!G.econ.spend(c.price, `${WORDS.dealer}: ${c.n}`, { t: 'buy', id: c.id, w: `${WORDS.dealer}: ${c.n}` })) return; G.s.owned.push(c.id); const q = LOT.sold; G.veh.park(c.car![0], G.s.carPaint[c.id] ?? c.car![1], q.x, G.world.T.at(q.x, q.z), q.z, OUT, c.id); G.ui.banner('Sold!', `${c.n}. It is parked on the lot. Keys are in it.`); void G.game.save();
}
