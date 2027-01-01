export interface SignalGroup { aliases: string[]; color: number; row: number; shared: string | null }
export function groupsFromFrontmatter(frontmatter: Record<string, unknown>): SignalGroup[];
export interface SignalMatch { from: number; to: number; color: number; row: number }
export class SignalMatcher {
  static create(groups: SignalGroup[], options: { caseSensitive: boolean; wholeWords: boolean }): SignalMatcher | null;
  find(text: string): SignalMatch[];
}
export const PALETTES: readonly { id: string; name: string; light: readonly string[]; dark: readonly string[]; text?: readonly string[] }[];
export const VIVID: string;
export const READABLE: string;
export function shades(theme: 'light' | 'dark', strong: string): { ink: string; band: string };
