// Copied from obsidian-note-signals 0.3.0, src/palettes.ts, so this page finds and colors words exactly like the plugin. Do not edit here.
export interface Palette {
	id: string;
	name: string;
	/** Backgrounds for the light and the dark theme, one for each of the eight colors. */
	light: readonly string[];
	dark: readonly string[];
	/** Text on those backgrounds, for a palette on which the text of the theme cannot be read. */
	text?: readonly string[];
}

/** The first palette is the default. `npm run palettes` writes these colors to styles.css. */
export const PALETTES: readonly Palette[] = [
	{
		id: "dawn",
		name: "Dawn",
		light: ["#c2e0ff", "#caf2d3", "#fde4a2", "#fbcac7", "#dfcff4", "#b6e9ec", "#f7caa6", "#e6e2dc"],
		dark: ["#1f4470", "#25573d", "#6b5212", "#6e2e44", "#593f7a", "#134f57", "#6f3b18", "#403d39"],
	},
	{
		id: "neon",
		name: "Neon",
		light: ["#fef75e", "#ffafd1", "#94f9a4", "#8be5ff", "#ffc484", "#d6b8f9", "#ffb5a9", "#c1c9ec"],
		dark: ["#6c5500", "#762148", "#145d36", "#084c6b", "#753b07", "#4d2775", "#772120", "#2f3d70"],
	},
	{
		// Full-strength colors with black and white text in turn, after the browser extension Multi Highlight; some are darker, for readable white text.
		id: "vivid",
		name: "Vivid",
		light: ["#ffc600", "#9d38fa", "#fff532", "#1d70ea", "#b4ff00", "#5e41ff", "#75d6e2", "#de2a50"],
		dark: ["#ffc600", "#9d38fa", "#fff532", "#1d70ea", "#b4ff00", "#5e41ff", "#75d6e2", "#de2a50"],
		text: ["#000000", "#ffffff", "#000000", "#ffffff", "#000000", "#ffffff", "#000000", "#ffffff"],
	},
	{
		id: "folio",
		name: "Folio",
		light: ["#f0e0b6", "#c0d4e5", "#ebc1b8", "#c9e1c8", "#d2c2d9", "#cee3e5", "#e4c6a0", "#d8d5d1"],
		dark: ["#5c4f2a", "#2d3f52", "#61322f", "#394d3e", "#443449", "#304d51", "#6a4a33", "#413f3c"],
	},
	{
		id: "terra",
		name: "Terra",
		light: ["#fbda97", "#f3b59d", "#d0dfb1", "#e8c5cc", "#f2e4d2", "#afd3c2", "#dcba94", "#c2d7df"],
		dark: ["#67491a", "#612d1d", "#424d2d", "#4f2e37", "#40382e", "#25443a", "#5b4939", "#344750"],
	},
	{
		id: "fjord",
		name: "Fjord",
		light: ["#b5e8f5", "#afc6f4", "#cbf6e9", "#d7caee", "#9acfd5", "#e0e9f4", "#a3dbb9", "#c7cedb"],
		dark: ["#1c4d5d", "#253460", "#2c5b51", "#46355a", "#094442", "#333c52", "#284739", "#525a68"],
	},
	{
		id: "beacon",
		name: "Beacon",
		light: ["#ffeea2", "#93c2f7", "#ffcca1", "#ceecfb", "#efac8d", "#d3cdf5", "#f8f1cf", "#b7becb"],
		dark: ["#675516", "#183060", "#603417", "#295672", "#4a241a", "#4a3c6c", "#3d392d", "#4d5057"],
	},
];
