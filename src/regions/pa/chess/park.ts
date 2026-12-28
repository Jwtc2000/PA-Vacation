/** Puts the chess tables of tables.ts in the game: who sits where, by day, and the marks on the maps. The game of chess itself is src/chess; this only tells it where and with whom. */
import { G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { PLAYERS, SPOTS } from '../../../chess/cast';
import { Chess } from '../../../chess/chess';
import { BARE } from '../../../world/grass';
import { wear } from '../outfit';
import type { Mark, Thing } from '../town';
import { PAD } from './table';
import { CLOSES, EDMONDS, OPENS, PLACES } from './tables';

/** Our own tables and people in place of the original's: first every local's table, in the order of PLAYERS, then the free ones. Before the game is set up. */
export function setTables(id = REGION.id) {
  const L = id === 'pa' ? PLACES : []; PLAYERS.splice(0, PLAYERS.length, ...L.map(p => ({ ...p.who, look: { ...p.who.look, outfit: 0 } })));
  SPOTS.splice(0, SPOTS.length, ...(L.length ? [...L.map(p => p.at[0]), ...L.map(p => p.at[1])] : [EDMONDS]).map(s => ({ ...s })));
  for (const s of SPOTS) BARE.push([s.x - PAD, s.z - PAD, s.x + PAD, s.z + PAD]); /* no blades of grass through the concrete */ Chess.prototype.place = place;
}
const out = () => G.s.hour >= OPENS && G.s.hour < CLOSES; let on = false;
/** Fresh boards, and the locals at their tables if it is their time of day. */
function place(this: Chess) { on = false; for (const t of this.lawn.tables) this.lawn.setup(t, true); seat(); }
/** Locals come in the morning and go home in the evening, never in the middle of a game. */
function seat() {
  if (REGION.id !== 'pa' || out() === on || G.chess.on) return; on = !on;
  PLAYERS.forEach((p, i) => { if (on) { p.look = wear(PLACES[i].who.look, PLACES[i].who.outfit); G.crowd.setActor(G.chess.sitter(p, i)); } else G.crowd.removeActor(p.id); });
}
export const chess: Thing = {
  update() { if (G.playing) seat(); },
  marks: (): Mark[] => PLACES.map(p => ({ x: (p.at[0].x + p.at[1].x) / 2, z: (p.at[0].z + p.at[1].z) / 2, n: `Chess tables, ${p.n}` })),
};
