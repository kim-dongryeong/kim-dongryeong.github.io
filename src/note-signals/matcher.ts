// Copied from obsidian-note-signals 0.3.0, src/matcher.ts, so this page finds and colors words exactly like the plugin. Do not edit here.
import type { SignalGroup } from "./config";

export interface MatchOptions {
	caseSensitive: boolean;
	wholeWords: boolean;
}

export interface SignalMatch {
	from: number;
	to: number;
	color: number;
	/** Row of the property the matched alias is on, from 0. */
	row: number;
}

interface Slot {
	color: number;
	row: number;
}

interface Term {
	source: string;
	slot: Slot;
	length: number;
}

const WORD = "[\\p{L}\\p{M}\\p{N}_]";
/** Scripts written without spaces between words, or, like Korean, with particles attached to words. */
const UNSPACED = "[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Hangul}\\p{Script=Thai}\\p{Script=Lao}\\p{Script=Khmer}\\p{Script=Myanmar}]";
const WORD_CHARACTER = new RegExp(`^(?!${UNSPACED})${WORD}$`, "u");
/** A lookahead, because lookbehind is unavailable on older iOS versions. */
const NOT_FOLLOWED_BY_WORD = `(?!(?!${UNSPACED})${WORD})`;
/** Whitespace inside an alias matches any run of spaces or tabs, but never a line break. */
const INLINE_SPACE = "[^\\S\\n]+";
const MAX_CACHED_VARIANTS = 5000;

function escapeRegex(text: string): string {
	return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function firstCharacter(text: string): string {
	const codePoint = text.codePointAt(0);
	return codePoint === undefined ? "" : String.fromCodePoint(codePoint);
}

function lastCharacter(text: string): string {
	return Array.from(text).pop() ?? "";
}

function characterBefore(text: string, index: number): string {
	if (index <= 0) return "";
	const low = text.charCodeAt(index - 1);
	if (index >= 2 && low >= 0xdc00 && low <= 0xdfff) {
		const high = text.charCodeAt(index - 2);
		if (high >= 0xd800 && high <= 0xdbff) return text.slice(index - 2, index);
	}
	return text.charAt(index - 1);
}

function isWordCharacter(character: string): boolean {
	return character !== "" && WORD_CHARACTER.test(character);
}

/** Finds every alias of every group in a piece of text and reports its row and color. */
export class SignalMatcher {
	private readonly slots: Map<string, Slot>;
	private readonly flags: string;
	private readonly pattern: RegExp;
	private readonly terms: Term[];
	private readonly wholeWords: boolean;
	private readonly caseSensitive: boolean;
	/** Length of the longest alias, in characters. */
	readonly longest: number;

	private constructor(terms: Term[], slots: Map<string, Slot>, options: MatchOptions) {
		this.terms = terms;
		this.slots = slots;
		this.caseSensitive = options.caseSensitive;
		this.wholeWords = options.wholeWords;
		this.longest = terms[0]?.length ?? 0;
		this.flags = options.caseSensitive ? "u" : "iu";
		this.pattern = new RegExp(terms.map((term) => term.source).join("|"), `g${this.flags}`);
	}

	/** Returns null when there is nothing to match. */
	static create(groups: SignalGroup[], options: MatchOptions): SignalMatcher | null {
		const slots = new Map<string, Slot>();
		const terms: Term[] = [];
		// A word the note lists itself keeps its own color, even when a shared list has it too.
		for (const group of [...groups.filter(({ shared }) => shared === null), ...groups.filter(({ shared }) => shared !== null)]) {
			const slot = { color: group.color, row: group.row };
			for (const alias of group.aliases) {
				const words = alias.split(/\s+/u).filter(Boolean);
				if (!words.length) continue;
				const key = SignalMatcher.fold(words.join(" "), options.caseSensitive);
				if (slots.has(key)) continue;
				slots.set(key, slot);
				let source = words.map(escapeRegex).join(INLINE_SPACE);
				if (options.wholeWords && isWordCharacter(lastCharacter(alias))) source += NOT_FOLLOWED_BY_WORD;
				terms.push({ source, slot, length: words.join(" ").length });
			}
		}
		if (!terms.length) return null;
		// Longest first, so a long alias wins over a shorter alias that starts the same way.
		terms.sort((left, right) => right.length - left.length);
		return new SignalMatcher(terms, slots, options);
	}

	private static fold(text: string, caseSensitive: boolean): string {
		const spaced = text.replace(/\s+/gu, " ");
		// Not toLocaleLowerCase: a Turkish locale would lowercase "I" to a dotless "ı".
		return caseSensitive ? spaced : spaced.toLowerCase();
	}

	find(text: string): SignalMatch[] {
		const matches: SignalMatch[] = [];
		const pattern = this.pattern;
		pattern.lastIndex = 0;
		for (let match = pattern.exec(text); match !== null; match = pattern.exec(text)) {
			const value = match[0];
			const from = match.index;
			if (!value) {
				pattern.lastIndex = from + 1;
				continue;
			}
			if (this.wholeWords && isWordCharacter(firstCharacter(value)) && isWordCharacter(characterBefore(text, from))) {
				// Every alias that could match here starts with the same character, so none can match.
				pattern.lastIndex = from + firstCharacter(value).length;
				continue;
			}
			const slot = this.slotOf(value);
			if (slot) matches.push({ from, to: from + value.length, color: slot.color, row: slot.row });
		}
		return matches;
	}

	private slotOf(value: string): Slot | undefined {
		const key = SignalMatcher.fold(value, this.caseSensitive);
		const known = this.slots.get(key);
		if (known !== undefined) return known;
		// The regular expression folds case by Unicode rules that differ from toLowerCase
		// for a few characters (for example "ſ" matches "s"), so ask each alias directly.
		for (const term of this.terms) {
			if (new RegExp(`^(?:${term.source})$`, this.flags).test(value)) {
				if (this.slots.size < MAX_CACHED_VARIANTS) this.slots.set(key, term.slot);
				return term.slot;
			}
		}
		return undefined;
	}
}
