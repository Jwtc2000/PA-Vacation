/** What plays on the phone's music app outside the campus: porch and pier music first, then bands by kind. The two songs the original game came with are not in it. `g` is the button a song is under. docs/pa/IDENTITY.md says what belongs here.
 *  To add one: put it in tools/pa/make_music.py, list it here, and record its author and license. */
export const EASY = 'Easygoing';
export const SONGS = [
  { g: EASY, n: 'Cattails', a: 'Kevin MacLeod', f: 'pa/cattails.mp3' },
  { g: EASY, n: 'Clear Air', a: 'Kevin MacLeod', f: 'pa/clear_air.mp3' },
  { g: EASY, n: 'Surf Shimmy', a: 'Kevin MacLeod', f: 'pa/surf_shimmy.mp3' },
  { g: EASY, n: 'Porch Blues', a: 'Kevin MacLeod', f: 'pa/porch_blues.mp3' },
  { g: EASY, n: 'Dreamy Flashback', a: 'Kevin MacLeod', f: 'pa/dreamy_flashback.mp3' },
  { g: 'Punk', n: 'One Eyed Ghost', a: 'The Crypts!', f: 'pa/one_eyed_ghost.mp3' },
  { g: 'Punk', n: 'Salish Sea (electric)', a: 'Legally Blind', f: 'pa/salish_sea.mp3' },
  { g: 'Punk', n: 'Killer Rabbit', a: 'The Zombie Dandies', f: 'pa/killer_rabbit.mp3' },
  { g: 'Punk', n: 'Marie Curie', a: 'The Crypts!', f: 'pa/marie_curie.mp3' },
  { g: 'Punk', n: 'Cibo Non Bombe', a: 'Deiezione HC', f: 'pa/cibo_non_bombe.mp3' },
  { g: 'Pop-punk & emo', n: 'Love Dream', a: 'The Zombie Dandies', f: 'pa/love_dream.mp3' },
  { g: 'Pop-punk & emo', n: 'Fascination', a: 'The Zombie Dandies', f: 'pa/fascination.mp3' },
  { g: 'Pop-punk & emo', n: 'Thanks For The Memories', a: 'Deemed Unsuitable', f: 'pa/thanks_for_the_memories.mp3' },
  { g: 'Pop-punk & emo', n: 'Think Mcfly', a: 'Sans Nom', f: 'pa/think_mcfly.mp3' },
  { g: 'Pop-punk & emo', n: 'With These Flames', a: 'The One They Fear', f: 'pa/with_these_flames.mp3' },
  { g: 'Pop-punk & emo', n: 'The Dawn', a: 'The One They Fear', f: 'pa/the_dawn.mp3' },
  { g: 'Rock', n: 'Run Away', a: 'The New Valleys', f: 'pa/run_away.mp3' },
  { g: 'Rock', n: 'Stars Collide', a: 'Josh Woodward', f: 'pa/stars_collide.mp3' },
  { g: 'Rock', n: 'Carry On', a: 'The New Valleys', f: 'pa/carry_on.mp3' },
  { g: 'Hip-hop', n: 'Be Yourself', a: 'Kaos Steve', f: 'pa/be_yourself.mp3' },
  { g: 'Hip-hop', n: 'Dancing With Lightning', a: 'Kellee Maize', f: 'pa/dancing_with_lightning.mp3' },
];
