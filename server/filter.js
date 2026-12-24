// What chat may carry between strangers. Slurs are always starred out (validate.js). This hides ways to be reached outside the game, stars out swearing for those who ask,
// drops the same line said over and over, and notices when somebody says they are a child.
import { RegExpMatcher, TextCensor, asteriskCensorStrategy, englishDataset, englishRecommendedTransformers } from 'obscenity';

const swears = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers }), censor = new TextCensor().setStrategy(asteriskCensorStrategy());
const HIDE = [
  /\b[\w.+-]+\s?(?:@|\(at\)|\[at\])\s?[\w-]+(?:\s?(?:\.|\(dot\)|\[dot\])\s?[a-z]{2,})+/gi, // mail addresses
  /\b(?:https?:\/\/|www\.)\S+/gi, /\b[a-z0-9-]{2,}\.(?:com|net|org|gg|io|tv|me|co|xyz|link|site|online|info|ru|ly|be)\b(?:\/\S*)?/gi, // links
  /(?:\+?\d[\s().-]{0,2}){9,14}\d/g, // telephone numbers
];
/** Hides links, mail addresses and telephone numbers. */
export const contacts = t => HIDE.reduce((s, r) => s.replace(r, '[hidden]'), t);
/** Swearing in stars. */
export const mild = t => censor.applyTo(t, swears.getAllMatches(t));

/** The age somebody gives for themselves, when it is under 18. Numbers that count something else ("I'm 5 minutes away", "I'm 10 feet up") are left alone. */
const AGE = /\b(?:i\s?a?['’]?m|im|i\s+am)\s+(?:only\s+|just\s+|like\s+|actually\s+|a\s+)*(\d{1,2})(?:\s*(?:yrs?|years?|y)[\s/-]*(?:old|o)\b|\s*yo\b|(?=\s*(?:$|[.,!?;)]|and\b|but\b|so\b|lol\b|btw\b)))/i, SCHOOL = /\b(?:i\s?a?['’]?m|im|i\s+am)\s+in\s+(?:the\s+)?(?:([1-9]|1[0-2])(?:st|nd|rd|th)\s+grade|(?:elementary|middle)\s+school|kindergarten)/i;
export function young(t) { const m = AGE.exec(t); if (m) { const n = +m[1]; return n >= 4 && n < 18; } return SCHOOL.test(t); }

/** Remembers a player's last lines: true when this one has been said three times in half a minute. */
export function again(said, t, now) { const k = t.toLowerCase(); return said.filter(q => now - q.at < 30000 && q.t.toLowerCase() === k).length >= 3; }
