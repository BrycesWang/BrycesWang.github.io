import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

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
      draft: z.boolean().default(false),
    }),
});

const columns = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/columns' }),
  schema: z.object({
    title: z.object({
      zh: z.string(),
      en: z.string(),
    }),
    description: z.object({
      zh: z.string(),
      en: z.string(),
    }),
    status: z
      .object({
        zh: z.string(),
        en: z.string(),
      })
      .default({ zh: '连载中', en: 'Ongoing' }),
    order: z.number().default(99),
  }),
});

export const collections = { blog, columns };
