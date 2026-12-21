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
/** The sign at the front of the lot, 2 m clear of the sidewalk; the sales office's door (the lot's own small eight-sided building); three cars for sale in a row;
 *  and where a car you buy waits for you. All of it is open ground in the map. */
export const LOT = { sign: at(-5, 12.5), desk: { x: 826.2, z: 525.4 }, stock: [at(-14, 17), at(-8, 17), at(-2, 17)], sold: at(5, 17) };
/** The cars for sale in the row: model and paint. */
const STOCK: [string, number][] = [['hatch', 2], ['wagon', 3], ['sedan2', 4]];

/** The sign on two posts and the cars for sale. Made once, when the game is set up. */
export async function carLot() {
  const T = G.world.T, s = LOT.sign, y = T.at(s.x, s.z), g = new THREE.Group(), c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d')!;
  x.fillStyle = '#0f3b4c'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#9fd3e6'; x.fillRect(0, 92, 512, 6); x.fillStyle = '#f4f1e8'; x.font = 'bold 56px system-ui'; x.textAlign = 'center'; x.fillText(WORDS.dealer.toUpperCase(), 256, 70, 490); x.font = '22px system-ui'; x.fillText('Every deal a Strait deal.', 256, 120);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const b = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.75), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide })); b.position.set(s.x, y + 4, s.z); b.rotation.y = OUT; g.add(b);
  for (const k of [-3.6, 3.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.15, 4.6, .15), new THREE.MeshStandardMaterial({ color: '#333' })); p.position.set(s.x + AL.x * k, T.at(s.x + AL.x * k, s.z + AL.z * k) + 2.3, s.z + AL.z * k); p.castShadow = true; g.add(p); }
  G.scene.add(g); STOCK.forEach(([m, paint], i) => { const q = LOT.stock[i]; G.veh.park(m, paint, q.x, T.at(q.x, q.z), q.z, OUT); });
}
/** At the sales office's door. */
export function carPrompts(L: Prompt[]) { const p = G.player.p; if (Math.hypot(p.x - LOT.desk.x, p.z - LOT.desk.z) < 3) L.push({ label: `${WORDS.dealer}: buy a car`, go: () => void sell(), d: .5 }); }
/** Jerimiah's list and prices. A bought car waits on the lot, and the Garage app can call it to you. */
async function sell() {
  const L = SHOP.filter(i => i.kind === 'car' && !i.secret), lv = G.econ.level, i = await G.ui.choose(`${WORDS.dealer} · you have ${usd(G.s.money)}`, [...L.map(c => `${c.n} · ${usd(c.price)}${G.s.owned.includes(c.id) ? ' · yours' : lv < c.lvl ? ` · level ${c.lvl}` : ''}`), 'Just looking']);
  const c = L[i]; if (!c) return; if (G.s.owned.includes(c.id)) { G.ui.toast('You already own that one. Your Garage app can bring it to you.', 'note'); return; } if (lv < c.lvl) { G.ui.toast(`That one needs level ${c.lvl}.`, 'warn'); return; }
  if (!G.econ.spend(c.price, `${WORDS.dealer}: ${c.n}`)) return; G.s.owned.push(c.id); const q = LOT.sold; G.veh.park(c.car![0], G.s.carPaint[c.id] ?? c.car![1], q.x, G.world.T.at(q.x, q.z), q.z, OUT, c.id); G.ui.banner('Sold!', `${c.n}. It is parked on the lot. Keys are in it.`); void G.game.save();
}
