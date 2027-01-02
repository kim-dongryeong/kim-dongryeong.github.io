import { SignalMatcher, groupsFromFrontmatter, type SignalMatch } from './engine';

export interface Part { text: string; color?: number; row?: number }

/** Cuts a text into plain and highlighted parts, with the plugin's own matching rules. Used at build time and in the browser. */
export function finder(rows: string[], wholeWords = false): (text: string) => SignalMatch[] {
  const matcher = SignalMatcher.create(groupsFromFrontmatter({ note_signals: rows }), { caseSensitive: false, wholeWords });
  return (text) => matcher?.find(text) ?? [];
}

export function cut(text: string, matches: SignalMatch[]): Part[] {
  const parts: Part[] = [];
  let at = 0;
  for (const m of matches) {
    if (m.from > at) parts.push({ text: text.slice(at, m.from) });
    parts.push({ text: text.slice(m.from, m.to), color: m.color, row: m.row });
    at = m.to;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

const LETTER = /[\p{L}\p{N}_]/u;
/** Korean, Japanese and Chinese attach particles to a word, or use no spaces. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const isLetter = (c: string | undefined) => c !== undefined && LETTER.test(c) && !UNSPACED.test(c);
/** Where a match ends when it is a whole word or its plural, and null when it is a part of a longer word. */
function wordEnd(text: string, { from, to }: SignalMatch): number | null {
  if (isLetter(text[from]) && isLetter(text[from - 1])) return null;
  if (!isLetter(text[to - 1]) || !isLetter(text[to])) return to;
  const plural = to - from > 2 ? /^e?s/i.exec(text.slice(to, to + 2))?.[0] : undefined;
  return plural && !isLetter(text[to + plural.length]) ? to + plural.length : null;
}
/**
 * The matching of the Chrome extension: "code" is not found in "codesandbox" when the text has "code" too. A word that is
 * nowhere a word of its own, such as "min" in a text about minutes, is found inside others.
 */
export function smartFinder(rows: string[], all: string): (text: string) => SignalMatch[] {
  const find = finder(rows);
  const key = (text: string, m: SignalMatch) => `${m.row} ${text.slice(m.from, m.to).toLowerCase()}`;
  const whole = new Set(find(all).filter((m) => wordEnd(all, m) !== null).map((m) => key(all, m)));
  return (text) => find(text).flatMap((m) => {
    const to = wordEnd(text, m) ?? (whole.has(key(text, m)) ? null : m.to);
    return to === null ? [] : [{ ...m, to }];
  });
}
