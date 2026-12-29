import { HOST_I18N, type BilingualText, type SiteLang } from '../../../data/site';
import { preloadImage } from '../../../lib/assets';
import { prefersReducedMotion } from '../runtime';
import { getSiteLang } from '../store';
import type {
  BlogFilterKind,
  FolioArticleRecord,
  FolioColumnRecord,
  FolioPayload,
  JournalFolioState,
  JournalModalBridge,
  OpenArticleOptions,
} from './types';

export interface FolioController {
  readonly articles: FolioArticleRecord[];
  readonly columns: Record<string, FolioColumnRecord>;
  readonly plates: Record<string, string>;
  readonly feature: FolioArticleRecord | null;
  readonly arrow: string;
  render(): void;
  category(cat: string): void;
  openColumn(id: string, langOverride?: SiteLang): void;
  rerenderActiveColumn(lang: SiteLang): void;
  closeInfoModal(): void;
  warmPlates(): void;
  plate(article: FolioArticleRecord, large?: boolean, eager?: boolean): string;
  meta(article: FolioArticleRecord, lang?: SiteLang): string;
  time(article: FolioArticleRecord, lang?: SiteLang): string;
  splitTitle(article: FolioArticleRecord, lang?: SiteLang): { major: string; minor: string };
  pick(text: BilingualText, lang?: SiteLang): string;
  strings(zh: string, en: string, lang?: SiteLang): string;
  esc(val: unknown): string;
  focus(node: HTMLElement | null | undefined): void;
  article(id?: string | null): FolioArticleRecord | null;
  related(id: string): FolioArticleRecord[];
  getCard(id: string): HTMLElement | null;
  getColumnTrigger(id: string): HTMLElement | null;
  getState(): JournalFolioState;
}

const ARROW_SVG =
  '<svg class="j-arrow" aria-hidden="true" viewBox="0 0 28 14"><path d="M1 7h24.5m-5.5-5.5L25.5 7 20 12.5"/></svg>';

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

function escapeAttr(val: unknown): string {
  return String(val ?? '').replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

function extractPlainText(html: string): string {
  const tNode = document.createElement('template');
  tNode.innerHTML = html;
  return (tNode.content.textContent || '').trim().replace(/\s+/g, ' ');
}

function normalizeQuery(raw: string): string {
  return raw.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function createFolioController(
  root: HTMLElement,
  payload: FolioPayload,
  bridge: JournalModalBridge,
  onOpenArticle: (id?: string, triggerEl?: HTMLElement | null, opts?: OpenArticleOptions) => void
): FolioController {
  const $ = <T extends HTMLElement = HTMLElement>(selector: string): T | null =>
    root.querySelector<T>(selector);

  const listEl = $('#blog-list');
  const queryEl = $<HTMLInputElement>('#j-query');
  const seriesEl = $('#j-series');
  const tagsEl = $('#j-tags');

  const articles = payload.articles.slice().sort((a, b) => b.date.localeCompare(a.date));
  const columnsMap = payload.columns;
  const columnsList = Object.values(columnsMap);
  const plates = payload.plates;
  const topics = Array.from(new Set(columnsList.flatMap((c) => c.tags)));
  const feature =
    articles.find((a) => a.featured) ||
    articles.find((a) => a.id === 'mountain-systems-essay') ||
    articles[0] ||
    null;

  let currentFilter: BlogFilterKind = 'all';
  let topic = '';
  let archive = false;
  let platesWarmed = false;
  let activeColumnId: string | null = null;

  const getLang = (): SiteLang => (window.siteLang === 'en' ? 'en' : getSiteLang());
  const strings = (zh: string, en: string, lang: SiteLang = getLang()): string =>
    lang === 'en' ? en : zh;
  const pick = (text: BilingualText, lang: SiteLang = getLang()): string =>
    lang === 'en' ? text.en || text.zh : text.zh || text.en;

  const plainMap = new Map<string, { zh: string; en: string }>(
    articles.map((a) => [
      a.id,
      { zh: extractPlainText(a.body.zh), en: extractPlainText(a.body.en) },
    ])
  );

  const tagged = (a: FolioArticleRecord): string[] => {
    const colTags = a.columnId && columnsMap[a.columnId] ? columnsMap[a.columnId].tags : [];
    return Array.from(new Set([...colTags, ...a.tags]));
  };

  const searchableMap = new Map<string, string>(
    articles.map((a) => {
      const col = a.columnId ? columnsMap[a.columnId] : undefined;
      const plain = plainMap.get(a.id);
      return [
        a.id,
        normalizeQuery(
          [
            a.date,
            ...tagged(a),
            a.title.zh,
            a.title.en,
            a.badge.zh,
            a.badge.en,
            a.excerpt.zh,
            a.excerpt.en,
            plain?.zh ?? '',
            plain?.en ?? '',
            col?.title.zh ?? '',
            col?.title.en ?? '',
          ].join(' ')
        ),
      ];
    })
  );

  const oldestDate = articles[articles.length - 1]?.date || '';
  const newestDate = articles[0]?.date || '';

  function editionSpan(lang: SiteLang = getLang()): string {
    if (!oldestDate || !newestDate) return '';
    const y0 = oldestDate.slice(0, 4);
    const m0 = oldestDate.slice(5, 7);
    const y1 = newestDate.slice(0, 4);
    const m1 = newestDate.slice(5, 7);
    const span = y0 === y1 ? `${y0}.${m0}—${m1}` : `${y0}.${m0}—${y1}.${m1}`;
    return strings(`${span} · 收录 ${articles.length} 篇`, `${span} · ${articles.length} pieces`, lang);
  }

  function time(a: FolioArticleRecord, lang: SiteLang = getLang()): string {
    const raw = plainMap.get(a.id)?.[lang] || '';
    const han = (raw.match(/\p{Script=Han}/gu) || []).length;
    const words = (raw.match(/[a-zA-Z0-9_]+(?:[’'-][a-zA-Z0-9_]+)*/g) || []).length;
    const mins = Math.max(1, Math.ceil(han / 300 + words / 210));
    return strings(`约 ${mins} 分钟读完`, `~${mins} min read`, lang);
  }

  function meta(a: FolioArticleRecord, lang: SiteLang = getLang()): string {
    return (
      `<span class="j-badge j-badge--${a.kind === 'column' ? 'column' : 'essay'}">${escapeAttr(pick(a.badge, lang))}</span>` +
      `<time datetime="${escapeAttr(a.date)}">${escapeAttr(a.date)}</time>` +
      `<span class="j-readtime">${escapeAttr(time(a, lang))}</span>`
    );
  }

  function plate(a: FolioArticleRecord, large = false, eager = false): string {
    const src = plates[a.id] || a.plate || '';
    if (!src) {
      return `<span class="j-plate j-plate--empty" aria-hidden="true"><span>Folio</span></span>`;
    }
    const loadAttr = eager || platesWarmed ? '' : ' loading="lazy"';
    const decodeAttr = large ? 'sync' : 'async';
    return `<span class="j-plate"><img alt="" draggable="false"${loadAttr} decoding="${decodeAttr}" src="${escapeAttr(src)}"></span>`;
  }

  function article(id?: string | null): FolioArticleRecord | null {
    if (!id) return null;
    return articles.find((a) => a.id === id) || null;
  }

  function splitTitle(a: FolioArticleRecord, lang: SiteLang = getLang()): { major: string; minor: string } {
    const title = pick(a.title, lang);
    const parts = title.split(/：|: /);
    return { major: parts[0] || title, minor: parts.slice(1).join(': ') };
  }

  function headline(a: FolioArticleRecord, lang: SiteLang = getLang()): string {
    const { major, minor } = splitTitle(a, lang);
    return (
      `<span class="v2-blog-row-title" role="heading" aria-level="3">` +
      `<span class="j-main-title">${escapeAttr(major)}</span>` +
      (minor ? `<span class="j-minor">${escapeAttr(minor)}</span>` : '') +
      `</span>`
    );
  }

  function row(a: FolioArticleRecord, modeKind: 'lead' | 'grid' | 'archive' = 'grid'): string {
    const lead = modeKind === 'lead';
    const compact = modeKind === 'archive';
    const read = lead ? strings('阅读全文', 'Read essay') : strings('阅读', 'Read');
    const colTags = lead ? tagged(a) : [];
    return (
      `<button type="button" class="v2-blog-row ${lead ? 'j-lead' : compact ? 'j-archive-row' : 'j-story'}" data-j-story="${escapeAttr(a.id)}">` +
      `${plate(a, lead, false)}` +
      `<span class="j-copy">` +
      (lead
        ? `<span class="j-kicker" aria-hidden="true"><i></i><span>${strings('本期精选', 'Featured essay')}</span></span>`
        : '') +
      (lead ? '' : `<span class="j-meta">${meta(a)}</span>`) +
      `${headline(a)}` +
      (!compact ? `<span class="j-excerpt">${escapeAttr(pick(a.excerpt))}</span>` : '') +
      (lead
        ? `<span class="j-meta">${meta(a)}${
            colTags.length
              ? `<span class="j-meta-tags">${colTags.slice(0, 3).map(escapeAttr).join(' / ')}</span>`
              : ''
          }</span>`
        : '') +
      `<span class="v2-blog-row-cta" aria-hidden="true"><span>${escapeAttr(read)}</span>${ARROW_SVG}</span>` +
      `</span>` +
      `</button>`
    );
  }

  function heading(zh: string, en: string, count: number | null, opts = ''): string {
    const lang = getLang();
    return (
      `<div class="j-section">` +
      `<div class="j-section-head">` +
      `<h3 tabindex="-1">${escapeAttr(strings(zh, en, lang))}${
        lang !== 'en' ? `<small lang="en" aria-hidden="true">${escapeAttr(en)}</small>` : ''
      }</h3>` +
      (count !== null
        ? `<span class="j-total">${escapeAttr(
            strings(`共 ${count} 篇`, `${count} ${count === 1 ? 'piece' : 'pieces'}`, lang)
          )}</span>`
        : '') +
      `</div>` +
      (opts ? `<div class="j-section-actions">${opts}</div>` : '') +
      `</div>`
    );
  }

  function action(id: string, zh: string, en: string, cls = ''): string {
    return `<button type="button" class="j-action${cls ? ` ${cls}` : ''}" data-j-action="${escapeAttr(id)}"><span>${escapeAttr(strings(zh, en))}</span>${ARROW_SVG}</button>`;
  }

  function topicButton(tag: string): string {
    return `<button type="button" class="j-tag-btn" data-j-tag="${escapeAttr(tag)}" aria-pressed="${String(topic === tag)}">${escapeAttr(tag)}</button>`;
  }

  function byMonth(found: FolioArticleRecord[]): string {
    const groups: Array<{ key: string; items: FolioArticleRecord[] }> = [];
    for (const a of found) {
      const key = a.date.slice(0, 7);
      let g = groups[groups.length - 1];
      if (!g || g.key !== key) {
        g = { key, items: [] };
        groups.push(g);
      }
      g.items.push(a);
    }
    return `<div class="j-archive-list">${groups
      .map((g) => {
        const month = new Date(`${g.key}-01T12:00:00Z`).toLocaleDateString(
          strings('zh-CN', 'en-US'),
          { year: 'numeric', month: 'long', timeZone: 'UTC' }
        );
        return (
          `<section class="j-month-group" aria-label="${escapeAttr(month)}">` +
          `<header class="j-month"><h4>${escapeAttr(month)}</h4><span>${escapeAttr(
            strings(`${g.items.length} 篇`, `${g.items.length}`)
          )}</span></header>` +
          `<div class="j-month-rows">${g.items.map((a) => row(a, 'archive')).join('')}</div>` +
          `</section>`
        );
      })
      .join('')}</div>`;
  }

  function folios(): string {
    return (
      heading('连载专栏', 'Curated Series', null) +
      `<div class="j-columns">${columnsList
        .map((c, i) => {
          const pub = c.chapters.filter((ch) => Boolean(ch.articleId)).length;
          const draft = c.chapters.length - pub;
          const stat = strings(
            `${pub} 篇已发${draft ? ` · ${draft} 篇草稿中` : ''}`,
            `${pub} published${draft ? ` · ${draft} in draft` : ''}`
          );
          const tone = i % 2 === 1 ? 'celadon' : 'cinnabar';
          return (
            `<div class="v2-folio-wrap v2-folio-wrap--${tone}">` +
            `<button class="v2-folio-card v2-folio-card--${tone}" type="button" data-j-column="${escapeAttr(c.id)}">` +
            `<span class="j-col-top"><span class="j-rank">${escapeAttr(c.code)}</span><span class="j-col-stat">${escapeAttr(stat)}</span></span>` +
            `<span class="j-c-name">${escapeAttr(pick(c.title))}</span>` +
            `<span class="j-c-detail">${escapeAttr(pick(c.manifesto))}</span>` +
            `<span class="j-c-open"><span>${escapeAttr(strings('翻阅完整目录', 'Inspect syllabus'))}</span>${ARROW_SVG}</span>` +
            `</button>` +
            `<div class="j-col-tags" aria-label="${escapeAttr(strings('专栏标签', 'Series tags'))}">${c.tags
              .map(topicButton)
              .join('')}</div>` +
            `</div>`
          );
        })
        .join('')}</div>`
    );
  }

  function focus(node: HTMLElement | null | undefined): void {
    if (node && typeof node.focus === 'function') {
      try {
        node.focus({ preventScroll: true });
      } catch {
        node.focus();
      }
    }
  }

  function openInfoShell(kind: string, kicker: string, title: string, bodyHtml: string): void {
    const modal = document.getElementById('info-modal');
    const panel = document.getElementById('info-modal-panel');
    const kickerEl = document.getElementById('info-modal-kicker');
    const titleEl = document.getElementById('info-modal-title');
    const bodyEl = document.getElementById('info-modal-body');
    if (!modal || !panel || !bodyEl) return;

    if (!modal.classList.contains('is-open')) {
      const active = document.activeElement;
      bridge.setLastTrigger(active instanceof HTMLElement ? active : null);
    }

    panel.setAttribute('data-kind', kind);
    if (kickerEl) kickerEl.textContent = kicker;
    if (titleEl) titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    bridge.syncBodyScrollLock();

    const closeBtn = document.getElementById('info-modal-close-btn');
    focus(closeBtn);
  }

  function openColumn(id: string, langOverride?: SiteLang): void {
    const c = columnsMap[id];
    if (!c) return;
    const lang = langOverride ?? getLang();
    activeColumnId = id;
    bridge.setActiveColumn(id);

    const rowsHtml = c.chapters
      .map((ch) => {
        const art = article(ch.articleId);
        if (art) {
          return (
            `<button type="button" class="v2-syllabus-row" data-j-syllabus="${escapeAttr(art.id)}">` +
            `<span><small>CH. ${escapeAttr(ch.num)} · ${escapeAttr(art.date)} · ${escapeAttr(
              time(art, lang)
            )}</small><strong>${escapeAttr(pick(ch.title, lang))}</strong></span>` +
            `<span class="j-syl-cta" aria-hidden="true"><span>${escapeAttr(
              strings('阅读', 'Read', lang)
            )}</span>${ARROW_SVG}</span>` +
            `</button>`
          );
        }
        return (
          `<div class="v2-syllabus-upcoming" aria-disabled="true">` +
          `<span><small>CH. ${escapeAttr(ch.num)} · ${escapeAttr(
            pick(ch.readTime, lang)
          )}</small><strong>${escapeAttr(pick(ch.title, lang))}</strong></span>` +
          `<span class="j-syl-draft">${escapeAttr(strings('草稿中', 'Upcoming', lang))}</span>` +
          `</div>`
        );
      })
      .join('');

    const colHref = lang === 'en' ? `${c.permalink}?lang=en` : c.permalink;
    openInfoShell(
      'column',
      `${c.code}  /  ${strings('双语连载专栏', 'Bilingual Series', lang)}`,
      pick(c.title, lang),
      `<div class="j-col-modal-body">` +
        `<p class="j-col-manifesto">${escapeAttr(pick(c.manifesto, lang))}</p>` +
        `<div class="j-col-tags">${c.tags.map(topicButton).join('')}</div>` +
        `<div class="j-col-syl-head-row">` +
          `<h4 class="j-col-syl-head">${escapeAttr(strings('完整专栏目录', 'Complete Syllabus', lang))}</h4>` +
          `<a class="j-col-permalink" href="${escapeAttr(colHref)}">${escapeAttr(
            strings('独立专栏页 ↗', 'Series page ↗', lang)
          )}</a>` +
        `</div>` +
        `<div class="j-col-syl-list">${rowsHtml}</div>` +
      `</div>`
    );

    const panel = document.getElementById('info-modal-panel');
    if (panel) panel.scrollTop = 0;
  }

  function rerenderActiveColumn(lang: SiteLang): void {
    const infoModal = document.getElementById('info-modal');
    if (infoModal?.classList.contains('is-open') && activeColumnId) {
      openColumn(activeColumnId, lang);
    }
  }

  function closeInfoModal(): void {
    const modal = document.getElementById('info-modal');
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    activeColumnId = null;
    bridge.clearActiveColumn();
    bridge.syncBodyScrollLock();

    const trigger = bridge.getLastTrigger();
    if (trigger) {
      focus(trigger);
      bridge.setLastTrigger(null);
    }
  }

  function render(): void {
    if (!listEl || !queryEl || !seriesEl || !tagsEl) return;
    const lang = getLang();
    const term = normalizeQuery(queryEl.value);
    const keys = term.split(' ').filter(Boolean);
    const found = articles.filter(
      (a) =>
        (currentFilter === 'all' || a.kind === currentFilter) &&
        (!topic || tagged(a).includes(topic)) &&
        keys.every((k) => (searchableMap.get(a.id) || '').includes(k))
    );
    const filtering = Boolean(term || topic || currentFilter !== 'all');
    const lead = Boolean(!filtering && !archive && feature);
    const shown = lead ? found.filter((a) => a !== feature) : found;
    const categoryText: Record<BlogFilterKind, string> = {
      all: strings('全部', 'All', lang),
      column: strings('专栏', 'Series', lang),
      essay: strings('随笔', 'Essays', lang),
    };

    root.lang = lang === 'en' ? 'en' : 'zh-CN';
    const promiseEl = $('.j-promise');
    if (promiseEl) {
      promiseEl.textContent = strings(
        '私人书房出版 · 分布式系统与山野随笔',
        'Private study imprint · Systems & field notes',
        lang
      );
    }
    const colophonEl = $('.j-colophon');
    if (colophonEl) colophonEl.textContent = editionSpan(lang);

    const soloLabel = HOST_I18N[lang]?.btn_standalone || strings('独立页视角', 'Standalone', lang);
    const soloBtn = $('.j-solo');
    if (soloBtn) {
      soloBtn.title = soloLabel;
      soloBtn.setAttribute('aria-label', soloLabel);
    }
    const soloLabelEl = $('.j-solo-label');
    if (soloLabelEl) soloLabelEl.textContent = soloLabel;

    $('.j-find')?.setAttribute('aria-label', strings('检索文章', 'Search articles', lang));
    queryEl.placeholder = strings(
      '搜索标题、正文、日期或标签…',
      'Search titles, prose, dates or tags…',
      lang
    );
    queryEl.setAttribute(
      'aria-label',
      strings('搜索文章、正文或标签', 'Search articles, prose or tags', lang)
    );
    const clearBtn = $('#j-clear');
    if (clearBtn) {
      clearBtn.hidden = !queryEl.value;
      clearBtn.setAttribute('aria-label', strings('清空搜索', 'Clear search', lang));
    }
    $('.j-nav')?.setAttribute(
      'aria-label',
      strings('按分类、标签或时间归档浏览', 'Browse by category, tag or archive', lang)
    );

    root.querySelectorAll<HTMLButtonElement>('[data-blog-filter]').forEach((el) => {
      const f = (el.dataset.blogFilter || 'all') as BlogFilterKind;
      const active = currentFilter === f;
      const n = f === 'all' ? articles.length : articles.filter((a) => a.kind === f).length;
      el.innerHTML = `${escapeAttr(categoryText[f])}<sup>${padTwo(n)}</sup>`;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-pressed', String(active));
    });

    const latestBtn = $('#j-latest');
    const archiveBtn = $('#j-archive');
    const topicsBtn = $('#j-topics');

    if (latestBtn) {
      const sp = latestBtn.querySelector('span');
      if (sp) sp.textContent = strings('最新', 'Latest', lang);
      latestBtn.classList.toggle('is-active', !archive);
      latestBtn.setAttribute('aria-pressed', String(!archive));
    }
    if (archiveBtn) {
      const sp = archiveBtn.querySelector('span');
      if (sp) sp.textContent = strings('归档', 'Archive', lang);
      archiveBtn.classList.toggle('is-active', archive);
      archiveBtn.setAttribute('aria-pressed', String(archive));
    }
    if (topicsBtn) {
      const sp = topicsBtn.querySelector('span');
      if (sp) {
        sp.textContent = topic
          ? strings(`标签: ${topic}`, `Tag: ${topic}`, lang)
          : strings(`标签 (${topics.length})`, `Tags (${topics.length})`, lang);
      }
      topicsBtn.classList.toggle('is-active', Boolean(topic));
    }

    if (!tagsEl.children.length) {
      tagsEl.innerHTML = topics.map(topicButton).join('');
    }
    tagsEl.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.jTag === topic));
    });

    const headingText: [string, string] = archive
      ? ['文章归档', 'Archive']
      : term || topic
        ? ['检索结果', 'Results']
        : currentFilter !== 'all'
          ? [categoryText[currentFilter], currentFilter === 'column' ? 'Series' : 'Essays']
          : ['最新文章', 'Latest'];

    const resetBtn = filtering
      ? action('reset', '重置筛选', 'Reset filters', 'j-action--reset')
      : archive
        ? action('reset', '返回精选视图', 'Back to curated view', 'j-action--reset')
        : '';
    const badge = topic
      ? `<button type="button" class="j-picked" data-j-action="untag" aria-label="${escapeAttr(
          strings('移除标签', 'Remove tag', lang)
        )} ${escapeAttr(topic)}">${escapeAttr(topic)} <span aria-hidden="true">×</span></button>`
      : '';
    const rightSlot = lead ? action('archive', '查看完整归档', 'Full archive') : badge + resetBtn;
    const titleHtml = heading(headingText[0], headingText[1], lead ? shown.length : found.length, rightSlot);

    const emptyHtml =
      `<div class="j-empty">` +
      `<h4>${escapeAttr(strings('没有找到匹配的文章', 'No matching articles', lang))}</h4>` +
      `<p>${escapeAttr(
        strings(
          '当前关键词或标签下暂无收录。试试更短的关键词，或重置全部筛选条件。',
          'Nothing matches the current search or filter. Try a shorter term or reset all filters.',
          lang
        )
      )}</p>` +
      `${action('reset', '恢复全部文章', 'Show all articles', 'j-action--primary')}` +
      `</div>`;

    listEl.classList.toggle('j-by-month', archive);
    listEl.classList.toggle('j-filtered', filtering);
    listEl.innerHTML =
      (lead && feature ? row(feature, 'lead') : '') +
      titleHtml +
      (shown.length
        ? archive
          ? byMonth(shown)
          : `<div class="j-grid">${shown.map((a) => row(a, 'grid')).join('')}</div>`
        : emptyHtml);

    const hasSeries = !term && !topic && currentFilter !== 'essay' && !archive;
    seriesEl.innerHTML = hasSeries ? folios() : '';
    seriesEl.hidden = !hasSeries;

    const statusEl = $('.j-status');
    if (statusEl) {
      statusEl.textContent = strings(
        `当前显示 ${found.length} 篇文章${topic ? ` · 标签 ${topic}` : ''}${
          term ? ` · 搜索 “${queryEl.value.trim()}”` : ''
        }`,
        `Showing ${found.length} ${found.length === 1 ? 'article' : 'articles'}${
          topic ? ` · Tag ${topic}` : ''
        }${term ? ` · Query “${queryEl.value.trim()}”` : ''}`,
        lang
      );
    }
  }

  function setTags(open: boolean): void {
    if (!tagsEl) return;
    tagsEl.hidden = !open;
    $('#j-topics')?.setAttribute('aria-expanded', String(open));
  }

  function category(cat: string): void {
    currentFilter = cat === 'column' || cat === 'essay' ? cat : 'all';
    if (currentFilter === 'essay') topic = '';
    render();
  }

  function reset(): void {
    if (queryEl) queryEl.value = '';
    topic = '';
    archive = false;
    setTags(false);
    category('all');
    focus(root.querySelector<HTMLElement>('[data-blog-filter="all"]'));
  }

  function jump(el: HTMLElement | null, atTop = false): void {
    if (!el) return;
    const navH = document.getElementById('floating-nav')?.offsetHeight || 68;
    const secBlog = document.getElementById('sec-blog');
    const targetTop =
      atTop && secBlog ? secBlog.getBoundingClientRect().top : el.getBoundingClientRect().top - navH - 18;
    const top = Math.max(0, window.scrollY + targetTop);
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    focus(el);
  }

  function selectTag(tag: string, scrollBack: boolean): void {
    topic = topic === tag ? '' : tag;
    if (topic && currentFilter === 'essay') currentFilter = 'all';
    setTags(Boolean(topic));
    render();
    if (scrollBack) {
      const target =
        tagsEl?.querySelector<HTMLElement>(`[data-j-tag="${CSS.escape(tag)}"]`) || $('#j-topics');
      jump(target, true);
    }
  }

  function mode(toArchive: boolean): void {
    archive = toArchive;
    setTags(false);
    render();
    if (!archive) jump($('.j-section h3'));
  }

  function getCard(id: string): HTMLElement | null {
    return root.querySelector<HTMLElement>(`[data-j-story="${CSS.escape(String(id))}"]`);
  }

  function getColumnTrigger(id: string): HTMLElement | null {
    return root.querySelector<HTMLElement>(`[data-j-column="${CSS.escape(String(id))}"]`);
  }

  function related(id: string): FolioArticleRecord[] {
    const cur = article(id);
    if (!cur) return [];
    const others = articles.filter((a) => a.id !== cur.id);
    const sameColumn = cur.columnId ? others.filter((a) => a.columnId === cur.columnId) : [];
    const sameKind = others.filter((a) => a.kind === cur.kind && !sameColumn.includes(a));
    const rest = others.filter((a) => !sameColumn.includes(a) && !sameKind.includes(a));
    return [...sameColumn, ...sameKind, ...rest].slice(0, 2);
  }

  function warmPlates(): void {
    if (platesWarmed) return;
    platesWarmed = true;
    const urls = new Set<string>(Object.values(plates).filter(Boolean));
    urls.forEach((url) => {
      void preloadImage(url).catch(() => {});
    });
    root.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => {
      img.loading = 'eager';
    });
  }

  // Bind delegated Folio interactions
  root.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    const btn = target?.closest<HTMLButtonElement>('button');
    if (!btn) return;
    const d = btn.dataset;
    if (d.jStory) {
      focus(btn);
      onOpenArticle(d.jStory, btn);
      return;
    }
    if (d.jColumn) {
      focus(btn);
      openColumn(d.jColumn);
      return;
    }
    if (d.jTag) {
      selectTag(d.jTag, !tagsEl?.contains(btn));
      return;
    }
    if (d.blogFilter) {
      category(d.blogFilter);
      return;
    }
    switch (d.jAction || btn.id) {
      case 'solo':
        window.toggleStandalonePage?.('sec-blog');
        break;
      case 'j-clear':
        if (queryEl) queryEl.value = '';
        render();
        focus(queryEl);
        break;
      case 'j-topics':
        setTags(Boolean(tagsEl?.hidden));
        break;
      case 'j-archive':
        mode(!archive);
        break;
      case 'j-latest':
        mode(false);
        break;
      case 'archive':
        mode(true);
        jump($('#j-archive'), true);
        break;
      case 'untag':
        topic = '';
        render();
        focus($('#j-topics'));
        break;
      case 'reset':
        reset();
        break;
    }
  });

  queryEl?.addEventListener('input', (e) => {
    if (!(e as InputEvent).isComposing) render();
  });
  queryEl?.addEventListener('compositionend', () => render());

  root.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Escape' && ((e.target === queryEl && queryEl?.value) || !tagsEl?.hidden)) {
      e.preventDefault();
      e.stopPropagation();
      if (e.target === queryEl && queryEl?.value) {
        queryEl.value = '';
        render();
      } else {
        setTags(false);
        focus($('#j-topics'));
      }
    }
    if (e.key === 'Enter' && e.target === queryEl && queryEl && normalizeQuery(queryEl.value)) {
      e.preventDefault();
      const first = listEl?.querySelector<HTMLElement>('[data-j-story]');
      if (first?.dataset.jStory) {
        onOpenArticle(first.dataset.jStory, first);
      }
    }
  });

  // Bind #info-modal interactions (backdrop dismiss, close button, syllabus open, tag filter, Escape & Tab trap)
  const infoModal = document.getElementById('info-modal');
  const infoPanel = document.getElementById('info-modal-panel');
  if (infoModal && !infoModal.dataset.jBound) {
    infoModal.dataset.jBound = '1';
    infoModal.addEventListener('click', (e) => {
      if (e.target === infoModal) {
        closeInfoModal();
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-info-close]')) {
        closeInfoModal();
        return;
      }
      if (infoPanel?.dataset.kind !== 'column') return;
      const syllabusBtn = target?.closest<HTMLElement>('[data-j-syllabus]');
      if (syllabusBtn?.dataset.jSyllabus) {
        onOpenArticle(syllabusBtn.dataset.jSyllabus, syllabusBtn);
        return;
      }
      const tagBtn = target?.closest<HTMLElement>('[data-j-tag]');
      if (tagBtn?.dataset.jTag) {
        closeInfoModal();
        selectTag(tagBtn.dataset.jTag, true);
      }
    });

    document.addEventListener(
      'keydown',
      (e) => {
        if (!infoModal.classList.contains('is-open')) return;
        const readerEl = document.getElementById('reader-modal');
        if (readerEl?.classList.contains('is-open')) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeInfoModal();
          return;
        }
        if (e.key === 'Tab') {
          const focusables = Array.from(
            infoModal.querySelectorAll<HTMLElement>(
              'button:not([disabled]):not([hidden]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          ).filter((el) => el.offsetParent !== null);
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey) {
            if (document.activeElement === first || !infoModal.contains(document.activeElement)) {
              e.preventDefault();
              last.focus();
            }
          } else if (document.activeElement === last || !infoModal.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      },
      true
    );
  }

  return {
    articles,
    columns: columnsMap,
    plates,
    feature,
    arrow: ARROW_SVG,
    render,
    category,
    openColumn,
    rerenderActiveColumn,
    closeInfoModal,
    warmPlates,
    plate,
    meta,
    time,
    splitTitle,
    pick,
    strings,
    esc: escapeAttr,
    focus,
    article,
    related,
    getCard,
    getColumnTrigger,
    getState: () => ({
      filter: currentFilter,
      query: queryEl?.value ?? '',
      topic,
      archive,
    }),
  };
}
