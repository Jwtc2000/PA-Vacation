/** What lies and lives on the Port Angeles shore. main.ts calls this once a frame; in any other region it does nothing. */
import { gulls } from './gulls';
import { orcas } from './orcas';
import { seals } from './seals';
import { shore } from './things';
export function shoreLife(dt: number) { shore.update(); gulls.update(dt); orcas.update(dt); seals.update(dt); }
