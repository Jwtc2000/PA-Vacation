/** The forward lounge on the passenger deck, under the wide front windows: a table with a jigsaw that everyone aboard works on together, four chairs, and the notice board with the
 *  trips there are and the ones planned (src/regions/trips.ts). Coordinates are the boat's own (boat.ts). */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import type { Prompt } from '../../game/game';
import { h } from '../../ui/dom';
import { Kit, type PO } from '../../world/kit';
import { COLS, ROWS } from '../../../server/jigsaw.js';
import { open, planned, type DayTrip } from '../trips';
import { board, PAX, SEATS, type Solid } from './boat';
import { drawBoard, finished, solve, table } from './jigsaw';
import { lit } from './light';

/** The table's middle, and the notice board. */
export const TABLE = { x: 0, z: 45, w: 1.9, d: 1.25, top: .76 }, NOTICE = { x: -5.55, z: 44.9 };
/** The four chairs, at the end of the boat's list of seats. */
export const CHAIRS: number[] = [];
for (const [x, s] of [[-.62, -1], [.62, -1], [-.62, 1], [.62, 1]]) { CHAIRS.push(SEATS.length); SEATS.push({ x: TABLE.x + x, z: TABLE.z + s * 1.12, yaw: s < 0 ? 0 : Math.PI }); }

export const loungeSolids = (): Solid[] => [{ p: [TABLE.x, PAX + TABLE.top / 2, TABLE.z], h: [TABLE.w / 2, TABLE.top / 2, TABLE.d / 2] }, ...CHAIRS.map((i): Solid => ({ p: [SEATS[i].x, PAX + .3, SEATS[i].z], h: [.27, .3, .27] })), { p: [NOTICE.x, PAX + .9, NOTICE.z], h: [.2, .9, 1.1] }];
function furniture() {
  const k = new Kit(), wood: PO = { c: '#8a5a34', g: .5 }, dark: PO = { c: '#4b3323', g: .6 }, T = TABLE;
  k.rbox(T.w, .06, T.d, .02, { p: [T.x, PAX + T.top - .03, T.z], ...wood }); k.box(T.w - .16, .08, T.d - .16, { p: [T.x, PAX + T.top - .1, T.z], ...dark }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(.08, T.top - .08, .08, { p: [T.x + x * (T.w / 2 - .12), PAX + (T.top - .08) / 2, T.z + z * (T.d / 2 - .12)], ...dark });
  k.box(3.6, .012, 3.7, { p: [T.x, PAX + .012, T.z], c: '#27584f', g: .95 }); k.box(3.3, .013, 3.4, { p: [T.x, PAX + .0135, T.z], c: '#c9a45c', g: .95 }); k.box(3.2, .014, 3.3, { p: [T.x, PAX + .0145, T.z], c: '#27584f', g: .95 }); // a rug
  for (const i of CHAIRS) { const s = SEATS[i], d = Math.cos(s.yaw); k.rbox(.48, .06, .46, .02, { p: [s.x, PAX + .46, s.z], c: '#c25a35', g: .8 }); k.rbox(.46, .46, .05, .02, { p: [s.x, PAX + .8, s.z - d * .24], r: [-d * .12, 0, 0], c: '#c25a35', g: .8 }); for (const x of [-.2, .2]) for (const z of [-.19, .19]) k.box(.035, .45, .035, { p: [s.x + x, PAX + .22, s.z + z], ...dark }); }
  for (const z of [-1, 1]) k.box(.07, 1.95, .07, { p: [NOTICE.x, PAX + .97, NOTICE.z + z * .98], ...dark }); k.box(.05, 1.18, 1.96, { p: [NOTICE.x, PAX + 1.32, NOTICE.z], ...dark }); for (const z of [-1, 1]) k.box(.5, .05, .08, { p: [NOTICE.x, PAX + .03, NOTICE.z + z * .98], ...dark });
  return lit(k.geo(), () => .5);
}
/** The notice board's face. */
function poster() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 600; const g = c.getContext('2d')!, F = (w: number, s: number) => { g.font = `${w} ${s}px 'Figtree Variable',system-ui,sans-serif`; };
  g.fillStyle = '#f3ecd9'; g.fillRect(0, 0, 1024, 600); g.fillStyle = '#1c5a46'; g.fillRect(0, 0, 1024, 118); g.fillStyle = '#f6e7bd'; F(800, 66); g.fillText('Where to next?', 44, 82); let y = 186;
  const row = (t: DayTrip, note: string, col: string) => { g.fillStyle = '#23302b'; F(780, 46); g.fillText(t.n, 44, y); g.fillStyle = '#5b6560'; F(560, 28); g.fillText(t.by, 44, y + 40); F(760, 28); const w = g.measureText(note).width + 40; g.fillStyle = col; g.beginPath(); g.roundRect(980 - w, y - 36, w, 48, 24); g.fill(); g.fillStyle = '#fff'; g.fillText(note, 1000 - w, y - 3); y += 132; };
  for (const t of open()) row(t, 'Sailing today', '#1c5a46'); for (const t of planned()) row(t, 'Planned', '#a5702a');
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.09), new THREE.MeshStandardMaterial({ map: x, roughness: .8, emissive: '#ffffff', emissiveMap: x, emissiveIntensity: .22 }));
}
export class Lounge {
  group = new THREE.Group(); private c = document.createElement('canvas'); private tex: THREE.CanvasTexture; private key = ''; private t = 0;
  constructor(mat: THREE.Material) {
    const f = new THREE.Mesh(furniture(), mat); f.castShadow = f.receiveShadow = true; this.group.add(f); this.c.width = COLS * 96; this.c.height = ROWS * 96; this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.26, .84), new THREE.MeshStandardMaterial({ map: this.tex, roughness: .7, emissive: '#ffffff', emissiveMap: this.tex, emissiveIntensity: .18 })); p.rotation.set(-Math.PI / 2, 0, Math.PI); p.position.set(TABLE.x, PAX + TABLE.top + .004, TABLE.z); this.group.add(p);
    const q = poster(); q.position.set(NOTICE.x + .032, PAX + 1.32, NOTICE.z); q.rotation.y = Math.PI / 2; this.group.add(q); const s = board('Puzzle table: pull up a chair', 2.6, .3, '#f6e7bd', '#26645a'); s.position.set(0, 11.2, 49.88); s.rotation.y = Math.PI; this.group.add(s);
  }
  /** a: where the player is in the boat's frame. sit: takes a seat by its number. */
  prompts(L: Prompt[], a: { x: number; y: number; z: number }, sit: (i: number) => void, free: (i: number) => boolean) {
    if (Math.abs(a.y - PAX) > .6) return; const d = Math.hypot(a.x - TABLE.x, a.z - TABLE.z);
    if (d < 2.4) L.push({ label: 'Work on the jigsaw', d: d * .2, go: () => { const i = CHAIRS.filter(free).sort((p, q) => Math.hypot(SEATS[p].x - a.x, SEATS[p].z - a.z) - Math.hypot(SEATS[q].x - a.x, SEATS[q].z - a.z))[0]; if (i !== undefined) sit(i); solve(); } });
    const n = Math.hypot(a.x - NOTICE.x, a.z - NOTICE.z); if (n < 2) L.push({ label: 'Read the notice board', d: n * .3, go: notice });
  }
  update(dt: number) {
    if ((this.t -= dt) > 0) return; this.t = .25; table.tick(); const s = table.s; finished(s); const k = `${s.n} ${s.on.length}`; if (k === this.key || !this.group.parent) return; this.key = k; drawBoard(this.c.getContext('2d')!, s); this.tex.needsUpdate = true;
  }
}
export function notice() {
  const { b } = G.ui.paper('trips', 'Where to next?', true); for (const [L, t] of [[open(), 'Sailing today'], [planned(), 'Planned']] as const) for (const q of L) { const r = h('div', 'prow'), d = h('div'); d.append(h('b', '', q.n), h('small', '', `${q.by}. ${q.about}`)); r.append(d, h('small', '', t)); b.append(r); }
}
