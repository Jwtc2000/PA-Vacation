/** Every made-up business name that Port Angeles adds in code, in one place, so any of them can be changed by editing one line here.
 *  Names must stay invented (CONTRIBUTING-PA.md rule 14): no real local business's name, logo or slogan. Two other lists follow the same rule and live with their maps:
 *  src/regions/pa/stores/names.ts (stores you can walk into) and src/regions/edmonds/names.ts (the ferry line). */

/** Names that menus, phone, buses and signs share. */
export const OURS = {
  transit: 'Clam Transit', dealer: 'Strait Deal Auto', shop: 'Strait Mart', insta: 'Instaclam', music: 'Shantify', cab: 'Cab-ezon',
};

/** A shop with a look of its own. `n` is what the sign says, `c` its colour, `f` its lettering (FACES), `e` its picture (EMBLEMS). */
export interface Shop { n: string; c: string; f: keyof typeof FACES; e: keyof typeof EMBLEMS }
/** Lettering for signs. All three families ship with the game. */
export const FACES = { park: '800 46px "National Park Variable"', plain: '600 46px "National Park Variable"', round: '800 44px "Figtree Variable"', chunky: '800 46px "Bricolage Grotesque Variable"' } as const;
/** Pictures for signs, in a 24 by 24 square. */
export const EMBLEMS = {
  duck: 'M3 14c0 5 4 7 9 7 6 0 9-4 9-8-3 2-5 1-6-1 2-1 3-3 3-5 0-3-2-5-5-5S8 4 8 7H3l2 3h4c0 3-3 4-6 4z',
  cup: 'M4 8h13v2h2a3 3 0 0 1 0 6h-2.300A6.500 6.500 0 0 1 10.500 21 6.500 6.500 0 0 1 4 14.500zM17 12v2h2a1 1 0 0 0 0-2zM7 2h2v4H7zM12 2h2v4h-2z',
  fish: 'M2 12c4-7 11-7 15-1l5-4v10l-5-4c-4 6-11 6-15-1zM7 10a1.300 1.300 0 1 0 .1 0z',
  weight: 'M1 10h2V6h4v5h10V6h4v4h2v4h-2v4h-4v-5H7v5H3v-4H1z',
  book: 'M2 4c4-1 7 0 9 2v15c-2-2-5-3-9-2zM22 4c-4-1-7 0-9 2v15c2-2 5-3 9-2z',
  anchor: 'M12 1a3 3 0 0 1 1.500 5.600V9H17v2.500h-3.500V19c3-.5 5-2 5.500-5l-2 1 3-5 3 5-2-.5c-.5 5-4 8-9 8.500-5-.5-8.500-3.500-9-8.500l-2 .5 3-5 3 5-2-1c.5 3 2.500 4.500 5.500 5v-7.500H7V9h3.500V6.600A3 3 0 0 1 12 1z',
  foot: 'M9 22c-4 0-5-4-4-8 1-3 2-5 6-5s6 3 6 6-3 7-8 7zM5 8a2 2.500 0 1 1 .1 0zM10 6.500a1.800 2.300 0 1 1 .1 0zM15 7.500a1.500 2 0 1 1 .1 0zM19 10.500a1.300 1.700 0 1 1 .1 0z',
  gear: 'M10 1h4l.6 3 2 .9 2.600-1.700 2.700 2.700-1.700 2.600.9 2 2.900.5v4l-3 .6-.8 2 1.700 2.600-2.700 2.700-2.600-1.700-2 .8-.6 3h-4l-.6-3-2-.8-2.600 1.700-2.700-2.700 1.700-2.600-.8-2L0 15v-4l2.900-.5.9-2-1.700-2.600 2.700-2.700 2.600 1.700 2-.9zM12 8.500a4 4 0 1 0 .1 0z',
  wheel: 'M12 1a11 11 0 1 0 .1 0zM12 4a8 8 0 0 1 7.800 7H13l-1-1zM11 4.100V11H4.100A8 8 0 0 1 11 4.100zM4.100 13H11v6.900A8 8 0 0 1 4.100 13zM13 19.900V13h6.900A8 8 0 0 1 13 19.900z',
  loaf: 'M5 5h14c5 1 4 6 1 7v8H4v-8C1 11 0 6 5 5zM7 9l2 4 1.500-.7-2-4zM12 9l2 4 1.500-.7-2-4z',
  burger: 'M2 10c0-5 5-8 10-8s10 3 10 8zM1 12h22v3H1zM3 17h18c0 3-2 5-5 5H8c-3 0-5-2-5-5z',
  sun: 'M12 7a5 5 0 1 0 .1 0zM11 0h2v5h-2zM11 19h2v5h-2zM0 11h5v2H0zM19 11h5v2h-5zM3 4.400 4.400 3 8 6.600 6.600 8zM16 17.400l1.400-1.400L21 19.600 19.600 21zM19.600 3 21 4.400 17.400 8 16 6.600zM6.600 16 8 17.400 4.400 21 3 19.600z',
  drop: 'M12 1c4 6 7 9.500 7 14a7 7 0 0 1-14 0c0-4.500 3-8 7-14z',
  bubbles: 'M9 8a7 7 0 1 0 .1 0zM18 2a4 4 0 1 0 .1 0zM19.500 14a2.500 2.500 0 1 0 .1 0z',
  rice: 'M12 2c3 0 11 13 10 17-1 3-19 3-20 0C1 15 9 2 12 2zM8 14v6h8v-6z',
  coat: 'M8 2h8l6 5-3 5-2-1v11H7V11l-2 1-3-5zM11.300 6v14h1.400V6z',
  stick: 'M12 1a4 4 0 0 1 1.300 7.800V15H20v7H4v-7h6.700V8.800A4 4 0 0 1 12 1z',
  flower: 'M12 9a3 3 0 1 0 .1 0zM12 1a4 4 0 1 0 .1 0zM5 7a4 4 0 1 0 .1 0zM19 7a4 4 0 1 0 .1 0zM8 14a4 4 0 1 0 .1 0zM16 14a4 4 0 1 0 .1 0z',
  cone: 'M12 1a6 6 0 0 1 6 6c2 0 2 4 0 4H6c-2 0-2-4 0-4a6 6 0 0 1 6-6zM7 13h10l-5 10z',
  tooth: 'M7 2c2 0 3 1 5 1s3-1 5-1c4 0 5 4 4 8-1 5-2 12-4 12s-2-7-5-7-3 7-5 7-3-7-4-12C2 6 3 2 7 2z',
  boot: 'M6 1h8v11c2 2 8 2 8 6v4H6z',
  leaf: 'M21 2c1 11-3 18-11 18-2 0-3-.6-4-1.400L3.500 22 2 20.500 5 17C3 9 11 4 21 2zM16 7C12 9 8 12 6.500 16 11 14 14 11 16 7z',
  dollar: 'M12 1a11 11 0 1 0 .1 0zM12 5l1.500 5h-3zM18.500 10l-4.200 3-1-2.800zM16 18l-3-4 3-1zM8 18v-5l3 1zM5.500 10l5.200.2-1 2.800z',
  moon: 'M15 1a11 11 0 1 0 8 15A9.500 9.500 0 0 1 15 1z',
  mast: 'M11 10h2l4 13h-2.500l-1-3.500h-3L9.500 23H7zM12 6a2 2 0 1 0 .1 0zM5 2l1.500 1.500a7 7 0 0 0 0 9L5 14A9 9 0 0 1 5 2zM19 2l-1.500 1.500a7 7 0 0 1 0 9L19 14a9 9 0 0 0 0-12z',
  paddle: 'M3 2c3-1 6 1 6 5l9 9c4-.5 5 3 4 6-3 1-6.500 0-6-4L7 9C3 9 2 5 3 2z',
  hen: 'M4 10c0-5 3-8 5-8l1 2 2-1v3l2 1-2 2c3 2 7 1 10-3 1 8-3 13-8 13v3h-2v-3h-1v3H9v-3c-3-1-5-5-5-9z',
  egg: 'M9 3c5-3 7 2 9 4 5 3 5 7 2 9-2 2-4 1-6 3-3 4-9 3-9-1 0-3-3-3-3-7s4-6 7-8zM12 7a5 5 0 1 0 .1 0z',
} as const;

/** Shops with a brand. On the left, the plain name the map data gives the sign (public/data-pa/pois.json); the building and its kind of business stay as they are.
 *  A shop that isn't listed keeps its plain name. Add a line to brand another one. */
export const SHOPS: Record<string, Shop> = {
  'Geoduck Pizza': { n: 'Gooey Duck Pizza', c: '#b23a2a', f: 'chunky', e: 'duck' },
  'Fogbank Espresso': { n: 'Fog Lifts at Noon', c: '#3d5a66', f: 'plain', e: 'cup' },
  'Ridge Fish & Chips': { n: 'Plaice Holder', c: '#1d5c8a', f: 'park', e: 'fish' },
  'Fogbank Fitness': { n: 'Mussel Memory Gym', c: '#7a2230', f: 'round', e: 'weight' },
  'Osprey Books': { n: 'Damp Pages Books', c: '#2c6a4c', f: 'plain', e: 'book' },
  'Harbor Tavern': { n: 'The Salty Bollard', c: '#143a48', f: 'park', e: 'anchor' },
  'Elk Taproom': { n: 'Sasquatch & Sons', c: '#6a4423', f: 'park', e: 'foot' },
  'Drizzle Transmission': { n: 'Shifty Transmission', c: '#44474d', f: 'round', e: 'gear' },
  'Fogbank Bikes': { n: 'Spokes in the Rain', c: '#a8481a', f: 'chunky', e: 'wheel' },
  'Hemlock Bakery': { n: 'Rain or Rye Bakery', c: '#8a4b1c', f: 'park', e: 'loaf' },
  'Otter Travel': { n: 'Anywhere Sunny Travel', c: '#b5661a', f: 'chunky', e: 'sun' },
  'Fogbank Tattoo': { n: 'Permanent Drizzle', c: '#2c2f33', f: 'park', e: 'drop' },
  'Buoy Laundromat': { n: 'Agitated Otter Wash', c: '#1f7a82', f: 'round', e: 'bubbles' },
  'Osprey Sushi': { n: 'Rice to Sea You', c: '#14304a', f: 'plain', e: 'rice' },
  'Cedar Outfitters': { n: 'One More Layer', c: '#56632b', f: 'park', e: 'coat' },
  'Snowcap Arcade': { n: 'Insert Clam Arcade', c: '#6d2f6a', f: 'chunky', e: 'stick' },
  'Puffin Flowers': { n: 'Petal to the Meadow', c: '#a83f62', f: 'round', e: 'flower' },
  'Geoduck Scoops': { n: 'Glacier Melt Scoops', c: '#2f76a5', f: 'chunky', e: 'cone' },
  'Foghorn Dental': { n: 'Tooth or Tide Dental', c: '#11596b', f: 'round', e: 'tooth' },
  'Fogbank Shoes': { n: 'Webbed Feet Shoes', c: '#5a2c52', f: 'round', e: 'boot' },
  'Otter Garden Center': { n: 'Moss Is Winning', c: '#3c5f2a', f: 'park', e: 'leaf' },
  'Heron Credit Union': { n: 'Sand Dollar Credit Union', c: '#1f4e5f', f: 'plain', e: 'dollar' },
  'Huckleberry Motel': { n: 'Ebb Inn Flow Motel', c: '#3a3f7a', f: 'park', e: 'moon' },
  "Sou'wester Electronics": { n: 'No Signal Electronics', c: '#3b3f4a', f: 'round', e: 'mast' },
  'Elk Rentals': { n: 'Paddle Royale Rentals', c: '#9c3a24', f: 'chunky', e: 'paddle' },
  'Orca Chicken': { n: 'Fowl Weather Chicken', c: '#a86a12', f: 'chunky', e: 'hen' },
  'Rain Barrel Diner': { n: 'Overcast Easy Diner', c: '#1f6c7a', f: 'chunky', e: 'egg' },
};
/** What a sign says now, from the name the map data gave it. */
export const shopName = (was: string) => SHOPS[was]?.n ?? was;

/** The posts on Instaclam before you make any: name, words, colour, likes. */
export const FEED_PA: [string, string, string, number][] = [
  ['Gulls of the Spit', 'we saw the fries. we are on our way', '#11596b', 1204],
  ['Dale from the Pier', 'caught one crab. lost two pots. calling it even', '#a8481a', 88],
  [SHOPS['Hemlock Bakery'].n, 'it rained. there is rye. you know how this works', '#8a4b1c', 341],
  ['Ridge Road Status', 'Open. Foggy. Open. Snowing. Bring a coat to all of these.', '#3d5a66', 911],
  ['Nettie B.', 'the mountains came out for nine minutes and the whole street stopped to look', '#a83f62', 156],
  [SHOPS['Otter Garden Center'].n, 'your lawn is not coming back and that is beautiful', '#3c5f2a', 430],
  ['A Deer, Probably', 'ate your tulips. walked down Lincoln Street. no notes', '#6a4423', 2077],
  [OURS.transit, 'The bus is on time. Please stop acting surprised.', '#1f3c88', 67],
];
