import type { APIRoute } from 'astro';
import { getAllBilingualPosts, getAllColumnsWithPosts } from '../lib/content';

export const prerender = true;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const origin = site ?? new URL('https://bryceswang.github.io/');
  const [posts, columns] = await Promise.all([
    getAllBilingualPosts(),
    getAllColumnsWithPosts(),
  ]);

  const latestPostDate = posts[0]?.dateStr;

  const entries: Array<{ loc: string; lastmod?: string }> = [
    { loc: new URL('/', origin).toString(), lastmod: latestPostDate },
    { loc: new URL('/blog/', origin).toString(), lastmod: latestPostDate },
    { loc: new URL('/columns/', origin).toString(), lastmod: latestPostDate },
    ...posts.map((post) => ({
      loc: new URL(`/blog/${post.slug}/`, origin).toString(),
      lastmod: post.dateStr,
    })),
    ...columns.map((col) => ({
      loc: new URL(`/columns/${col.slug}/`, origin).toString(),
      lastmod: col.posts[col.posts.length - 1]?.dateStr ?? latestPostDate,
    })),
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((entry) =>
      entry.lastmod
        ? `  <url><loc>${escapeXml(entry.loc)}</loc><lastmod>${escapeXml(entry.lastmod)}</lastmod></url>`
        : `  <url><loc>${escapeXml(entry.loc)}</loc></url>`
    ),
    '</urlset>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
