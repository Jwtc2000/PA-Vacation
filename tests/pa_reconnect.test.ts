// Getting a seat back after the line went down (src/net/net.ts), against a stand-in for the server, and what a save holds while furniture is being carried (src/regions/pa/trade/homes.ts).
import { G } from '../src/core/ctx';
import { newState } from '../src/core/state';
import { Net } from '../src/net/net';
import { stowed } from '../src/regions/pa/trade/homes';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
type Any = Record<string, any>; // eslint-disable-line

/** Drops the line of someone in game ABCD, brings it up again, and gives those answers to each request for a seat. */
async function again(answers: Any[]) {
  const was = { s: G.s, ui: G.ui, set: G.set }, said: string[] = [], asked: (string | undefined)[] = [], hear: Any = {}; let hungUp = false; G.s = newState('Ann', { shape: 'm0' } as never); G.set = { mild: true } as never; G.ui = { toast: (t: string) => said.push(t), netChanged() { }, redial() { } } as never;
  try {
    const n = new Net() as unknown as Any, s: Any = { id: 'a', connected: true, on: (k: string, f: unknown) => { hear[k] = f; }, off() { }, disconnect: () => { hungUp = true; s.connected = false; }, timeout: () => ({ emit: (_: string, d: Any, f: (e: unknown, r: unknown) => void) => { asked.push(d.code); const r = answers.shift(); setTimeout(() => f(r ? null : new Error('no answer'), r), 0); } }), emit() { } };
    n.pause = 1; n.sock = s; n.wire(s); Object.assign(n, { on: true, code: 'ABCD', token: 't' }); n.seat = (r: Any) => { n.on = true; n.lost = false; n.code = r.code; }; hear.disconnect(); ok(n.lost, 'not noticed'); hear.connect(); await new Promise(r => setTimeout(r, 120)); return { n, said, asked, hungUp, left: answers.length };
  } finally { G.s = was.s; G.ui = was.ui; G.set = was.set; }
}
const no = (err: string) => ({ ok: false, err }), yes = { ok: true, code: 'WXYZ' };
export async function aFullGamePutsThemInLine() { const r = await again([no('packed'), no('queue')]); ok(r.asked.length === 2 && r.asked[0] === 'ABCD' && r.asked[1] === undefined, `asked for ${r.asked}`); ok(r.n.lost && r.n.waiting, 'not in line'); }
export async function aBusyServerIsAskedAgain() { const r = await again([no('slow'), null as never, no('busy'), yes]); ok(r.asked.length === 4 && !r.n.lost && r.n.on, `gave up after ${r.asked.length}`); }
export async function aFinalNoIsSaid() {
  for (const e of ['closed', 'rules', 'seats', 'region']) { const r = await again([no(e)]); ok(!r.n.on && !r.n.lost && r.hungUp, `${e}: still says Reconnecting`); ok(r.said.at(-1)!.includes('playing alone') && !r.said.at(-1)!.includes('..'), `${e}: ${r.said.at(-1)}`); }
  const r = await again(Array.from({ length: 20 }, () => no('slow'))); ok(!r.n.on && r.asked.length < 10 && r.hungUp, `asked ${r.asked.length} times`);
}
export function whatIsInHandIsSaved() {
  const was = G.s, s = G.s = newState('Ann', { shape: 'm0' } as never); try {
    s.trade = { have: { chair: 1 } } as never; const v = stowed(s, { k: 'table', on: [{ k: 'vase' }, { k: 'chair' }] }).trade!.have; ok(v.table === 1 && v.vase === 1 && v.chair === 2, JSON.stringify(v)); ok(!s.trade!.have.table && s.trade!.have.chair === 1, 'the game itself was changed'); ok(stowed(s, null) === s, 'changed with empty hands'); const other = { ...s }; ok(stowed(other, { k: 'table', on: [] }) === other, 'put into the save of somebody playing online');
  } finally { G.s = was; }
}
