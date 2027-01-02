export interface DemoFile {
  id: string;
  name: string;
  kind: 'video' | 'image' | 'pdf';
  picture: string;
  megabytes: number;
  sizeLabel: string;
  driveId: string;
}

// Sizes are examples. The class of each kind sets how heavy its size is drawn.
export const FILES: DemoFile[] = [
  { id: 'boat', name: 'boat-ride.mp4', kind: 'video', picture: 'boat.webp', megabytes: 386, sizeLabel: '386 MB', driveId: '1mR7yQzKpW2vT9cXe' },
  { id: 'sunset', name: 'last-evening.jpg', kind: 'image', picture: 'sunset.webp', megabytes: 8.4, sizeLabel: '8.4 MB', driveId: '1bF4nLs8HdJ0uGa3o' },
  { id: 'map', name: 'trail-map.pdf', kind: 'pdf', picture: 'map.webp', megabytes: 2.1, sizeLabel: '2.1 MB', driveId: '1wC6tVx5RkE9iPq2z' },
];

export const NOTE_TEXT = 'Two nights at Mirror Lake with Ada and Tom. The water was so still that we took the boat out before breakfast.';

/** The Markdown file as the plugin leaves it. */
export function noteSource(ids: string[]): string {
  const blocks = ids.map((id) => `\`\`\`drive-attachments-preview\n${FILES.find((f) => f.id === id)!.driveId}\nwidth: 480\n\`\`\``);
  return [NOTE_TEXT, ...blocks].join('\n\n') + '\n';
}

export const SORTS = [
  { id: 'folder', label: 'The note’s folder' },
  { id: 'status', label: 'A property, like status' },
  { id: 'type', label: 'File type' },
];

export const VERBS = [
  { id: 'search', word: 'Search', line: 'Type part of a name. Pick a result and it shows in the note.' },
  { id: 'preview', word: 'Preview', line: 'Photos, videos and PDFs open right in the note. Scroll this PDF.' },
  { id: 'resize', word: 'Resize', line: 'Drag the corner. The note remembers the size.' },
  { id: 'rename', word: 'Rename', line: 'Give a file a better name. The note still shows it.' },
  { id: 'move', word: 'Move', line: 'Put a file in another folder. The note still finds it.' },
  { id: 'copy', word: 'Copy', line: 'Make a second one in any folder. The first stays where it is.' },
  { id: 'delete', word: 'Delete', line: 'It goes to the trash in your Drive, so you can take it back.' },
] as const;

/** MD5 of the two sample photos on this page. */
export const HASHES: Record<string, string> = {
  sunset: '5c7e1774db03b5dbb4a24b2d9ad3e12a',
  forest: '6958f1adf2ab7b21099bb82fc3b56f64',
};

export const SAME_FILES = [
  { name: 'IMG_4821.jpg', picture: 'sunset' },
  { name: 'IMG_4822.jpg', picture: 'forest' },
  { name: 'sky final (2).jpg', picture: 'sunset' },
];
