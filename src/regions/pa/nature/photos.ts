/** Photographs for the Field Guide: seven animals and the birds of birds.ts, scored by how large they are in the picture, and ten views, each to be taken from its own post and looking the right way.
 *  Any photo taken with the phone counts; there is nothing to switch on. Kept in stats: ng:a: + id (best stars) and ng:v: + id, and the day each was first taken under ng:on:. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { CG, grp } from '../../../world/world';
import { deer } from '../deer';
import { eagle } from '../eagle';
import { gulls } from '../shore/gulls';
import { seals } from '../shore/seals';
import type { Mark } from '../town';
import { WILD, wild } from './birds';
import { awake, herons, marmots } from './critters';
import { ROOSTS } from './roosts';
import { VIEWS, type View } from './ground';
import { today } from '../life/life';
import { fresh, log, put, st, whole } from './log';
import type { Board } from './signs';
import { about } from './whales';

export interface Pt { x: number; y: number; z: number }
export interface Animal { id: string; n: string; /** Its size in metres, the way it fills a picture. */ size: number; where: string; t: string; /** Where they are right now, in the world. */ at(): Pt[] }
export const ANIMALS: Animal[] = [
  { id: 'gull', n: 'Glaucous-winged gull', size: .6, where: 'Docks, driftwood and wherever you are eating', t: 'Gray wingtips, pink legs, no manners.', at: () => gulls.stats().at.map(a => ({ x: +a[0], y: +a[1] + .2, z: +a[2] })) },
  { id: 'seal', n: 'Harbor seal', size: 1.3, where: 'Marina floats, City Pier and the end of the Spit', t: 'Sleeps in a banana shape. It keeps the head and tail warm.', at: () => seals.stats().at.filter(a => a[3] !== 'swim' || +a[4] > .6).map(a => ({ x: +a[0], y: +a[1] + .2, z: +a[2] })) },
  { id: 'heron', n: 'Great blue heron', size: 1.1, where: 'The estuary, Hollywood Beach and quiet edges of the harbor', t: 'Stands still for an hour, then has lunch in a tenth of a second.', at: () => { const h = herons.here(); return h ? [h] : []; } },
  { id: 'eagle', n: 'Bald eagle', size: 2, where: 'Circling overhead by day, in dry weather', t: 'Sounds nothing like it does in the movies.', at: () => eagle.here() },
  { id: 'deer', n: 'Black-tailed deer', size: 1.5, where: 'Beside the road to Hurricane Ridge', t: 'Will look right at you, and then right through you.', at: () => deer.here() },
  { id: 'orca', n: 'Orca', size: 6, where: 'Off the Spit, and sometimes in the harbor', t: 'The Orcas page says where they were last heard.', at: () => about().map(w => ({ x: w.x, y: w.y, z: w.z })) },
  { id: 'marmot', n: 'Olympic marmot', size: .5, where: 'Mounds in the meadows of Hurricane Ridge, May to October', t: 'Lives in these mountains and nowhere else on Earth. Whistles about it.', at: () => marmots.here() },
];
/** Every bird to find: three of the animals above, and the wild ones of birds.ts. A picture of one of the three counts for both. */
export const BIRDS: Animal[] = [...ANIMALS.filter(a => ['gull', 'heron', 'eagle'].includes(a.id)), ...WILD.map(b => ({ id: b.id, n: b.n, size: b.size, where: b.where, t: b.t, at: () => wild.at(b.id) }))];
const SHOTS = [...new Set([...ANIMALS, ...BIRDS])];
export const NEAR = 14, /** Degrees off the middle of the picture that still count. */ WIDE = 22, FAIR = [.03, .09, .2], PAY = [20, 15, 25], VIEW = 25, ALL_ANIMALS = 500, ALL_VIEWS = 400, ALL_BIRDS = 600;
/** 0 to 3 stars for something `size` metres large, `d` metres away, through a lens of `fov` degrees. */
export const stars = (size: number, d: number, fov: number) => { const k = size / (2 * d * Math.tan(fov * Math.PI / 360)); return FAIR.filter(f => k >= f).length; };
/** Angle between the way the camera points and a target, in degrees, on the level. */
export const aim = (fx: number, fz: number, dx: number, dz: number) => Math.abs(Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz)) * 180 / Math.PI;
export const best = (id: string) => st('a:' + id), took = (v: View) => !!st('v:' + v.id);
const V = new THREE.Vector3();
/** Is a point in the finished picture (which is 4 to 3, cut from the middle of the screen), and not behind a hill or a wall? */
export function seen(p: Pt, edge = .92): number {
  const c = G.cam.position, d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z); V.set(p.x, p.y, p.z).project(G.cam); if (V.z > 1 || V.z < -1 || Math.abs(V.y) > edge || Math.abs(V.x) > edge * Math.min(1, 4 / 3 / G.cam.aspect)) return 0;
  const hit = d > 1.5 && G.phys.castRay(new G.R.Ray(c, { x: (p.x - c.x) / d, y: (p.y - c.y) / d, z: (p.z - c.z) / d }), d - Math.min(1, d * .2), true, undefined, grp(CG.CHAR, CG.TERRAIN | CG.BUILD)); return hit ? 0 : d;
}
const word = ['', 'Good', 'Great', 'Perfect'], star = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
/** A photo was just taken. */
export function shot() {
  let small = ''; for (const a of SHOTS) {
    let s = 0, any = false; for (const p of a.at()) { const d = seen(p); if (!d) continue; any = true; s = Math.max(s, stars(a.size, d, G.cam.fov)); } if (!any) continue; if (!s) { small ||= a.n; continue; }
    if (a.id === 'orca') for (const w of about()) if (seen(w) && stars(w.size, Math.hypot(w.x - G.cam.position.x, w.z - G.cam.position.z), G.cam.fov)) w.known();
    const was = best(a.id); if (s > was) { put('a:' + a.id, s); if (!was) put('on:' + a.id, today()); let cash = 0; for (let i = was; i < s; i++) cash += PAY[i]; log(`${a.n} ${star(s)}`, was ? `${word[s]} photo, your best yet.` : `${a.t}\n${word[s]} photo.`, cash, was ? 12 : 30, !was, !was && a.id in ROOSTS ? 'bird:' + a.id : undefined); whole('animals', ANIMALS.every(b => best(b.id)), 'Every animal', ALL_ANIMALS); whole('birds', BIRDS.every(b => best(b.id)), 'Every bird', ALL_BIRDS); }
    else if (fresh('a:' + a.id)) log(`${a.n} ${star(s)}`, `${word[s]} photo.`, 5, 5, false);
  }
  const p = G.player.p, v = VIEWS.find(q => Math.hypot(q.x - p.x, q.z - p.z) < NEAR); if (v && !took(v)) { const f = G.cam.getWorldDirection(V), off = aim(f.x, f.z, v.to[0] - G.cam.position.x, v.to[1] - G.cam.position.z); if (off < WIDE && Math.abs(f.y) < .5) { put('v:' + v.id, 1); put('on:v:' + v.id, today()); const n = VIEWS.filter(took).length; log(v.n, `${v.t}\nView ${n} of ${VIEWS.length}`, VIEW, 25, true); whole('views', n === VIEWS.length, 'Every view', ALL_VIEWS); } else if (!small) G.ui.toast('This photo point is for another direction. The arrow on the post points at it.', 'note', v.n); }
  if (small) G.ui.toast('Too far away for the Field Guide. Zoom in or get closer.', 'note', small);
}
/** Whether an animal can be found at this time of year. */
export const around = (a: Animal) => a.id !== 'marmot' || awake();
export const viewMarks = (): Mark[] => VIEWS.map(v => ({ x: v.x, z: v.z, n: v.n, done: took(v), c: '#f0c96a' }));
/** A small post at each photo point. It stands on the side people look towards, so they face it and the view at once. */
export const viewBoards = (): Board[] => VIEWS.map(v => { const l = Math.hypot(v.to[0] - v.x, v.to[1] - v.z), ux = (v.to[0] - v.x) / l, uz = (v.to[1] - v.z) / l; return { x: v.x + ux * 1.8, z: v.z + uz * 1.8, yaw: Math.atan2(-ux, -uz), lines: ['Photo point ↑', v.n], w: .9, h: .45, y: 1 }; });
