import { findKeywords } from './finder';
import { ROOM } from './samples';

export { visibleText } from './finder';

/** The plugin's own search for the main words of a note: one row for each word, as it would write them into the note. */
export function find(text: string, title = '', limit = ROOM, wholeWords = false): string[] {
  return findKeywords(text, { title, taken: [], limit, wholeWords, caseSensitive: false }).map((k) => k.aliases.join(' | '));
}
