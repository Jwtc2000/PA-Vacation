/** Dresses the game as Strait Up: Port Angeles everywhere but the campus: colours, headings, phone and maps. Imported once, by main.ts, before any of the interface is drawn. */
import '@fontsource-variable/national-park/wght.css';
import './theme.css';
import './screens.css';
import { TRACKS } from '../audio/sound';
import { APPS, FEED } from '../ui/phone';
import { FEED_PA, OURS as NAMES } from './brands';
import { EASY, SONGS } from './music';
import { OURS, swap } from './tint';

if (OURS) {
  document.documentElement.classList.add('pav');
  for (const a of Object.values(APPS)) for (const k of ['i', 'bg', 'fg', 'ac'] as const) a[k] = swap(a[k]);
  APPS.howl.n = NAMES.music; for (const t of TRACKS) t.g = EASY; TRACKS.unshift(...SONGS); FEED.splice(0, FEED.length, ...FEED_PA);
  void document.fonts?.load('800 20px "National Park Variable"').catch(() => { }); // canvases don't wait for a font
}
