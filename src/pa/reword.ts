/** Words in upstream's files that only fit its campus, and what this game says instead. They are changed as the files are read (vite.config.ts), like the colours in recolor.ts,
 *  so upstream's files stay as upstream wrote them and updates merge. If an update rewords one of these lines the build stops and names it: fix the line here.
 *  Text that only shows in parts of the original that are switched off (src/regions/campus.ts) is not listed. */
export const REWORDS: Record<string, [string, string][]> = {
  'src/game/game.ts': [
    ['You look like you know where Kane is. Everyone’s looking for Kane.', 'You look like you know where the free parking is. Everyone’s looking for it.'],
    ['I’ve been here three years and found a new staircase today.', 'I’ve been here thirty years and found a new staircase today.'],
    ['I’m not studying. I’m near studying.', 'I’m not working late. I’m near working late.'],
    ['Someone put a duck on a statue. There are more. I counted. I can’t stop.', 'A gull took my sandwich. There are more gulls. I counted. I can’t stop.'],
    ['I once waited so long for a crosswalk that I graduated.', 'I once waited so long for a crosswalk that I retired.'],
    ['The Loop is “arriving”. It’s been arriving since spring.', 'The sun is “arriving”. It’s been arriving since spring.'],
    ["'Go Dawgs.'", "'Nice day for it.'"],
  ],
  // what townspeople say they are "in"
  'src/npc/crowd.ts': [["'Informatics', 'Biology', 'Oceanography', 'Business', 'Mechanical Engineering', 'Drama', 'Psychology', 'Computer Science', 'Linguistics', 'Nursing', 'Urban Design', 'History', 'Undeclared', 'Forestry', 'Physics'", "'Boat repair', 'Fish biology', 'Trail work', 'Small business', 'Truck driving', 'Community theater', 'Real estate', 'Computer repair', 'Coffee', 'Nursing', 'Carpentry', 'Local history', 'Between jobs', 'Forestry', 'Commercial fishing'"]],
  'src/hero/lines.ts': [
    ['My midterm can wait.', 'My crab pots can wait.'], ['Eight-thirty lectures. Nobody is strong enough.', 'Low tide at five in the morning. Nobody is strong enough.'],
    ['Go Dawgs. Quietly. I have to appear neutral.', 'I cheer for everyone. Quietly. I have to appear neutral.'], ['Start the assignment. That is the advice.', 'Start the thing you are putting off. That is the advice.'],
    ['Physics professors cry when I walk by.', 'Physicists cry when I walk by.'], ['Even I have office hours. Ask me something with lifting in it.', 'Even I have limits. Ask me something with lifting in it.'],
    ['You are standing in it. Home is the campus. Pick a building.', 'You are standing in it. Home is wherever the ferry lands. Pick a place.'],
  ],
  'src/hero/ss.ts': [['Fly me to Suzzallo. Do a backflip.', 'Lift a car. Do a backflip.'], ['Fog. I breathed on Lake Washington.', 'Fog. I breathed on the salt water.']],
  'src/mog/mog.ts': [['Red Square. Golden hour. One face leaves.', 'Golden hour. One face leaves.'], ['Nobody left in Red Square to mog', 'Nobody left here to mog']],
  'src/chess/chess.ts': [['Chess on the Quad', 'Chess outdoors']],
  // the shared scooters are the Puddle company's here: blue-green, not yellow. The cars in the shop app and at the lot are our own models, so they have names of our own
  'src/game/econ.data.ts': [['Lemon', 'Puddle'], ['Spark trail', 'Spray trail'], ['Sparks off the back wheel', 'Salt spray off the back wheel'], ['Rainbow trail', 'Northern lights trail'], ['Six stripes behind your scooter', 'An aurora that follows your scooter'], ['Rubber duck horn', 'Squeaky toy horn'], ['scooter quacks', 'scooter squeaks'], ['Hondo Civet hatchback (used)', 'Drizzle hatchback (used)'], ['Subaroo Outbeck', 'Spit Runner wagon'], ['Teslo Modal 3', 'Fuca Grande land yacht']],
  'src/game/gear.ts': [["LEMON_PAINT = '#f5d90a'", "LEMON_PAINT = '#1fa3ad'"]],
  'src/npc/mass.ts': [["LEMON = new THREE.Color('#f5d90a')", "LEMON = new THREE.Color('#1fa3ad')"]],
  'src/vehicles/vehicles.ts': [["LEMON = new THREE.Color('#f5d90a')", "LEMON = new THREE.Color('#1fa3ad')"], ['Ride the Lemon scooter', 'Ride the Puddle scooter']],
  'src/ui/phone.ts': [["n: 'Lemon', i: I('#f2d31b', '<ellipse cx=\"29\" cy=\"29\" rx=\"17\" ry=\"12\" transform=\"rotate(-28 29 29)\" fill=\"#fff59a\" stroke=\"#1b1133\" stroke-width=\"3.5\"/>'), bg: '#fffde9', fg: '#26220a', ac: '#6b5d00'",
    "n: 'Puddle', i: I('#1fa3ad', '<path d=\"M29 10c5 7 7 10 7 13.500a7 7 0 0 1-14 0C22 20 24 17 29 10z\" fill=\"#fff\"/><ellipse cx=\"29\" cy=\"40\" rx=\"18\" ry=\"6.500\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3\"/><ellipse cx=\"29\" cy=\"40\" rx=\"9\" ry=\"3\" fill=\"#fff\"/>'), bg: '#eaf6f6', fg: '#0b2530', ac: '#0f6a72'"], ["'Lemon scooter'", "'Puddle scooter'"],
    ['No payments yet. Side missions, races, chess, mog battles and new places all pay.', 'No payments yet. Winning at chess or a mog battle and finding new places all pay.']],
  'src/game/pets.ts': [['husky puppy', 'trail dog'], ['orange cat', 'tabby cat'], ["what: 'corgi'", "what: 'beagle'"], ['Mostly loaf. Some dog.', 'Mostly nose. Some dog.']],
  'src/ui/social.ts': [['Looking for campuses…', 'Looking for servers…']],
};
/** The file with our words in it. */
export function reword(file: string, code: string): string {
  for (const [was, now] of REWORDS[file] ?? []) { if (!code.includes(was)) throw new Error(`${file} no longer says "${was}". Update src/pa/reword.ts.`); code = code.replaceAll(was, now); }
  return code;
}
/** The Vite plugin. */
export const rewordPlugin = { name: 'reword', enforce: 'pre' as const, transform(code: string, id: string) { const f = id.split('?')[0].replace(/\\/g, '/').match(/\/(src\/[^?]*\.ts)$/)?.[1]; return f && REWORDS[f] ? { code: reword(f, code), map: null } : null; } };
