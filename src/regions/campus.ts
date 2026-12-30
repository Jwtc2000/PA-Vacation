/** What only the campus has. Its jobs, errands, side missions, races, trials, cast and their props all stand at campus positions, which in another
 *  region (?region=pa) land somewhere random in that town. Outside the campus they are switched off here, once, before the game is set up
 *  (main.ts calls offCampus): their lists are emptied, and their set-up, prompts and map marks do nothing, so they make no props and offer nothing.
 *  The objects themselves are still made, since much of the game asks them things every frame (G.jobs.view, G.race.s, G.foot.g ...).
 *  Left on, and why, is listed at the end of this file. */
import { REGION } from '../core/region';
import { CAST, DUCKS, PHOTO_SPOTS } from '../game/data';
import { SHOP, UNLOCKS } from '../game/econ.data';
import { carLot, carPrompts } from './pa/dealer';
import { storeMarks, storePrompts, updateStores } from './pa/stores/stores';
import { town } from './pa/town';
import { townApps } from './pa/apps';
import { edmonds } from './edmonds/crossing';
import { STOPS } from '../game/game';
import { APPS } from '../ui/phone';
import { Sound } from '../audio/sound';
import { Jobs } from '../game/jobs';
import { Errands } from '../mission/errands';
import { Secret } from '../mission/secret';
import { Trials } from '../game/trials';
import { Neighbors } from '../game/neighbors';
import { Extras } from '../game/extras';
import { Mog } from '../mog/mog';
import { Chess } from '../chess/chess';
import { Geese } from '../npc/geese';
import { Thieves } from '../game/thieves';
import { PizzaRun } from '../game/pizza';
import { Barber } from '../game/barber';
import { Foot } from '../game/foot';
import { Races } from '../game/race';
import { Tumbling } from '../titan/tumbling';
import { Gubby } from '../mission/gubby';
import { Rainier } from '../mission/rainier';
import { Wsu } from '../mission/wsu';
import { Costco } from '../mission/costco';
import { Pilchuck } from '../mission/pilchuck/hike';
import { StudySpot } from '../mission/ode';
import { Ode } from '../world/odegaard/ode';
import { MccartyHall } from '../world/mccarty/mccarty';
import { Loop } from '../world/loop/loop';
import { Undead } from '../undead/undead';
import { Slip } from '../ragdoll/slip';
import { Kart } from '../game/kart';
import { Pets } from '../game/pets';
import { Pals } from '../pals/pals';
import { SS } from '../hero/ss';
import { Rage } from '../chess/rage';
import { setup } from './pa/life/life';
import { ACTIONS } from '../core/input';
import { shiny } from '../pa/crow';
import { setTables } from './pa/chess/park';
import { skills, skillsPage } from './pa/life/skills';
import { daily, todayPage } from './pa/life/today';
import { eventsPage } from './pa/events';
import { findsPage } from './pa/life/finds';

/** Makes these methods do nothing for every object of the class: set-up resolves at once, map marks are an empty list, anything else returns nothing. */
function off<T extends object>(c: { prototype: T }, ...names: (keyof T & string)[]) { for (const n of names) Object.defineProperty(c.prototype, n, { value: n === 'init' ? async () => undefined : /marks/i.test(n) ? () => [] : () => undefined, writable: true, configurable: true }); }

export function offCampus() {
  if (REGION.uw) return;
  // lists of campus places: rubber ducks, photo landmarks, the cast at their buildings, and the car service's stops, which become the region's own
  DUCKS.length = 0; PHOTO_SPOTS.length = 0; for (const k of Object.keys(CAST)) delete CAST[k]; STOPS.splice(0, STOPS.length, ...REGION.stops ?? [{ x: REGION.spawn[0], z: REGION.spawn[1], n: REGION.name }]);
  // the Gigs app lists only campus work: jobs on the Ave, errands, football, the barber, pizza runs, time trials, the garage on Jefferson Road
  delete APPS.jobs;
  // jobs and the two kitchens behind them, errands, the secret car's garage, time trials, the Ave neighbours and stalls, campus events and the statue
  off(Jobs, 'init', 'prompts'); off(Errands, 'init', 'prompts'); off(Secret, 'init', 'prompts'); off(Trials, 'init', 'prompts', 'update'); off(Neighbors, 'init', 'prompts'); off(Extras, 'init', 'prompts', 'update');
  // the mog rivals and chess players on the Quad, the geese and their Goosefather, and the seagulls that stole the player's money anywhere, pizza runs, the barbershop, football at the stadium, street races
  off(Mog, 'place'); off(Chess as unknown as { prototype: { hint(): void } }, 'hint'); off(Geese, 'init'); off(Thieves, 'init', 'update', 'prompts'); off(PizzaRun, 'init', 'prompts', 'marks'); off(Barber, 'init', 'prompts', 'marks'); off(Foot, 'init', 'prompts', 'mapMarks'); off(Races, 'prompts', 'toggle');
  // Zoke Jogger and the Tumbling, the side missions (Gubby's cups by the fountain, the Rainier viewfinder, the paint that starts Bring Back Husk), the Undead's dance and the wet-brick fall on Red Square
  off(Tumbling, 'init', 'prompts'); off(Gubby, 'init', 'prompts', 'marks'); off(Rainier, 'init', 'prompts', 'marks'); off(Costco, 'init', 'update', 'prompts', 'marks') /* the hot dog drop: its stall on the campus */; off(StudySpot, 'init', 'update', 'prompts', 'indoors', 'marks') /* a seat in the campus library */; off(Ode, 'update', 'late'); off(MccartyHall, 'update', 'late') /* two campus halls with rooms: never loaded, never entered */; off(Loop, 'update', 'late') /* the campus's underground train and its two stations */; off(Pilchuck, 'init', 'update', 'late', 'prompts', 'marks') /* the club hike: its table on the campus, its mountain an hour from it */; off(Wsu, 'update', 'late', 'prompts', 'marks') /* Bring Back Husk: its painted wall on the campus is hung by update */; off(Undead, 'init', 'prompts'); off(Slip, 'update');
  // the race items and ramps (races and trials are off above), the Pets ’R’ Ours stall (a pet bought in the shop app still follows you), Husk and Bob, who stroll the Quad and Red Square
  off(Kart, 'init'); off(Pets, 'stall'); off(Pals, 'init', 'call');
  // the pet crow finds shiny things on the ground, where the original's stole fries from passers-by
  Object.assign(Pets.prototype, { raid: shiny });
  // Siddarth, the flying hero who comes when called (his key and his phone app go below), and the film in which a chess player who gives up turns into a green giant
  off(SS, 'init', 'call', 'prompts', 'update'); off(Rage, 'prep', 'play'); delete APPS.ss;
  // out of the list of controls, though still there for upstream's help texts to look up: the keys for the campus's races and missions and for calling Husk and Bob and Siddarth; R only named Royale's Husky Sense, and is also a trick on the skateboard
  for (const a of ['race', 'mission', 'pals', 'hero'] as const) Object.defineProperty(ACTIONS, a, { enumerable: false }); (ACTIONS as Record<string, string>).sense = 'Grind (skateboard)';
  // challenges between players: the chess tables come off the Quad and into the city parks and Peninsula College, with people of our own (pa/chess)
  setTables();
  // cars are sold at Jerimiah's lot, once his errand is done (off above); Port Angeles has its own car lot on East First Street in their place
  if (REGION.id === 'pa') Object.assign(Errands.prototype, { init: carLot, prompts: carPrompts });
  // the stores people can walk into take the barbershop's place in the prompts, on the map and after each frame's light
  if (REGION.id === 'pa') Object.assign(Barber.prototype, { prompts: storePrompts, marks: storeMarks, light: updateStores });
  // and its own things to do, in place of the campus events
  if (REGION.id === 'pa') { Object.assign(Extras.prototype, town); Object.assign(Trials.prototype, { prompts: town.prompts }); townApps(); } // from the driver's seat the game asks only the time trials for prompts
  // Edmonds has its ferry
  if (REGION.id === 'edmonds') { Object.assign(Extras.prototype, { init: edmonds.init, prompts: edmonds.prompts, update: edmonds.update }); Object.assign(Trials.prototype, { prompts: edmonds.prompts }); Object.assign(Barber.prototype, { light: edmonds.light }); }
  // the shop's Husky mascot suit (the campus's own mascot), and the level-up notes for campus jobs, errands and time trials, which are all off here
  const suit = SHOP.findIndex(i => i.id === 'suit-husky'); if (suit >= 0) SHOP.splice(suit, 1); UNLOCKS.length = 0;
  // the campus bell rings on the hour near the bell tower (Game.hourly); no other region has one
  const ui = Sound.prototype.ui; Sound.prototype.ui = function (this: Sound, n: string) { if (n !== 'bell') ui.call(this, n); };
  // Port Angeles's skills and its three things a day
  if (REGION.id === 'pa') setup([skills, daily], [todayPage, skillsPage, eventsPage, findsPage]);
}
/* Left on outside the campus:
 * - The player's own pet (Pets.init, Pets.out): a crow or corgi bought in the shop app still follows them. Only its stall is gone.
 * - Chess, at tables in the parks and at Peninsula College (pa/chess/tables.ts), against a local or between two players.
 * - UW Royale: nothing to switch off here. Its only way in, the title button, is left off the title screen (src/pa/brand.ts HIDE_UW), and the server has no room for it.
 * - Races, football, kitchens, pizza runs, haircuts and missions started by other players: the server does not run them on our maps (server/regions.js offMap).
 * The campus itself cannot be opened: src/core/region.ts sends its address to Edmonds, and the build leaves its map out (vite.config.ts). */
