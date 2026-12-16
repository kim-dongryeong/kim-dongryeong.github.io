// Site-wide facts. Edit here; every page reads from this file.
export const SITE = {
  name: 'Kim Dongryeong',
  title: 'Kim Dongryeong',
  description:
    'I build small, focused tools for macOS, Windows and the web, and write about what I learn along the way.',
  // The address is never written into the HTML as one string; /contact/ assembles it in the browser
  // so simple harvesting bots that only read raw HTML do not see it.
  emailParts: ['kdr', 'kdr.kr'] as const,
  github: 'https://github.com/kim-dongryeong',
};

export const NAV = [
  { href: '/work/', label: 'Work with me' },
  { href: '/portfolio/', label: 'Portfolio' },
  { href: '/projects/', label: 'Projects' },
  { href: '/writing/', label: 'Writing' },
  { href: '/cv/', label: 'CV' },
];
