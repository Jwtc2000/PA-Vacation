/** Beach finds: twelve things washed up on four beaches, new each day. Everyone finds something in the same places, but what it is depends a little on how good a beachcomber they are.
 *  Walk up and pick it up. The Finds page keeps the collection. Nothing is lost by missing a day: the same things keep washing up.
 *  Kept in the save's stats: bf:day, bf:bits (which were picked up today) and bf:n: + id (how many of each). */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { book } from '../../../net/book';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { h, miles } from '../../../ui/dom';
import type { Thing } from '../town';
import { did, roll, today, type Page } from './life';
import { level } from './skills';

export type Rare = 0 | 1 | 2;
type Shape = 'glass' | 'stone' | 'shell' | 'disc' | 'float' | 'bottle' | 'lantern';
export interface Kind { id: string; n: string; r: Rare; s: Shape; c: string; /** One line about it. */ t: string }
export const KINDS: Kind[] = [
  { id: 'green', n: 'Green sea glass', r: 0, s: 'glass', c: '#4fae7a', t: 'A bottle once. The sea took the edges off.' },
  { id: 'white', n: 'Frosted sea glass', r: 0, s: 'glass', c: '#dfeeed', t: 'The color of fog over the harbor.' },
  { id: 'brown', n: 'Amber sea glass', r: 0, s: 'glass', c: '#a8672a', t: 'Warm brown, smooth all over.' },
  { id: 'skip', n: 'Skipping stone', r: 0, s: 'disc', c: '#6d7478', t: 'Flat, round, and good for at least six.' },
  { id: 'clam', n: 'Clam shell', r: 0, s: 'shell', c: '#e8dcc4', t: 'A gull has been here before you.' },
  { id: 'mussel', n: 'Mussel shell', r: 0, s: 'shell', c: '#33406b', t: 'Plain outside, pearly inside.' },
  { id: 'blue', n: 'Blue sea glass', r: 1, s: 'glass', c: '#2f63c4', t: 'Hard to find, and hard to leave behind.' },
  { id: 'agate', n: 'Agate', r: 1, s: 'stone', c: '#e0a35c', t: 'Hold it up to the sun and it glows.' },
  { id: 'jasper', n: 'Red jasper', r: 1, s: 'stone', c: '#a8362c', t: 'Looks best wet.' },
  { id: 'whelk', n: 'Whelk shell', r: 1, s: 'shell', c: '#c99a72', t: 'You can hear the strait in it. Or your own ear.' },
  { id: 'dollar', n: 'Sand dollar', r: 1, s: 'disc', c: '#efe9da', t: 'The only dollar the sea ever gives back.' },
  { id: 'buoy', n: 'Net float', r: 1, s: 'float', c: '#e2622b', t: 'Got away from a fishing boat.' },
  { id: 'red', n: 'Red sea glass', r: 2, s: 'glass', c: '#d0232b', t: 'The rarest color on the beach.' },
  { id: 'globe', n: 'Glass fishing float', r: 2, s: 'float', c: '#7fd3c2', t: 'It crossed a whole ocean to get here.' },
  { id: 'letter', n: 'Message in a bottle', r: 2, s: 'bottle', c: '#8fcf9a', t: 'It says: "If you found this, the current works."' },
  { id: 'lamp', n: 'Ship’s lantern', r: 2, s: 'lantern', c: '#c79a3a', t: 'Brass, dented, and older than the pier.' },
];
export const PAY = [5, 20, 80], XP = [4, 12, 40], SET = 750;
const RARE = ['', 'Uncommon', 'Rare'];

export interface Beach { n: string; /** Where its map button leads. */ x: number; z: number; /** Open spots just above the water, as x, z pairs. */ at: number[] }
export const BEACHES: Beach[] = [
  { n: 'Hollywood Beach', x: 156, z: -148, at: [168, -132, 156, -148, 176, -124, 148, -160, 184, -112, 144, -172] },
  { n: 'Pebble Beach and the estuary', x: -452, z: -416, at: [-440, -440, -528, -448, -548, -436, -444, -424, -520, -476, -452, -416, -468, -412, -560, -428, -520, -456, -576, -408, -316, -388] },
  { n: 'Ediz Hook', x: -180, z: -2576, at: [172, -2568, -140, -2648, -1412, -2392, -120, -2580, -1032, -2488, -908, -2524, -324, -2588, -180, -2576, -24, -2580, 112, -2576, -1320, -2424, -1140, -2476, -240, -2588, -836, -2544, -448, -2600, -772, -2556, -528, -2596, -1204, -2456] },
  { n: 'The waterfront trail', x: 1936, z: 144, at: [1936, 144, 3124, 416, 1880, 104, 2584, 484, 2364, 412, 2444, 440, 2228, 348, 2516, 464, 2140, 304, 2284, 372, 1820, 76, 2004, 220, 2076, 272, 1648, 52, 1412, 228, 2644, 492, 1304, 252, 1476, 204] },
];
export const PER = 3;
export interface Find { i: number; b: number; x: number; z: number }
/** Where things lie on a day: PER on each beach, never two in one spot. */
export function draw(day: number): Find[] {
  return BEACHES.flatMap((B, b) => Array.from({ length: B.at.length / 2 }, (_, i) => i).sort((p, q) => roll(day, 300 + b * 50 + p) - roll(day, 300 + b * 50 + q)).slice(0, PER).map((s, k) => ({ i: b * PER + k, b, x: B.at[s * 2], z: B.at[s * 2 + 1] })));
}
/** What lies there for a beachcomber of level l. Out of a hundred, a beginner finds about 3 rare things and 24 uncommon ones, a level 50 about 13 and 44. */
export function kind(day: number, i: number, l: number): Kind { const r = roll(day, 500 + i), t: Rare = r < .028 + l * .002 ? 2 : r < .26 + l * .006 ? 1 : 0, L = KINDS.filter(k => k.r === t); return L[Math.floor(roll(day, 600 + i) * L.length)]; }

const st = (k: string) => G.s.stats['bf:' + k] ?? 0, put = (k: string, v: number) => { G.s.stats['bf:' + k] = v; };
export const have = (k: Kind) => st('n:' + k.id);
const kinds = () => KINDS.filter(have).length, taken = (i: number) => !!(st('bits') & 1 << i);

/** A small model of a find, larger than life so it can be seen from a standing height. */
function model(k: Kind) {
  const clear = k.s === 'glass' || k.s === 'float' && k.id === 'globe' || k.s === 'bottle', m = new THREE.MeshStandardMaterial({ color: k.c, roughness: clear ? .25 : .7, metalness: k.s === 'lantern' ? .7 : 0, transparent: clear, opacity: clear ? .82 : 1, emissive: k.c, emissiveIntensity: clear ? .25 : .08, flatShading: k.s === 'glass' || k.s === 'stone' }), g = new THREE.Group();
  const add = (o: THREE.BufferGeometry, y: number, sx = 1, sy = 1, sz = 1, mat = m) => { const q = new THREE.Mesh(o, mat); q.position.y = y; q.scale.set(sx, sy, sz); q.castShadow = true; g.add(q); return q; };
  if (k.s === 'glass') add(new THREE.IcosahedronGeometry(.13, 0), .06, 1.2, .5, .9); else if (k.s === 'stone') add(new THREE.IcosahedronGeometry(.14, 1), .09, 1.1, .75, .9); else if (k.s === 'disc') add(new THREE.CylinderGeometry(.15, .15, .05, 18), .04);
  else if (k.s === 'shell') { const q = add(new THREE.SphereGeometry(.17, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), .02, 1, .55, .8); q.rotation.x = -.25; m.side = THREE.DoubleSide; for (let i = -2; i < 3; i++) add(new THREE.BoxGeometry(.012, .012, .24), .095 - Math.abs(i) * .017).position.x = i * .05; }
  else if (k.s === 'float') { add(new THREE.SphereGeometry(.2, 18, 12), .19); add(new THREE.TorusGeometry(.2, .012, 5, 20), .19, 1, 1, 1, new THREE.MeshStandardMaterial({ color: '#6b5636', roughness: 1 })); }
  else if (k.s === 'bottle') { const b = add(new THREE.CylinderGeometry(.08, .08, .3, 12), .09), n = add(new THREE.CylinderGeometry(.03, .05, .13, 10), .09), p = add(new THREE.CylinderGeometry(.035, .035, .2, 8), .09, 1, 1, 1, new THREE.MeshStandardMaterial({ color: '#f3e6c0' })); b.rotation.z = n.rotation.z = p.rotation.z = Math.PI / 2; n.position.x = -.21; }
  else { add(new THREE.CylinderGeometry(.12, .14, .06, 12), .03); add(new THREE.CylinderGeometry(.09, .09, .2, 12), .16, 1, 1, 1, new THREE.MeshStandardMaterial({ color: '#ffdf8a', emissive: '#ffb84a', emissiveIntensity: .9, transparent: true, opacity: .8 })); add(new THREE.ConeGeometry(.13, .1, 12), .31); add(new THREE.TorusGeometry(.06, .01, 5, 14), .4); }
  return g;
}
let star: THREE.CanvasTexture | undefined;
/** The glint that gives a find away from a few steps off. */
function glint() {
  if (!star) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; for (const a of [0, Math.PI / 2]) { x.save(); x.translate(32, 32); x.rotate(a); const g = x.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, '#fff0'); g.addColorStop(.5, '#fff'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.beginPath(); x.moveTo(-30, 0); x.lineTo(0, -4); x.lineTo(30, 0); x.lineTo(0, 4); x.fill(); x.restore(); } star = new THREE.CanvasTexture(c); }
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: star, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
}
const free = (g: THREE.Object3D) => { g.removeFromParent(); g.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } else if (o instanceof THREE.Sprite) o.material.dispose(); }); };

/** Models are made this near, in metres, and picked up this near. */ const SHOW = 90, REACH = 2.6;
class Finds implements Thing {
  list: Find[] = []; day = -1; private t = 0; private out = new Map<number, { g: THREE.Group; s: THREE.Sprite; k: Kind }>();
  left(b: number) { return this.list.filter(f => f.b === b && !taken(f.i)).length; }
  private wipe() { for (const o of this.out.values()) free(o.g); this.out.clear(); }
  update(dt: number) {
    const p = G.player.p; if ((this.t -= dt) < 0) {
      this.t = .5; const d = today(); if (d !== this.day) { this.day = d; this.list = draw(d); this.wipe(); if (st('day') !== d) { put('day', d); put('bits', 0); } }
      for (const f of this.list) { const near = !taken(f.i) && Math.hypot(f.x - p.x, f.z - p.z) < SHOW, o = this.out.get(f.i); if (near && !o) { const k = kind(this.day, f.i, level('beach')), g = model(k), s = glint(); s.position.y = .5; g.add(s); g.rotation.y = f.x; g.position.set(f.x, G.world.T.at(f.x, f.z), f.z); G.scene.add(g); this.out.set(f.i, { g, s, k }); } else if (!near && o) { free(o.g); this.out.delete(f.i); } }
    }
    for (const [i, { s }] of this.out) { const k = Math.max(0, Math.sin(G.t * 1.7 + i * 2)) ** 3; s.scale.setScalar(.15 + k * .75); s.material.opacity = .25 + k * .75; }
  }
  prompts(L: Prompt[]) { if (G.veh.cur) return; const p = G.player.p; for (const f of this.list) { const d = Math.hypot(f.x - p.x, f.z - p.z), o = this.out.get(f.i); if (o && d < REACH && Math.abs(p.y - o.g.position.y) < 3) L.push({ label: `Pick up: ${o.k.n}`, go: () => this.take(f), d: d * .3 }); } }
  take(f: Find) {
    if (taken(f.i)) return; const o = this.out.get(f.i), k = o?.k ?? kind(this.day, f.i, level('beach')), first = !have(k); put('bits', st('bits') | 1 << f.i); put('n:' + k.id, have(k) + 1); if (o) { free(o.g); this.out.delete(f.i); }
    G.snd.ui('found'); void book.act({ t: 'find', i: f.i }); G.econ.money(PAY[k.r], k.n, false); G.econ.xp(XP[k.r] * (first ? 2 : 1), false); did('find', 1); const n = kinds();
    if (first) { G.ui.banner(k.n, `${k.t}\n${RARE[k.r] ? RARE[k.r] + ' · ' : ''}${n} of ${KINDS.length} kinds found · +${usd(PAY[k.r])}`, true); if (n === KINDS.length) { G.econ.money(SET, 'Every kind of beach find', false); G.ui.banner('The whole beach', `You have found one of everything. +${usd(SET)}`); } }
    else G.ui.toast(`${k.n}, your ${have(k)}${nth(have(k))} · +${usd(PAY[k.r])}`); G.ui.redial('today'); void G.game.save();
  }
}
const nth = (n: number) => n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
export const finds = new Finds();

export const findsPage: Page = {
  id: 'finds', n: 'Finds', draw(t, b) {
    const p = G.player.p, go = (B: Beach): [string, () => void] => ['Map', () => { G.game.mark(B.x, B.z, B.n); t.ui.close(); G.ui.toast(`Marked ${B.n}`, 'note'); }];
    b.append(h('p', 'dt', `${kinds()} of ${KINDS.length} kinds found. Something new washes up every day. Look for a glint by the water.`));
    t.list(b, [...BEACHES.map((B, i) => t.li(null, B.n, `${finds.left(i) || 'Nothing'} left today · ${miles(Math.hypot(B.x - p.x, B.z - p.z))} away`, go(B))), ...KINDS.map(k => { const n = have(k), r = t.li(null, n ? k.n : '? ? ?', n ? `${k.t}${n > 1 ? ` You have ${n}.` : ''}` : RARE[k.r] || 'Common'), dot = h('span'); dot.style.cssText = `display:block;width:26px;height:26px;flex:none;border-radius:50%;border:2px ${n ? 'solid' : 'dashed'} var(--ac);background:${n ? k.c : 'none'}`; r.prepend(dot); return r; })]);
  },
};
