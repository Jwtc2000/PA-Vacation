/** Port Angeles' own "What's new" list on the title screen and its line in the credits, in place of the campus ones (src/ui/news.ts, src/ui/menu.ts).
 *  An entry with no picture id shows text only: the pictures in public/news are campus screenshots. */
export const PA_NEWS: [string, string, string][] = [
  ['', 'Real Port Angeles time', 'The clock, sunrise and sunset follow Port Angeles. Play alone and the sky follows the real weather too.'],
  ['', 'Clam Transit', 'Buses run the real routes on the real timetable, and every stop has a departures board.'],
  ['', 'The PAPD', 'Cause trouble downtown and they come looking.'],
  ['', '88 mph', 'Cars top out at 88 mph. Hold sprint to get there sooner.'],
  ['', 'Car service', 'The phone drops you at Gateway, City Pier, the parks and the waterfront.'],
  ['carry', 'Pick up and throw', 'People, bins, pizza. Nobody gets hurt.'],
];
export const PA_NEWS_FIX = 'Also: online rooms of its own, so Port Angeles players meet each other and not the campus.';
export const PA_TERRAIN = 'Building heights and terrain: U.S. Geological Survey lidar and 1 m elevation (3DEP, 2017 Olympic Peninsula) and OpenStreetMap.';
