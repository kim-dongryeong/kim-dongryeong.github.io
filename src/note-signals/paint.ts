import { groupsFromFrontmatter } from './config';
import { SignalMatcher, type SignalMatch } from './matcher';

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
