import { getCollection, type CollectionEntry } from 'astro:content';
import { ASSET_MANIFEST, type BilingualText } from '../data/site';
import { assetUrl } from './assets';

export type Bilingual = BilingualText;

export interface BilingualPost {
  slug: string;
  zh?: CollectionEntry<'blog'>;
  en?: CollectionEntry<'blog'>;
  primary: CollectionEntry<'blog'>;
  isBilingual: boolean;
  availableLangs: Array<'zh' | 'en'>;
  title: Bilingual;
  summary: Bilingual;
  badge: Bilingual;
  plate?: string;
  plateRel?: string;
  featured: boolean;
  date: Date;
  dateStr: string;
  tags: string[];
  column?: string;
  columnOrder?: number;
  linkedProject?: string;
  readMinutes: { zh: number; en: number };
}

export interface ColumnUpcomingChapter {
  num: string;
  title: Bilingual;
  readTime: Bilingual;
}

export interface ColumnWithPosts {
  slug: string;
  code: string;
  accent: string;
  title: Bilingual;
  description: Bilingual;
  status: Bilingual;
  order: number;
  tags: string[];
  upcomingChapters: ColumnUpcomingChapter[];
  posts: BilingualPost[];
}

export interface FolioArticleRecord {
  id: string;
  slug: string;
  permalink: string;
  kind: 'column' | 'essay';
  columnId: string | null;
  date: string;
  featured: boolean;
  badge: Bilingual;
  title: Bilingual;
  excerpt: Bilingual;
  plate: string;
  tags: string[];
  body: Bilingual;
}

export interface FolioColumnChapter {
  num: string;
  articleId: string | null;
  status: 'published' | 'upcoming';
  title: Bilingual;
  readTime: Bilingual;
}

export interface FolioColumnRecord {
  id: string;
  slug: string;
  permalink: string;
  code: string;
  accent: string;
  title: Bilingual;
  manifesto: Bilingual;
  tags: string[];
  chapters: FolioColumnChapter[];
}

export interface FolioPayload {
  articles: FolioArticleRecord[];
  columns: Record<string, FolioColumnRecord>;
  plates: Record<string, string>;
}

const JOURNAL_MANIFEST = ASSET_MANIFEST.journal as Record<string, string>;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHref(raw: string): string {
  const trimmed = raw.trim();
  if (/^(?:https?:\/\/|mailto:|\/|#|\.{1,2}\/)/i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return '#';
}

function renderInlineMarkdown(text: string): string {
  const codeTokens: string[] = [];
  const withCodePlaceholders = text.replace(/`([^`]+)`/g, (_match, code: string) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${escapeHtml(code)}</code>`);
    return `\uE000CODE${idx}\uE001`;
  });

  let html = escapeHtml(withCodePlaceholders);

  // Images: ![alt](src)
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt: string, src: string) => {
    const safeSrc = sanitizeHref(src);
    return `<img src="${safeSrc}" alt="${alt}" loading="lazy" decoding="async">`;
  });

  // Links: [label](href)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, href: string) => {
    const safeHref = sanitizeHref(href);
    const external = /^https?:\/\//i.test(href.trim());
    return `<a href="${safeHref}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
  });

  // Strong & Emphasis
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  return html.replace(/\uE000CODE(\d+)\uE001/g, (_m, idxStr: string) => codeTokens[Number(idxStr)] ?? '');
}

function parseFenceMeta(info: string): { lang: string; title: string; badge: string } {
  const trimmed = info.trim();
  const langMatch = trimmed.match(/^([a-zA-Z0-9_+-]+)/);
  const lang = langMatch ? langMatch[1] : '';
  const titleMatch = trimmed.match(/title="([^"]*)"/);
  const badgeMatch = trimmed.match(/badge="([^"]*)"/);
  return {
    lang,
    title: titleMatch ? titleMatch[1] : lang || 'code',
    badge: badgeMatch ? badgeMatch[1] : '',
  };
}

/**
 * Deterministic, zero-dependency Markdown-to-HTML compiler for build-time Folio reader payloads.
 * Preserves editorial `.reader-code-block` headers and clean semantic HTML matching reader.css.
 */
export function markdownToFolioHtml(markdown = ''): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let i = 0;

  const isBlockBoundary = (line: string): boolean => {
    const t = line.trim();
    return (
      t === '' ||
      /^```/.test(t) ||
      /^#{1,4}\s+/.test(t) ||
      /^>\s?/.test(t) ||
      /^[-*+]\s+/.test(t) ||
      /^\d+\.\s+/.test(t) ||
      /^(-{3,}|\*{3,})$/.test(t)
    );
  };

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    const fenceMatch = trimmed.match(/^```(.*)$/);
    if (fenceMatch) {
      const meta = parseFenceMeta(fenceMatch[1] ?? '');
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const headRight = meta.badge ? `<span>${escapeHtml(meta.badge)}</span>` : '';
      out.push(
        `<div class="reader-code-block">` +
          `<div class="reader-code-head"><span>${escapeHtml(meta.title)}</span>${headRight}</div>` +
          `<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>` +
        `</div>`
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      out.push('<hr>');
      i++;
      continue;
    }

    // Headings (# .. ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const depth = Math.min(4, Math.max(2, headingMatch[1].length));
      out.push(`<h${depth}>${renderInlineMarkdown(headingMatch[2].trim())}</h${depth}>`);
      i++;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(trimmed)) {
      const qLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      out.push(`<blockquote>${renderInlineMarkdown(qLines.join(' '))}</blockquote>`);
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^[-*+]\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Simple Markdown table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1].trim())
    ) {
      const splitCells = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => renderInlineMarkdown(c.trim()));

      const headerCells = splitCells(trimmed);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(splitCells(lines[i]));
        i++;
      }
      out.push(
        `<table><thead><tr>${headerCells.map((c) => `<th>${c}</th>`).join('')}</tr></thead>` +
          `<tbody>${bodyRows
            .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
            .join('')}</tbody></table>`
      );
      continue;
    }

    // Paragraph (join contiguous plain lines)
    const pLines: string[] = [];
    while (i < lines.length && !isBlockBoundary(lines[i])) {
      pLines.push(lines[i].trim());
      i++;
    }
    if (pLines.length) {
      out.push(`<p>${renderInlineMarkdown(pLines.join(' '))}</p>`);
    }
  }

  return out.join('\n');
}

function estimateMinutes(body = ''): number {
  const plain = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`~\-\[\]()]/g, ' ');
  const han = (plain.match(/\p{Script=Han}/gu) || []).length;
  const words = (plain.match(/[a-zA-Z0-9_]+(?:[’'-][a-zA-Z0-9_]+)*/g) || []).length;
  return Math.max(1, Math.ceil(han / 300 + words / 210));
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

export async function getAllBilingualPosts(): Promise<BilingualPost[]> {
  const entries = await getCollection('blog', ({ data }) => !data.draft);
  const grouped = new Map<string, { zh?: CollectionEntry<'blog'>; en?: CollectionEntry<'blog'> }>();

  for (const entry of entries) {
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

    const zhMin = estimateMinutes(zhEntry?.body ?? enEntry?.body ?? '');
    const enMin = estimateMinutes(enEntry?.body ?? zhEntry?.body ?? '');

    const column = zhEntry?.data.column ?? enEntry?.data.column;
    const columnOrder = zhEntry?.data.columnOrder ?? enEntry?.data.columnOrder;
    const rawBadge = zhEntry?.data.badge ?? enEntry?.data.badge;
    const badge: Bilingual = rawBadge ?? {
      zh: column ? `专栏连载${columnOrder ? ` #${padTwo(columnOrder)}` : ''}` : '独立随笔',
      en: column ? `Column${columnOrder ? ` #${padTwo(columnOrder)}` : ''}` : 'Essay',
    };

    const plateRel = zhEntry?.data.plate ?? enEntry?.data.plate ?? JOURNAL_MANIFEST[slug];
    const plate = plateRel ? assetUrl(plateRel) : undefined;
    const featured = Boolean(zhEntry?.data.featured ?? enEntry?.data.featured);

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
      badge,
      plate,
      plateRel,
      featured,
      date,
      dateStr,
      tags: primary.data.tags ?? [],
      column,
      columnOrder,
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

    const order = meta?.data.order ?? 99;
    const fallbackCode = `COLUMN ${padTwo(order < 99 ? order : columns.length + 1)}`;
    const fallbackTags = Array.from(new Set(colPosts.flatMap((p) => p.tags)));

    columns.push({
      slug,
      code: meta?.data.code ?? fallbackCode,
      accent: meta?.data.accent ?? (order % 2 === 1 ? '#d94832' : '#1e9c8e'),
      title: meta?.data.title ?? { zh: slug, en: slug },
      description: meta?.data.description ?? {
        zh: `${slug} 系列文章合集`,
        en: `Curated article series: ${slug}`,
      },
      status: meta?.data.status ?? {
        zh: `共 ${colPosts.length} 篇`,
        en: `${colPosts.length} Parts`,
      },
      order,
      tags: meta?.data.tags?.length ? meta.data.tags : fallbackTags,
      upcomingChapters: meta?.data.upcomingChapters ?? [],
      posts: colPosts,
    });
  }

  return columns.sort((a, b) => a.order - b.order);
}

/**
 * Build-time serializer for Chapter 002 (纸间 Folio) & `#reader-modal`.
 * Single source of truth directly from `src/content/blog/*` and `src/content/columns/*`.
 */
export async function getFolioPayload(): Promise<FolioPayload> {
  const [posts, columnsList] = await Promise.all([
    getAllBilingualPosts(),
    getAllColumnsWithPosts(),
  ]);

  const plates: Record<string, string> = {};
  const articles: FolioArticleRecord[] = posts.map((post) => {
    const zhBody = markdownToFolioHtml(post.zh?.body ?? post.en?.body ?? '');
    const enBody = markdownToFolioHtml(post.en?.body ?? post.zh?.body ?? '');
    const plateUrl = post.plate ?? '';
    if (plateUrl) {
      plates[post.slug] = plateUrl;
    }

    return {
      id: post.slug,
      slug: post.slug,
      permalink: assetUrl(`blog/${post.slug}/`),
      kind: post.column ? 'column' : 'essay',
      columnId: post.column ?? null,
      date: post.dateStr,
      featured: post.featured,
      badge: post.badge,
      title: post.title,
      excerpt: post.summary,
      plate: plateUrl,
      tags: post.tags,
      body: {
        zh: zhBody,
        en: enBody,
      },
    };
  });

  const columns: Record<string, FolioColumnRecord> = {};
  for (const col of columnsList) {
    const publishedChapters: FolioColumnChapter[] = col.posts.map((p, idx) => ({
      num: padTwo(p.columnOrder ?? idx + 1),
      articleId: p.slug,
      status: 'published',
      title: p.title,
      readTime: {
        zh: `${p.readMinutes.zh} 分钟阅读`,
        en: `${p.readMinutes.en} min read`,
      },
    }));

    const upcomingChapters: FolioColumnChapter[] = col.upcomingChapters.map((u) => ({
      num: u.num,
      articleId: null,
      status: 'upcoming',
      title: u.title,
      readTime: u.readTime,
    }));

    columns[col.slug] = {
      id: col.slug,
      slug: col.slug,
      permalink: assetUrl(`columns/${col.slug}/`),
      code: col.code,
      accent: col.accent,
      title: col.title,
      manifesto: col.description,
      tags: col.tags,
      chapters: [...publishedChapters, ...upcomingChapters],
    };
  }

  return { articles, columns, plates };
}
