// Windows, doors and garage doors of houses and sheds as street photos show them: tools/pa/make_openings.py puts them in the map data (BData.op), src/regions/pa/facades.ts draws them on the house's own siding.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { drawn, facade, known, plain } from '../src/regions/pa/facades';
import { doorOf, garageOf } from '../src/regions/pa/porch';
import { Col, Geo } from '../src/world/geo';
import { areaOf, pts, type BData, type ChunkData } from '../src/world/types';

const D = 'public/data-pa/c/', all = fs.readdirSync(D).flatMap(f => (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? []), F = all.filter(b => b.op);
const wallOf = (b: BData, e: number) => { const q = pts(b.p), [ax, az] = q[e], [bx, bz] = q[(e + 1) % q.length], L = Math.hypot(bx - ax, bz - az), s = areaOf(b.p) > 0 ? 1 : -1; return { ax, az, bx, bz, L, nx: (bz - az) / L * s, nz: -(bx - ax) / L * s }; };
const each = (f: (b: BData, e: number, w: ReturnType<typeof wallOf>) => void) => { for (const b of F) for (const e of Object.keys(b.op!)) f(b, +e, wallOf(b, +e)); };

/** Only houses and sheds have them, never together with a wall drawn by hand, and each piece is the right way up and no higher than the roof. */
export function openingsFitTheirWalls() {
  let n = 0, walls = 0; ok(F.length > 900, `${F.length}`);
  for (const b of F) ok((b.s === 'house' || b.s === 'shed') && !b.fa && !b.mo, `${b.i}`);
  each((b, e, { L }) => { walls++; ok(e < b.p.length / 2 && plain(b, e) && drawn(b, e), `${b.i} wall ${e}`); let back = 0;
    for (const [k, a, c, lo, hi] of b.op![e]) { n++; const at = `${b.i} wall ${e}: ${k} at ${a}`; if (k === 'N') { back = b.op![e].find(q => q[0] === 'N' && q[1] === a)![6] as number; ok(back > 0 && back < 14.5, at); continue; } ok(c > a && hi > lo, at); if ('WDU'.includes(k)) { ok(hi < Math.max(b.e, b.tp) + 3.5, `${at} is ${hi} up`); if (!back) ok(a > -.05 && c < L + .05, at); } } });
  ok(walls > 1700 && n > 3500, `${walls} ${n}`); return `${n} pieces on ${walls} walls of ${F.length} buildings`;
}
/** They draw near and far without a broken corner. */
export function openingsAreDrawn() {
  let near = 0, far = 0;
  each((b, e, { ax, az, bx, bz, nx, nz }) => { for (const close of [true, false]) { const g = new Geo(), col = new Col(); facade(b, e, g, col, close, ax, az, bx, bz, nx, nz, b.g - 1, () => b.g + .1); ok(g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite) && col.v.every(Number.isFinite), `${b.i} wall ${e}`); if (close) near += g.idx.length / 3; else far += g.idx.length / 3; } });
  ok(near > 20000 && far < near * .7, `${far} of ${near}`); return `${near} triangles near, ${far} far`;
}
/** A house keeps one front door, on a wall of its own, in the colour the photo has; a shed's garage door is the photo's, not a made-up second one. */
export function doorsAreThePhotos() {
  let doors = 0, tinted = 0;
  for (const b of F) { if (b.dc) { tinted++; ok(/^#[0-9a-f]{6}$/.test(b.dc[0]) && (b.dc[1] === 0 || b.dc[1] === 1), `${b.i}`); }
    if (b.s === 'house') { const o = doorOf(b); if (o) { doors++; ok(pts(b.p).some((_, e) => { const w = wallOf(b, e), t = ((o.x - w.ax) * (w.bx - w.ax) + (o.z - w.az) * (w.bz - w.az)) / w.L; return t > -.1 && t < w.L + .1 && Math.abs((o.x - w.ax) * (w.bz - w.az) - (o.z - w.az) * (w.bx - w.ax)) / w.L < (b.po ? b.po[3] + .3 : .5); }), `${b.i}: the door is off the house`); } }
    else for (const e of Object.keys(b.op!)) { const g = garageOf(b); if (g) { const w = wallOf(b, +e); ok(Math.abs((g.x - w.ax) * (w.bz - w.az) - (g.z - w.az) * (w.bx - w.ax)) / w.L > .3 || ((g.x - w.ax) * (w.bx - w.ax) + (g.z - w.az) * (w.bz - w.az)) / w.L < -.1 || ((g.x - w.ax) * (w.bx - w.ax) + (g.z - w.az) * (w.bz - w.az)) / w.L > w.L + .1, `${b.i} wall ${e} has a made-up garage door`); } } }
  ok(doors > 600 && tinted > 300, `${doors} ${tinted}`); return `${doors} front doors, ${tinted} in their own colour`;
}
/** The end of a gable above a wall from a photo gets no made-up attic window. */
export function gableEndsOverPhotoWallsAreKnown() {
  let n = 0; each((b, e, { ax, az, bx, bz, nx, nz }) => { n++; ok(known(b, (ax + bx) / 2, (az + bz) / 2, nx, nz), `${b.i} wall ${e}`); });
  const other = all.find(b => b.s === 'house' && !b.op && !b.fa)!, w = wallOf(other, 0); ok(!known(other, (w.ax + w.bx) / 2, (w.az + w.bz) / 2, w.nx, w.nz)); return `${n} walls`;
}
