// Copied from obsidian-note-signals 0.3.0, src/config.ts, so this page finds and colors words exactly like the plugin. Do not edit here.
export const CANONICAL_PROPERTY = "note_signals";
export const LEGACY_PROPERTY = "keyword_highlights";
export const PALETTE_SIZE = 8;

export interface SignalGroup {
	/** Palette slot, from 0 to PALETTE_SIZE - 1. */
	color: number;
	/** Position among all rows, counting those of shared lists, from 0. */
	row: number;
	aliases: string[];
	/** The shared list the row comes from, or null for a row of the note itself. */
	shared: string | null;
	/** Position of the row in the property it is written in. */
	at: number;
}

/** A note whose signals another note uses. */
export interface SharedList {
	path: string;
	frontmatter: Frontmatter;
}

export type Frontmatter = Record<string, unknown> | null | undefined;

export function hasOwn(value: object, key: string): boolean {
	return Object.prototype.hasOwnProperty.call(value, key);
}

/** YAML turns an unquoted row such as `- 2024` into a number, so numbers count as text. */
function rowText(row: unknown): string | null {
	if (typeof row === "string") return row;
	if (typeof row === "number" && Number.isFinite(row)) return String(row);
	return null;
}

const LINK = /^\s*\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]\s*$/;

function onlyItem(value: unknown): unknown {
	return Array.isArray(value) && value.length === 1 ? (value as unknown[])[0] : undefined;
}

/** Without quotes, YAML reads `[[Note]]` as a list in a list; this gives back the text of the link. */
function unquotedLink(value: unknown): string | null {
	const inner = onlyItem(onlyItem(value));
	return typeof inner === "string" && LINK.test(`[[${inner}]]`) ? `[[${inner}]]` : null;
}

/** The rows of a property value, or null when the value is something this plugin did not write. */
export function toRows(value: unknown): unknown[] | null {
	if (value === null || value === undefined || value === "") return [];
	const link = unquotedLink(value);
	if (link !== null) return [link];
	if (Array.isArray(value)) return (value as unknown[]).map((row) => unquotedLink(row) ?? row);
	return rowText(value) === null ? null : [value];
}

/** The note a row links to, when the row is a link and nothing else. */
export function linkOf(row: unknown): string | null {
	return typeof row === "string" ? LINK.exec(row)?.[1]?.trim() ?? null : null;
}

/** The words of a row that is not a link. */
export function aliasesOf(row: unknown): string[] {
	const aliases: string[] = [];
	if (linkOf(row) !== null) return aliases;
	for (const part of rowText(row)?.split("|") ?? []) {
		const alias = part.trim();
		if (alias && !aliases.includes(alias)) aliases.push(alias);
	}
	return aliases;
}

/** The canonical value wins even if it is empty or malformed. */
export function rowsOf(frontmatter: Frontmatter): unknown[] {
	if (!frontmatter) return [];
	const value = hasOwn(frontmatter, CANONICAL_PROPERTY) ? frontmatter[CANONICAL_PROPERTY] : frontmatter[LEGACY_PROPERTY];
	return toRows(value) ?? [];
}

/**
 * Each row is one color group; aliases on a row are separated with `|`. A row that is only a
 * link to another note stands for the rows of that note, so several notes can share one list.
 * A row keeps the color of its position even when other rows are unusable, so emptying one row
 * never recolors the rows after it.
 * `open` finds the note a link leads to; `from` is the list the link is written in, or null for the note itself.
 */
export function groupsFromFrontmatter(frontmatter: Frontmatter, open: (link: string, from: string | null) => SharedList | null = () => null): SignalGroup[] {
	const groups: SignalGroup[] = [];
	const opened = new Set<string>();
	let position = 0;
	const collect = (rows: unknown[], shared: string | null) => rows.forEach((row, at) => {
		const link = linkOf(row);
		if (link !== null) {
			const list = open(link, shared);
			// A list that is used twice, or that leads back to itself, counts once.
			if (!list || opened.has(list.path)) return;
			opened.add(list.path);
			collect(rowsOf(list.frontmatter), list.path);
			return;
		}
		const aliases = aliasesOf(row);
		if (aliases.length) groups.push({ color: position % PALETTE_SIZE, row: position, aliases, shared, at });
		position++;
	});
	collect(rowsOf(frontmatter), null);
	return groups;
}
