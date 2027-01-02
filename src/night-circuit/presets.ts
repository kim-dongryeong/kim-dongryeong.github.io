import { FAMILIES, type Family, type Preset } from './songs/types';
import { SONGS as house } from './songs/house';
import { SONGS as techno } from './songs/techno';
import { SONGS as psy } from './songs/psy';
import { SONGS as hiphop } from './songs/hiphop';
import { SONGS as dubstep } from './songs/dubstep';
import { SONGS as dnb } from './songs/dnb';
import { SONGS as ambient } from './songs/ambient';
import { SONGS as more } from './songs/more';

export { FAMILIES, type Family, type Preset };

const enHead = (p: Preset) => `// ${p.en}${p.titleEn ? `: ${p.titleEn}` : ''}`;
/** the code of a song, with its title in the chosen language */
export const presetCode = (p: Preset, en: boolean) => (en && p.en ? p.code.replace(/^\/\/.*/, () => enHead(p)) : p.code);
/** every first line this song has been given: Korean, English, and English before songs had titles of their own */
export const headsOf = (p: Preset): string[] => [p.code.split('\n', 1)[0], enHead(p), `// ${p.en}`];

export const BY_FAMILY: Record<Family, Preset[]> = { house, techno, psy, hiphop, dubstep, dnb, ambient, more };
export const PRESETS: Preset[] = FAMILIES.flatMap((f) => BY_FAMILY[f]);
export const presetById = (id: string): Preset => PRESETS.find((p) => p.id === id)!;
/** the listed song a first line belongs to */
export const songAt = (line: string): Preset | undefined => PRESETS.find((p) => headsOf(p).includes(line.trim()));
