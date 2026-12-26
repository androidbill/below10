/** Keeps rude words out of player names. */

// Caught anywhere in a name. "+" lets a letter be repeated.
const ANYWHERE = [
  'f+u+c+k', 'f+u+k+', 'f+c+k', 'c+u+n+t', 'b+i+t+c+h', 'n+i+g+g+', 'f+a+g+o+t', 'w+h+o+r+e', 'a+s+h+o+l+e',
  'd+i+l+d+o', 'p+e+n+i+s', 'v+a+g+i+n+a', 'b+l+o+w+j+o+b', 'w+a+n+k', 'p+u+s+y', 'p+o+r+n',
];
// Only at the start of a word, so names like Harshit are left alone.
const STARTS = ['s+h+i+t', 'b+a+s+t+a+r+d', 's+l+u+t', 't+w+a+t', 'j+i+z', 'r+e+t+a+r+d'];
// Only as a whole word: these sit inside plenty of ordinary names (Cassie, Dickson, Hancock).
const WHOLE = ['a+s+', 'a+r+s+e+', 'd+i+c+k+', 'c+o+c+k+', 'c+u+m+', 't+i+t+s*', 'f+a+g+', 'p+i+s+', 'p+r+i+c+k+', 's+e+x+'];

const RULES = [
  new RegExp(ANYWHERE.join('|')),
  new RegExp(`\\b(${STARTS.join('|')})`),
  new RegExp(`\\b(${WHOLE.join('|')})\\b`),
];

const SWAPS: Record<string, string> = { '0': 'o', '1': 'i', '!': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't' };

export function isRude(name: string): boolean {
  const words = name.toLowerCase().replace(/[013457!@$]/g, (c) => SWAPS[c]).split(/[^a-z]+/).filter(Boolean);
  // "f u c k" and "f.u.c.k" are read as one word.
  const joined: string[] = [];
  let spelling = false;
  for (const word of words) {
    if (word.length === 1 && spelling) joined[joined.length - 1] += word;
    else joined.push(word);
    spelling = word.length === 1;
  }
  const text = joined.join(' ');
  return RULES.some((rule) => rule.test(text));
}

export const RUDE_NAME = 'Please choose a different name.';
