/** Things to do in Port Angeles. Each one (places.ts, and any added later) is a small object listed here. The campus's own extras (src/game/extras.ts) are switched off
 *  outside the campus, and src/regions/campus.ts puts this in their place, so the game sets it up, asks it for prompts and updates it where it would have asked them. */
import type { Prompt } from '../../game/game';
import { REGION } from '../../core/region';
import { book } from '../../net/book';
import { caper } from './caper';
import { guide } from './guide';
import { eggs } from './eggs/eggs';
import { chess } from './chess/park';
import { cab } from './duty';
import { events } from './events';
import { light } from './light/light';
import { outing } from './nature/outing';
import { nature } from './nature/guide';
import { places } from './places';
import { races } from './races';
import { locals } from './folk/locals';
import { fishing } from './trade/fishing';
import { homes } from './trade/homes';
import { upstairs } from './hotel/hotel';
import { visit } from './indoors/visit';
import { pier } from './trade/pier';
import { tales } from './tales/tales';
import { work } from './work';
import { arrival } from './arrive';
import { finds } from './life/finds';
import { gather } from './life/gather';
import { yule } from './yule';
import { lesson } from './skate/lesson';
import { boats } from './boats/boating';
import { errands } from './planes/errands';
import { jumping } from './planes/jumping';
import { planes } from './planes/flying';
import { trail } from './backroads/trail';
import { practice } from './backroads/practice';
import { paintball } from './paint/game';
import { riders } from './planes/riders';
import { jail } from './police/jail';
import { vanBash } from './bash/game';

/** A spot on the maps: where, its name, and whether it is done with (drawn pale), and its color if not the usual one. */
export interface Mark { x: number; z: number; n: string; done?: boolean; c?: string }
export interface Thing { init?(): void | Promise<void>; prompts?(L: Prompt[]): void; update?(dt: number): void; marks?(): Mark[]; /** The save's stats are now somebody else's story: the player went online or came back (src/net/book.ts). Anything standing about because of them has to be put right. */ swapped?(): void }
export const THINGS: Thing[] = [guide, races, caper, light, tales, work, cab, places, nature, outing, arrival, fishing, pier, homes, visit, upstairs, events, finds, gather, yule, locals, boats, planes, riders, jumping, errands, eggs, lesson, paintball, chess, vanBash, trail, practice];

export const town = {
  init() { for (const t of THINGS) void t.init?.(); book.swapped.push(() => { for (const t of THINGS) t.swapped?.(); }); },
  prompts(L: Prompt[]) { for (const t of THINGS) t.prompts?.(L); jail.prompts(L); /* last: in a cell nothing else is on offer */ },
  update(dt: number) { for (const t of THINGS) t.update?.(dt); },
};
/** Everything to draw on the minimap and the full map (src/ui/map.ts). Empty everywhere else. */
export const townMarks = (): Mark[] => REGION.id !== 'pa' ? [] : THINGS.flatMap(t => t.marks?.() ?? []);
