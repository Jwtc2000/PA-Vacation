import { G } from '../core/ctx';
import { past } from '../regions/pa/past';
/** Whether creative mode is available: playing alone, and not in the middle of something that places the player itself or keeps a score (a ride, a race, a match, a mission). */
export const alone = () => !G.net.on && !G.game.scene && G.player.mode !== 'busy' && G.race.s.phase === 'idle' && !G.trials.run && !G.foot?.on && !G.titan?.on && !G.royale?.on && !G.mission?.mine && !G.chess?.on && !G.mog?.on && !G.ss?.flying && !past.on;
