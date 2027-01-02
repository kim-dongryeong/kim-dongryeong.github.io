export type Family = 'house' | 'techno' | 'psy' | 'hiphop' | 'dubstep' | 'dnb' | 'ambient' | 'more';
export const FAMILIES: Family[] = ['house', 'techno', 'psy', 'hiphop', 'dubstep', 'dnb', 'ambient', 'more'];

export interface Preset {
  id: string; family: Family;
  /** the genre, in Korean and English: what people search for */
  name: string; en: string;
  /** the song's own title; the genre name stands in while it is missing */
  title?: string; titleEn?: string;
  desc: string; tempo: number; code: string;
}

/** ingredients "roll a new song" picks from */
export interface Recipe {
  tempo: [number, number]; scales: string[]; swing: number[]; vinyl?: number[];
  kick: string[]; snare?: string[]; clap?: string[]; hat: string[];
  prog: Record<'minor' | 'major', string[]>; hits: (string | null)[]; every: number[];
  pluck: ('melody' | string)[]; air: number[]; set: string[];
  ride?: string[]; perc?: string[];
  /** settings picked at random, one line of each group */
  pick?: string[][];
  /** bass rhythm: where the root note (1) and its fifth (5) fall; moved to each chord. Empty = no bass */
  bass?: string[];
  /** diminished and augmented chords are wanted here */
  uneasy?: boolean;
}
