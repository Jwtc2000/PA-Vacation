import { OURS } from './brands';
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
    // the original's jokes, which its players would know
    ['It’s too early for pronouns. Or nouns.', 'I’ve had one coffee. Ask me again after two.'], ['`I’m in ${n.major}. It’s going… it’s going.`', '`${n.major}, mostly. It pays for the boat. The boat costs more.`'],
    ['This is a dry rain.', 'You brought an umbrella? You must be visiting.'], ['It’s not raining. I’m scared.', 'You can see Canada today. That means rain tomorrow.'],
    ['My roommate labels air.', 'My neighbor’s deer ate my tulips. He says they aren’t his deer.'], ['I love it here. Don’t tell anyone. I have a brand.', 'People ask what we do here all winter. We talk about summer.'],
    ['A man in a cape landed on my lunch. He apologized. It was a whole thing.', 'I drove up to the Ridge for the view. It was inside a cloud. So was I.'],
    ['That’s the nicest thing anyone’s said to me outside.', 'Well, that beats the forecast. Thank you.'], ['…Are you selling something?', 'You want to borrow my truck, don’t you.'],
    ['There’s a hill. There’s always a hill.', 'If your feet get wet, you’ve gone too far.'], ["'Compliment them'", "'Say something nice'"],
  ],
  // what townspeople say they are "in"
  'src/npc/crowd.ts': [["'Informatics', 'Biology', 'Oceanography', 'Business', 'Mechanical Engineering', 'Drama', 'Psychology', 'Computer Science', 'Linguistics', 'Nursing', 'Urban Design', 'History', 'Undeclared', 'Forestry', 'Physics'", "'Boat repair', 'Fish biology', 'Trail work', 'Small business', 'Truck driving', 'Community theater', 'Real estate', 'Computer repair', 'Coffee', 'Nursing', 'Carpentry', 'Local history', 'Between jobs', 'Forestry', 'Commercial fishing'"]],
  'src/chess/chess.ts': [['Chess on the Quad', 'Chess outdoors']],
  // the shared scooters are the Puddle company's here: blue-green, not yellow. The cars in the shop app and at the lot are our own models, so they have names of our own
  'src/game/econ.data.ts': [['Follows you and steals fries', 'Follows you and finds shiny things'], ['Lemon', 'Puddle'], ['Spark trail', 'Spray trail'], ['Sparks off the back wheel', 'Salt spray off the back wheel'], ['Rainbow trail', 'Northern lights trail'], ['Six stripes behind your scooter', 'An aurora that follows your scooter'], ['Rubber duck horn', 'Squeaky toy horn'], ['scooter quacks', 'scooter squeaks'], ['Hondo Civet hatchback (used)', 'Drizzle hatchback (used)'], ['Subaroo Outbeck', 'Spit Runner wagon'], ['Teslo Modal 3', 'Fuca Grande land yacht']],
  'src/game/gear.ts': [["LEMON_PAINT = '#f5d90a'", "LEMON_PAINT = '#1fa3ad'"]],
  'src/npc/mass.ts': [["LEMON = new THREE.Color('#f5d90a')", "LEMON = new THREE.Color('#1fa3ad')"]],
  'src/vehicles/vehicles.ts': [["LEMON = new THREE.Color('#f5d90a')", "LEMON = new THREE.Color('#1fa3ad')"], ['Ride the Lemon scooter', 'Ride the Puddle scooter']],
  'src/ui/phone.ts': [["n: 'Lemon', i: I('#f2d31b', '<ellipse cx=\"29\" cy=\"29\" rx=\"17\" ry=\"12\" transform=\"rotate(-28 29 29)\" fill=\"#fff59a\" stroke=\"#1b1133\" stroke-width=\"3.5\"/>'), bg: '#fffde9', fg: '#26220a', ac: '#6b5d00'",
    "n: 'Puddle', i: I('#1fa3ad', '<path d=\"M29 10c5 7 7 10 7 13.500a7 7 0 0 1-14 0C22 20 24 17 29 10z\" fill=\"#fff\"/><ellipse cx=\"29\" cy=\"40\" rx=\"18\" ry=\"6.500\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3\"/><ellipse cx=\"29\" cy=\"40\" rx=\"9\" ry=\"3\" fill=\"#fff\"/>'), bg: '#eaf6f6', fg: '#0b2530', ac: '#0f6a72'"],
    // the ride app: a name, colour and picture of our own instead of a hyphen away from a real company's black tile
    [`n: 'U-BER', i: I('#000', '<text x="29" y="37" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="800" font-size="19">UB</text>'), bg: '#fff', fg: '#000', ac: '#000'`,
      `n: '${OURS.cab}', i: I('#f2b51d', '<path d="M9 37v-8l6-2 5-9h18l5 9 6 2v8z" fill="#0b2530"/><rect x="24" y="12" width="10" height="6" rx="1.500" fill="#0b2530"/><path d="M22 21h6v6h-9zM31 21h5l3 6h-8z" fill="#fff"/><circle cx="18" cy="38" r="5" fill="#fff"/><circle cx="40" cy="38" r="5" fill="#fff"/>'), bg: '#fdf8ea', fg: '#0b2530', ac: '#7a5200'`],
    ["'Lemon scooter'", "'Puddle scooter'"],
    ['No payments yet. Side missions, races, chess, mog battles and new places all pay.', 'No payments yet. Winning at chess and finding new places both pay.']],
  'src/game/pets.ts': [["n: 'Biscuit'", "n: 'Spruce'"], ["n: 'Mittens'", "n: 'Fogbank'"], ["n: 'Waffles'", "n: 'Chowder'"], ["n: 'Poe'", "n: 'Barnacle'"], ['steal some fries', 'find something shiny'], ['Sits on your shoulder. Steals fries.', 'Sits on your shoulder. Likes shiny things.'],
    ['Poe lands on your shoulder. He has plans for your fries. Everyone’s fries.', 'Barnacle lands on your shoulder and looks through your pockets.'], ['Good boy. Has never had a bad thought.', 'Has been up every trail once. Wants to go again.'], ['Will love you on her own schedule.', 'Comes in with the fog, leaves with your chair.'],
    ['husky puppy', 'trail dog'], ['orange cat', 'tabby cat'], ["what: 'corgi'", "what: 'beagle'"], ['Mostly loaf. Some dog.', 'Follows the nose. The nose follows lunch.']],
  'src/ui/menu.ts': [[' Siddarth is an original character made for this game.', '']],
  'src/ui/social.ts': [['Looking for campuses…', 'Looking for servers…']],
};
/** The file with our words in it. */
export function reword(file: string, code: string): string {
  for (const [was, now] of REWORDS[file] ?? []) { if (!code.includes(was)) throw new Error(`${file} no longer says "${was}". Update src/pa/reword.ts.`); code = code.replaceAll(was, now); }
  return code;
}
/** The Vite plugin. */
export const rewordPlugin = { name: 'reword', enforce: 'pre' as const, transform(code: string, id: string) { const f = id.split('?')[0].replace(/\\/g, '/').match(/\/(src\/[^?]*\.ts)$/)?.[1]; return f && REWORDS[f] ? { code: reword(f, code), map: null } : null; } };
