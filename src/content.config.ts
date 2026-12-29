import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    lang: z.enum(['en', 'ko']).default('en'),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    /** Name of an interactive page in src/demos/ (<name>.html + <name>.css) to show as the whole body of the post. */
    embed: z.string().optional(),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/projects' }),
  schema: z.object({
    name: z.string(),
    tagline: z.string(),
    kind: z.string(),
    order: z.number(),
    featured: z.boolean().default(false),
    status: z.string().optional(),
    icon: z.string().optional(),
    links: z
      .object({
        page: z.string().optional(),
        run: z.string().optional(),
        repo: z.string().optional(),
        download: z.string().optional(),
        video: z.string().optional(),
      })
      .default({}),
  }),
});

export const collections = { blog, projects };
