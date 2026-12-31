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
