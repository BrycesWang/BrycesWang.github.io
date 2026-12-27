import { getCollection, type CollectionEntry } from 'astro:content';
import type { Bilingual } from '../data/profile';

export interface BilingualPost {
  slug: string;
  zh?: CollectionEntry<'blog'>;
  en?: CollectionEntry<'blog'>;
  primary: CollectionEntry<'blog'>;
  isBilingual: boolean;
  availableLangs: Array<'zh' | 'en'>;
  title: Bilingual;
  summary: Bilingual;
  date: Date;
  dateStr: string;
  tags: string[];
  column?: string;
  columnOrder?: number;
  linkedProject?: string;
  readMinutes: { zh: number; en: number };
}

export interface ColumnWithPosts {
  slug: string;
  title: Bilingual;
  description: Bilingual;
  status: Bilingual;
  order: number;
  posts: BilingualPost[];
}

function estimateMinutes(body = '', lang: 'zh' | 'en'): number {
  const clean = body.replace(/```[\s\S]*?```/g, ' ').replace(/[#>*_`~\-\[\]()]/g, ' ');
  if (lang === 'zh') {
    const chars = clean.replace(/\s+/g, '').length;
    return Math.max(1, Math.round(chars / 360));
  }
  const words = clean.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export async function getAllBilingualPosts(): Promise<BilingualPost[]> {
  const entries = await getCollection('blog', ({ data }) => !data.draft);
  const grouped = new Map<string, { zh?: CollectionEntry<'blog'>; en?: CollectionEntry<'blog'> }>();

  for (const entry of entries) {
    // entry.id from glob({ base: './src/content/blog' }) is e.g. "raft-consensus-1/zh" or "raft-consensus-1/en.md"
    const normalized = entry.id.replace(/\.md$/i, '').replace(/\\/g, '/');
    const parts = normalized.split('/');
    let slug = normalized;
    let lang: 'zh' | 'en' = 'zh';

    if (parts.length >= 2) {
      const last = parts[parts.length - 1].toLowerCase();
      if (last === 'zh' || last === 'en') {
        lang = last;
        slug = parts.slice(0, -1).join('/');
      }
    } else if (normalized.endsWith('.en')) {
      lang = 'en';
      slug = normalized.slice(0, -3);
    } else if (normalized.endsWith('.zh')) {
      lang = 'zh';
      slug = normalized.slice(0, -3);
    }

    const bucket = grouped.get(slug) ?? {};
    bucket[lang] = entry;
    grouped.set(slug, bucket);
  }

  const results: BilingualPost[] = [];

  for (const [slug, pair] of grouped.entries()) {
    const primary = pair.zh ?? pair.en;
    if (!primary) continue;

    const zhEntry = pair.zh;
    const enEntry = pair.en;
    const availableLangs: Array<'zh' | 'en'> = [];
    if (zhEntry) availableLangs.push('zh');
    if (enEntry) availableLangs.push('en');

    const date = primary.data.date;
    const dateStr = date.toISOString().slice(0, 10);

    const zhMin = estimateMinutes(zhEntry?.body ?? enEntry?.body ?? '', zhEntry ? 'zh' : 'en');
    const enMin = estimateMinutes(enEntry?.body ?? zhEntry?.body ?? '', enEntry ? 'en' : 'zh');

    results.push({
      slug,
      zh: zhEntry,
      en: enEntry,
      primary,
      isBilingual: Boolean(zhEntry && enEntry),
      availableLangs,
      title: {
        zh: zhEntry?.data.title ?? enEntry!.data.title,
        en: enEntry?.data.title ?? zhEntry!.data.title,
      },
      summary: {
        zh: zhEntry?.data.summary ?? enEntry!.data.summary,
        en: enEntry?.data.summary ?? zhEntry!.data.summary,
      },
      date,
      dateStr,
      tags: primary.data.tags ?? [],
      column: zhEntry?.data.column ?? enEntry?.data.column,
      columnOrder: zhEntry?.data.columnOrder ?? enEntry?.data.columnOrder,
      linkedProject: zhEntry?.data.linkedProject ?? enEntry?.data.linkedProject,
      readMinutes: { zh: zhMin, en: enMin },
    });
  }

  return results.sort((a, b) => b.date.getTime() - a.date.getTime());
}

export async function getAllColumnsWithPosts(): Promise<ColumnWithPosts[]> {
  const [posts, rawCols] = await Promise.all([
    getAllBilingualPosts(),
    getCollection('columns'),
  ]);

  const colMetaMap = new Map<string, CollectionEntry<'columns'>>();
  for (const c of rawCols) {
    const slug = c.id.replace(/\.json$/i, '');
    colMetaMap.set(slug, c);
  }

  const postsByCol = new Map<string, BilingualPost[]>();
  for (const post of posts) {
    if (!post.column) continue;
    const list = postsByCol.get(post.column) ?? [];
    list.push(post);
    postsByCol.set(post.column, list);
  }

  const allSlugs = new Set<string>([...colMetaMap.keys(), ...postsByCol.keys()]);
  const columns: ColumnWithPosts[] = [];

  for (const slug of allSlugs) {
    const meta = colMetaMap.get(slug);
    const colPosts = (postsByCol.get(slug) ?? []).sort((a, b) => {
      const oa = a.columnOrder ?? 999;
      const ob = b.columnOrder ?? 999;
      if (oa !== ob) return oa - ob;
      return a.date.getTime() - b.date.getTime();
    });

    if (colPosts.length === 0 && !meta) continue;

    columns.push({
      slug,
      title: meta?.data.title ?? { zh: slug, en: slug },
      description: meta?.data.description ?? {
        zh: `${slug} 系列文章合集`,
        en: `Curated article series: ${slug}`,
      },
      status: meta?.data.status ?? {
        zh: `共 ${colPosts.length} 篇`,
        en: `${colPosts.length} Parts`,
      },
      order: meta?.data.order ?? 99,
      posts: colPosts,
    });
  }

  return columns.sort((a, b) => a.order - b.order);
}
