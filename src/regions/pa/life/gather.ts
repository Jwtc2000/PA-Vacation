/** Town get-togethers: one every hour on the hour, a quarter of an hour long, at a different place each time, on the clock that everyone shares. A fire and strings of lights mark the spot.
 *  Being there a couple of minutes pays a little, and the whole time there counts as good company. There is always another one, so none is worth hurrying for. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { book } from '../../../net/book';
import { REGION } from '../../../core/region';
import { usd } from '../../../game/econ';
import { miles } from '../../../ui/dom';
import type { Mark, Thing } from '../town';
import { did, nowMs, type Tools } from './life';

export interface Party { id: string; n: string; where: string; x: number; z: number; /** Lights over the fire. */ c: string[] }
const WARM = ['#ffd27a', '#ffb347', '#fff0c8'];
/** In the order they come round. Each spot is level, open ground clear of streets and walls. */
export const PARTIES: Party[] = [
  { id: 'beach', n: 'Beach bonfire', where: 'Hollywood Beach', x: 133, z: -156, c: WARM },
  { id: 'veterans', n: 'Lawn evening', where: 'Veterans Memorial Park', x: -160, z: 187, c: ['#ff8a8a', '#ffffff', '#8ab4ff'] },
  { id: 'west', n: 'Stone-skipping social', where: 'Pebble Beach Park', x: -343, z: -377, c: ['#7fe0d0', '#ffe6a0', '#9fc4ff'] },
  { id: 'dream', n: 'Neighborhood night', where: 'Dream Playground', x: 697, z: 804, c: ['#ff9ad5', '#9affb0', '#ffe27a', '#8fd0ff'] },
  { id: 'sail', n: 'Harbor watch', where: 'Sail and Paddle Park', x: -1006, z: -2507, c: ['#bfe3ff', '#ffffff', '#ffe6a0'] },
];
const HOUR = 3600000; export const LONG = 15 * 60000, SOON = 5 * 60000, /** Seconds there that pay, and what. */ STAY = 120, PAY = 50, XP = 40, /** Metres that count as there. */ NEAR = 22;
/** Radius of the ring of lights. */ export const RING = 6.5;
export interface Slot { no: number; p: Party; from: number; to: number; on: boolean }
/** The get-together that is on, or else the next one. */
export function slot(ms: number): Slot { let no = Math.floor(ms / HOUR); if (ms - no * HOUR >= LONG) no++; const from = no * HOUR; return { no, p: PARTIES[no % PARTIES.length], from, to: from + LONG, on: ms >= from }; }
const clock = (ms: number) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: REGION.live?.tz ?? 'America/Los_Angeles' });

/** The ring of poles with lights strung between them, and the fire. */
function build(p: Party) {
  const g = new THREE.Group(), y = (x: number, z: number) => G.world.T.at(p.x + x, p.z + z), y0 = y(0, 0), N = 6, H = 3.1, wood = new THREE.MeshStandardMaterial({ color: '#5a4230', roughness: 1 }), stone = new THREE.MeshStandardMaterial({ color: '#77787a', roughness: 1, flatShading: true }); g.position.set(p.x, y0, p.z);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, yy: number, z: number) => { const q = new THREE.Mesh(geo, m); q.position.set(x, yy, z); q.castShadow = true; g.add(q); return q; }, pole = new THREE.CylinderGeometry(.05, .07, H + .4, 8), rock = new THREE.IcosahedronGeometry(.2, 0), log = new THREE.CylinderGeometry(.07, .08, 1, 7), seat = new THREE.CylinderGeometry(.21, .23, 1.8, 10).rotateX(Math.PI / 2);
  const top: THREE.Vector3[] = []; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, x = Math.cos(a) * RING, z = Math.sin(a) * RING, b = y(x, z) - y0; add(pole, wood, x, b + H / 2 - .2, z); top.push(new THREE.Vector3(x, b + H, z)); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(rock, stone, Math.cos(a) * .75, .08, Math.sin(a) * .75).rotation.set(i, i * 2, i * 3); } for (let i = 0; i < 4; i++) { const l = add(log, wood, 0, .22, 0); l.rotation.set(1.15, i * 1.57, 0, 'YXZ'); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5, s = add(seat, wood, Math.cos(a) * 3, y(Math.cos(a) * 3, Math.sin(a) * 3) - y0 + .2, Math.sin(a) * 3); s.rotation.y = -a; }
  const bulbs: THREE.Matrix4[] = [], col: THREE.Color[] = [], line: number[] = []; for (let i = 0; i < N; i++) { const a = top[i], b = top[(i + 1) % N]; let last = a; for (let k = 1; k <= 8; k++) { const t = k / 8, q = a.clone().lerp(b, t); q.y -= Math.sin(t * Math.PI) * .55; line.push(last.x, last.y, last.z, q.x, q.y, q.z); last = q; if (k < 8) { bulbs.push(new THREE.Matrix4().makeTranslation(q.x, q.y - .07, q.z)); col.push(new THREE.Color(p.c[(i * 7 + k) % p.c.length]).multiplyScalar(1.6)); } } }
  const B = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), bulbs.length); bulbs.forEach((m, i) => { B.setMatrixAt(i, m); B.setColorAt(i, col[i]); }); B.frustumCulled = false; g.add(B); const L = new THREE.BufferGeometry(); L.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); g.add(new THREE.LineSegments(L, new THREE.LineBasicMaterial({ color: '#222' })));
  const flames = [[.34, 1.15, '#ff6a1a', .75], [.22, .85, '#ffb52e', .85], [.11, .5, '#fff3b8', .95]].map(([r, t, c, o]) => { const c2 = new THREE.ConeGeometry(r as number, t as number, 9, 4, true); c2.translate(0, (t as number) / 2, 0); const m = new THREE.Mesh(c2, new THREE.MeshBasicMaterial({ color: c as string, transparent: true, opacity: o as number, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.position.y = .15; g.add(m); return m; });
  G.scene.add(g); return { g, flames };
}

const st = (k: string) => G.s.stats['gt:' + k] ?? 0, put = (k: string, v: number) => { G.s.stats['gt:' + k] = v; };
class Gather implements Thing {
  now?: Slot; private t = 0; private told = -1; private here = 0; private set?: { no: number; g: THREE.Group; flames: THREE.Mesh[] };
  private clear() { if (!this.set) return; this.set.g.removeFromParent(); this.set.g.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose(); }); this.set = undefined; }
  update(dt: number) {
    if ((this.t -= dt) < 0) {
      const gone = .5 - this.t; this.t = .5; const ms = nowMs(), s = this.now = slot(ms), p = G.player.p, d = Math.hypot(s.p.x - p.x, s.p.z - p.z); if (this.set && (this.set.no !== s.no || d > 500)) this.clear(); if (!this.set && s.from - ms < SOON && d < 400 && G.world.ready(s.p.x, s.p.z)) this.set = { no: s.no, ...build(s.p) };
      // told once, when it starts or when the player arrives while it is on
      if (s.on && this.told !== s.no) { this.told = s.no; this.here = 0; if (d > NEAR && s.to - ms > 60000) G.ui.toast(`${s.p.n} at ${s.p.where}, until ${clock(s.to)}. It is on your map.`, 'note', 'Get-together'); G.ui.redial('today'); }
      if (s.on && d < NEAR && !G.veh.cur && !G.game.scene) { const n = Math.min(gone, 2); did('pals', n); if (st('last') !== s.no && (this.here += n) >= STAY) { if (!book.on) this.thank(s); else { this.here -= 10; void book.act({ t: 'gather' }).then(r => { if (r.ok) this.thank(s); }); } } }
    }
    if (this.set) this.set.flames.forEach((f, i) => { const k = 1 + Math.sin(G.t * (9 + i * 3) + i) * .12 + Math.sin(G.t * 23 + i * 2) * .06; f.scale.set(1 / k, k, 1 / k); f.rotation.y = G.t * (i + 1); });
  }
  private thank(s: Slot) { put('last', s.no); put('n', st('n') + 1); G.snd.ui('found'); G.econ.money(PAY, s.p.n, false); G.econ.xp(XP, false); G.ui.toast(`Good to see you here. +${usd(PAY)}`, '', s.p.n); void G.game.save(); }
  marks(): Mark[] { return this.now?.on ? [{ x: this.now.p.x, z: this.now.p.z, n: this.now.p.n, c: '#ff8a1a' }] : []; }
}
export const gather = new Gather();

/** The line about it at the foot of the Today page. */
export function gatherRow(t: Tools) {
  const s = slot(nowMs()), p = G.player.p;
  return t.li(null, s.p.n, `${s.on ? `On now until ${clock(s.to)}` : `Get-together at ${clock(s.from)}`} · ${s.p.where} · ${miles(Math.hypot(s.p.x - p.x, s.p.z - p.z))}`, ['Map', () => { G.game.mark(s.p.x, s.p.z, s.p.n); t.ui.close(); G.ui.toast(`Marked ${s.p.where}`, 'note'); }]);
}
