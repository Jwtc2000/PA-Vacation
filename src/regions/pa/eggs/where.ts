// Where a player has to be for each odd thing to happen. The server checks this before it pays (`npm run rules` packs it), so a browser cannot claim them all from one spot.
import { HIKES, along } from '../nature/ground';
import { CHAIR, COURT, GNOME, GRATE, MAIL, PHONE, POOL, SNOWMAN, TALL, TROLL, type EggId } from './list';

/** A place a few steps to the side of a trail, facing it. */
export const spotOn = (q: { hike: string; s: number; off: number }) => { const p = along(HIKES.find(k => k.id === q.hike)!.p, q.s); return { x: p.x - p.uz * q.off, z: p.z + p.ux * q.off, yaw: Math.atan2(p.uz * Math.sign(q.off), -p.ux * Math.sign(q.off)) }; };
const by = (r: number, ...L: { x: number; z: number }[]) => L.map(q => [q.x, q.z, r]);
/** x, z and metres around it: wider than the game needs, since the server hears of a step a moment later. The gull comes anywhere by the water, so the server looks for water instead. */
export const EGG_AT: Record<Exclude<EggId, 'gull'>, number[][]> = {
  duck: by(40, POOL), knock: by(30, GRATE), troll: by(40, TROLL), phone: by(40, spotOn(PHONE)), gnome: by(40, GNOME.at(-1)!), tall: by(150, ...TALL), mail: by(80, MAIL), chair: by(400, CHAIR), bell: by(COURT.r * 1.4 + 60, COURT), snowman: by(140, spotOn(SNOWMAN)),
  serpent: by(700, ...[-600, -150, 300, 750, 1200].map(x => ({ x, z: -2950 }))),
};
/** How far from the gull's perch the water may be. */
export const EGG_WATER = 60;
