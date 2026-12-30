// PA-Vacation: the kinds of server a player can pick (src/ui/social.ts lists them, server/lobby.js keeps them apart). A server is of one kind for as long as it is open.
// 'hang' is the original game's word for a server where everybody does as they like, and stays the word on the wire. Royale is not here: it belongs to the campus.
export const MODES = {
  hang: { n: 'Open Town', t: 'Drive, fish, race and look around', maps: ['pa', 'edmonds'] },
  roleplay: { n: 'Town Roleplay', t: 'Take a job in town, or call somebody who has one', maps: ['pa'] },
};
/** The kinds that a map has, in the order they are shown. */
export const modesOf = region => Object.keys(MODES).filter(k => MODES[k].maps.includes(region));
/** What a browser asked for, or 'hang' for anything that this map does not have. */
export const cleanMode = (m, region) => typeof m === 'string' && Object.hasOwn(MODES, m) && MODES[m].maps.includes(region) ? m : 'hang';
