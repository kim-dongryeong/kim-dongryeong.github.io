import { getCollection } from 'astro:content';

/** Published posts, newest first. Drafts are visible in `astro dev` only. */
export async function getPosts() {
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export async function getProjects() {
  const projects = await getCollection('projects');
  return projects.sort((a, b) => a.data.order - b.data.order);
}

/** Where a project card should send the reader: its homepage at /<name>/, else the tool itself (also at /<name>/), else the short intro. */
export function projectHref(p: { id: string; data: { links: { page?: string; run?: string } } }) {
  return p.data.links.page ?? p.data.links.run ?? `/projects/${p.id}/`;
}

export function formatDate(d: Date, lang: 'en' | 'ko' = 'en') {
  return d.toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Seoul',
  });
}

/** Rough reading time. English ≈ 230 words per minute; Korean ≈ 500 characters per minute. */
export function readingMinutes(body: string | undefined, lang: 'en' | 'ko' = 'en') {
  const text = (body ?? '').replace(/```[\s\S]*?```/g, ' ').replace(/\$\$[\s\S]*?\$\$/g, ' ');
  const units = lang === 'ko' ? text.replace(/\s/g, '').length / 500 : text.split(/\s+/).filter(Boolean).length / 230;
  return Math.max(1, Math.round(units));
}

/** A stable hue (0–359) from a string, used for projects that have no icon yet. */
export function hueOf(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.codePointAt(0)!) % 360;
  return h;
}
