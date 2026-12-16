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

/** Where a project card should send the reader. */
export function projectHref(p: { id: string; data: { links: { page?: string } } }) {
  return p.data.links.page ?? `/projects/${p.id}/`;
}

export function formatDate(d: Date, lang: 'en' | 'ko' = 'en') {
  return d.toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Seoul',
  });
}
