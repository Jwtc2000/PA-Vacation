/** Plays the script one picture at a time. film.mjs calls start() once and frame() for every picture. */
import { G } from '../../src/core/ctx';
import { stage } from './stage';
import { WHEN, cast, direct, dress, path } from './script';
import type { Path } from './kit';
type Dev = { step(sec: number, hz: number): Promise<number>; post: { render(...a: unknown[]): void }; THREE: unknown };
declare const D: Dev; declare let VT: number; declare const realNow: () => number;
const wait = (ms: number) => new Promise(q => setTimeout(q, ms)); let P: Path; const heard: [number, string, number, number][] = []; let T = 0;
const sky = { clear: 'clear' };
export async function start() {
  stage.begin(); const S = G.world.sky, set = S.set.bind(S); S.set = () => set(sky.clear as 'clear'); set('clear'); P = path(); await cast();
  const ev = G.snd.event.bind(G.snd); G.snd.event = (n: string, v: number, rate = 1, at = 0) => { heard.push([+(T + at).toFixed(3), n, +v.toFixed(3), +rate.toFixed(2)]); ev(n, v, rate, at); };
}
/** Everything that is on its way has to be there before the picture is taken. */
async function town() { const t0 = realNow(), w = G.world; let n = 0; while (n++ < 900) { w.update(G.player.p, G.cam, G.t, 8); const s = w.stats(); if (!s.pending && !s.queue) break; await wait(4); } return Math.round(realNow() - t0); }
/** Goes on to film time t in steps of 1/hz, then takes the picture. draw: false to run up to a place. */
export async function frame(t: number, hz: number, draw: boolean, quality = .92) {
  let ms = 0; const steps = T ? Math.max(1, Math.round((t - T) * hz)) : 1, from = T || t - 1 / hz, dt = 1 / hz; let url = '';
  for (let i = 1; i <= steps; i++) {
    T = from + (t - from) * i / steps; const s = P.at(T); stage.put(s); direct(T, dt); stage.play(T); (window as unknown as { VT: number }).VT += dt * 1000; const last = i === steps && draw;
    if (last || T === t) { ms += await town(); }
    if (last) { (window as unknown as { shoot: boolean }).shoot = true; (window as unknown as { shot: () => void }).shot = () => { const a = (G.world.far as unknown as { cam: { position: { distanceTo(p: unknown): number } } }).cam; if (a && a.position.distanceTo(G.cam.position) > 5000) console.log('far view is elsewhere'); url = (document.getElementById('c') as HTMLCanvasElement).toDataURL('image/jpeg', quality); }; }
    dress(); await D.step(dt, hz);
  }
  return { url, ms, owing: stage.owing() };
}
/** Lets the place at film time t settle: people, cars and streets turn up over the first few seconds. */
export async function settle(t: number, sec: number) { const s = P.at(t); (window as unknown as { setWall(t: number): void }).setWall(Date.parse(WHEN) + (t - 26 - sec) * 1000); for (let i = 0; i < sec * 10; i++) { stage.put(s); direct(t, .1); stage.play(t); (window as unknown as { VT: number }).VT += 100; await D.step(.1, 10); if (i % 10 === 0) await town(); } await town(); }
export const sounds = () => heard;
Object.assign(window, { reel: { start, frame, settle, sounds } });
