import fs from 'fs';
import { LOT } from '../src/regions/pa/dealer';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
type Pt = { x: number; z: number };
/** Buildings and roads of the map chunks around the lot (public/data-pa/c, 128 m each). */
const B: Pt[][] = [], R: { c: string; w: number; a: Pt; b: Pt }[] = [];
for (const ix of [5, 6, 7]) for (const iz of [3, 4, 5]) { const f = `public/data-pa/c/${ix}_${iz}.json`; if (!fs.existsSync(f)) continue; const d = JSON.parse(fs.readFileSync(f, 'utf8')) as { b: { p: number[] }[]; r: { c: string; w: number; p: number[] }[] }; const pts = (p: number[]) => p.flatMap((v, i) => i % 2 ? [] : [{ x: v, z: p[i + 1] }]);
  for (const b of d.b) B.push(pts(b.p)); for (const r of d.r) { const q = pts(r.p); for (let i = 1; i < q.length; i++) R.push({ c: r.c, w: r.w, a: q[i - 1], b: q[i] }); } }
const seg = (p: Pt, a: Pt, b: Pt) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz); };
const inside = (p: Pt, q: Pt[]) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i].z > p.z) !== (q[j].z > p.z) && p.x < (q[j].x - q[i].x) * (p.z - q[i].z) / (q[j].z - q[i].z) + q[i].x) c = !c; return c; };
/** How far p is from the nearest building wall (negative inside one), and from the edge of the nearest road or path of the given kinds. */
const wall = (p: Pt) => Math.min(...B.map(q => (inside(p, q) ? -1 : 1) * Math.min(...q.map((v, i) => seg(p, v, q[(i + 1) % q.length])))));
const road = (p: Pt, kinds: string[]) => Math.min(...R.filter(r => kinds.includes(r.c)).map(r => seg(p, r.a, r.b) - r.w / 2));
const CARS = ['pri', 'sec', 'ter', 'res', 'ser', 'tru'];

/** The lot is real open ground: the cars for sale and a bought car stand clear of every building and street, and the sign stands off the sidewalk. */
export function dealerLotIsOpenGround() {
  ok(B.length > 50 && R.length > 50, `map chunks missing: ${B.length} buildings, ${R.length} road pieces`);
  for (const [n, p] of [...LOT.stock.map((p, i) => [`car ${i + 1}`, p] as const), ['sold car', LOT.sold] as const]) { ok(wall(p) > 3.5, `${n} is ${wall(p).toFixed(1)} m from a building`); ok(road(p, CARS) > 3, `${n} is ${road(p, CARS).toFixed(1)} m from a street`); }
  ok(wall(LOT.sign) > 5 && road(LOT.sign, ['foo']) > 1 && road(LOT.sign, CARS) > 2, `sign: ${wall(LOT.sign).toFixed(1)} m from a building, ${road(LOT.sign, ['foo']).toFixed(1)} m from the sidewalk`);
  for (let i = 0; i < LOT.stock.length; i++) for (const q of [...LOT.stock.slice(i + 1), LOT.sold]) ok(Math.hypot(LOT.stock[i].x - q.x, LOT.stock[i].z - q.z) > 4.5, 'two cars on the lot overlap');
}
/** The door is drawn on the office wall that faces the cars, and the prompt is just in front of it. */
export function dealerDeskIsAtTheOfficeDoor() {
  const d = LOT.door, w = wall(LOT.desk), behind = { x: d.x - Math.sin(d.yaw) * .5, z: d.z - Math.cos(d.yaw) * .5 };
  ok(Math.abs(wall(d)) < .05 && wall(behind) < -.3, `the door is ${wall(d).toFixed(2)} m off the wall, or faces into the office`); ok(w > 1 && w < 2.5, `the desk is ${w.toFixed(1)} m from the nearest wall`);
}
