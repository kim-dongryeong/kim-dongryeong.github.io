// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default defineConfig({
  site: 'https://kimdongryeong.kr',
  trailingSlash: 'always',
  // The blog lived at /writing/ until 2027-01-02; old links keep working.
  redirects: {
    '/writing': '/blog/',
    '/writing/[...id]': '/blog/[...id]',
  },
  integrations: [sitemap({ filter: (page) => !page.includes('/shortcut-viewer/') })],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
  },
});
