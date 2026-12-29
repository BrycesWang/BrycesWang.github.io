import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const bilingualText = z.object({
  zh: z.string(),
  en: z.string(),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      summary: z.string(),
      tags: z.array(z.string()).default([]),
      column: z.string().optional(),
      columnOrder: z.number().optional(),
      linkedProject: z.string().optional(),
      cover: image().optional(),
      badge: bilingualText.optional(),
      plate: z.string().optional(),
      featured: z.boolean().optional(),
      draft: z.boolean().default(false),
    }),
});

const columns = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/columns' }),
  schema: z.object({
    code: z.string().optional(),
    accent: z.string().optional(),
    title: bilingualText,
    description: bilingualText,
    status: bilingualText.default({ zh: '连载中', en: 'Ongoing' }),
    order: z.number().default(99),
    tags: z.array(z.string()).default([]),
    upcomingChapters: z
      .array(
        z.object({
          num: z.string(),
          title: bilingualText,
          readTime: bilingualText.default({
            zh: '草稿打磨中',
            en: 'Draft in progress',
          }),
        })
      )
      .default([]),
  }),
});

export const collections = { blog, columns };
